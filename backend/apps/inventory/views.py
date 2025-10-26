from rest_framework import generics, status, permissions
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend
from django.db.models import Q
from .models import Device, StockTransaction
from .serializers import (
    DeviceSerializer, DeviceCreateSerializer, StockTransactionSerializer,
    StockInSerializer, StockOutSerializer
)

class DeviceListView(generics.ListAPIView):
    serializer_class = DeviceSerializer
    permission_classes = (permissions.IsAuthenticated,)
    filter_backends = [DjangoFilterBackend]
    filterset_fields = ['device_type', 'status']

    def get_queryset(self):
        queryset = Device.objects.all()
        
        # Search functionality
        search = self.request.query_params.get('search', None)
        if search:
            queryset = queryset.filter(
                Q(device_id__icontains=search) |
                Q(device_type__icontains=search) |
                Q(model__icontains=search) |
                Q(serial_number__icontains=search)
            )
        
        return queryset.order_by('-created_at')

class DeviceCreateView(generics.CreateAPIView):
    serializer_class = DeviceCreateSerializer
    permission_classes = (permissions.IsAuthenticated, permissions.IsAdminUser)

    def perform_create(self, serializer):
        serializer.save()

class DeviceDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = DeviceSerializer
    permission_classes = (permissions.IsAuthenticated, permissions.IsAdminUser)
    queryset = Device.objects.all()

@api_view(['PUT'])
@permission_classes([permissions.IsAuthenticated, permissions.IsAdminUser])
def update_device_status(request, pk):
    try:
        device = Device.objects.get(pk=pk)
    except Device.DoesNotExist:
        return Response({
            'success': False,
            'message': 'Device not found'
        }, status=status.HTTP_404_NOT_FOUND)

    status_value = request.data.get('status')
    if status_value not in dict(Device.STATUS_CHOICES):
        return Response({
            'success': False,
            'message': 'Invalid status'
        }, status=status.HTTP_400_BAD_REQUEST)

    device.status = status_value
    device.save()

    return Response({
        'success': True,
        'message': 'Device status updated successfully',
        'data': DeviceSerializer(device).data
    })

@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated, permissions.IsAdminUser])
def stock_in(request):
    serializer = StockInSerializer(data=request.data)
    
    if serializer.is_valid():
        data = serializer.validated_data
        device_type = data['device_type']
        model = data['model']
        quantity = data['quantity']
        supplier = data.get('supplier', '')
        notes = data.get('notes', '')
        
        # Create devices
        created_devices = []
        for i in range(quantity):
            device = Device.objects.create(
                device_type=device_type,
                model=model,
                supplier=supplier,
                notes=notes
            )
            created_devices.append(device)
        
        # Create stock transaction
        transaction = StockTransaction.objects.create(
            transaction_type='Stock In',
            device_type=device_type,
            model=model,
            quantity=quantity,
            supplier=supplier,
            notes=notes,
            processed_by=request.user
        )
        transaction.devices.set(created_devices)
        
        return Response({
            'success': True,
            'message': f'Successfully added {quantity} {device_type}(s) to inventory',
            'data': {
                'transaction': StockTransactionSerializer(transaction).data,
                'devices': DeviceSerializer(created_devices, many=True).data
            }
        }, status=status.HTTP_201_CREATED)
    
    return Response({
        'success': False,
        'message': 'Stock in failed',
        'errors': serializer.errors
    }, status=status.HTTP_400_BAD_REQUEST)

@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated, permissions.IsAdminUser])
def stock_out(request):
    serializer = StockOutSerializer(data=request.data)
    
    if serializer.is_valid():
        data = serializer.validated_data
        device_type = data['device_type']
        model = data['model']
        quantity = data['quantity']
        reason = data['reason']
        notes = data.get('notes', '')
        
        # Check available devices
        available_devices = Device.objects.filter(
            device_type=device_type,
            model=model,
            status='Available'
        )[:quantity]
        
        if available_devices.count() < quantity:
            return Response({
                'success': False,
                'message': f'Only {available_devices.count()} {device_type}(s) of model {model} are available'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Update device status or delete based on reason
        device_ids = []
        for device in available_devices:
            if reason == 'Issued':
                device.status = 'Issued'
                device.save()
            else:
                device.delete()  # Remove from inventory for damaged/lost
            device_ids.append(device.id)
        
        # Create stock transaction
        transaction = StockTransaction.objects.create(
            transaction_type='Stock Out',
            device_type=device_type,
            model=model,
            quantity=quantity,
            reason=reason,
            notes=notes,
            processed_by=request.user
        )
        
        # Only add devices that still exist (for issued devices)
        existing_devices = Device.objects.filter(id__in=device_ids)
        transaction.devices.set(existing_devices)
        
        return Response({
            'success': True,
            'message': f'Successfully processed stock out for {quantity} {device_type}(s)',
            'data': StockTransactionSerializer(transaction).data
        })
    
    return Response({
        'success': False,
        'message': 'Stock out failed',
        'errors': serializer.errors
    }, status=status.HTTP_400_BAD_REQUEST)

class StockTransactionListView(generics.ListAPIView):
    serializer_class = StockTransactionSerializer
    permission_classes = (permissions.IsAuthenticated, permissions.IsAdminUser)

    def get_queryset(self):
        return StockTransaction.objects.all().order_by('-created_at')

class AvailableDevicesListView(generics.ListAPIView):
    serializer_class = DeviceSerializer
    permission_classes = (permissions.IsAuthenticated,)

    def get_queryset(self):
        return Device.objects.filter(status='Available').order_by('device_type', 'model')
