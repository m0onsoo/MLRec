from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import List
import os
from .model_service import ModelService
from .metadata_service import MetadataService
from .tmdb_service import TmdbService
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="Movie Recommender API")

# Allow CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configuration
# Configuration
# Dynamic Project Root: Go up two levels from this file (backend/app/main.py -> backend/app -> backend -> root)
# Actually, this file is in backend/app/main.py. 
# Depending on how we run it.
# If running 'uvicorn backend.app.main:app' from root:
# os.getcwd() is usually root.
PROJECT_ROOT = os.getcwd()

# Lightweight data dir
DATA_DIR = os.path.join(PROJECT_ROOT, "backend/app/data")
# Decoupled Mode: Use the same data dir for metadata
DATASET_DIR = DATA_DIR

# Initialize Services
try:
    model_service = ModelService(data_dir=DATA_DIR)
    metadata_service = MetadataService(dataset_path=DATASET_DIR)
except Exception as e:
    print(f"Failed to initialize services: {e}")
    # In production we might want to fail hard, but locally we might want to debug
    model_service = None
    metadata_service = None

tmdb_service = TmdbService()

# Data Models
class RecommendationRequest(BaseModel):
    selected_movie_ids: List[str]
    k: int = 10

class MovieResponse(BaseModel):
    id: str
    title: str
    genres: str
    tmdbId: str | None = None
    affinity: float | None = None
    isSponsored: bool = False

@app.get("/")
def read_root():
    return {"message": "Movie Recommender API is running"}

@app.get("/movies", response_model=List[MovieResponse])
def get_movies(search: str = None):
    """
    Get list of movies. If search is provided, filter by title.
    Otherwise return a default list (e.g. top 100).
    """
    if not metadata_service:
        raise HTTPException(status_code=503, detail="Services not initialized")
    
    if search:
        results = metadata_service.search_movies(search)
    else:
        results = metadata_service.get_all_movies(limit=100)
    
    return [
        MovieResponse(
            id=str(r["item_id"]), 
            title=r["title"], 
            genres=r["genres"],
            tmdbId=r.get("tmdbId")
        )
        for r in results
    ]

@app.post("/recommend", response_model=List[MovieResponse])
def recommend(request: RecommendationRequest):
    """
    Generate recommendations based on selected movie IDs.
    """
    if not model_service:
        raise HTTPException(status_code=503, detail="Services not initialized")
    
    try:
        # Reserve one result for a current TMDB title. The recommender itself only
        # produces nine personalized results for the standard 10-card experience.
        model_result_count = max(request.k - 1, 0)
        recommendations = model_service.recommend_with_affinity(
            request.selected_movie_ids,
            k=model_result_count,
        ) if model_result_count else []
        
        response = []
        for recommendation in recommendations:
            # mid might be numpy int, convert to str
            mid_str = str(recommendation["id"])
            details = metadata_service.get_movie_details(mid_str)
            response.append(MovieResponse(
                id=mid_str, 
                title=details["title"], 
                genres=details["genres"],
                tmdbId=details.get("tmdbId"),
                affinity=recommendation["affinity"],
            ))

        excluded_tmdb_ids = {
            str(movie.tmdbId) for movie in response if movie.tmdbId
        }
        for selected_movie_id in request.selected_movie_ids:
            selected_details = metadata_service.get_movie_details(str(selected_movie_id))
            if selected_details.get("tmdbId"):
                excluded_tmdb_ids.add(str(selected_details["tmdbId"]))

        promotion = tmdb_service.get_latest_promotion(excluded_tmdb_ids)
        if promotion:
            response.insert(3, MovieResponse(**promotion, isSponsored=True))
        elif request.k > model_result_count:
            # Keep the existing ten-result contract when TMDB is unavailable.
            fallback = model_service.recommend_with_affinity(request.selected_movie_ids, k=request.k)
            response = []
            for recommendation in fallback:
                mid_str = str(recommendation["id"])
                details = metadata_service.get_movie_details(mid_str)
                response.append(MovieResponse(
                    id=mid_str,
                    title=details["title"],
                    genres=details["genres"],
                    tmdbId=details.get("tmdbId"),
                    affinity=recommendation["affinity"],
                ))

        return response
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
