import api from './api';

// POST /api/auth/register
export const register = (data) => api.post('/auth/register', data);

// POST /api/auth/login
export const login = (data) => api.post('/auth/login', data);

// GET /api/auth/me
export const getMe = () => api.get('/auth/me');

// POST /api/auth/logout
export const logout = () => api.post('/auth/logout');
