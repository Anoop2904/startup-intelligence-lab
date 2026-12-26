from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .config import settings

app = FastAPI(title="Startup Intelligence Lab API", version="0.1.0")
app.add_middleware(CORSMiddleware, allow_origins=settings.allowed_origins, allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

@app.get("/health")
def health():
    return {"status": "ok", "service": "startup-intelligence-lab-api"}

@app.get("/api/dashboard/summary")
def dashboard_summary():
    # Live metrics will be backed by Supabase after credentials and migrations are configured.
    return {"startup_count": 0, "researched_count": 0, "high_potential_count": 0, "insufficient_evidence_count": 0, "data_status": "not_connected"}

@app.get("/api/startups")
def list_startups():
    return {"items": [], "total": 0, "data_status": "not_connected"}
