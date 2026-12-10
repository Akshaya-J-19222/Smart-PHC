from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import MedicineViewSet, StockViewSet

router = DefaultRouter()
router.register(r'medicines', MedicineViewSet)
router.register(r'stock', StockViewSet)

urlpatterns = [
    path('', include(router.urls)),
]
