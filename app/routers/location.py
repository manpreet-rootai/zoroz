from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import Optional
import os
import httpx
from core.config import settings


router = APIRouter(prefix="/location", tags=["location"])


RADAR_SECRET_KEY = settings.radar_secret_key or os.getenv("RADAR_SECRET_KEY")
def _to_rad(deg: float) -> float:
    return deg * 3.141592653589793 / 180.0

def _haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    R = 6371.0
    dlat = _to_rad(lat2 - lat1)
    dlon = _to_rad(lon2 - lon1)
    a = (
        (pow((__import__('math').sin)(dlat / 2.0), 2))
        + (__import__('math').cos)(_to_rad(lat1)) * (__import__('math').cos)(_to_rad(lat2))
        * pow((__import__('math').sin)(dlon / 2.0), 2)
    )
    c = 2.0 * (__import__('math').atan2)((__import__('math').sqrt)(a), (__import__('math').sqrt)(1.0 - a))
    return R * c



class DistanceRequest(BaseModel):
    user_lat: float = Field(ge=-90, le=90)
    user_lng: float = Field(ge=-180, le=180)


# Office coordinates provided by user
OFFICE_LAT = 30.705731
OFFICE_LNG = 76.684802


@router.post("/radar/distance")
async def radar_distance(req: DistanceRequest):
    if not RADAR_SECRET_KEY:
        raise HTTPException(status_code=500, detail="RADAR_SECRET_KEY not set on server")

    url = "https://api.radar.io/v1/route/matrix"
    params = {
        "origins": f"{OFFICE_LAT},{OFFICE_LNG}",
        "destinations": f"{req.user_lat},{req.user_lng}",
        "modes": "car",
        "units": "metric",
    }
    headers = {"Authorization": RADAR_SECRET_KEY}

    try:
        async with httpx.AsyncClient(timeout=20) as client:
            resp = await client.get(url, params=params, headers=headers)

        if resp.status_code == 200:
            data = resp.json()
            meters = data["matrix"][0][0]["car"]["distance"]["value"]
            distance_km = round(meters / 1000.0, 2)
            return {"distance_km": distance_km, "source": "radar"}

        # Non-200 → fall back
        if resp.status_code in (401, 403):
            message = "Radar auth failed (check RADAR_SECRET_KEY)"
        else:
            message = f"Radar error {resp.status_code}"
        fallback = round(_haversine_km(OFFICE_LAT, OFFICE_LNG, req.user_lat, req.user_lng), 2)
        return {"distance_km": fallback, "source": "fallback", "warning": message}

    except Exception as e:
        # Network or parsing error → fallback
        fallback = round(_haversine_km(OFFICE_LAT, OFFICE_LNG, req.user_lat, req.user_lng), 2)
        return {"distance_km": fallback, "source": "fallback", "warning": f"Radar unreachable: {e}"}


class ReverseRequest(BaseModel):
    lat: float = Field(ge=-90, le=90)
    lng: float = Field(ge=-180, le=180)


@router.post("/radar/reverse")
async def radar_reverse(req: ReverseRequest):
    """Reverse geocode coordinates to address using Radar. Falls back gracefully."""
    if not RADAR_SECRET_KEY:
        raise HTTPException(status_code=500, detail="RADAR_SECRET_KEY not set on server")

    url = "https://api.radar.io/v1/geocode/reverse"
    params = {"coordinates": f"{req.lat},{req.lng}"}
    headers = {"Authorization": RADAR_SECRET_KEY}
    try:
        async with httpx.AsyncClient(timeout=15) as client:
            resp = await client.get(url, params=params, headers=headers)
        if resp.status_code != 200:
            return {"address": None, "warning": f"Radar reverse error {resp.status_code}"}
        data = resp.json()
        addresses = data.get("addresses") or []
        addr = addresses[0] if addresses else None
        if not addr:
            return {"address": None}
        # Radar fields vary; normalize from multiple candidates
        comp = addr.get("place") or {}
        number = addr.get("number") or comp.get("number") or ""
        street = addr.get("street") or comp.get("street") or ""
        unit = addr.get("unit") or comp.get("unit") or ""
        line1 = (f"{number} {street} {unit}".strip()).strip()
        city = (
            comp.get("city") or addr.get("city") or comp.get("borough") or comp.get("county") or ""
        )
        state = (
            addr.get("state") or comp.get("state") or addr.get("stateCode") or comp.get("stateCode") or ""
        )
        postal_code = addr.get("postalCode") or comp.get("postalCode") or ""
        country = (
            addr.get("country") or comp.get("country") or addr.get("countryCode") or comp.get("countryCode") or ""
        )
        return {"address": {"line1": line1, "city": city, "state": state, "postal_code": postal_code, "country": country}}
    except Exception as e:
        return {"address": None, "warning": f"Radar reverse unreachable: {e}"}

