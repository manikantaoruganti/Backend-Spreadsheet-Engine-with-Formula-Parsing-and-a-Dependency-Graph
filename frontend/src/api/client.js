import axios from 'axios';

const api = axios.create({
  baseURL: '',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Response interceptor to normalize error responses
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (error.response && error.response.data) {
      const errorData = error.response.data.detail || error.response.data;
      return Promise.reject(errorData);
    }
    return Promise.reject({
      error: 'NETWORK_ERROR',
      message: error.message || 'Failed to connect to RuleFlow backend server.'
    });
  }
);

export default api;
