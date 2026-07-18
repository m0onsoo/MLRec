import axios from 'axios';
import { Movie, RecommendationRequest } from './types';

const getApiBaseUrl = () => {
    if (process.env.NEXT_PUBLIC_API_URL) {
        return process.env.NEXT_PUBLIC_API_URL;
    }

    // Allow clients accessing the frontend through a LAN or remote host to reach
    // the backend on that same host when no explicit URL is configured.
    if (typeof window !== 'undefined') {
        const protocol = window.location.protocol;
        const hostname = window.location.hostname;
        return `${protocol}//${hostname}:8000`;
    }

    return 'http://backend:8000';
};

const getApi = () => {
    return axios.create({
        baseURL: getApiBaseUrl(),
        headers: {
            'Content-Type': 'application/json',
        },
    });
};

export const getMovies = async (search?: string): Promise<Movie[]> => {
    const params = search ? { search } : {};
    const response = await getApi().get<Movie[]>('/movies', { params });
    return response.data;
};

export const getRecommendations = async (
    selectedMovieIds: string[],
    k: number = 10
): Promise<Movie[]> => {
    const request: RecommendationRequest = {
        selected_movie_ids: selectedMovieIds,
        k,
    };
    const response = await getApi().post<Movie[]>('/recommend', request);
    return response.data;
};
