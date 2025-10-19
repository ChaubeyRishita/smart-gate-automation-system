import axios from 'axios';

// Create axios instance with base URL
console.log('Creating Axios instance with base URL:', import.meta.env.VITE_BACKEND_URL);
const api = axios.create({
  baseURL: import.meta.env.VITE_BACKEND_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add request interceptor to include idToken if available
api.interceptors.request.use(async (config) => {
  console.log('API Request:', config.method?.toUpperCase(), config.url);
  // Note: idToken will be added manually in each API call for now
  return config;
});

// Add response interceptor for logging
api.interceptors.response.use(
  (response) => {
    console.log('API Response:', response.status, response.config.url);
    return response;
  },
  (error) => {
    console.error('API Error:', error.response?.status, error.response?.data || error.message);
    return Promise.reject(error);
  }
);

// Visitor API helpers
export const createVisitor = async (data, idToken) => {
  console.log('Creating visitor:', data);
  const response = await api.post('/api/visitors/createVisitor', data, {
    headers: { Authorization: `Bearer ${idToken}` },
  });
  return response.data;
};

export const approveVisitor = async (visitorId, approvedBy, idToken) => {
  console.log('Approving visitor:', visitorId);
  const response = await api.post('/api/visitors/approveVisitor', { visitorId, approvedBy }, {
    headers: { Authorization: `Bearer ${idToken}` },
  });
  return response.data;
};

export const denyVisitor = async (visitorId, deniedBy, idToken) => {
  console.log('Denying visitor:', visitorId);
  const response = await api.post('/api/visitors/denyVisitor', { visitorId, deniedBy }, {
    headers: { Authorization: `Bearer ${idToken}` },
  });
  return response.data;
};

export const checkinVisitor = async (visitorId, guardId, idToken) => {
  console.log('Checking in visitor:', visitorId);
  const response = await api.post('/api/visitors/checkinVisitor', { visitorId, guardId }, {
    headers: { Authorization: `Bearer ${idToken}` },
  });
  return response.data;
};

export const checkoutVisitor = async (visitorId, guardId, idToken) => {
  console.log('Checking out visitor:', visitorId);
  const response = await api.post('/api/visitors/checkoutVisitor', { visitorId, guardId }, {
    headers: { Authorization: `Bearer ${idToken}` },
  });
  return response.data;
};

export const fetchVisitors = async (idToken) => {
  console.log('Fetching all visitors');
  const response = await api.get('/api/visitors/visitors', {
    headers: { Authorization: `Bearer ${idToken}` },
  });
  return response.data;
};

export const fetchVisitor = async (visitorId, idToken) => {
  console.log('Fetching visitor:', visitorId);
  const response = await api.get(`/api/visitors/visitor/${visitorId}`, {
    headers: { Authorization: `Bearer ${idToken}` },
  });
  return response.data;
};

// Chat API
export const apiChat = async (message, idToken) => {
  console.log('Sending chat message:', message);
  const response = await api.post('/api/chat', { message, idToken });
  return response.data;
};

// Notify API
export const apiNotify = async (data, idToken) => {
  console.log('Sending notification:', data);
  const response = await api.post('/notify', data, {
    headers: { Authorization: `Bearer ${idToken}` },
  });
  return response.data;
};

export default api;
