import React from 'react';
import { Movie } from '@/lib/types';
import PosterImage from './PosterImage';

interface MovieCardProps {
    movie: Movie;
    index: number;
}

const MovieCard: React.FC<MovieCardProps> = ({ movie, index }) => {
    const affinity = movie.affinity;
    const affinityLabel = affinity === undefined
        ? null
        : affinity > 0.7
            ? 'Strong match'
            : affinity > 0.3
                ? 'Relevant match'
                : 'Discovery match';
    const title = movie.title.replace(/\s*\(\d{4}\)\s*$/, '');
    const isSponsored = movie.isSponsored === true;
    return (
        <article className="recommendation-card" style={{ animationDelay: `${index * 45}ms` }}>
            <div className="recommendation-poster">
                <PosterImage
                    movie={movie}
                    className="recommendation-poster-image"
                    fallbackClassName="recommendation-poster-fallback"
                />
            </div>
            <h3 className="recommendation-title" title={title}>{title}</h3>
            <p className="recommendation-genres" title={movie.genres}>{movie.genres.split('|').join(' · ')}</p>
            {isSponsored ? (
                <div className="affinity affinity-sponsored"><span>AD</span></div>
            ) : affinityLabel && affinity !== undefined && (
                <div className="affinity"><span>{affinityLabel}</span><strong>{affinity.toFixed(2)}</strong></div>
            )}
        </article>
    );
};

export default MovieCard;
