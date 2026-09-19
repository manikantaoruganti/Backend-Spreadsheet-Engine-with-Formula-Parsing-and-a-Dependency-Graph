import re
import uuid
from datetime import datetime

def generate_id(prefix: str) -> str:
    """Generates a prefixed unique identifier."""
    return f"{prefix}-{uuid.uuid4().hex[:8]}"

def get_utc_timestamp() -> str:
    """Returns the current UTC ISO timestamp string."""
    return datetime.utcnow().isoformat() + "Z"
