from django.urls import path
from . import views
from apps.users.permissions import CanApproveRequest, IsApproverOrAdmin

urlpatterns = [
    path('create/', views.RequestCreateView.as_view(), name='request-create'),
    path('my-requests/', views.MyRequestsListView.as_view(), name='my-requests'),
    path('pending-approvals/', views.PendingApprovalsListView.as_view(), name='pending-approvals'),
    path('<int:pk>/approve/', views.approve_request, name='approve-request'),
    path('<int:pk>/reject/', views.reject_request, name='reject-request'),
    path('<int:pk>/cancel/', views.cancel_request, name='cancel-request'),
]