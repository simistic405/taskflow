import api from './api';

// POST /api/tasks
export const createTask = (data) => api.post('/tasks', data);

// POST /api/tasks/ai-parse
export const createTaskFromPrompt = (prompt) => api.post('/tasks/ai-parse', { prompt });

// GET /api/tasks  — supports search, status, priority, category, page, limit
export const getTasks = (params = {}) => api.get('/tasks', { params });

// GET /api/tasks/stats
export const getTaskStats = () => api.get('/tasks/stats');

// GET /api/tasks/alarms
export const getPendingAlarms = () => api.get('/tasks/alarms');

// PATCH /api/tasks/:id
export const updateTask = (id, data) => api.patch(`/tasks/${id}`, data);

// DELETE /api/tasks/:id
export const deleteTask = (id) => api.delete(`/tasks/${id}`);
