from typing import Tuple

# Pricing constants in cents
DELIVERY_RATE_PER_KM_CENTS = 12
WASH_PRESS_PER_CLOTH_CENTS = 60
DRY_CLEAN_PER_CLOTH_CENTS = 80


def calculate_costs(distance_km: float, count_wash_press: int, count_dry_clean: int) -> Tuple[int, int, int, int]:
    delivery_cost_cents = int(round(distance_km * DELIVERY_RATE_PER_KM_CENTS))
    wash_press_cost_cents = count_wash_press * WASH_PRESS_PER_CLOTH_CENTS
    dry_clean_cost_cents = count_dry_clean * DRY_CLEAN_PER_CLOTH_CENTS
    total_cost_cents = delivery_cost_cents + wash_press_cost_cents + dry_clean_cost_cents
    return delivery_cost_cents, wash_press_cost_cents, dry_clean_cost_cents, total_cost_cents


def cents_to_dollars(cents: int) -> float:
    return round(cents / 100.0, 2)

