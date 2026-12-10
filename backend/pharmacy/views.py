from rest_framework import viewsets, permissions
from .models import Medicine, Stock
from .serializers import MedicineSerializer, StockSerializer

class MedicineViewSet(viewsets.ModelViewSet):
    queryset = Medicine.objects.all()
    serializer_class = MedicineSerializer
    permission_classes = [permissions.IsAuthenticated]

class StockViewSet(viewsets.ModelViewSet):
    queryset = Stock.objects.all()
    serializer_class = StockSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        queryset = Stock.objects.all()
        phc_id = self.request.query_params.get('phc_id')
        if phc_id:
            queryset = queryset.filter(phc_id=phc_id)
        
        low_stock = self.request.query_params.get('low_stock')
        if low_stock == 'true':
            queryset = [s for s in queryset if s.quantity < s.min_level]
        
        return queryset
