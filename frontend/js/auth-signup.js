// Signup page authentication
class SignupAuth {
    constructor() {
        this.init();
    }

    init() {
        this.bindEvents();
    }

    bindEvents() {
        document.getElementById('btn-signup').addEventListener('click', () => this.handleSignup());
        document.getElementById('btn-verify').addEventListener('click', () => this.handleVerification());
        document.getElementById('btn-resend-code').addEventListener('click', () => this.resendVerificationCode());
        document.getElementById('btn-back-to-signup').addEventListener('click', () => this.showSignupForm());

        // Password strength checker
        document.getElementById('signup-password').addEventListener('input', (e) => this.checkPasswordStrength(e.target.value));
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
                // Store user data for verification
                this.pendingUser = response.data;
                this.pendingUserId = response.user_id;
                alert('Registration successful! Please check your email for verification code.');
                this.showVerificationForm();
            }
        } catch (error) {
            alert(`Registration failed: ${error.message}`);
        }
    }

    showVerificationForm() {
        // Hide signup form and show verification form
        document.getElementById('signup-form').classList.add('hidden');
        document.getElementById('verification-form').classList.remove('hidden');
    }

    showSignupForm() {
        document.getElementById('verification-form').classList.add('hidden');
        document.getElementById('signup-form').classList.remove('hidden');
    }

    async handleVerification() {
        const verificationCode = document.getElementById('verification-code').value.trim();

        if (!verificationCode) {
            alert('Please enter the verification code.');
            return;
        }

        try {
            const response = await apiCall('/users/verify-email/', {
                method: 'POST',
                body: {
                    user_id: this.pendingUserId,
                    verification_code: verificationCode
                }
            });

            if (response.success) {
                alert('Email verified successfully! You can now log in.');
                window.location.href = 'login.html';
            } else {
                alert(response.message || 'Verification failed.');
            }
        } catch (error) {
            alert('Verification failed. Please try again.');
        }
    }

    async resendVerificationCode() {
        if (!this.pendingUser) {
            alert('No pending verification found.');
            return;
        }

        try {
            const response = await apiCall('/users/resend-verification/', {
                method: 'POST',
                body: { email: this.pendingUser.email }
            });

            if (response.success) {
                alert('Verification code sent successfully.');
            } else {
                alert(response.message || 'Failed to resend code.');
            }
        } catch (error) {
            alert('Failed to resend verification code.');
        }
    }
}

// Initialize signup auth
const signupAuth = new SignupAuth();
