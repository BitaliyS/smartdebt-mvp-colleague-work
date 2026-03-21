"""CHOE: (Debt_Amount * P) - (Duty_Cost + (Lawyer_Hours * Lawyer_Rate)). P = 0.8 High, 0.5 Mid, 0.2 Low."""
from decimal import Decimal


def calculate_choe(
    debt_amount: Decimal,
    p_coefficient: Decimal,
    duty_cost: Decimal,
    lawyer_hours: Decimal,
    lawyer_rate: Decimal,
) -> tuple[Decimal, str]:
    """
    Returns (choe_value, recommended_action).
    recommended_action: "proceed" if choe >= 0, "write_off" if choe < 0.
    """
    expected = debt_amount * p_coefficient
    costs = duty_cost + (lawyer_hours * lawyer_rate)
    choe_value = expected - costs
    recommended_action = "proceed" if choe_value >= 0 else "write_off"
    return choe_value, recommended_action
