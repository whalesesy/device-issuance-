// Add this to your existing app initialization
import './auth-extended.js';
// Main application controller
class App {
    constructor() {
        this.currentPage = 'dashboard';
        this.state = {
            requests: [],
            inventory: [],
            notifications: []
        };
        this.init();
    }

    init() {
        this.bindNavigation();
        this.bindThemeToggle();
        this.bindGlobalSearch();
        this.loadInitialData();
    }

    bindNavigation() {
        // Main navigation
        document.querySelectorAll('.nav-item:not(.dropdown)').forEach(item => {
            item.addEventListener('click', (e) => {
                const page = e.target.id.replace('nav-', '');
                this.navigate(page);
            });
        });

        // Dropdown navigation
        document.querySelectorAll('.dropdown-content a').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const page = e.target.getAttribute('data-page');
                this.navigate(page);
            });
        });

        // Modal events
        document.getElementById('btn-cancel-add-device').addEventListener('click', () => this.closeModal('modal-add-device'));
        document.getElementById('btn-cancel-reject').addEventListener('click', () => this.closeModal('modal-reject'));
    }

    navigate(page) {
        // Hide all pages
        document.querySelectorAll('main section').forEach(section => {
            section.classList.remove('page-active');
        });

        // Remove active class from all nav items
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.remove('active');
        });

        // Show target page and set active nav
        const targetPage = document.getElementById(`page-${page}`);
        if (targetPage) {
            targetPage.classList.add('page-active');
            document.getElementById(`nav-${page}`).classList.add('active');
            this.currentPage = page;

            // Load page-specific data
            this.loadPageData(page);
        }
    }

    loadPageData(page) {
        switch(page) {
            case 'dashboard':
                window.dashboardManager.renderDashboard();
                break;
            case 'myrequests':
                window.requestsManager.renderMyRequests();
                break;
            case 'approvals':
                window.requestsManager.renderApprovals();
                break;
            case 'inventory':
                window.inventoryManager.renderInventoryTable();
                break;
        }
    }

    bindThemeToggle() {
        document.getElementById('toggle-theme').addEventListener('click', toggleTheme);
        document.getElementById('toggle-theme-sidebar').addEventListener('click', toggleTheme);
    }

    bindGlobalSearch() {
        const searchInput = document.getElementById('global-search');
        searchInput.addEventListener('input', (e) => {
            this.handleGlobalSearch(e.target.value);
        });
    }

    handleGlobalSearch(query) {
        if (!query.trim()) return;

        query = query.toLowerCase();
        
        // Simple search logic - you can enhance this
        if (['laptop', 'phone', 'projector', 'device'].some(term => query.includes(term))) {
            this.navigate('inventory');
        } else if (['pending', 'approve', 'approved', 'reject', 'request'].some(term => query.includes(term))) {
            this.navigate('approvals');
        } else {
            this.navigate('myrequests');
        }
    }

    loadInitialData() {
        // Load demo data for initial state
        this.state.requests = load('requests', []);
        this.state.inventory = load('inventory', []);
        this.state.notifications = load('notifications', []);
    }

    getState() {
        return this.state;
    }

    updateState(newState) {
        this.state = { ...this.state, ...newState };
    }

    showModal(modalId) {
        document.getElementById(modalId).style.display = 'flex';
    }

    closeModal(modalId) {
        document.getElementById(modalId).style.display = 'none';
    }

    // Notification system
    sendNotification(userId, message) {
        const notification = {
            id: 'N-' + Date.now(),
            message,
            userId,
            timestamp: new Date().toISOString(),
            read: false
        };
        
        this.state.notifications.push(notification);
        saveSession('notifications', this.state.notifications);
        this.updateNotificationCount();
    }

    updateNotificationCount() {
        const count = this.state.notifications.filter(n => !n.read).length;
        const countEl = document.getElementById('notif-count');
        
        if (count > 0) {
            countEl.style.display = 'block';
            countEl.textContent = count;
        } else {
            countEl.style.display = 'none';
        }
    }
}

// Initialize app
const app = new App();
window.app = app;