from django.db import models
from django.contrib.auth.models import AbstractUser

class User(AbstractUser):
    ROLE_CHOICES = (
        ('ADMIN', 'Admin'),
        ('DOCTOR', 'Doctor'),
        ('STAFF', 'Staff'),
    )
    role = models.CharField(max_length=10, choices=ROLE_CHOICES, default='STAFF')
    phc = models.ForeignKey('phc.PHC', on_delete=models.SET_NULL, null=True, blank=True, related_name='users')

    def __str__(self):
        return f"{self.username} ({self.role})"
