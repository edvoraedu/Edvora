// API Configuration
// Priority:
//   1. VITE_API_BASE_URL (if set at build time)
//   2. Local dev (localhost / 127.0.0.1) -> http://localhost:4000
//   3. Production -> same domain the app is served from (e.g. https://edvora.lk)
const getApiBaseUrl = () => {
  const envUrl = import.meta.env.VITE_API_BASE_URL;
  if (envUrl && envUrl.trim()) {
    return envUrl.trim().replace(/\/+$/, '');
  }

  if (typeof window !== 'undefined') {
    const { hostname, origin } = window.location;

    // Local development: Vite dev server on :5173, backend on :4000
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
      return import.meta.env.PROD ? origin : 'http://localhost:4000';
    }

    // Production: frontend and backend share one domain
    return origin;
  }

  return 'http://localhost:4000';
};

const API_BASE_URL = getApiBaseUrl();

export const API_CONFIG = {
  BASE_URL: API_BASE_URL,
  API_URL: `${API_BASE_URL}/api`,
};

if (import.meta.env.DEV) {
  console.log('API Configuration:', API_CONFIG);
}

export default API_CONFIG;
