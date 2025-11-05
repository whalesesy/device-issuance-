// Utility functions and constants
const API_BASE_URL = 'http://localhost:8000/api'; // Default to localhost for development

// Storage utilities
function load(key, fallback) { 
    try { 
        const raw = sessionStorage.getItem(key) || localStorage.getItem(key); 
        return raw ? JSON.parse(raw) : fallback; 
    } catch (e) { 
        return fallback; 
    } 
}

function saveSession(key, value) { 
    sessionStorage.setItem(key, JSON.stringify(value)); 
}

function saveLocal(key, value) { 
    localStorage.setItem(key, JSON.stringify(value)); 
}

// API utilities
async function apiCall(endpoint, options = {}) {
    const token = load('auth_token', null);
    const config = {
        headers: {
            'Content-Type': 'application/json',
            ...(token && { 'Authorization': `Bearer ${token}` }),
            ...options.headers,
        },
        ...options,
    };

    if (config.body && typeof config.body === 'object') {
        config.body = JSON.stringify(config.body);
    }

    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, config);

        const data = await response.json();

        if (!response.ok) {
            // Throw specific error message from backend
            const errorMessage = data.detail || data.message || data.non_field_errors || Object.values(data).flat().join(', ') || `HTTP error! status: ${response.status}`;
            throw new Error(errorMessage);
        }

        return data;
    } catch (error) {
        console.error('API call failed:', error);
        throw error;
    }
}

// UI utilities
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function statusBadge(status) {
    const badges = {
        pending: `<span class="status-badge status-pending">${status}</span>`,
        approved: `<span class="status-badge status-approved">${status}</span>`,
        issued: `<span class="status-badge status-issued">${status}</span>`,
        rejected: `<span class="status-badge status-rejected">${status}</span>`,
    };
    return badges[status] || `<span class="badge">${status}</span>`;
}

function showMessage(message, type = 'success') {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message message-${type}`;
    messageDiv.textContent = message;
    
    document.body.prepend(messageDiv);
    
    setTimeout(() => {
        messageDiv.remove();
    }, 5000);
}

// Theme utilities
function toggleTheme() {
    const root = document.documentElement;
    const current = root.getAttribute('data-theme') || 'light';
    const newTheme = current === 'light' ? 'dark' : 'light';
    root.setAttribute('data-theme', newTheme);
    saveLocal('theme', newTheme);
}

// Format date utilities
function formatDate(dateString) {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
}

// Initialize theme
const savedTheme = load('theme', 'light');
document.documentElement.setAttribute('data-theme', savedTheme);

// Make apiCall globally available for other scripts
window.apiCall = apiCall;

// Export for use in other files
window.utils = {
    API_BASE_URL,
    load,
    saveSession,
    saveLocal,
    apiCall,
    escapeHtml,
    statusBadge,
    showMessage,
    toggleTheme,
    formatDate
};
