// Requests management
class RequestsManager {
    constructor() {
        this.pendingRejectId = null;
        this.availableDevices = [];
        this.bindEvents();
        this.loadAvailableDevices();
    }

    bindEvents() {
        // Request form
        document.getElementById('btn-submit-request').addEventListener('click', () => this.submitRequest());
        document.getElementById('btn-reset-request').addEventListener('click', () => this.clearRequestForm());
        
        // Approvals
        document.getElementById('btn-confirm-reject').addEventListener('click', () => this.confirmReject());
        
        // Search
        document.getElementById('search-myrequests').addEventListener('input', () => this.renderMyRequests());
        document.getElementById('search-approvals').addEventListener('input', () => this.renderApprovals());
    }

    async submitRequest() {
        const device = document.getElementById('req-device-type').value;
        const quantity = parseInt(document.getElementById('req-quantity').value) || 1;
        const duration = document.getElementById('req-duration').value;
        const purpose = document.getElementById('req-purpose').value.trim();
        const neededBy = document.getElementById('req-needed-by').value;

        if (!device || !purpose) {
            alert('Please select a device and provide purpose.');
            return;
        }

        const user = authManager.getCurrentUser();
        if (!user) {
            alert('Please login first.');
            return;
        }

        try {
            const newRequest = {
                device_type: device,
                quantity: quantity,
                purpose: purpose,
                duration: duration,
                needed_by: neededBy || null,
                status: 'pending',
                requester: user.id
            };

            // For demo - save to localStorage
            const requests = window.app.getState().requests;
            const requestId = 'REQ-' + Date.now();
            
            const request = {
                id: requestId,
                ...newRequest,
                requester_name: `${user.first_name} ${user.last_name}`,
                created_at: new Date().toISOString(),
                reject_reason: ''
            };

            requests.push(request);
            saveSession('requests', requests);
            
            // Send notification to approvers
            if (authManager.isApprover()) {
                this.sendNotificationToApprovers(`New request ${requestId} from ${user.first_name} ${user.last_name}`);
            }

            showMessage(`Request submitted: ${requestId}`, 'success');
            this.clearRequestForm();
            window.app.navigate('myrequests');
            
        } catch (error) {
            console.error('Failed to submit request:', error);
            showMessage('Failed to submit request', 'error');
        }
    }

    clearRequestForm() {
        document.getElementById('req-device-type').value = '';
        document.getElementById('req-quantity').value = 1;
        document.getElementById('req-duration').value = '1 day';
        document.getElementById('req-purpose').value = '';
        document.getElementById('req-needed-by').value = '';
    }

    renderMyRequests() {
        const tbody = document.querySelector('#table-myrequests tbody');
        const searchQuery = document.getElementById('search-myrequests').value.toLowerCase();
        const user = authManager.getCurrentUser();
        
        if (!user) return;

        const requests = window.app.getState().requests.filter(r => 
            r.requester === user.id
        );

        const filteredRequests = requests.filter(r => 
            JSON.stringify(r).toLowerCase().includes(searchQuery)
        );

        tbody.innerHTML = '';

        filteredRequests.sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
            .forEach(request => {
                const tr = document.createElement('tr');
                tr.className = 'table-row';
                tr.innerHTML = `
                    <td>${request.id}</td>
                    <td>${request.device_type}</td>
                    <td>${request.quantity}</td>
                    <td>${escapeHtml(request.purpose)}
                        ${request.reject_reason ? 
                            `<div class="error-message">Rejection: ${escapeHtml(request.reject_reason)}</div>` : ''}
                    </td>
                    <td>${request.needed_by ? formatDate(request.needed_by) : '-'}</td>
                    <td>${formatDate(request.created_at)}</td>
                    <td>${statusBadge(request.status)}</td>
                    <td class="action">
                        ${request.status === 'pending' ? 
                            `<button class="btn btn-secondary btn-small" onclick="requestsManager.cancelRequest('${request.id}')">Cancel</button>` : ''}
                    </td>
                `;
                tbody.appendChild(tr);
            });
    }

