from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import permissions
from phc.models import PHC, Doctor, Patient, Attendance
from pharmacy.models import Stock, Medicine
from django.db.models import Count, Q, F
from datetime import datetime, timedelta

class DashboardSummaryView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        total_phcs = PHC.objects.count()
        total_doctors = Doctor.objects.count()
        total_patients = Patient.objects.count()
        
        # Low stock count
        low_stock_count = Stock.objects.filter(quantity__lt=F('min_level')).count()
        
        # Attendance today
        today = datetime.now().date()
        present_today = Attendance.objects.filter(date=today, status='PRESENT').count()
        
        # Basic Alerts
        alerts = []
        
        # 1. Low stock alert
        low_stocks = Stock.objects.filter(quantity__lt=F('min_level'))
        for stock in low_stocks:
            alerts.append({
                "type": "LOW_STOCK",
                "message": f"Low stock of {stock.medicine.name} at {stock.phc.name} ({stock.quantity} left)",
                "severity": "WARNING"
            })
            
        # 2. Doctor absence alert (simple check for more than 3 days)
        # In a real system, this would be more complex
        three_days_ago = today - timedelta(days=3)
        doctors = Doctor.objects.all()
        for doctor in doctors:
            absences = Attendance.objects.filter(doctor=doctor, date__gte=three_days_ago, status='ABSENT').count()
            if absences >= 3:
                alerts.append({
                    "type": "DOCTOR_ABSENT",
                    "message": f"Dr. {doctor.user.get_full_name()} has been absent for 3 or more days.",
                    "severity": "CRITICAL"
                })

        return Response({
            "stats": {
                "total_phcs": total_phcs,
                "total_doctors": total_doctors,
                "total_patients": total_patients,
                "present_today": present_today,
                "low_stock_count": low_stock_count
            },
            "alerts": alerts
        })
