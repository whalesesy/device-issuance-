from rest_framework import generics, status, permissions
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from django_filters.rest_framework  import DjangoFilterBackend
from django.db.models import Q
from django.utils import timezone
from django.contrib.auth.tokens import default_token_generator
from django.core.mail import send_mail
from django.template.loader import render_to_string
from django.utils.http import urlsafe_base64_encode, urlsafe_base64_decode
from django.utils.encoding import force_bytes, force_str
from django.conf import settings
from ..requests.models import Request
from ..requests.serializers import (
    RequestSerializer,
    RequestCreateSerializer,
    RequestStatusUpdateSerializer
)
from ..notifications.models import Notification
from .serializers import (
    UserRegistrationSerializer, UserLoginSerializer, UserSerializer,
    UserProfileSerializer, PasswordResetRequestSerializer,
    PasswordResetConfirmSerializer
)
from .models import User

class RequestCreateView(generics.CreateAPIView):
    serializer_class = RequestCreateSerializer
    permission_classes = (permissions.IsAuthenticated,)

    def perform_create(self, serializer):
        request_obj = serializer.save(requester=self.request.user)
        
        # Create notifications for approvers and admins
        # User already imported at top
        approvers = User.objects.filter(
            Q(role='approver') | Q(role='admin'),
            is_active=True
        ).exclude(id=self.request.user.id)  # Exclude self from notifications
        
        for approver in approvers:
            Notification.objects.create(
                recipient=approver,
                message=f"New request {request_obj.request_id} from {self.request.user.get_full_name()}",
                notification_type='request',
                related_request=request_obj
            )

class MyRequestsListView(generics.ListAPIView):
    serializer_class = RequestSerializer
    permission_classes = (permissions.IsAuthenticated,)
    filter_backends = [DjangoFilterBackend]
    filterset_fields = ['status']

    def get_queryset(self):
        queryset = Request.objects.filter(requester=self.request.user)
        
        # Search functionality
        search = self.request.query_params.get('search', None)
        if search:
            queryset = queryset.filter(
                Q(request_id__icontains=search) |
                Q(device_type__icontains=search) |
                Q(purpose__icontains=search)
            )
        
        return queryset.order_by('-created_at')

class PendingApprovalsListView(generics.ListAPIView):
    serializer_class = RequestSerializer
    permission_classes = (permissions.IsAuthenticated, permissions.IsAdminUser)

    def get_queryset(self):
        # Exclude requests made by the current user
        queryset = Request.objects.filter(status='pending').exclude(requester=self.request.user)
        
        # Search functionality
        search = self.request.query_params.get('search', None)
        if search:
            queryset = queryset.filter(
                Q(request_id__icontains=search) |
                Q(device_type__icontains=search) |
                Q(purpose__icontains=search) |
                Q(requester__first_name__icontains=search) |
                Q(requester__last_name__icontains=search)
            )
        
        return queryset.order_by('-created_at')

@api_view(['PUT'])
@permission_classes([permissions.IsAuthenticated])
def approve_request(request, pk):
    try:
        request_obj = Request.objects.get(pk=pk)
    except Request.DoesNotExist:
        return Response({
            'success': False,
            'message': 'Request not found'
        }, status=status.HTTP_404_NOT_FOUND)

    # Check if user is trying to approve their own request
    if request_obj.requester == request.user:
        return Response({
            'success': False,
            'message': 'You cannot approve your own request'
        }, status=status.HTTP_403_FORBIDDEN)

    # Check if user has permission to approve (approver or admin)
    if not (request.user.role in ['approver', 'admin']):
        return Response({
            'success': False,
            'message': 'You do not have permission to approve requests'
        }, status=status.HTTP_403_FORBIDDEN)

    if request_obj.status != 'pending':
        return Response({
            'success': False,
            'message': 'Request is not pending approval'
        }, status=status.HTTP_400_BAD_REQUEST)

    request_obj.status = 'approved'
    request_obj.approver = request.user
    request_obj.approved_at = timezone.now()
    request_obj.save()

    # Create notification for requester
    Notification.objects.create(
        recipient=request_obj.requester,
        message=f"Your request {request_obj.request_id} was approved by {request.user.get_full_name()}",
        notification_type='approval',
        related_request=request_obj
    )

    return Response({
        'success': True,
        'message': 'Request approved successfully',
        'data': RequestSerializer(request_obj).data
    })

