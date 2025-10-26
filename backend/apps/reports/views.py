from rest_framework import generics, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db.models import Count, Q, F
from django.utils import timezone
from datetime import timedelta
from ..users.models import User
from ..requests.models import Request
from ..inventory.models import Device, StockTransaction
from ..notifications.models import Notification
from .serializers import (
    UserReportSerializer, RequestReportSerializer, InventoryReportSerializer,
    StockTransactionReportSerializer, NotificationReportSerializer, SummaryReportSerializer
)

class UserReportView(generics.ListAPIView):
    permission_classes = (IsAuthenticated,)
    serializer_class = UserReportSerializer

    def get_queryset(self):
        # This view doesn't use queryset directly, we override get method
        return []

    def get(self, request, *args, **kwargs):
        # Get date range from query params
        start_date = request.query_params.get('start_date')
        end_date = request.query_params.get('end_date')

        users = User.objects.all()

        if start_date:
            users = users.filter(created_at__gte=start_date)
        if end_date:
            users = users.filter(created_at__lte=end_date)

        user_data = []
        for user in users:
            requests = Request.objects.filter(requester=user)
            user_data.append({
                'user_id': user.user_id,
                'username': user.username,
                'full_name': user.get_full_name(),
                'role': user.role,
                'department': user.department,
                'total_requests': requests.count(),
                'approved_requests': requests.filter(status='approved').count(),
                'rejected_requests': requests.filter(status='rejected').count(),
                'pending_requests': requests.filter(status='pending').count(),
                'issued_requests': requests.filter(status='issued').count(),
                'last_login': user.last_login,
                'created_at': user.created_at,
            })

        serializer = self.get_serializer(user_data, many=True)
        return Response(serializer.data)

class RequestReportView(generics.ListAPIView):
    permission_classes = (IsAuthenticated,)
    serializer_class = RequestReportSerializer

    def get_queryset(self):
        return []

    def get(self, request, *args, **kwargs):
        start_date = request.query_params.get('start_date')
        end_date = request.query_params.get('end_date')
        status_filter = request.query_params.get('status')

        requests = Request.objects.select_related('requester', 'approver')

        if start_date:
            requests = requests.filter(created_at__gte=start_date)
        if end_date:
            requests = requests.filter(created_at__lte=end_date)
        if status_filter:
            requests = requests.filter(status=status_filter)

        request_data = []
        for req in requests:
            request_data.append({
                'request_id': req.request_id,
                'requester_name': req.requester.get_full_name(),
                'requester_department': req.requester.department,
                'device_type': req.device_type,
                'quantity': req.quantity,
                'purpose': req.purpose,
                'duration': req.duration,
                'status': req.status,
                'approver_name': req.approver.get_full_name() if req.approver else None,
                'created_at': req.created_at,
                'approved_at': req.approved_at,
                'issued_at': req.issued_at,
            })

        serializer = self.get_serializer(request_data, many=True)
        return Response(serializer.data)

class InventoryReportView(generics.ListAPIView):
    permission_classes = (IsAuthenticated,)
    serializer_class = InventoryReportSerializer

    def get_queryset(self):
        return []

    def get(self, request, *args, **kwargs):
        status_filter = request.query_params.get('status')
        device_type_filter = request.query_params.get('device_type')

        devices = Device.objects.select_related('current_holder')

        if status_filter:
            devices = devices.filter(status=status_filter)
        if device_type_filter:
            devices = devices.filter(device_type=device_type_filter)

        device_data = []
        for device in devices:
            device_data.append({
                'device_id': device.device_id,
                'device_type': device.device_type,
                'model': device.model,
                'status': device.status,
                'current_holder': device.current_holder.get_full_name() if device.current_holder else None,
                'issued_at': device.issued_at,
                'purchase_date': device.purchase_date,
                'purchase_price': device.purchase_price,
                'created_at': device.created_at,
            })

        serializer = self.get_serializer(device_data, many=True)
        return Response(serializer.data)

