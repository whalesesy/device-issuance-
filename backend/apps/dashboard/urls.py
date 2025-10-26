from django.urls import path
from . import views

urlpatterns = [
    path('stats/', views.dashboard_stats, name='dashboard-stats'),
    path('charts/', views.request_charts, name='dashboard-charts'),
    path('user/', views.user_dashboard, name='user-dashboard'),
]