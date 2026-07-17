'use client';

import { useEffect, useState } from 'react';
import { Movie } from '@/lib/types';

interface PosterImageProps {
  movie: Movie;
  className?: string;
  fallbackClassName?: string;
}

export default function PosterImage({ movie, className, fallbackClassName }: PosterImageProps) {
  const [posterPath, setPosterPath] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    if (!movie.tmdbId) {
      return () => { active = false; };
    }

    fetch(`/api/tmdb/movie/${movie.tmdbId}`)
      .then((response) => response.ok ? response.json() : null)
      .then((data) => {
        if (active) setPosterPath(data?.poster_path ?? null);
      })
      .catch(() => {
        if (active) setPosterPath(null);
      });

    return () => { active = false; };
  }, [movie.tmdbId]);

  if (!posterPath) {
    return <div className={fallbackClassName} aria-label={`${movie.title} poster unavailable`} />;
  }

  return <img src={`https://image.tmdb.org/t/p/w500${posterPath}`} alt={`${movie.title} poster`} className={className} loading="lazy" />;
}
