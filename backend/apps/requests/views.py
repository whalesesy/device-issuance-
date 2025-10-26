from rest_framework import generics, status, permissions
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend
from django.db.models import Q
from .models import Request
from .serializers import (
    RequestSerializer, 
    RequestCreateSerializer, 
    RequestStatusUpdateSerializer
)
from apps.notifications.models import Notification

class RequestCreateView(generics.CreateAPIView):
    serializer_class = RequestCreateSerializer
    permission_classes = (permissions.IsAuthenticated,)

    def perform_create(self, serializer):
        request_obj = serializer.save(requester=self.request.user)
        
        # Create notifications for approvers and admins (exclude self)
        try:
            from apps.users.model import User
        except ImportError:
            from django.contrib.auth import get_user_model
            User = get_user_model()
        approvers = User.objects.filter(
            Q(role='approver') | Q(role='admin'),
            is_active=True
        ).exclude(id=self.request.user.id)  # Prevent self-approval notifications
        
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
        queryset = Request.objects.filter(status='pending')
        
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

    if request_obj.status != 'pending':
        return Response({
            'success': False,
            'message': 'Request is not pending approval'
        }, status=status.HTTP_400_BAD_REQUEST)

    # Prevent admin/approver from approving their own requests
    if request_obj.requester == request.user:
        return Response({
            'success': False,
            'message': 'You cannot approve your own requests'
        }, status=status.HTTP_403_FORBIDDEN)

    request_obj.status = 'approved'
    request_obj.approver = request.user
    request_obj.save()

    # Create notification for requester
    Notification.objects.create(
        recipient=request_obj.requester,
        message=f"Your request {request_obj.request_id} was approved",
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

    if request_obj.status != 'pending':
        return Response({
            'success': False,
            'message': 'Request is not pending approval'
        }, status=status.HTTP_400_BAD_REQUEST)

    # Prevent admin/approver from rejecting their own requests
    if request_obj.requester == request.user:
        return Response({
            'success': False,
            'message': 'You cannot reject your own requests'
        }, status=status.HTTP_403_FORBIDDEN)

    reject_reason = request.data.get('reject_reason')
    if not reject_reason:
        return Response({
            'success': False,
            'message': 'Rejection reason is required'
        }, status=status.HTTP_400_BAD_REQUEST)

    request_obj.status = 'rejected'
    request_obj.reject_reason = reject_reason
    request_obj.approver = request.user
    request_obj.save()

    # Create notification for requester
    Notification.objects.create(
        recipient=request_obj.requester,
        message=f"Your request {request_obj.request_id} was rejected: {reject_reason}",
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