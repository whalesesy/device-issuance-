// Protected app authentication - redirects to login if not authenticated
class ProtectedAuth {
    constructor() {
        this.currentUser = null;
        this.init();
    }

    init() {
        this.checkAuthentication();
        this.bindEvents();
    }

    bindEvents() {
        document.getElementById('logout-btn').addEventListener('click', () => this.handleLogout());
    }

    checkAuthentication() {
        const token = load('auth_token', null);
        const user = load('current_user', null);

        if (!token || !user) {
            // Not authenticated, redirect to login
            window.location.href = 'login.html';
            return;
        }

        // Authenticated, set up the user
        this.currentUser = JSON.parse(user);
        this.handleSuccessfulLogin();
    }

    handleSuccessfulLogin() {
        document.getElementById('user-welcome').textContent =
            `Signed in as ${this.currentUser.username}`;
        document.getElementById('sidebar-name').textContent =
            `${this.currentUser.first_name} ${this.currentUser.last_name}`;
        document.getElementById('sidebar-role').textContent =
            this.currentUser.role.charAt(0).toUpperCase() + this.currentUser.role.slice(1);

        // Update avatar
        const avatar = document.getElementById('avatar');
        avatar.textContent = (this.currentUser.first_name[0] + this.currentUser.last_name[0]).toUpperCase();

        // Show/hide navigation based on role
        this.updateNavigation();

        // Navigate to dashboard
        window.app.navigate('dashboard');
    }

    updateNavigation() {
        const isAdmin = this.currentUser.role === 'admin';
        const isApprover = this.currentUser.role === 'approver' || isAdmin;

        document.getElementById('nav-approvals').style.display = isApprover ? '' : 'none';
        document.getElementById('nav-inventory-dropdown').style.display = isAdmin ? 'block' : 'none';
        document.getElementById('nav-reports').style.display = isAdmin ? '' : 'none';
    }

    handleLogout() {
        sessionStorage.clear();
        localStorage.removeItem('auth_token');
        localStorage.removeItem('refresh_token');
        this.currentUser = null;

        // Redirect to login page
        window.location.href = 'login.html';
    }

    getCurrentUser() {
        return this.currentUser;
    }

    isAuthenticated() {
        return this.currentUser !== null;
    }

    isAdmin() {
        return this.currentUser && this.currentUser.role === 'admin';
    }

    isApprover() {
        return this.currentUser && (this.currentUser.role === 'approver' || this.currentUser.role === 'admin');
    }
}

// Initialize protected auth
const protectedAuth = new ProtectedAuth();
window.authManager = protectedAuth;
