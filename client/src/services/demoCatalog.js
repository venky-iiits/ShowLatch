import { fetchApi } from '../lib/apiClient.js';

export const LOCAL_DEMO_MODE = import.meta.env?.VITE_LOCAL_DEMO_MODE === 'true';
export const isDemoMovieId = (id) => /^local-demo-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id);

export const fetchDemoMovies = async ({ signal, query = '' } = {}) => {
  const path = query ? '/api/show/all?q=' + encodeURIComponent(query) : '/api/show/all';
  const response = await fetchApi(path, { signal, cache: 'no-store' }, 60_000);
  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload?.success || !Array.isArray(payload.shows)) {
    throw new Error(payload?.message || 'Unable to load the demo catalog.');
  }
  return payload.shows.filter((movie) => isDemoMovieId(movie._id));
};