class StockTransactionReportView(generics.ListAPIView):
    permission_classes = (IsAuthenticated,)
    serializer_class = StockTransactionReportSerializer

    def get_queryset(self):
        return []

    def get(self, request, *args, **kwargs):
        start_date = request.query_params.get('start_date')
        end_date = request.query_params.get('end_date')
        transaction_type = request.query_params.get('transaction_type')

        transactions = StockTransaction.objects.select_related('processed_by')

        if start_date:
            transactions = transactions.filter(created_at__gte=start_date)
        if end_date:
            transactions = transactions.filter(created_at__lte=end_date)
        if transaction_type:
            transactions = transactions.filter(transaction_type=transaction_type)

        transaction_data = []
        for trans in transactions:
            transaction_data.append({
                'transaction_id': trans.transaction_id,
                'transaction_type': trans.transaction_type,
                'device_type': trans.device_type,
                'model': trans.model,
                'quantity': trans.quantity,
                'supplier': trans.supplier,
                'reason': trans.reason,
                'processed_by': trans.processed_by.get_full_name(),
                'created_at': trans.created_at,
            })

        serializer = self.get_serializer(transaction_data, many=True)
        return Response(serializer.data)

class NotificationReportView(generics.ListAPIView):
    permission_classes = (IsAuthenticated,)
    serializer_class = NotificationReportSerializer

    def get_queryset(self):
        return []

    def get(self, request, *args, **kwargs):
        start_date = request.query_params.get('start_date')
        end_date = request.query_params.get('end_date')
        is_read = request.query_params.get('is_read')

        notifications = Notification.objects.select_related('recipient')

        if start_date:
            notifications = notifications.filter(created_at__gte=start_date)
        if end_date:
            notifications = notifications.filter(created_at__lte=end_date)
        if is_read is not None:
            notifications = notifications.filter(is_read=is_read.lower() == 'true')

        notification_data = []
        for notif in notifications:
            notification_data.append({
                'recipient_name': notif.recipient.get_full_name(),
                'message': notif.message,
                'notification_type': notif.notification_type,
                'priority': notif.priority,
                'is_read': notif.is_read,
                'created_at': notif.created_at,
                'read_at': notif.read_at,
            })

        serializer = self.get_serializer(notification_data, many=True)
        return Response(serializer.data)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def summary_report(request):
    # Calculate summary statistics
    total_users = User.objects.count()
    total_requests = Request.objects.count()
    total_devices = Device.objects.count()
    total_notifications = Notification.objects.count()

    # Request status counts
    pending_requests = Request.objects.filter(status='pending').count()
    approved_requests = Request.objects.filter(status='approved').count()
    rejected_requests = Request.objects.filter(status='rejected').count()
    issued_requests = Request.objects.filter(status='issued').count()

    # Device status counts
    available_devices = Device.objects.filter(status='Available').count()
    issued_devices = Device.objects.filter(status='Issued').count()
    maintenance_devices = Device.objects.filter(status='Maintenance').count()

    # Stock transaction counts
    stock_in_transactions = StockTransaction.objects.filter(transaction_type='Stock In').count()
    stock_out_transactions = StockTransaction.objects.filter(transaction_type='Stock Out').count()

    # Unread notifications
    unread_notifications = Notification.objects.filter(is_read=False).count()

    data = {
        'total_users': total_users,
        'total_requests': total_requests,
        'total_devices': total_devices,
        'total_notifications': total_notifications,
        'pending_requests': pending_requests,
        'approved_requests': approved_requests,
        'rejected_requests': rejected_requests,
        'issued_requests': issued_requests,
        'available_devices': available_devices,
        'issued_devices': issued_devices,
        'maintenance_devices': maintenance_devices,
        'stock_in_transactions': stock_in_transactions,
        'stock_out_transactions': stock_out_transactions,
        'unread_notifications': unread_notifications,
    }

    serializer = SummaryReportSerializer(data)
    return Response(serializer.data)
