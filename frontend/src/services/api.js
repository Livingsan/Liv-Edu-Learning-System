import axios from 'axios';

const API = axios.create({
  baseURL: 'http://localhost:5000/api',
  timeout: 180000, // 3 minutes for AI responses
});

// ── User ──────────────────────────────────────────────────────────────────────
export const createProfile  = (data)    => API.post('/user/profile', data);
export const getProfile     = (id)      => API.get(`/user/profile/${id}`);
export const updateProfile  = (id, data)=> API.put(`/user/profile/${id}`, data);
export const listProfiles   = ()        => API.get('/user/profiles');

// ── AI Features ───────────────────────────────────────────────────────────────
export const generateWorkout        = (id)        => API.post(`/ai/workout/${id}`);
export const getWorkoutHistory      = (id)        => API.get(`/ai/workout/history/${id}`);

export const generateDiet           = (id)        => API.post(`/ai/diet/${id}`);
export const getDietHistory         = (id)        => API.get(`/ai/diet/history/${id}`);

export const sendChat               = (id, q)     => API.post(`/ai/chat/${id}`, { question: q });
export const getChatHistory         = (id)        => API.get(`/ai/chat/history/${id}`);

export const logProgress            = (id, data)  => API.post(`/ai/progress/${id}`, data);
export const analyzeProgress        = (id)        => API.post(`/ai/progress/analyze/${id}`);
export const getProgressHistory     = (id)        => API.get(`/ai/progress/history/${id}`);

export const getRecommendations     = (id)        => API.get(`/ai/recommendations/${id}`);
export const safetyCheck            = (msg)       => API.post('/ai/safety', { message: msg });
export const getDashboardStats      = (id)        => API.get(`/ai/stats/${id}`);
export const healthCheck            = ()          => API.get('/health');

export default API;
