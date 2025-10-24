// API Base URL - Change this in production
const API_URL = window.location.hostname === 'localhost' 
    ? 'http://localhost:5000/api' 
    : '/api';

// API Helper Functions
const api = {
    // Get auth token from localStorage
    getToken: () => localStorage.getItem('token'),
    
    // Get auth headers
    getHeaders: () => ({
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${api.getToken()}`
    }),

    // Generic request handler
    request: async (endpoint, options = {}) => {
        try {
            const response = await fetch(`${API_URL}${endpoint}`, {
                ...options,
                headers: {
                    ...api.getHeaders(),
                    ...options.headers
                }
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Request failed');
            }

            return data;
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    },

    // Admin
    admin: {
        getPending: () => api.request('/admin/pending'),
        approve: (role, id) => api.request('/admin/approve', {
            method: 'POST',
            body: JSON.stringify({ role, id })
        })
    },

    // Authentication
    auth: {
        login: (email, password) => 
            api.request('/auth/login', {
                method: 'POST',
                body: JSON.stringify({ email, password })
            }),
        
        register: (name, email, password, role) =>
            api.request('/auth/register', {
                method: 'POST',
                body: JSON.stringify({ name, email, password, role })
            })
    },

    // Subjects
    subjects: {
        getAll: () => api.request('/subjects'),
        
        getById: (id) => api.request(`/subjects/${id}`),
        
        create: (name, description) =>
            api.request('/subjects', {
                method: 'POST',
                body: JSON.stringify({ name, description })
            }),
        
        update: (id, name, description) =>
            api.request(`/subjects/${id}`, {
                method: 'PUT',
                body: JSON.stringify({ name, description })
            }),
        
        delete: (id) =>
            api.request(`/subjects/${id}`, {
                method: 'DELETE'
            })
    },

    // Feedback
    feedback: {
        submit: (subject_id, rating, suggestion) =>
            api.request('/feedback', {
                method: 'POST',
                body: JSON.stringify({ subject_id, rating, suggestion })
            }),
        
        getAll: (filters = {}) => {
            const params = new URLSearchParams(filters);
            return api.request(`/feedback?${params}`);
        },
        
        getSummary: () => api.request('/feedback/summary'),
        
        getByStudent: (studentId) =>
            api.request(`/feedback/student/${studentId}`),
        
        update: (id, subject_id, rating, suggestion) =>
            api.request(`/feedback/${id}`, {
                method: 'PUT',
                body: JSON.stringify({ subject_id, rating, suggestion })
            }),
        
        delete: (id) =>
            api.request(`/feedback/${id}`, {
                method: 'DELETE'
            }),
        
        getStats: () => api.request('/feedback/stats/overview')
    }
};

// Utility functions
const utils = {
    // Show alert message
    showAlert: (elementId, message, type = 'error') => {
        const alertEl = document.getElementById(elementId);
        if (!alertEl) return;
        
        alertEl.textContent = message;
        alertEl.className = `alert alert-${type}`;
        alertEl.style.display = 'block';
        
        setTimeout(() => {
            alertEl.style.display = 'none';
        }, 5000);
    },

    // Format date
    formatDate: (dateString) => {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    },

    // Format rating stars
    formatStars: (rating) => {
        return '★'.repeat(rating) + '☆'.repeat(5 - rating);
    },

    // Check authentication
    isAuthenticated: () => {
        return !!localStorage.getItem('token');
    },

    // Get current user
    getCurrentUser: () => {
        const userStr = localStorage.getItem('user');
        return userStr ? JSON.parse(userStr) : null;
    },

    // Logout
    logout: () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/index.html';
    }
};

// Global logout function
function logout() {
    utils.logout();
}
