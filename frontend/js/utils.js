// Utility functions and constants
const API_BASE_URL = process.env.NODE_ENV === 'production'
    ? 'https://your-backend-url.herokuapp.com/api'  // Replace with your actual backend URL
    : 'http://localhost:8000/api';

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
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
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
const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: process.env.SMTP_PORT,
    secure: false, // true for 465, false for other ports
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
    },
});

const sendEmail = async ({ to, subject, html }) => {
    try {
        const info = await transporter.sendMail({
            from: `"ICT Ticketing System" <${process.env.SMTP_FROM}>`,
            to,
            subject,
            html,
        });

        console.log('Email sent:', info.messageId);
        return true;
    } catch (error) {
        console.error('Email sending error:', error);
        return false;
    }
};

module.exports = { sendEmail };