import os
import time
from datetime import date, datetime

import requests


class TmdbService:
    """Fetches a single current US theatrical release for the promotion slot."""

    BASE_URL = "https://api.themoviedb.org/3"
    CACHE_TTL_SECONDS = 15 * 60

    def __init__(self):
        self.api_key = os.getenv("TMDB_API_KEY")
        self._now_playing_cache: list[dict] = []
        self._cache_created_at = 0.0

    def get_latest_promotion(self, excluded_tmdb_ids: set[str]) -> dict | None:
        if not self.api_key:
            return None

        candidates = [
            movie for movie in self._get_now_playing()
            if str(movie.get("id")) not in excluded_tmdb_ids
            and movie.get("poster_path")
            and movie.get("title")
            and not movie.get("adult", False)
            and self._is_released(movie)
        ]
        if not candidates:
            return None

        movie = max(candidates, key=lambda item: self._promotion_score(item, candidates))
        details = self._get_movie_details(str(movie["id"]))
        if not details:
            return None

        return {
            "id": f"tmdb:{details['id']}",
            "title": details["title"],
            "genres": "|".join(genre["name"] for genre in details.get("genres", [])),
            "tmdbId": str(details["id"]),
        }

    def _get_now_playing(self) -> list[dict]:
        if time.monotonic() - self._cache_created_at < self.CACHE_TTL_SECONDS:
            return self._now_playing_cache

        try:
            response = requests.get(
                f"{self.BASE_URL}/movie/now_playing",
                params={"api_key": self.api_key, "region": "US", "language": "en-US", "page": 1},
                timeout=5,
            )
            response.raise_for_status()
            self._now_playing_cache = response.json().get("results", [])
            self._cache_created_at = time.monotonic()
        except requests.RequestException as error:
            print(f"TMDB now-playing lookup failed: {error}")

        return self._now_playing_cache

    def _get_movie_details(self, tmdb_id: str) -> dict | None:
        try:
            response = requests.get(
                f"{self.BASE_URL}/movie/{tmdb_id}",
                params={"api_key": self.api_key, "language": "en-US"},
                timeout=5,
            )
            response.raise_for_status()
            return response.json()
        except requests.RequestException as error:
            print(f"TMDB movie-detail lookup failed: {error}")
            return None

    @staticmethod
    def _is_released(movie: dict) -> bool:
        release_date = movie.get("release_date")
        if not release_date:
            return False
        try:
            return datetime.strptime(release_date, "%Y-%m-%d").date() <= date.today()
        except ValueError:
            return False

    @staticmethod
    def _promotion_score(movie: dict, candidates: list[dict]) -> float:
        """Favor current popularity while retaining a meaningful recent-release bias."""
        popularity_values = [float(item.get("popularity", 0)) for item in candidates]
        max_popularity = max(popularity_values) or 1.0
        popularity_score = float(movie.get("popularity", 0)) / max_popularity
        release_date = datetime.strptime(movie["release_date"], "%Y-%m-%d").date()
        days_since_release = max((date.today() - release_date).days, 0)
        recency_score = max(0.0, 1 - (days_since_release / 45))
        return (0.7 * popularity_score) + (0.3 * recency_score)
