import re

CELL_ID_PATTERN = re.compile(r"^[A-Z]+[1-9][0-9]*$")
ERROR_VALUES = {"#DIV/0!", "#REF!", "#CYCLE!"}

def is_valid_cell_id(cell_id: str) -> bool:
    """Validates if a string is a valid cell ID (e.g., A1, B2, AA10)."""
    return bool(CELL_ID_PATTERN.match(cell_id))

def is_formula(value: str | int | float) -> bool:
    """Checks if a value string represents a formula."""
    return isinstance(value, str) and value.startswith("=")

def is_error_value(value: str | int | float) -> bool:
    """Checks if a value is one of the predefined error strings."""
    return isinstance(value, str) and value in ERROR_VALUES