@api_view(['PUT'])
@permission_classes([permissions.IsAuthenticated])
def reject_request(request, pk):
    try:
        request_obj = Request.objects.get(pk=pk)
    except Request.DoesNotExist:
        return Response({
            'success': False,
            'message': 'Request not found'
        }, status=status.HTTP_404_NOT_FOUND)

    # Check if user is trying to reject their own request
    if request_obj.requester == request.user:
        return Response({
            'success': False,
            'message': 'You cannot reject your own request'
        }, status=status.HTTP_403_FORBIDDEN)

    # Check if user has permission to reject (approver or admin)
    if not (request.user.role in ['approver', 'admin']):
        return Response({
            'success': False,
            'message': 'You do not have permission to reject requests'
        }, status=status.HTTP_403_FORBIDDEN)

    if request_obj.status != 'pending':
        return Response({
            'success': False,
            'message': 'Request is not pending approval'
        }, status=status.HTTP_400_BAD_REQUEST)

    reject_reason = request.data.get('reject_reason')
    if not reject_reason:
        return Response({
            'success': False,
            'message': 'Rejection reason is required'
        }, status=status.HTTP_400_BAD_REQUEST)

    request_obj.status = 'rejected'
    request_obj.reject_reason = reject_reason
    request_obj.approver = request.user
    request_obj.approved_at = timezone.now()
    request_obj.save()

    # Create notification for requester
    Notification.objects.create(
        recipient=request_obj.requester,
        message=f"Your request {request_obj.request_id} was rejected by {request.user.get_full_name()}: {reject_reason}",
        notification_type='approval',
        related_request=request_obj
    )

    return Response({
        'success': True,
        'message': 'Request rejected successfully',
        'data': RequestSerializer(request_obj).data
    })

@api_view(['PUT'])
@permission_classes([permissions.IsAuthenticated])
def cancel_request(request, pk):
    try:
        request_obj = Request.objects.get(pk=pk)
    except Request.DoesNotExist:
        return Response({
            'success': False,
            'message': 'Request not found'
        }, status=status.HTTP_404_NOT_FOUND)

    if request_obj.requester != request.user:
        return Response({
            'success': False,
            'message': 'Not authorized to cancel this request'
        }, status=status.HTTP_403_FORBIDDEN)

    if request_obj.status != 'pending':
        return Response({
            'success': False,
            'message': 'Only pending requests can be cancelled'
        }, status=status.HTTP_400_BAD_REQUEST)

    request_obj.status = 'cancelled'
    request_obj.save()

    return Response({
        'success': True,
        'message': 'Request cancelled successfully',
        'data': RequestSerializer(request_obj).data
    })

class RegisterView(generics.CreateAPIView):
    serializer_class = UserRegistrationSerializer
    permission_classes = (permissions.AllowAny,)

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()

        # Generate verification code and send email
        user.generate_verification_code()
        try:
            subject = 'Email Verification - ICT Ticketing System'
            message = f"""
            Dear {user.first_name} {user.last_name},

            Welcome to the ICT Ticketing System!

            Your account has been created successfully. To complete your registration, please verify your email address using the following verification code:

            Verification Code: {user.verification_code}

            This code will expire in 24 hours.

            If you did not create this account, please ignore this email.

            Best regards,
            ICT Support Team
            """
            send_mail(subject, message, settings.EMAIL_HOST_USER, [user.email])
        except Exception as e:
            # Log the error but don't fail registration
            print(f"Failed to send verification email: {e}")

        return Response({
            'success': True,
            'message': 'User registered successfully. Please check your email for verification code.',
            'data': UserSerializer(user).data,
            'user_id': user.id
        }, status=status.HTTP_201_CREATED)

class UserProfileView(generics.RetrieveUpdateAPIView):
    serializer_class = UserProfileSerializer
    permission_classes = (permissions.IsAuthenticated,)

    def get_object(self):
        return self.request.user

class UserListView(generics.ListAPIView):
    serializer_class = UserSerializer
    permission_classes = (permissions.IsAuthenticated, permissions.IsAdminUser)
    queryset = User.objects.all()

class UserDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = UserSerializer
    permission_classes = (permissions.IsAuthenticated, permissions.IsAdminUser)
    queryset = User.objects.all()

