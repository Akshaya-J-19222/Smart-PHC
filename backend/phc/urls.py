from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import PHCViewSet, DoctorViewSet, AttendanceViewSet, PatientViewSet, MedicalRecordViewSet

router = DefaultRouter()
router.register(r'centers', PHCViewSet)
router.register(r'doctors', DoctorViewSet)
router.register(r'attendance', AttendanceViewSet)
router.register(r'patients', PatientViewSet)
router.register(r'records', MedicalRecordViewSet)

urlpatterns = [
    path('', include(router.urls)),
]
