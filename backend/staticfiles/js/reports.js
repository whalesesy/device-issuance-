// Reports manager
class ReportsManager {
    constructor() {
        this.currentReport = null;
        this.init();
    }

    init() {
        this.bindEvents();
    }

    bindEvents() {
        // Report navigation
        document.getElementById('nav-reports')?.addEventListener('click', () => this.showReportsPage());

        // Report type selection
        document.getElementById('report-type')?.addEventListener('change', (e) => this.loadReport(e.target.value));

        // Date filters
        document.getElementById('apply-filters')?.addEventListener('click', () => this.applyFilters());

        // Export buttons
        document.getElementById('export-csv')?.addEventListener('click', () => this.exportReport('csv'));
        document.getElementById('export-pdf')?.addEventListener('click', () => this.exportReport('pdf'));
    }

    showReportsPage() {
        this.showPage('reports');
        this.loadSummaryReport();
    }

    showPage(pageId) {
        // Hide all pages
        document.querySelectorAll('.page').forEach(page => page.style.display = 'none');

        // Show selected page
        const page = document.getElementById(`page-${pageId}`);
        if (page) {
            page.style.display = 'block';
        }

        // Update navigation
        document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
        const navItem = document.getElementById(`nav-${pageId}`);
        if (navItem) {
            navItem.classList.add('active');
        }
    }

    async loadSummaryReport() {
        try {
            const response = await apiCall('/reports/summary/');
            this.displaySummaryReport(response);
        } catch (error) {
            console.error('Failed to load summary report:', error);
            alert('Failed to load summary report');
        }
    }

    displaySummaryReport(data) {
        const container = document.getElementById('summary-stats');
        if (!container) return;

        container.innerHTML = `
            <div class="stats-grid">
                <div class="stat-card">
                    <h4>Total Users</h4>
                    <div class="stat-value">${data.total_users}</div>
                </div>
                <div class="stat-card">
                    <h4>Total Requests</h4>
                    <div class="stat-value">${data.total_requests}</div>
                </div>
                <div class="stat-card">
                    <h4>Total Devices</h4>
                    <div class="stat-value">${data.total_devices}</div>
                </div>
                <div class="stat-card">
                    <h4>Total Notifications</h4>
                    <div class="stat-value">${data.total_notifications}</div>
                </div>
                <div class="stat-card">
                    <h4>Pending Requests</h4>
                    <div class="stat-value">${data.pending_requests}</div>
                </div>
                <div class="stat-card">
                    <h4>Approved Requests</h4>
                    <div class="stat-value">${data.approved_requests}</div>
                </div>
                <div class="stat-card">
                    <h4>Available Devices</h4>
                    <div class="stat-value">${data.available_devices}</div>
                </div>
                <div class="stat-card">
                    <h4>Unread Notifications</h4>
                    <div class="stat-value">${data.unread_notifications}</div>
                </div>
            </div>
        `;
    }

    async loadReport(reportType) {
        this.currentReport = reportType;
        const filters = this.getFilters();

        try {
            let endpoint = `/reports/${reportType}/`;
            const params = new URLSearchParams();

            if (filters.startDate) params.append('start_date', filters.startDate);
            if (filters.endDate) params.append('end_date', filters.endDate);
            if (filters.status) params.append('status', filters.status);
            if (filters.deviceType) params.append('device_type', filters.deviceType);
            if (filters.transactionType) params.append('transaction_type', filters.transactionType);
            if (filters.isRead !== null) params.append('is_read', filters.isRead);

            if (params.toString()) {
                endpoint += `?${params.toString()}`;
            }

            const response = await apiCall(endpoint);
            this.displayReport(reportType, response);
        } catch (error) {
            console.error(`Failed to load ${reportType} report:`, error);
            alert(`Failed to load ${reportType} report`);
        }
    }

    getFilters() {
        return {
            startDate: document.getElementById('start-date')?.value,
            endDate: document.getElementById('end-date')?.value,
            status: document.getElementById('status-filter')?.value,
            deviceType: document.getElementById('device-type-filter')?.value,
            transactionType: document.getElementById('transaction-type-filter')?.value,
            isRead: document.getElementById('read-filter')?.value === 'true' ? true :
                   document.getElementById('read-filter')?.value === 'false' ? false : null
        };
    }

