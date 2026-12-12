const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? (import.meta.env.PROD ? 'https://aerodrive-api.vercel.app' : '');

export const apiUrl = (path) => `${apiBaseUrl}${path}`;
