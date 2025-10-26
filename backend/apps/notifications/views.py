from rest_framework import generics, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db.models import Q
from .models import Notification
from .serializers import NotificationListSerializer, MarkAsReadSerializer

class NotificationListView(generics.ListAPIView):
    serializer_class = NotificationListSerializer
    permission_classes = (IsAuthenticated,)

    def get_queryset(self):
        return Notification.objects.filter(recipient=self.request.user).order_by('-created_at')

class UnreadNotificationCountView(generics.GenericAPIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        count = Notification.objects.filter(
            recipient=request.user,
            is_read=False
        ).count()
        
        return Response({
            'success': True,
            'data': {
                'unread_count': count
            }
        })

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def mark_as_read(request):
    serializer = MarkAsReadSerializer(data=request.data)
    
    if serializer.is_valid():
        notification_ids = serializer.validated_data['notification_ids']
        
        # Mark notifications as read
        notifications = Notification.objects.filter(
            id__in=notification_ids,
            recipient=request.user
        )
        
        updated_count = 0
        for notification in notifications:
            if not notification.is_read:
                notification.mark_as_read()
                updated_count += 1
        
        return Response({
            'success': True,
            'message': f'Marked {updated_count} notifications as read',
            'data': {
                'updated_count': updated_count
            }
        })
    
    return Response({
        'success': False,
        'message': 'Invalid data',
        'errors': serializer.errors
    }, status=status.HTTP_400_BAD_REQUEST)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def mark_all_as_read(request):
    notifications = Notification.objects.filter(
        recipient=request.user,
        is_read=False
    )
    
    updated_count = 0
    for notification in notifications:
        notification.mark_as_read()
        updated_count += 1
    
    return Response({
        'success': True,
        'message': f'Marked all {updated_count} notifications as read',
        'data': {
            'updated_count': updated_count
        }
    })