    renderApprovals() {
        const tbody = document.querySelector('#table-approvals tbody');
        const searchQuery = document.getElementById('search-approvals').value.toLowerCase();
        
        if (!authManager.isApprover()) return;

        const requests = window.app.getState().requests.filter(r => 
            r.status === 'pending' && r.requester !== authManager.getCurrentUser().id
        );

        const filteredRequests = requests.filter(r => 
            JSON.stringify(r).toLowerCase().includes(searchQuery)
        );

        tbody.innerHTML = '';

        filteredRequests.sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
            .forEach(request => {
                const tr = document.createElement('tr');
                tr.className = 'table-row';
                tr.innerHTML = `
                    <td>${request.id}</td>
                    <td>${request.requester_name}</td>
                    <td>${request.device_type}</td>
                    <td>${request.quantity}</td>
                    <td>${escapeHtml(request.purpose)}</td>
                    <td>${request.needed_by ? formatDate(request.needed_by) : '-'}</td>
                    <td>${formatDate(request.created_at)}</td>
                    <td>${statusBadge(request.status)}</td>
                    <td class="action">
                        <div class="action-buttons">
                            <button class="btn btn-primary btn-small" onclick="requestsManager.approveRequest('${request.id}')">Approve</button>
                            <button class="btn btn-danger btn-small" onclick="requestsManager.openRejectModal('${request.id}')">Reject</button>
                        </div>
                    </td>
                `;
                tbody.appendChild(tr);
            });
    }

    cancelRequest(requestId) {
        if (!confirm('Are you sure you want to cancel this request?')) return;

        const requests = window.app.getState().requests;
        const requestIndex = requests.findIndex(r => r.id === requestId);
        
        if (requestIndex !== -1) {
            requests[requestIndex].status = 'cancelled';
            saveSession('requests', requests);
            this.renderMyRequests();
            showMessage('Request cancelled', 'success');
        }
    }

    approveRequest(requestId) {
        const requests = window.app.getState().requests;
        const requestIndex = requests.findIndex(r => r.id === requestId);
        
        if (requestIndex !== -1) {
            requests[requestIndex].status = 'approved';
            saveSession('requests', requests);
            this.renderApprovals();
            showMessage('Request approved', 'success');
        }
    }

    openRejectModal(requestId) {
        this.pendingRejectId = requestId;
        document.getElementById('reject-reason').value = '';
        window.app.showModal('modal-reject');
    }

    confirmReject() {
        const reason = document.getElementById('reject-reason').value.trim();
        
        if (!reason) {
            alert('Please provide a rejection reason.');
            return;
        }

        const requests = window.app.getState().requests;
        const requestIndex = requests.findIndex(r => r.id === this.pendingRejectId);
        
        if (requestIndex !== -1) {
            requests[requestIndex].status = 'rejected';
            requests[requestIndex].reject_reason = reason;
            saveSession('requests', requests);
            
            window.app.closeModal('modal-reject');
            this.renderApprovals();
            showMessage('Request rejected', 'success');
        }

        this.pendingRejectId = null;
    }

    async loadAvailableDevices() {
        try {
            const response = await apiCall('/inventory/devices/available/');
            if (response && Array.isArray(response)) {
                this.availableDevices = response;
                this.populateDeviceDropdown();
            }
        } catch (error) {
            console.error('Failed to load available devices:', error);
            // Fallback to static options
            this.availableDevices = [
                { device_type: 'Laptop', model: 'Generic Laptop' },
                { device_type: 'Phone', model: 'Generic Phone' },
                { device_type: 'Projector', model: 'Generic Projector' },
                { device_type: 'Other', model: 'Other Device' }
            ];
            this.populateDeviceDropdown();
        }
    }

    populateDeviceDropdown() {
        const select = document.getElementById('req-device-type');
        select.innerHTML = '<option value="">Select device</option>';

        // Group devices by type
        const devicesByType = {};
        this.availableDevices.forEach(device => {
            if (!devicesByType[device.device_type]) {
                devicesByType[device.device_type] = [];
            }
            devicesByType[device.device_type].push(device);
        });

        // Add options
        Object.keys(devicesByType).sort().forEach(deviceType => {
            const optgroup = document.createElement('optgroup');
            optgroup.label = deviceType;

            devicesByType[deviceType].forEach(device => {
                const option = document.createElement('option');
                option.value = device.device_type;
                option.textContent = `${device.device_type} - ${device.model}`;
                optgroup.appendChild(option);
            });

            select.appendChild(optgroup);
        });
    }

    sendNotificationToApprovers(message) {
        // This would typically send to all approvers/admin users
        const notification = {
            id: 'N-' + Date.now(),
            message: message,
            timestamp: new Date().toISOString(),
            read: false
        };

        const notifications = window.app.getState().notifications;
        notifications.push(notification);
        saveSession('notifications', notifications);
        window.app.updateNotificationCount();
    }
}

// Initialize requests manager
const requestsManager = new RequestsManager();
window.requestsManager = requestsManager;