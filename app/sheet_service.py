from typing import Dict, Union, Set, List, Any
from fastapi import HTTPException
from app.models import Cell
from app.parser import Parser, FormulaSyntaxError
from app.graph import DependencyGraph, CycleError
from app.evaluator import Evaluator
from app.utils import is_formula, is_valid_cell_id, is_error_value

class SheetService:
    """
    Manages spreadsheet sheets, cells, and orchestrates parsing, graph updates, and recalculation.
    """
    def __init__(self):
        self.sheets: Dict[str, Dict[str, Cell]] = {}
        self.graph = DependencyGraph()
        self.evaluator = Evaluator()

    def _get_sheet(self, sheet_id: str) -> Dict[str, Cell]:
        if sheet_id not in self.sheets:
            self.sheets[sheet_id] = {}
        return self.sheets[sheet_id]

    def set_cell(self, sheet_id: str, cell_id: str, raw_value: Union[str, int, float]) -> Union[str, int, float]:
        if not is_valid_cell_id(cell_id):
            raise HTTPException(status_code=400, detail=f"Invalid cell ID format: {cell_id}")

        sheet = self._get_sheet(sheet_id)
        cell = sheet.get(cell_id)

        if cell is None:
            cell = Cell(raw_value=raw_value)
            sheet[cell_id] = cell
        else:
            cell.raw_value = raw_value

        new_dependencies: Set[str] = set()
        formula_tokens: List[Any] = []

        if is_formula(raw_value):
            try:
                parser = Parser(raw_value)
                formula_tokens, new_dependencies = parser.parse()
                cell.formula_tokens = formula_tokens
            except FormulaSyntaxError:
                cell.computed_value = "#REF!"
                cell.dependencies = set()
                cell.formula_tokens = []
                self.graph.add_dependencies(cell_id, set())
                self._recalculate_affected_cells(sheet_id, cell_id)
                return cell.computed_value
            except Exception:
                cell.computed_value = "#REF!"
                cell.dependencies = set()
                cell.formula_tokens = []
                self.graph.add_dependencies(cell_id, set())
                self._recalculate_affected_cells(sheet_id, cell_id)
                return cell.computed_value
        else:
            cell.computed_value = raw_value
            cell.dependencies = set()
            cell.formula_tokens = []

        try:
            self.graph.add_dependencies(cell_id, new_dependencies)
            cell.dependencies = new_dependencies
        except CycleError as e:
            for cycle_node_id in e.cycle_path:
                if cycle_node_id in sheet:
                    sheet[cycle_node_id].computed_value = "#CYCLE!"
                    sheet[cycle_node_id].dependencies = set()
                    sheet[cycle_node_id].formula_tokens = []

            if cell_id in sheet:
                sheet[cell_id].computed_value = "#CYCLE!"
                sheet[cell_id].dependencies = set()
                sheet[cell_id].formula_tokens = []

            self._recalculate_affected_cells(sheet_id, cell_id)
            return sheet[cell_id].computed_value

        self._recalculate_affected_cells(sheet_id, cell_id)
        return cell.computed_value

    def get_cell(self, sheet_id: str, cell_id: str) -> Union[str, int, float]:
        sheet = self.sheets.get(sheet_id)
        if not sheet:
            raise HTTPException(status_code=404, detail=f"Sheet '{sheet_id}' not found")
        
        cell = sheet.get(cell_id)
        if not cell:
            raise HTTPException(status_code=404, detail=f"Cell '{cell_id}' not found in sheet '{sheet_id}'")
        
        return cell.computed_value

    def _recalculate_affected_cells(self, sheet_id: str, changed_cell_id: str):
        sheet = self._get_sheet(sheet_id)
        affected_cells_ids = self.graph.get_downstream_dependents(changed_cell_id)
        existing_affected_cells_ids = {cid for cid in affected_cells_ids if cid in sheet}
        recalculation_order = self.graph.topological_sort(existing_affected_cells_ids)
        current_computed_values: Dict[str, Union[str, int, float]] = {cid: sheet[cid].computed_value for cid in sheet}

        for cell_id_to_recalc in recalculation_order:
            cell = sheet.get(cell_id_to_recalc)
            if not cell:
                continue

            if is_formula(cell.raw_value):
                highest_priority_error: Union[str, None] = None

                for dep_id in cell.dependencies:
                    dep_value = current_computed_values.get(dep_id)
                    if dep_value is None:
                        if highest_priority_error not in {"#CYCLE!", "#DIV/0!"}:
                            highest_priority_error = "#REF!"
                        continue

                    if is_error_value(dep_value):
                        if dep_value == "#CYCLE!":
                            highest_priority_error = "#CYCLE!"
                            break
                        elif dep_value == "#DIV/0!":
                            if highest_priority_error != "#CYCLE!":
                                highest_priority_error = "#DIV/0!"
                        elif dep_value == "#REF!":
                            if highest_priority_error not in {"#CYCLE!", "#DIV/0!"}:
                                highest_priority_error = "#REF!"

                if highest_priority_error:
                    cell.computed_value = highest_priority_error
                else:
                    try:
                        cell.computed_value = self.evaluator.evaluate_rpn(cell.formula_tokens, current_computed_values)
                    except Exception:
                        cell.computed_value = "#REF!"
            else:
                cell.computed_value = cell.raw_value

            current_computed_values[cell_id_to_recalc] = cell.computed_value