from django.db import models
from django.conf import settings

class PHC(models.Model):
    name = models.CharField(max_length=255)
    location = models.CharField(max_length=255)
    district = models.CharField(max_length=100)
    contact_info = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name

class Doctor(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='doctor_profile')
    specialization = models.CharField(max_length=100)
    qualification = models.CharField(max_length=100)
    contact_number = models.CharField(max_length=15)

    def __str__(self):
        return f"Dr. {self.user.get_full_name() or self.user.username}"

class Attendance(models.Model):
    doctor = models.ForeignKey(Doctor, on_delete=models.CASCADE, related_name='attendances')
    date = models.DateField()
    status = models.CharField(max_length=10, choices=(('PRESENT', 'Present'), ('ABSENT', 'Absent')), default='PRESENT')
    marked_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('doctor', 'date')

    def __str__(self):
        return f"{self.doctor} - {self.date} - {self.status}"

class Patient(models.Model):
    phc = models.ForeignKey(PHC, on_delete=models.CASCADE, related_name='patients')
    name = models.CharField(max_length=255)
    age = models.IntegerField()
    gender = models.CharField(max_length=10, choices=(('MALE', 'Male'), ('FEMALE', 'Female'), ('OTHER', 'Other')))
    contact = models.CharField(max_length=15, blank=True, null=True)
    address = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name

class MedicalRecord(models.Model):
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name='medical_records')
    doctor = models.ForeignKey(Doctor, on_delete=models.SET_NULL, null=True, related_name='consultations')
    diagnosis = models.TextField()
    prescription = models.TextField()
    date = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Record for {self.patient} on {self.date.date()}"
