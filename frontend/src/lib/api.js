import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API_URL = `${BACKEND_URL}/api`;

const api = axios.create({
    baseURL: API_URL,
    headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.href = '/login';
        }
        return Promise.reject(error);
    }
);

// Auth
export const authAPI = {
    register: (data) => api.post('/auth/register', data),
    login: (data) => api.post('/auth/login', data),
    getMe: () => api.get('/auth/me'),
};

// KYC
export const kycAPI = {
    submit: (data) => api.post('/kyc/submit', data),
    getStatus: () => api.get('/kyc/status'),
};

// Plans
export const plansAPI = {
    getAll: (activeOnly = true) => api.get('/plans', { params: { active_only: activeOnly } }),
    getById: (id) => api.get(`/plans/${id}`),
    create: (data) => api.post('/admin/plans', data),
    update: (id, data) => api.put(`/admin/plans/${id}`, data),
    delete: (id) => api.delete(`/admin/plans/${id}`),
};

// Investments
export const investmentsAPI = {
    create: (data) => api.post('/investments', data),
    getAll: () => api.get('/investments'),
    getById: (id) => api.get(`/investments/${id}`),
};

// Deposits
export const depositsAPI = {
    getPaymentDetails: () => api.get('/deposits/payment-details'),
    create: (data) => api.post('/deposits', data),
    getAll: () => api.get('/deposits'),
};

// Withdrawals
export const withdrawalsAPI = {
    create: (data) => api.post('/withdrawals', data),
    getAll: () => api.get('/withdrawals'),
};

// Transactions
export const transactionsAPI = {
    getAll: (limit = 50) => api.get('/transactions', { params: { limit } }),
};

// Referrals
export const referralsAPI = {
    getInfo: () => api.get('/referrals'),
};

// Products (Gold Shop)
export const productsAPI = {
    getAll: (params) => api.get('/products', { params }),
    getById: (id) => api.get(`/products/${id}`),
    create: (data) => api.post('/admin/products', data),
};

// Admin
export const adminAPI = {
    getStats: () => api.get('/admin/stats'),
    getUsers: (skip = 0, limit = 50) => api.get('/admin/users', { params: { skip, limit } }),
    getUserById: (id) => api.get(`/admin/users/${id}`),
    toggleUserStatus: (id) => api.put(`/admin/users/${id}/toggle-status`),
    addUserBalance: (id, amount, currency) => api.put(`/admin/users/${id}/add-balance`, null, { params: { amount, currency } }),
    getKYC: (status) => api.get('/admin/kyc', { params: { status } }),
    reviewKYC: (id, status, notes) => api.put(`/admin/kyc/${id}`, null, { params: { status, notes } }),
    getDeposits: (status) => api.get('/admin/deposits', { params: { status } }),
    processDeposit: (id, status, notes) => api.put(`/admin/deposits/${id}`, null, { params: { status, notes } }),
    getWithdrawals: (status) => api.get('/admin/withdrawals', { params: { status } }),
    processWithdrawal: (id, status, notes) => api.put(`/admin/withdrawals/${id}`, null, { params: { status, notes } }),
    seed: () => api.post('/seed'),
};

export default api;
