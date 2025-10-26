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
                alert('Registration successful! Please login with your credentials.');
                // Redirect to login page
                window.location.href = 'login.html';
            }
        } catch (error) {
            alert('Registration failed. Please try again.');
        }
    }
}

// Initialize signup auth
const signupAuth = new SignupAuth();
