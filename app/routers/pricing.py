from fastapi import APIRouter

from pricing import calculate_costs, cents_to_dollars
from schemas import PriceQuoteRequest, PriceQuoteResponse


router = APIRouter(prefix="/pricing", tags=["pricing"])


@router.post("/quote", response_model=PriceQuoteResponse)
def get_quote(payload: PriceQuoteRequest):
    delivery, wash_press, dry_clean, total = calculate_costs(
        distance_km=payload.distance_km,
        count_wash_press=payload.count_wash_press,
        count_dry_clean=payload.count_dry_clean,
    )
    return PriceQuoteResponse(
        delivery_cost_dollars=cents_to_dollars(delivery),
        wash_press_cost_dollars=cents_to_dollars(wash_press),
        dry_clean_cost_dollars=cents_to_dollars(dry_clean),
        total_cost_dollars=cents_to_dollars(total),
    )


