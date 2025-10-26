from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db.models import Count, Q
from django.utils import timezone
from datetime import timedelta
from apps.requests.models import Request
from apps.inventory.models import Device
from django.contrib.auth.models import User

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def dashboard_stats(request):
    user = request.user
    
    # Request statistics - different for different roles
    if user.role in ['admin', 'approver']:
        total_requests = Request.objects.count()
        pending_requests = Request.objects.filter(status='pending').exclude(requester=user).count()
        approved_requests = Request.objects.filter(status='approved').count()
        issued_requests = Request.objects.filter(status='issued').count()
    else:
        # Regular users only see their own stats
        total_requests = Request.objects.filter(requester=user).count()
        pending_requests = Request.objects.filter(requester=user, status='pending').count()
        approved_requests = Request.objects.filter(requester=user, status='approved').count()
        issued_requests = Request.objects.filter(requester=user, status='issued').count()
    
    # Inventory statistics (only for admin/approver)
    if user.role in ['admin', 'approver']:
        total_devices = Device.objects.count()
        available_devices = Device.objects.filter(status='Available').count()
    else:
        total_devices = 0
        available_devices = 0
    
    # User statistics (only for admin)
    if user.role == 'admin':
        total_users = User.objects.filter(is_active=True).count()
    else:
        total_users = 0
    
    # Recent activity (last 7 days)
    seven_days_ago = timezone.now() - timedelta(days=7)
    if user.role in ['admin', 'approver']:
        recent_requests = Request.objects.filter(created_at__gte=seven_days_ago).count()
    else:
        recent_requests = Request.objects.filter(requester=user, created_at__gte=seven_days_ago).count()
    
    stats = {
        'requests': {
            'total': total_requests,
            'pending': pending_requests,
            'approved': approved_requests,
            'issued': issued_requests,
            'recent': recent_requests,
        },
        'inventory': {
            'total': total_devices,
            'available': available_devices,
        },
        'users': {
            'total': total_users,
        }
    }
    
    return Response({
        'success': True,
        'data': stats
    })

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def request_charts(request):
    user = request.user
    
    # Status distribution
    if user.role in ['admin', 'approver']:
        status_data = Request.objects.values('status').annotate(count=Count('id'))
    else:
        status_data = Request.objects.filter(requester=user).values('status').annotate(count=Count('id'))
    
    status_chart = {
        'labels': [item['status'].title() for item in status_data],
        'data': [item['count'] for item in status_data]
    }
    
    # Requests over time (last 7 days)
    date_data = []
    labels = []
    for i in range(6, -1, -1):
        date = timezone.now() - timedelta(days=i)
        start_of_day = date.replace(hour=0, minute=0, second=0, microsecond=0)
        end_of_day = date.replace(hour=23, minute=59, second=59, microsecond=999999)
        
        if user.role in ['admin', 'approver']:
            count = Request.objects.filter(
                created_at__range=(start_of_day, end_of_day)
            ).count()
        else:
            count = Request.objects.filter(
                requester=user,
                created_at__range=(start_of_day, end_of_day)
            ).count()
        
        labels.append(date.strftime('%Y-%m-%d'))
        date_data.append(count)
    
    time_chart = {
        'labels': labels,
        'data': date_data
    }
    
    # Device type distribution
    if user.role in ['admin', 'approver']:
        device_data = Request.objects.values('device_type').annotate(count=Count('id'))
    else:
        device_data = Request.objects.filter(requester=user).values('device_type').annotate(count=Count('id'))
    
    device_chart = {
        'labels': [item['device_type'] for item in device_data],
        'data': [item['count'] for item in device_data]
    }
    
    return Response({
        'success': True,
        'data': {
            'status_chart': status_chart,
            'time_chart': time_chart,
            'device_chart': device_chart,
        }
    })

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def user_dashboard(request):
    user = request.user
    
    if user.role in ['admin', 'approver']:
        # Admin/Approver dashboard - exclude their own requests from pending approvals
        pending_approvals = Request.objects.filter(status='pending').exclude(requester=user).count()
        
        # Recent requests (excluding their own for approval context)
        recent_requests = Request.objects.select_related('requester').exclude(
            Q(requester=user) & Q(status='pending')
        ).order_by('-created_at')[:10]
        
        recent_requests_data = []
        for req in recent_requests:
            recent_requests_data.append({
                'id': req.id,
                'request_id': req.request_id,
                'device_type': req.device_type,
                'requester': req.requester.get_full_name(),
                'status': req.status,
                'created_at': req.created_at,
                'can_approve': req.requester != user and req.status == 'pending',
            })
        
        return Response({
            'success': True,
            'data': {
                'pending_approvals': pending_approvals,
                'recent_requests': recent_requests_data,
                'user_role': user.role,
            }
        })
    else:
        # Regular user dashboard
        my_requests = Request.objects.filter(requester=user).count()
        my_pending_requests = Request.objects.filter(requester=user, status='pending').count()
        my_approved_requests = Request.objects.filter(requester=user, status='approved').count()
        
        recent_my_requests = Request.objects.filter(requester=user).order_by('-created_at')[:5]
        
        recent_requests_data = []
        for req in recent_my_requests:
            recent_requests_data.append({
                'id': req.id,
                'request_id': req.request_id,
                'device_type': req.device_type,
                'status': req.status,
                'created_at': req.created_at,
            })
        
        return Response({
            'success': True,
            'data': {
                'my_requests': my_requests,
                'my_pending_requests': my_pending_requests,
                'my_approved_requests': my_approved_requests,
                'recent_requests': recent_requests_data,
                'user_role': user.role,
            }
        })