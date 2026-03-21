"""Kanban stages: order and allowed transitions."""
STAGE_NEW = "new"
STAGE_OVERDUE = "overdue"
STAGE_CLAIM = "claim"
STAGE_COURT = "court"
STAGE_EXECUTION = "execution"
STAGE_COMPLETED = "completed"

STAGES_ORDER = (
    STAGE_NEW,
    STAGE_OVERDUE,
    STAGE_CLAIM,
    STAGE_COURT,
    STAGE_EXECUTION,
    STAGE_COMPLETED,
)

ALLOWED_STAGES = set(STAGES_ORDER)


def next_stage(current: str) -> str | None:
    """Next stage or None if already last."""
    try:
        i = STAGES_ORDER.index(current)
        if i + 1 < len(STAGES_ORDER):
            return STAGES_ORDER[i + 1]
    except ValueError:
        pass
    return None