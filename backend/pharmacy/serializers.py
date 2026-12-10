from rest_framework import serializers
from .models import Medicine, Stock

class MedicineSerializer(serializers.ModelSerializer):
    class Meta:
        model = Medicine
        fields = '__all__'

class StockSerializer(serializers.ModelSerializer):
    medicine_name = serializers.CharField(source='medicine.name', read_only=True)
    phc_name = serializers.CharField(source='phc.name', read_only=True)
    low_stock = serializers.SerializerMethodField()

    class Meta:
        model = Stock
        fields = ('id', 'phc', 'phc_name', 'medicine', 'medicine_name', 'quantity', 'min_level', 'low_stock', 'updated_at')

    def get_low_stock(self, obj):
        return obj.quantity < obj.min_level
