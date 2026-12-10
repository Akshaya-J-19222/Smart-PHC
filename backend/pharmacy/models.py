from django.db import models
from phc.models import PHC

class Medicine(models.Model):
    name = models.CharField(max_length=255)
    manufacturer = models.CharField(max_length=255)
    description = models.TextField(blank=True, null=True)
    unit = models.CharField(max_length=50, help_text='tablet, bottle, etc.')
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name

class Stock(models.Model):
    phc = models.ForeignKey(PHC, on_delete=models.CASCADE, related_name='inventory')
    medicine = models.ForeignKey(Medicine, on_delete=models.CASCADE, related_name='stocks')
    quantity = models.IntegerField(default=0)
    min_level = models.IntegerField(default=10, help_text="Minimum level for low stock alert")
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ('phc', 'medicine')

    def __str__(self):
        return f"{self.medicine} at {self.phc}: {self.quantity}"