@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def password_reset_request(request):
    serializer = PasswordResetRequestSerializer(data=request.data)
    if serializer.is_valid():
        email = serializer.validated_data['email']
        try:
            user = User.objects.get(email=email)
            # Generate token
            token = default_token_generator.make_token(user)
            uid = urlsafe_base64_encode(force_bytes(user.pk))

            # Send email
            reset_url = f"{settings.FRONTEND_URL}/reset-password/{uid}/{token}"
            subject = 'Password Reset Request'
            message = render_to_string('password_reset_email.html', {
                'user': user,
                'reset_url': reset_url,
            })
            send_mail(subject, message, settings.EMAIL_HOST_USER, [email])

            return Response({
                'success': True,
                'message': 'Password reset email sent'
            })
        except User.DoesNotExist:
            # Don't reveal if email exists or not
            return Response({
                'success': True,
                'message': 'If an account with that email exists, a password reset link has been sent.'
            })
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def password_reset_confirm(request):
    serializer = PasswordResetConfirmSerializer(data=request.data)
    if serializer.is_valid():
        try:
            uid = force_str(urlsafe_base64_decode(serializer.validated_data['token']))
            user = User.objects.get(pk=uid)
            token = serializer.validated_data['token']

            if default_token_generator.check_token(user, token):
                user.set_password(serializer.validated_data['password'])
                user.save()
                return Response({
                    'success': True,
                    'message': 'Password reset successfully'
                })
            else:
                return Response({
                    'success': False,
                    'message': 'Invalid or expired token'
                }, status=status.HTTP_400_BAD_REQUEST)
        except (TypeError, ValueError, OverflowError, User.DoesNotExist):
            return Response({
                'success': False,
                'message': 'Invalid token'
            }, status=status.HTTP_400_BAD_REQUEST)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def login_view(request):
    serializer = UserLoginSerializer(data=request.data)
    if serializer.is_valid():
        user = serializer.validated_data['user']

        # Check if email is verified
        if not user.email_verified:
            return Response({
                'success': False,
                'message': 'Please verify your email address before logging in.',
                'requires_verification': True,
                'user_id': user.id
            }, status=status.HTTP_403_FORBIDDEN)

        # Update last login
        user.last_login = timezone.now()
        user.save()

        return Response({
            'success': True,
            'message': 'Login successful',
            'data': UserSerializer(user).data
        })
    return Response({
        'success': False,
        'message': 'Invalid credentials',
        'errors': serializer.errors
    }, status=status.HTTP_400_BAD_REQUEST)

@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def verify_email_view(request):
    user_id = request.data.get('user_id')
    verification_code = request.data.get('verification_code')

    if not user_id or not verification_code:
        return Response({
            'success': False,
            'message': 'User ID and verification code are required'
        }, status=status.HTTP_400_BAD_REQUEST)

    try:
        user = User.objects.get(user_id=user_id)
    except User.DoesNotExist:
        return Response({
            'success': False,
            'message': 'User not found'
        }, status=status.HTTP_404_NOT_FOUND)

    if user.verify_email(verification_code):
        return Response({
            'success': True,
            'message': 'Email verified successfully. You can now log in.',
            'data': UserSerializer(user).data
        })
    else:
        return Response({
            'success': False,
            'message': 'Invalid or expired verification code'
        }, status=status.HTTP_400_BAD_REQUEST)

@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def resend_verification_view(request):
    email = request.data.get('email')

    if not email:
        return Response({
            'success': False,
            'message': 'Email is required'
        }, status=status.HTTP_400_BAD_REQUEST)

    try:
        user = User.objects.get(email=email)
    except User.DoesNotExist:
        return Response({
            'success': False,
            'message': 'User not found'
        }, status=status.HTTP_404_NOT_FOUND)

    if user.email_verified:
        return Response({
            'success': False,
            'message': 'Email is already verified'
        }, status=status.HTTP_400_BAD_REQUEST)

    # Generate new verification code
    user.generate_verification_code()

    try:
        subject = 'Email Verification - ICT Ticketing System'
        message = f"""
        Dear {user.first_name} {user.last_name},

        Your new verification code is: {user.verification_code}

        This code will expire in 24 hours.

        Best regards,
        ICT Support Team
        """
        send_mail(subject, message, settings.EMAIL_HOST_USER, [user.email])

        return Response({
            'success': True,
            'message': 'Verification code sent successfully'
        })
    except Exception as e:
        print(f"Failed to send verification email: {e}")
        return Response({
            'success': False,
            'message': 'Failed to send verification email'
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
