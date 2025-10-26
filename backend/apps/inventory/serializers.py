from rest_framework import serializers
from .models import Device, StockTransaction
from apps.users.serializers import UserSerializer

class DeviceSerializer(serializers.ModelSerializer):
    current_holder_details = UserSerializer(source='current_holder', read_only=True)
    
    class Meta:
        model = Device
        fields = '__all__'
        read_only_fields = ('device_id', 'created_at', 'updated_at')

class DeviceCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Device
        fields = ('device_type', 'model', 'serial_number', 'specifications', 
                 'purchase_date', 'purchase_price', 'supplier', 'notes')

class StockTransactionSerializer(serializers.ModelSerializer):
    processed_by_details = UserSerializer(source='processed_by', read_only=True)
    devices_details = DeviceSerializer(source='devices', many=True, read_only=True)
    
    class Meta:
        model = StockTransaction
        fields = '__all__'
        read_only_fields = ('transaction_id', 'processed_by', 'created_at')

class StockInSerializer(serializers.Serializer):
    device_type = serializers.ChoiceField(choices=Device.DEVICE_TYPE_CHOICES)
    model = serializers.CharField(max_length=100)
    quantity = serializers.IntegerField(min_value=1)
    supplier = serializers.CharField(max_length=200, required=False, allow_blank=True)
    notes = serializers.CharField(required=False, allow_blank=True)

class StockOutSerializer(serializers.Serializer):
    device_type = serializers.ChoiceField(choices=Device.DEVICE_TYPE_CHOICES)
    model = serializers.CharField(max_length=100)
    quantity = serializers.IntegerField(min_value=1)
    reason = serializers.ChoiceField(choices=StockTransaction.STOCK_OUT_REASON_CHOICES)
    notes = serializers.CharField(required=False, allow_blank=True)