    displayReport(reportType, data) {
        const container = document.getElementById('report-data');
        if (!container) return;

        if (!data || data.length === 0) {
            container.innerHTML = '<p>No data available for the selected filters.</p>';
            return;
        }

        let html = '<div class="table-responsive"><table class="data-table">';

        // Generate table headers based on report type
        html += this.generateTableHeaders(reportType);

        // Generate table rows
        data.forEach(item => {
            html += this.generateTableRow(reportType, item);
        });

        html += '</table></div>';
        container.innerHTML = html;
    }

    generateTableHeaders(reportType) {
        const headers = {
            users: ['User ID', 'Username', 'Full Name', 'Role', 'Department', 'Total Requests', 'Approved', 'Rejected', 'Pending', 'Issued', 'Last Login', 'Created'],
            requests: ['Request ID', 'Requester', 'Department', 'Device Type', 'Quantity', 'Purpose', 'Duration', 'Status', 'Approver', 'Created', 'Approved', 'Issued'],
            inventory: ['Device ID', 'Type', 'Model', 'Status', 'Current Holder', 'Issued At', 'Purchase Date', 'Purchase Price', 'Created'],
            'stock-transactions': ['Transaction ID', 'Type', 'Device Type', 'Model', 'Quantity', 'Supplier', 'Reason', 'Processed By', 'Created'],
            notifications: ['Recipient', 'Message', 'Type', 'Priority', 'Read', 'Created', 'Read At']
        };

        const cols = headers[reportType] || [];
        return '<thead><tr>' + cols.map(col => `<th>${col}</th>`).join('') + '</tr></thead>';
    }

    generateTableRow(reportType, item) {
        let cells = [];

        switch (reportType) {
            case 'users':
                cells = [
                    item.user_id,
                    item.username,
                    item.full_name,
                    item.role,
                    item.department,
                    item.total_requests,
                    item.approved_requests,
                    item.rejected_requests,
                    item.pending_requests,
                    item.issued_requests,
                    item.last_login ? new Date(item.last_login).toLocaleDateString() : 'Never',
                    new Date(item.created_at).toLocaleDateString()
                ];
                break;
            case 'requests':
                cells = [
                    item.request_id,
                    item.requester_name,
                    item.requester_department,
                    item.device_type,
                    item.quantity,
                    item.purpose,
                    item.duration,
                    item.status,
                    item.approver_name || 'N/A',
                    new Date(item.created_at).toLocaleDateString(),
                    item.approved_at ? new Date(item.approved_at).toLocaleDateString() : 'N/A',
                    item.issued_at ? new Date(item.issued_at).toLocaleDateString() : 'N/A'
                ];
                break;
            case 'inventory':
                cells = [
                    item.device_id,
                    item.device_type,
                    item.model,
                    item.status,
                    item.current_holder || 'N/A',
                    item.issued_at ? new Date(item.issued_at).toLocaleDateString() : 'N/A',
                    item.purchase_date ? new Date(item.purchase_date).toLocaleDateString() : 'N/A',
                    item.purchase_price ? `$${item.purchase_price}` : 'N/A',
                    new Date(item.created_at).toLocaleDateString()
                ];
                break;
            case 'stock-transactions':
                cells = [
                    item.transaction_id,
                    item.transaction_type,
                    item.device_type,
                    item.model,
                    item.quantity,
                    item.supplier || 'N/A',
                    item.reason || 'N/A',
                    item.processed_by,
                    new Date(item.created_at).toLocaleDateString()
                ];
                break;
            case 'notifications':
                cells = [
                    item.recipient_name,
                    item.message,
                    item.notification_type,
                    item.priority,
                    item.is_read ? 'Yes' : 'No',
                    new Date(item.created_at).toLocaleDateString(),
                    item.read_at ? new Date(item.read_at).toLocaleDateString() : 'N/A'
                ];
                break;
        }

        return '<tr>' + cells.map(cell => `<td>${cell}</td>`).join('') + '</tr>';
    }

    applyFilters() {
        if (this.currentReport) {
            this.loadReport(this.currentReport);
        }
    }

    exportReport(format) {
        if (!this.currentReport) {
            alert('Please select a report type first');
            return;
        }

        // For now, just show an alert. In a real implementation, you'd call an export endpoint
        alert(`Exporting ${this.currentReport} report as ${format.toUpperCase()} is not yet implemented. Please use the browser's print function or copy the data manually.`);
    }
}

// Initialize reports manager
const reportsManager = new ReportsManager();
window.reportsManager = reportsManager;
