import React from 'react';
import { Movie } from '@/lib/types';
import MovieCard from './MovieCard';

interface RecommendationListProps {
    movies: Movie[];
    isLoading: boolean;
}

const RecommendationList: React.FC<RecommendationListProps> = ({ movies, isLoading }) => {
    if (isLoading) {
        return <div className="recommendation-loading" aria-live="polite">Generating recommendations...</div>;
    }

    if (movies.length === 0) return null;

    return (
        <section className="recommendation-section">
            <div className="section-heading">
                <h2>Recommendations</h2>
                <span>{movies.length} results</span>
            </div>
            <p className="scroll-hint">Scroll to explore more results</p>
            <div className="recommendation-carousel">
                {movies.map((movie, index) => (
                    <MovieCard key={movie.id} movie={movie} index={index} />
                ))}
            </div>
        </section>
    );
};

export default RecommendationList;
