from django.db import models
from django.conf import settings

class Request(models.Model):
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
        ('issued', 'Issued'),
        ('cancelled', 'Cancelled'),
    ]
    
    DEVICE_TYPE_CHOICES = [
        ('Laptop', 'Laptop'),
        ('Phone', 'Phone'),
        ('Projector', 'Projector'),
        ('Other', 'Other'),
    ]
    
    DURATION_CHOICES = [
        ('1 day', '1 Day'),
        ('1 week', '1 Week'),
        ('2 weeks', '2 Weeks'),
        ('1 month', '1 Month'),
        ('3 months', '3 Months'),
        ('Permanent', 'Permanent'),
    ]
    
    request_id = models.CharField(max_length=20, unique=True)
    device_type = models.CharField(max_length=20, choices=DEVICE_TYPE_CHOICES)
    quantity = models.PositiveIntegerField(default=1)
    purpose = models.TextField()
    duration = models.CharField(max_length=20, choices=DURATION_CHOICES)
    needed_by = models.DateTimeField(null=True, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    reject_reason = models.TextField(blank=True)
    
    # Relationships
    requester = models.ForeignKey(
        settings.AUTH_USER_MODEL, 
        on_delete=models.CASCADE, 
        related_name='requests'
    )
    approver = models.ForeignKey(
        settings.AUTH_USER_MODEL, 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True,
        related_name='approved_requests'
    )
    
    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    approved_at = models.DateTimeField(null=True, blank=True)
    issued_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'requests'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['requester', 'created_at']),
            models.Index(fields=['status']),
            models.Index(fields=['created_at']),
        ]

    def __str__(self):
        return f"{self.request_id} - {self.device_type}"

    def save(self, *args, **kwargs):
        if not self.request_id:
            self.request_id = f"REQ-{self._generate_unique_id()}"
        super().save(*args, **kwargs)

    def _generate_unique_id(self):
        import time
        return str(int(time.time() * 1000))[-8:]