import React from 'react';
import { Film } from 'lucide-react';
import CatalogState from '../components/CatalogState';
import MovieGrid from '../components/MovieGrid';
import useCatalogFeed from '../hooks/useCatalogFeed';
import { fetchDemoMovies } from '../services/demoCatalog.js';

const DemoCatalog = () => {
  const { movies, status, error, retry } = useCatalogFeed(fetchDemoMovies);

  return (
    <section className="mx-auto min-h-[80vh] w-full max-w-6xl px-5 pb-16 pt-28 sm:px-8 sm:pt-36">
      <p className="mb-3 text-sm font-semibold text-primary">Local demo</p>
      <h1 className="mb-8 text-4xl font-bold sm:text-5xl">Now Showing</h1>
      {status === 'ready' && movies.length > 0 ? (
        <MovieGrid movies={movies} columns="grid-cols-2 md:grid-cols-3" />
      ) : (
        <CatalogState
          status={status}
          error={error}
          onRetry={retry}
          emptyIcon={Film}
          emptyTitle="No demo showtimes available"
          emptyDescription="Run npm run seed:demo on the server to add upcoming showtimes."
        />
      )}
    </section>
  );
};

export default DemoCatalog;
