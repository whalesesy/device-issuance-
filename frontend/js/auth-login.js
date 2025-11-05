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

        // Email verification events
        document.getElementById('btn-login-verify').addEventListener('click', () => this.handleLoginVerification());
        document.getElementById('btn-login-resend-code').addEventListener('click', () => this.resendLoginVerificationCode());
        document.getElementById('btn-login-back-to-login').addEventListener('click', () => this.hideVerificationForm());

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
            } else if (response.requires_verification) {
                // Redirect to verification page or show verification form
                alert('Please verify your email address before logging in.');
                this.showVerificationForm(response.user_id);
            } else {
                alert(response.message || 'Login failed. Please check your credentials.');
            }
        } catch (error) {
            alert('Login failed. Please check your credentials.');
        }
    }

    showVerificationForm(userId) {
        // Hide login form and show verification form
        document.getElementById('login-form').classList.add('hidden');
        document.getElementById('login-verification-form').classList.remove('hidden');
        this.pendingUserId = userId;
    }

    hideVerificationForm() {
        document.getElementById('login-verification-form').classList.add('hidden');
        document.getElementById('login-form').classList.remove('hidden');
    }

    async handleLoginVerification() {
        const code = document.getElementById('login-verification-code').value.trim();

        if (!code) {
            alert('Please enter the verification code.');
            return;
        }

        try {
            const response = await apiCall('/users/verify-email/', {
                method: 'POST',
                body: {
                    user_id: this.pendingUserId,
                    verification_code: code
                }
            });

            if (response.success) {
                alert('Email verified successfully! You can now log in.');
                this.hideVerificationForm();
                // Clear the form
                document.getElementById('login-verification-code').value = '';
            } else {
                alert(response.message || 'Verification failed.');
            }
        } catch (error) {
            alert('Verification failed. Please try again.');
        }
    }

    async resendLoginVerificationCode() {
        if (!this.pendingUserId) {
            alert('No pending verification found.');
            return;
        }

        try {
            // We need to get the user's email first
            const response = await apiCall(`/users/${this.pendingUserId}/`, {
                method: 'GET'
            });

            if (response.email) {
                const resendResponse = await apiCall('/users/resend-verification/', {
                    method: 'POST',
                    body: { email: response.email }
                });

                if (resendResponse.success) {
                    alert('Verification code sent successfully.');
                } else {
                    alert(resendResponse.message || 'Failed to resend code.');
                }
            }
        } catch (error) {
            alert('Failed to resend verification code.');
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
        document.getElementById('login-form').classList.add('hidden');
        document.getElementById('forgot-password-form').classList.remove('hidden');
    }

    showLoginForm() {
        document.getElementById('login-form').classList.remove('hidden');
        document.getElementById('forgot-password-form').classList.add('hidden');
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
