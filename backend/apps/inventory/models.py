from django.db import models
from django.conf import settings

class Device(models.Model):
    DEVICE_TYPE_CHOICES = [
        ('Laptop', 'Laptop'),
        ('Phone', 'Phone'),
        ('Projector', 'Projector'),
        ('Other', 'Other'),
    ]
    
    STATUS_CHOICES = [
        ('Available', 'Available'),
        ('Issued', 'Issued'),
        ('Maintenance', 'Maintenance'),
        ('Retired', 'Retired'),
    ]
    
    device_id = models.CharField(max_length=20, unique=True)
    device_type = models.CharField(max_length=20, choices=DEVICE_TYPE_CHOICES)
    model = models.CharField(max_length=100)
    serial_number = models.CharField(max_length=100, blank=True, null=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='Available')
    
    # Specifications
    specifications = models.JSONField(default=dict, blank=True)
    
    # Purchase info
    purchase_date = models.DateField(null=True, blank=True)
    purchase_price = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    supplier = models.CharField(max_length=200, blank=True, null=True)
    
    # Current assignment
    current_holder = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='devices'
    )
    issued_at = models.DateTimeField(null=True, blank=True)
    
    # Additional info
    notes = models.TextField(blank=True)
    
    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'devices'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['device_type', 'status']),
            models.Index(fields=['device_id']),
        ]

    def __str__(self):
        return f"{self.device_id} - {self.device_type} {self.model}"

    def save(self, *args, **kwargs):
        if not self.device_id:
            self.device_id = f"D-{self._generate_unique_id()}"
        super().save(*args, **kwargs)

    def _generate_unique_id(self):
        import time
        return str(int(time.time() * 1000))[-8:]

class StockTransaction(models.Model):
    TRANSACTION_TYPE_CHOICES = [
        ('Stock In', 'Stock In'),
        ('Stock Out', 'Stock Out'),
    ]
    
    STOCK_OUT_REASON_CHOICES = [
        ('Issued', 'Issued to employee'),
        ('Damaged', 'Damaged/Defective'),
        ('Lost', 'Lost'),
        ('Other', 'Other'),
    ]
    
    transaction_id = models.CharField(max_length=20, unique=True)
    transaction_type = models.CharField(max_length=20, choices=TRANSACTION_TYPE_CHOICES)
    device_type = models.CharField(max_length=20)
    model = models.CharField(max_length=100)
    quantity = models.PositiveIntegerField()
    supplier = models.CharField(max_length=200, blank=True, null=True)
    reason = models.CharField(max_length=20, choices=STOCK_OUT_REASON_CHOICES, blank=True, null=True)
    notes = models.TextField(blank=True)
    
    # Relationships
    processed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='stock_transactions'
    )
    devices = models.ManyToManyField(Device, blank=True)
    related_request = models.ForeignKey(
        'requests.Request',
        on_delete=models.SET_NULL,
        null=True,
        blank=True
    )
    
    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'stock_transactions'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.transaction_id} - {self.transaction_type}"

    def save(self, *args, **kwargs):
        if not self.transaction_id:
            prefix = 'STI' if self.transaction_type == 'Stock In' else 'STO'
            self.transaction_id = f"{prefix}-{self._generate_unique_id()}"
        super().save(*args, **kwargs)

    def _generate_unique_id(self):
        import time
        return str(int(time.time() * 1000))[-8:]