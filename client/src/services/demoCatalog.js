import { fetchApi } from '../lib/apiClient.js';

export const LOCAL_DEMO_MODE = import.meta.env?.VITE_LOCAL_DEMO_MODE === 'true';
export const isDemoMovieId = (id) => /^local-demo-[a-z]+(?:-[a-z]+)*$/.test(id);

export const fetchDemoMovies = async ({ signal } = {}) => {
  const response = await fetchApi('/api/show/all', { signal, cache: 'no-store' });
  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload?.success || !Array.isArray(payload.shows)) {
    throw new Error(payload?.message || 'Unable to load the demo catalog.');
  }
  return payload.shows.filter((movie) => isDemoMovieId(movie._id));
};
