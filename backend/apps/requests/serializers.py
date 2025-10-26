from rest_framework import serializers
from .models import Request
from apps.users.serializers import UserSerializer

class RequestSerializer(serializers.ModelSerializer):
    requester_details = UserSerializer(source='requester', read_only=True)
    approver_details = UserSerializer(source='approver', read_only=True)
    
    class Meta:
        model = Request
        fields = '__all__'
        read_only_fields = ('request_id', 'requester', 'approver', 'approved_at', 'issued_at')

class RequestCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Request
        fields = ('device_type', 'quantity', 'purpose', 'duration', 'needed_by')

class RequestStatusUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Request
        fields = ('status', 'reject_reason')

    def validate(self, attrs):
        status = attrs.get('status')
        reject_reason = attrs.get('reject_reason')
        
        if status == 'rejected' and not reject_reason:
            raise serializers.ValidationError({
                'reject_reason': 'Rejection reason is required when rejecting a request.'
            })
        
        return attrs