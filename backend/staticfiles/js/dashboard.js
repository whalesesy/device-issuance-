// Dashboard and charts management
class DashboardManager {
    constructor() {
        this.charts = {};
    }

    renderDashboard() {
        this.updateStats();
        this.renderCharts();
    }

    updateStats() {
        const requests = window.app.getState().requests;
        const inventory = window.app.getState().inventory;

        const totalRequests = requests.length;
        const pendingRequests = requests.filter(r => r.status === 'pending').length;
        const approvedRequests = requests.filter(r => r.status === 'approved').length;
        const issuedRequests = requests.filter(r => r.status === 'issued').length;
        const availableDevices = inventory.filter(d => d.status === 'Available').length;

        document.getElementById('total-requests-badge').textContent = `${totalRequests} requests`;
        document.getElementById('total-devices-badge').textContent = `${inventory.length} devices`;
        document.getElementById('stat-pending').textContent = pendingRequests;
        document.getElementById('stat-approved').textContent = approvedRequests;
        document.getElementById('stat-issued').textContent = issuedRequests;
        document.getElementById('stat-available').textContent = availableDevices;
    }

    renderCharts() {
        this.renderStatusChart();
        this.renderTimeChart();
    }

    renderStatusChart() {
        const ctx = document.getElementById('chart-status').getContext('2d');
        const requests = window.app.getState().requests;

        // Destroy existing chart if it exists
        if (this.charts.status) {
            this.charts.status.destroy();
        }

        const statusCounts = {
            pending: requests.filter(r => r.status === 'pending').length,
            approved: requests.filter(r => r.status === 'approved').length,
            issued: requests.filter(r => r.status === 'issued').length,
            rejected: requests.filter(r => r.status === 'rejected').length
        };

        this.charts.status = new Chart(ctx, {
            type: 'pie',
            data: {
                labels: ['Pending', 'Approved', 'Issued', 'Rejected'],
                datasets: [{
                    data: [
                        statusCounts.pending,
                        statusCounts.approved,
                        statusCounts.issued,
                        statusCounts.rejected
                    ],
                    backgroundColor: [
                        '#f6c23e',
                        '#00b894',
                        '#4e73df',
                        '#ff6b6b'
                    ],
                    borderWidth: 2,
                    borderColor: '#fff'
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            padding: 20,
                            usePointStyle: true
                        }
                    }
                }
            }
        });
    }

    renderTimeChart() {
        const ctx = document.getElementById('chart-time').getContext('2d');
        const requests = window.app.getState().requests;

        // Destroy existing chart if it exists
        if (this.charts.time) {
            this.charts.time.destroy();
        }

        // Generate last 7 days
        const dates = [];
        const counts = [];
        
        for (let i = 6; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            const dateString = date.toISOString().split('T')[0];
            
            dates.push(date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
            
            const dayCount = requests.filter(request => {
                const requestDate = new Date(request.created_at).toISOString().split('T')[0];
                return requestDate === dateString;
            }).length;
            
            counts.push(dayCount);
        }

        this.charts.time = new Chart(ctx, {
            type: 'line',
            data: {
                labels: dates,
                datasets: [{
                    label: 'Requests',
                    data: counts,
                    borderColor: '#36b9cc',
                    backgroundColor: 'rgba(54,185,204,0.08)',
                    fill: true,
                    tension: 0.3,
                    pointBackgroundColor: '#36b9cc',
                    pointBorderColor: '#fff',
                    pointBorderWidth: 2,
                    pointRadius: 4
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        display: false
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            precision: 0
                        }
                    }
                }
            }
        });
    }

    // Export functionality
    exportFullReport() {
        const requests = window.app.getState().requests;
        const inventory = window.app.getState().inventory;

        const summary = [
            ['ICT Ticketing System - Full Report'],
            ['Generated on', new Date().toLocaleString()],
            [],
            ['SUMMARY'],
            ['Total Requests', requests.length],
            ['Pending Requests', requests.filter(r => r.status === 'pending').length],
            ['Approved Requests', requests.filter(r => r.status === 'approved').length],
            ['Issued Requests', requests.filter(r => r.status === 'issued').length],
            ['Rejected Requests', requests.filter(r => r.status === 'rejected').length],
            ['Total Devices', inventory.length],
            ['Available Devices', inventory.filter(d => d.status === 'Available').length],
            [],
            ['REQUESTS'],
            ['ID', 'Device', 'Quantity'],
            ...requests.map(request => [request.id, request.device_name || request.device, request.quantity])
        ];

        // Convert to CSV
        const csvContent = summary.map(row => row.map(cell => `"${cell}"`).join(',')).join('\n');

        // Create and download the file
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', 'full_report.csv');
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        showMessage('Full report exported as CSV', 'success');
    }
}
