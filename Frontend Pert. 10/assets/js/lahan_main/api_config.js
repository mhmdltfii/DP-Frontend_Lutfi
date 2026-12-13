export const API_BASE = 'http://127.0.0.1:5000/api/v1/advanced/lahan';

export const getAuthToken = () =>
  localStorage.getItem('agromanage_token') ||
  localStorage.getItem('token') ||
  localStorage.getItem('access_token') ||
  sessionStorage.getItem('agromanage_token') ||
  sessionStorage.getItem('token') ||
  sessionStorage.getItem('access_token');

export const clearSessionAndRedirect = () => {
  localStorage.removeItem('agromanage_token');
  localStorage.removeItem('token');
  localStorage.removeItem('access_token');
  localStorage.removeItem('agromanage_role');
  localStorage.removeItem('agromanage_user');
  sessionStorage.clear();

  if (!window.location.pathname.toLowerCase().endsWith('login.html')) {
    window.location.href = 'login.html';
  }
};

export const authFetch = async (url, options = {}) => {
  const token = getAuthToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(url, {
    ...options,
    headers
  });

  if (response.status === 401) {
    if (!window.location.pathname.toLowerCase().endsWith('datalahan.html')) {
      clearSessionAndRedirect();
    }
    throw new Error('401');
  }

  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(result.message || result.error || `HTTP Error ${response.status}`);
  }

  return result;
};