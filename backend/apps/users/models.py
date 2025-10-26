from django.contrib.auth.models import AbstractUser
from django.db import models

class User(AbstractUser):
    ROLE_CHOICES = [
        ('user', 'User'),
        ('approver', 'Approver'),
        ('admin', 'Admin'),
    ]
    
    user_id = models.CharField(max_length=20, unique=True, blank=True)
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='user')
    department = models.CharField(max_length=100, default='General')
    phone_number = models.CharField(max_length=15, blank=True, null=True)
    is_active = models.BooleanField(default=True)
    last_login = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'users'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.username} ({self.role})"

    def save(self, *args, **kwargs):
        if not self.user_id:
            self.user_id = f"USR-{self._generate_unique_id()}"
        super().save(*args, **kwargs)

    def _generate_unique_id(self):
        import time
        return str(int(time.time() * 1000))[-8:]

    @property
    def is_approver(self):
        return self.role in ['approver', 'admin']

    @property
    def is_admin(self):
        return self.role == 'admin'
