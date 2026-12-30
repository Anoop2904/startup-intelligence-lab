from typing import Annotated
from uuid import UUID

from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from .auth import require_admin, require_member
from .config import settings
from .db import get_db

app = FastAPI(title="Startup Intelligence Lab API", version="0.2.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)


class StartupCreate(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    website: str | None = None
    description: str | None = None
    sector: str | None = None
    sub_sector: str | None = None
    stage: str | None = None
    headquarters: str | None = None
    mandate_fit: str = "Unclear"


@app.get("/health")
def health(db: Session = Depends(get_db)):
    try:
        db.execute(text("select 1"))
        return {"status": "ok", "database": "connected", "service": "startup-intelligence-lab-api"}
    except SQLAlchemyError:
        raise HTTPException(status_code=503, detail="Database connection unavailable")


@app.get("/api/me")
async def get_me(member: dict = Depends(require_member)):
    return {"email": member["email"], "role": member["role"]}


@app.get("/api/dashboard/summary")
def dashboard_summary(
    _: dict = Depends(require_member),
    db: Session = Depends(get_db),
):
    try:
        row = db.execute(text("""
            select
              (select count(*) from public.startups) as startup_count,
              (select count(*) from public.startups where research_confidence <> 'Insufficient') as researched_count,
              (select count(*) from (
                 select distinct on (startup_id) startup_id, status, score_category
                 from public.investment_screenings order by startup_id, created_at desc
               ) latest where status = 'screened' and score_category = 'High-priority diligence') as high_priority_diligence_count,
              (select count(*) from (
                 select distinct on (startup_id) startup_id, status
                 from public.investment_screenings order by startup_id, created_at desc
               ) latest where status = 'provisional') as provisional_screening_count,
              (select count(*) from public.startups s where not exists
                 (select 1 from public.evidence e where e.startup_id = s.id)) as evidence_gap_count,
              (select count(*) from public.discovery_queue where status = 'Queued') as queue_count
        """)).mappings().one()
        return {**dict(row), "data_status": "connected"}
    except SQLAlchemyError:
        raise HTTPException(status_code=503, detail="Unable to load dashboard metrics")


@app.get("/api/startups")
def list_startups(
    _: dict = Depends(require_member),
    db: Session = Depends(get_db),
    q: str | None = None,
    sector: str | None = None,
    stage: str | None = None,
    limit: Annotated[int, Query(ge=1, le=100)] = 25,
    offset: Annotated[int, Query(ge=0)] = 0,
):
    clauses = ["1=1"]
    params: dict = {"limit": limit, "offset": offset}
    if q:
        clauses.append("(s.name ilike :q or coalesce(s.description, '') ilike :q)")
        params["q"] = f"%{q.strip()}%"
    if sector:
        clauses.append("s.sector = :sector")
        params["sector"] = sector
    if stage:
        clauses.append("s.stage = :stage")
        params["stage"] = stage
    where_sql = " and ".join(clauses)
    try:
        total = db.execute(
            text(f"select count(*) from public.startups s where {where_sql}"),
            params,
        ).scalar_one()
        rows = db.execute(text(f"""
            select s.id, s.name, s.website, s.description, s.sector, s.sub_sector,
                   s.stage, s.headquarters, s.mandate_fit, s.research_confidence, s.status,
                   case when latest.status = 'screened' then latest.total else null end as score,
                   case when latest.status = 'screened' then latest.category else null end as score_category,
                   latest.provisional_score, latest.status as screening_status, s.created_at
            from public.startups s
            left join lateral (
              select total_score as total, score_category as category, provisional_score, status
              from public.investment_screenings
              where startup_id = s.id order by created_at desc limit 1
            ) latest on true
            where {where_sql}
            order by s.created_at desc
            limit :limit offset :offset
        """), params).mappings().all()
        return {"items": [dict(row) for row in rows], "total": total, "limit": limit, "offset": offset}
    except SQLAlchemyError:
        raise HTTPException(status_code=503, detail="Unable to load startup records")


@app.get("/api/startups/{startup_id}")
def get_startup(
    startup_id: UUID,
    _: dict = Depends(require_member),
    db: Session = Depends(get_db),
):
    startup = db.execute(
        text("select * from public.startups where id = :id"),
        {"id": str(startup_id)},
    ).mappings().first()
    if not startup:
        raise HTTPException(status_code=404, detail="Startup not found")

    founders = db.execute(
        text("select * from public.founders where startup_id = :id order by created_at"),
        {"id": str(startup_id)},
    ).mappings().all()
    evidence = db.execute(
        text("select * from public.evidence where startup_id = :id order by retrieved_at desc"),
        {"id": str(startup_id)},
    ).mappings().all()
    scores = db.execute(
        text("select * from public.startup_scores where startup_id = :id order by scored_at desc"),
        {"id": str(startup_id)},
    ).mappings().all()
    intelligence = db.execute(
        text("select * from public.company_intelligence_snapshot where startup_id = :id"),
        {"id": str(startup_id)},
    ).mappings().first()
    aliases = db.execute(
        text("select id, alias, alias_type, verification_status, source_url, confidence, notes from public.startup_aliases where startup_id = :id order by created_at desc"),
        {"id": str(startup_id)},
    ).mappings().all()
    traction_metrics = db.execute(
        text("select id, metric_name, metric_category, metric_value, metric_unit, metric_period, raw_claim, source_url, source_confidence, company_reported, verification_status, notes from public.traction_metrics where startup_id = :id order by created_at desc"),
        {"id": str(startup_id)},
    ).mappings().all()
    investment_screenings = db.execute(
        text("select * from public.investment_screenings where startup_id = :id order by created_at desc"),
        {"id": str(startup_id)},
    ).mappings().all()
    return {
        "startup": dict(startup),
        "founders": [dict(row) for row in founders],
        "evidence": [dict(row) for row in evidence],
        "scores": [dict(row) for row in scores],
        "intelligence": dict(intelligence) if intelligence else None,
        "aliases": [dict(row) for row in aliases],
        "traction_metrics": [dict(row) for row in traction_metrics],
        "investment_screenings": [dict(row) for row in investment_screenings],
    }


@app.post("/api/startups", status_code=201)
def create_startup(
    payload: StartupCreate,
    member: dict = Depends(require_admin),
    db: Session = Depends(get_db),
):
    try:
        row = db.execute(text("""
            insert into public.startups
              (name, website, description, sector, sub_sector, stage, headquarters, mandate_fit)
            values
              (:name, :website, :description, :sector, :sub_sector, :stage, :headquarters, :mandate_fit)
            returning *
        """), payload.model_dump()).mappings().one()
        db.commit()
        return {"startup": dict(row), "created_by": member["email"]}
    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(status_code=400, detail="Unable to create startup. Check for duplicate or invalid data.")
