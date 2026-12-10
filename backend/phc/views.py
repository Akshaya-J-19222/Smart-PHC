from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import PHC, Doctor, Attendance, Patient, MedicalRecord
from .serializers import (
    PHCSerializer, DoctorSerializer, AttendanceSerializer, 
    PatientSerializer, MedicalRecordSerializer
)

class PHCViewSet(viewsets.ModelViewSet):
    queryset = PHC.objects.all()
    serializer_class = PHCSerializer
    permission_classes = [permissions.IsAuthenticated]

class DoctorViewSet(viewsets.ModelViewSet):
    queryset = Doctor.objects.all()
    serializer_class = DoctorSerializer
    permission_classes = [permissions.IsAuthenticated]

    @action(detail=False, methods=['get'])
    def my_profile(self, request):
        try:
            doctor = request.user.doctor_profile
            serializer = self.get_serializer(doctor)
            return Response(serializer.data)
        except Doctor.DoesNotExist:
            return Response({"error": "Doctor profile not found"}, status=status.HTTP_404_NOT_FOUND)

class AttendanceViewSet(viewsets.ModelViewSet):
    queryset = Attendance.objects.all()
    serializer_class = AttendanceSerializer
    permission_classes = [permissions.IsAuthenticated]

    def perform_create(self, serializer):
        # Automatically set doctor if user is a doctor
        try:
            doctor = self.request.user.doctor_profile
            serializer.save(doctor=doctor)
        except Doctor.DoesNotExist:
            serializer.save()

class PatientViewSet(viewsets.ModelViewSet):
    queryset = Patient.objects.all()
    serializer_class = PatientSerializer
    permission_classes = [permissions.IsAuthenticated]

class MedicalRecordViewSet(viewsets.ModelViewSet):
    queryset = MedicalRecord.objects.all()
    serializer_class = MedicalRecordSerializer
    permission_classes = [permissions.IsAuthenticated]

    def perform_create(self, serializer):
        try:
            doctor = self.request.user.doctor_profile
            serializer.save(doctor=doctor)
        except Doctor.DoesNotExist:
            serializer.save()
