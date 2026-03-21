"""RBAC role names — use with require_roles(Role.ADMIN, Role.LAWYER)."""
ADMIN = "admin"
LAWYER = "lawyer"
LAWYER_HEAD = "lawyer_head"
ACCOUNTANT = "accountant"
MANAGER = "manager"

ALL_ROLES = (ADMIN, LAWYER, LAWYER_HEAD, ACCOUNTANT, MANAGER)
