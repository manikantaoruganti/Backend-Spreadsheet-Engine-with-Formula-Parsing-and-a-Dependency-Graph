from fastapi import FastAPI, HTTPException, status
from app.models import CellInput, CellOutput
from app.sheet_service import SheetService
from app.utils import is_error_value

app = FastAPI(
    title="Spreadsheet Engine API",
    description="A backend API for a spreadsheet engine with formula parsing, dependency tracking, and recalculation.",
    version="1.0.0"
)

sheet_service = SheetService()

@app.get("/health", response_model=dict, summary="Health Check")
async def health_check():
    """
    Checks the health of the API.
    """
    return {"status": "healthy"}

@app.put(
    "/api/sheets/{sheet_id}/cells/{cell_id}",
    response_model=CellOutput,
    status_code=status.HTTP_200_OK,
    summary="Set Cell Value"
)
async def set_cell_value(sheet_id: str, cell_id: str, cell_input: CellInput):
    """
    Sets the raw value or formula for a specific cell within a sheet.
    Triggers recalculation of affected cells.
    """
    try:
        computed_value = sheet_service.set_cell(sheet_id, cell_id, cell_input.value)
        return CellOutput(value=computed_value)
    except HTTPException as e:
        raise e
    except Exception as e:
        # Catch any unexpected errors during processing
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))

@app.get(
    "/api/sheets/{sheet_id}/cells/{cell_id}",
    response_model=CellOutput,
    status_code=status.HTTP_200_OK,
    summary="Get Cell Value"
)
async def get_cell_value(sheet_id: str, cell_id: str):
    """
    Retrieves the computed value of a specific cell within a sheet.
    Returns 404 if the sheet or cell does not exist.
    """
    try:
        computed_value = sheet_service.get_cell(sheet_id, cell_id)
        return CellOutput(value=computed_value)
    except HTTPException as e:
        raise e
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))
