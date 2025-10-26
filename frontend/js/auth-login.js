// Login page authentication
class LoginAuth {
    constructor() {
        this.init();
    }

    init() {
        this.bindEvents();
        this.checkExistingAuth();
    }

    bindEvents() {
        document.getElementById('btn-login').addEventListener('click', () => this.handleLogin());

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
                this.handleSuccessfulLogin();
            }
        } catch (error) {
            alert('Login failed. Please check your credentials.');
        }
    }

    async fetchUserProfile() {
        try {
            // For demo purposes, we'll create a mock user profile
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

            saveSession('current_user', JSON.stringify(mockUser));
            this.handleSuccessfulLogin();

        } catch (error) {
            console.error('Failed to fetch user profile:', error);
        }
    }

    handleSuccessfulLogin() {
        // Redirect to main app
        window.location.href = 'index.html';
    }

    showForgotPasswordForm() {
        document.getElementById('login-form').style.display = 'none';
        document.getElementById('forgot-password-form').style.display = 'block';
    }

    showLoginForm() {
        document.getElementById('login-form').style.display = 'block';
        document.getElementById('forgot-password-form').style.display = 'none';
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
            // Already authenticated, redirect to main app
            window.location.href = 'index.html';
        }
    }
}

// Initialize login auth
const loginAuth = new LoginAuth();
