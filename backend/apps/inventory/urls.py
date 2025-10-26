from django.urls import path
from . import views

urlpatterns = [
    path('devices/', views.DeviceListView.as_view(), name='device-list'),
    path('devices/create/', views.DeviceCreateView.as_view(), name='device-create'),
    path('devices/<int:pk>/', views.DeviceDetailView.as_view(), name='device-detail'),
    path('devices/<int:pk>/status/', views.update_device_status, name='device-status'),
    path('devices/available/', views.AvailableDevicesListView.as_view(), name='available-devices'),
    path('stock/in/', views.stock_in, name='stock-in'),
    path('stock/out/', views.stock_out, name='stock-out'),
    path('transactions/', views.StockTransactionListView.as_view(), name='stock-transactions'),
]
