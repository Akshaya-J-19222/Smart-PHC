from rest_framework import serializers
from .models import PHC, Doctor, Attendance, Patient, MedicalRecord

class PHCSerializer(serializers.ModelSerializer):
    class Meta:
        model = PHC
        fields = '__all__'

class DoctorSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source='user.username', read_only=True)
    full_name = serializers.CharField(source='user.get_full_name', read_only=True)

    class Meta:
        model = Doctor
        fields = ('id', 'user', 'username', 'full_name', 'specialization', 'qualification', 'contact_number')

class AttendanceSerializer(serializers.ModelSerializer):
    doctor_name = serializers.CharField(source='doctor.user.get_full_name', read_only=True)

    class Meta:
        model = Attendance
        fields = ('id', 'doctor', 'doctor_name', 'date', 'status', 'marked_at')

class PatientSerializer(serializers.ModelSerializer):
    class Meta:
        model = Patient
        fields = '__all__'

class MedicalRecordSerializer(serializers.ModelSerializer):
    patient_name = serializers.CharField(source='patient.name', read_only=True)
    doctor_name = serializers.CharField(source='doctor.user.get_full_name', read_only=True)

    class Meta:
        model = MedicalRecord
        fields = ('id', 'patient', 'patient_name', 'doctor', 'doctor_name', 'diagnosis', 'prescription', 'date')
