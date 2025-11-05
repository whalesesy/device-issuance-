from django.contrib.auth.models import AbstractUser
from django.db import models
from django.utils import timezone
import random
import string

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

    # Email verification fields
    email_verified = models.BooleanField(default=False)
    verification_code = models.CharField(max_length=6, blank=True, null=True)
    verification_expires = models.DateTimeField(null=True, blank=True)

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

    def generate_verification_code(self):
        """Generate a 6-digit verification code"""
        self.verification_code = ''.join(random.choices(string.digits, k=6))
        self.verification_expires = timezone.now() + timezone.timedelta(hours=24)
        self.save()

    def verify_email(self, code):
        """Verify email with the provided code"""
        if (self.verification_code == code and
            self.verification_expires and
            timezone.now() <= self.verification_expires):
            self.email_verified = True
            self.is_active = True
            self.verification_code = None
            self.verification_expires = None
            self.save()
            return True
        return False

    @property
    def is_approver(self):
        return self.role in ['approver', 'admin']

    @property
    def is_admin(self):
        return self.role == 'admin'
