from rest_framework import permissions

class CanApproveRequest(permissions.BasePermission):
    """
    Custom permission to only allow approvers and admins to approve requests,
    but not their own requests.
    """
    
    def has_permission(self, request, view):
        # Only approvers and admins can access approval endpoints
        return request.user.role in ['approver', 'admin']
    
    def has_object_permission(self, request, view, obj):
        # Users cannot approve their own requests
        return obj.requester != request.user

class IsOwnerOrReadOnly(permissions.BasePermission):
    """
    Custom permission to only allow owners of an object to edit it.
    """
    
    def has_object_permission(self, request, view, obj):
        # Read permissions are allowed to any request,
        # so we'll always allow GET, HEAD or OPTIONS requests.
        if request.method in permissions.SAFE_METHODS:
            return True

        # Write permissions are only allowed to the owner of the request.
        return obj.requester == request.user

class IsAdminUser(permissions.BasePermission):
    """
    Custom permission to only allow admin users.
    """
    
    def has_permission(self, request, view):
        return request.user.role == 'admin'

class IsApproverOrAdmin(permissions.BasePermission):
    """
    Custom permission to only allow approvers and admins.
    """
    
    def has_permission(self, request, view):
        return request.user.role in ['approver', 'admin']