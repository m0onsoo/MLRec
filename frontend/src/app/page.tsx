'use client';

import { useEffect, useRef, useState } from 'react';
import { Compass, Search, X } from 'lucide-react';
import PosterImage from '@/components/PosterImage';
import RecommendationList from '@/components/RecommendationList';
import { getMovies, getRecommendations } from '@/lib/api';
import { Movie } from '@/lib/types';

const MAX_SELECTED_MOVIES = 10;

export default function Home() {
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Movie[]>([]);
  const [selectedMovies, setSelectedMovies] = useState<Movie[]>([]);
  const [recommendations, setRecommendations] = useState<Movie[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [hasRequested, setHasRequested] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const trimmedQuery = query.trim();
    if (!trimmedQuery) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    const timer = window.setTimeout(async () => {
      setIsSearching(true);
      try {
        const movies = await getMovies(trimmedQuery);
        setSearchResults(movies.filter((movie) => !selectedMovies.some((selected) => selected.id === movie.id)));
      } catch {
        setError('Movie search is unavailable. Check that the backend is running.');
      } finally {
        setIsSearching(false);
      }
    }, 250);

    return () => window.clearTimeout(timer);
  }, [query, selectedMovies]);

  useEffect(() => {
    const closeSearch = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) setSearchResults([]);
    };
    document.addEventListener('mousedown', closeSearch);
    return () => document.removeEventListener('mousedown', closeSearch);
  }, []);

  const addMovie = (movie: Movie) => {
    if (selectedMovies.length >= MAX_SELECTED_MOVIES) return;
    setSelectedMovies((current) => [...current, movie]);
    setQuery('');
    setSearchResults([]);
    setError(null);
  };

  const removeMovie = (id: string) => {
    setSelectedMovies((current) => current.filter((movie) => movie.id !== id));
    setRecommendations([]);
    setHasRequested(false);
  };

  const requestRecommendations = async () => {
    if (!selectedMovies.length) return;

    setIsLoading(true);
    setHasRequested(true);
    setError(null);
    try {
      const movies = await getRecommendations(selectedMovies.map((movie) => movie.id), 10);
      setRecommendations(movies);
    } catch {
      setRecommendations([]);
      setError('Recommendations are unavailable. Check that the backend is running.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="mlrec-app">
      <header className="mlrec-header">
        <div className="mlrec-brand"><Compass size={20} /> MLRec</div>
      </header>

      <div className="mlrec-shell">
        <section className="search-section">
          <h1>Search Movies</h1>
          <div className="movie-search" ref={searchRef}>
            <Search size={20} />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search a movie title"
              aria-label="Search movies"
            />
            <span>{selectedMovies.length}/{MAX_SELECTED_MOVIES}</span>
            {query && (
              <div className="movie-search-results">
                {isSearching && <p>Searching...</p>}
                {!isSearching && searchResults.length === 0 && <p>No matching movies found.</p>}
                {!isSearching && searchResults.map((movie) => (
                  <button key={movie.id} onClick={() => addMovie(movie)}>
                    <span>{movie.title}</span>
                    <span>{movie.genres.split('|').slice(0, 2).join(' · ')}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {selectedMovies.length > 0 && (
            <div className="selected-carousel" aria-label="Selected movies">
              {selectedMovies.map((movie) => (
                <article className="selected-movie" key={movie.id}>
                  <div className="selected-poster">
                    <PosterImage movie={movie} className="selected-poster-image" fallbackClassName="selected-poster-fallback" />
                    <button onClick={() => removeMovie(movie.id)} aria-label={`Remove ${movie.title}`}><X size={14} /></button>
                  </div>
                  <p>{movie.title}</p>
                </article>
              ))}
            </div>
          )}

          <button className="recommend-button" onClick={requestRecommendations} disabled={!selectedMovies.length || isLoading}>
            {isLoading ? 'Generating...' : 'Get Recommendations'}
          </button>
          {error && <p className="app-error" role="alert">{error}</p>}
        </section>

        {isLoading && <RecommendationList movies={[]} isLoading />}
        {!isLoading && hasRequested && recommendations.length > 0 && <RecommendationList movies={recommendations} isLoading={false} />}
        {!isLoading && hasRequested && recommendations.length === 0 && !error && <p className="empty-results">No recommendations found for this selection.</p>}
      </div>
    </main>
  );
}
