from django.urls import path
from . import views

app_name = 'reports'

urlpatterns = [
    path('users/', views.UserReportView.as_view(), name='user-report'),
    path('requests/', views.RequestReportView.as_view(), name='request-report'),
    path('inventory/', views.InventoryReportView.as_view(), name='inventory-report'),
    path('stock-transactions/', views.StockTransactionReportView.as_view(), name='stock-transaction-report'),
    path('notifications/', views.NotificationReportView.as_view(), name='notification-report'),
    path('summary/', views.summary_report, name='summary-report'),
]
