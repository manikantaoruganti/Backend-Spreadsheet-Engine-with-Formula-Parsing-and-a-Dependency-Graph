import api from './client';

export const PoliciesAPI = {
  list: () => api.get('/api/policies'),
  get: (id) => api.get(`/api/policies/${id}`),
  create: (data) => api.post('/api/policies', data),
  getGraph: (id) => api.get(`/api/policies/${id}/graph`),
  simulate: (id, data) => api.post(`/api/policies/${id}/simulate`, data),
};

export const RulesAPI = {
  create: (policyId, data) => api.post(`/api/policies/${policyId}/rules`, data),
  update: (ruleId, data) => api.put(`/api/rules/${ruleId}`, data),
  delete: (ruleId) => api.delete(`/api/rules/${ruleId}`),
};

export const EvaluationsAPI = {
  evaluate: (policyId, data) => api.post(`/api/policies/${policyId}/evaluate`, data),
};

export const DecisionsAPI = {
  get: (id) => api.get(`/api/decisions/${id}`),
  getExplanation: (id) => api.get(`/api/decisions/${id}/explanation`),
};

export const AuditAPI = {
  getHistory: (policyId) => api.get('/api/audit', { params: { policyId } }),
};

export const SystemAPI = {
  health: () => api.get('/health'),
};
