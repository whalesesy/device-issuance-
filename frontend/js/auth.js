// Authentication manager
class AuthManager {
    constructor() {
        this.currentUser = null;
        this.init();
    }

    init() {
        this.bindEvents();
        this.checkExistingAuth();
    }

    bindEvents() {
        document.getElementById('btn-login').addEventListener('click', () => this.handleLogin());
        document.getElementById('logout-btn').addEventListener('click', () => this.handleLogout());

        // Signup events
        document.getElementById('btn-show-signup').addEventListener('click', () => this.showSignupForm());
        document.getElementById('btn-show-login').addEventListener('click', () => this.showLoginForm());
        document.getElementById('btn-signup').addEventListener('click', () => this.handleSignup());

        // Password strength checker
        document.getElementById('signup-password').addEventListener('input', (e) => this.checkPasswordStrength(e.target.value));

        // Forgot password events
        document.getElementById('btn-forgot-password').addEventListener('click', () => this.showForgotPasswordForm());
        document.getElementById('btn-back-to-login').addEventListener('click', () => this.showLoginForm());
        document.getElementById('btn-reset-password').addEventListener('click', () => this.handlePasswordReset());

        // Enter key login
        document.getElementById('login-password').addEventListener('keydown', (e) => {
            if (e.key === 'Enter') this.handleLogin();
        });
    }

    async handleLogin() {
        const username = document.getElementById('login-username').value.trim();
        const password = document.getElementById('login-password').value;
        const role = document.getElementById('login-role').value;

        if (!username || !password) {
            alert('Please fill username and password.');
            return;
        }

        try {
            const response = await apiCall('/users/login/', {
                method: 'POST',
                body: { username, password, role: role || undefined }
            });

            if (response.success) {
                saveSession('auth_token', response.data.token || 'dummy-token');
                saveSession('current_user', JSON.stringify(response.data));
                this.currentUser = response.data;
                this.handleSuccessfulLogin();
            }
        } catch (error) {
            alert('Login failed. Please check your credentials.');
        }
    }

    async fetchUserProfile() {
        try {
            // For demo purposes, we'll create a mock user profile
            // In a real app, you'd call an API endpoint like /users/profile/
            const username = document.getElementById('login-username').value.trim();
            const mockUser = {
                id: 1,
                username: username,
                email: `${username}@company.co.ke`,
                first_name: username === 'admin' ? 'ICT' : 'John',
                last_name: username === 'admin' ? 'Admin' : 'Doe',
                role: username === 'admin' ? 'admin' : 
                      username === 'approver' ? 'approver' : 'user'
            };
            
            this.currentUser = mockUser;
            saveSession('current_user', mockUser);
            this.handleSuccessfulLogin();
            
        } catch (error) {
            console.error('Failed to fetch user profile:', error);
        }
    }

    handleSuccessfulLogin() {
        document.getElementById('page-login').style.display = 'none';
        document.getElementById('main-ui').style.display = 'block';
        document.getElementById('logout-btn').style.display = 'block';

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

        document.getElementById('main-ui').style.display = 'none';
        document.getElementById('page-login').style.display = 'block';
        document.getElementById('logout-btn').style.display = 'none';
        document.getElementById('user-welcome').textContent = 'Not signed in';

        // Clear form fields
        document.getElementById('login-username').value = '';
        document.getElementById('login-password').value = '';

        // Reset navigation
        document.getElementById('nav-approvals').style.display = 'none';
        document.getElementById('nav-inventory-dropdown').style.display = 'none';
        document.getElementById('nav-reports').style.display = 'none';
    }

    showSignupForm() {
        document.getElementById('login-form').style.display = 'none';
        document.getElementById('signup-form').style.display = 'block';
        document.getElementById('forgot-password-form').style.display = 'none';
    }

    showLoginForm() {
        document.getElementById('login-form').style.display = 'block';
        document.getElementById('signup-form').style.display = 'none';
        document.getElementById('forgot-password-form').style.display = 'none';
    }

    showForgotPasswordForm() {
        document.getElementById('login-form').style.display = 'none';
        document.getElementById('signup-form').style.display = 'none';
        document.getElementById('forgot-password-form').style.display = 'block';
    }

    checkPasswordStrength(password) {
        const strengthIndicator = document.getElementById('password-strength');
        let strength = 0;
        let feedback = [];

        if (password.length >= 8) strength++;
        else feedback.push('At least 8 characters');

        if (/[a-z]/.test(password)) strength++;
        else feedback.push('Lowercase letter');

        if (/[A-Z]/.test(password)) strength++;
        else feedback.push('Uppercase letter');

        if (/[0-9]/.test(password)) strength++;
        else feedback.push('Number');

        if (/[^A-Za-z0-9]/.test(password)) strength++;
        else feedback.push('Special character');

        let color = 'red';
        let text = 'Weak';

        if (strength >= 4) {
            color = 'green';
            text = 'Strong';
        } else if (strength >= 3) {
            color = 'orange';
            text = 'Medium';
        }

        strengthIndicator.innerHTML = `<span style="color: ${color}">${text}</span>`;
        if (feedback.length > 0 && strength < 4) {
            strengthIndicator.innerHTML += `<br><small>Missing: ${feedback.join(', ')}</small>`;
        }
    }

    async handleSignup() {
        const data = {
            first_name: document.getElementById('signup-firstname').value.trim(),
            last_name: document.getElementById('signup-lastname').value.trim(),
            email: document.getElementById('signup-email').value.trim(),
            username: document.getElementById('signup-username').value.trim(),
            password: document.getElementById('signup-password').value,
            password_confirm: document.getElementById('signup-password-confirm').value,
            department: document.getElementById('signup-department').value.trim(),
            phone_number: document.getElementById('signup-phone').value.trim(),
            role: document.getElementById('signup-role').value,
        };

        // Validate role is selected
        if (!data.role) {
            alert('Please select a role.');
            return;
        }

        if (!data.first_name || !data.last_name || !data.email || !data.username || !data.password) {
            alert('Please fill all required fields.');
            return;
        }

        if (data.password !== data.password_confirm) {
            alert('Passwords do not match.');
            return;
        }

        try {
            const response = await apiCall('/users/register/', {
                method: 'POST',
                body: data
            });

            if (response.success) {
                alert('Registration successful! Please login with your credentials.');
                this.showLoginForm();
                // Clear form
                Object.keys(data).forEach(key => {
                    const element = document.getElementById(`signup-${key.replace('_', '')}`);
                    if (element) element.value = '';
                });
                document.getElementById('password-strength').innerHTML = '';
            }
        } catch (error) {
            alert('Registration failed. Please try again.');
        }
    }

    async handlePasswordReset() {
        const email = document.getElementById('forgot-email').value.trim();

        if (!email) {
            alert('Please enter your email address.');
            return;
        }

        try {
            const response = await apiCall('/users/password-reset/', {
                method: 'POST',
                body: { email }
            });

            if (response.success) {
                alert('If an account with that email exists, a password reset link has been sent.');
                this.showLoginForm();
                document.getElementById('forgot-email').value = '';
            }
        } catch (error) {
            alert('Failed to send reset email. Please try again.');
        }
    }

    checkExistingAuth() {
        const token = load('auth_token', null);
        const user = load('current_user', null);

        if (token && user) {
            this.currentUser = user;
            this.handleSuccessfulLogin();
        }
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

// Initialize auth manager
const authManager = new AuthManager();
window.authManager = authManager;