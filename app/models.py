from pydantic import BaseModel
from typing import Union, Set, Any

class CellInput(BaseModel):
    """Input model for setting a cell's value."""
    value: Union[str, int, float]

class CellOutput(BaseModel):
    """Output model for retrieving a cell's computed value."""
    value: Union[str, int, float]

class Cell:
    """Internal representation of a spreadsheet cell."""
    def __init__(self, raw_value: Union[str, int, float]):
        self.raw_value: Union[str, int, float] = raw_value
        self.computed_value: Union[str, int, float] = raw_value
        self.dependencies: Set[str] = set() # Cell IDs this cell depends on
        self.formula_tokens: list[Any] = [] # Parsed formula tokens for evaluation

    def __repr__(self):
        return f"Cell(raw='{self.raw_value}', computed='{self.computed_value}', deps={self.dependencies})"
