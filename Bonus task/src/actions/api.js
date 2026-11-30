import axios from 'axios';

export const api = axios.create({ baseURL: '/api', timeout: 10000 });

api.interceptors.request.use(config => {
  const token = localStorage.getItem('bonus-chat-token');
  if (token) config.headers.Authorization = 'Bearer ' + token;
  return config;
});
