# Spreadsheet Engine Backend API

This system is a robust backend engine for a spreadsheet application. It allows users to store raw values or formulas in cells, with advanced capabilities for parsing, dependency management, and error handling.

## Project Description

The core functionality revolves around:
*   **Cell Storage**: Cells can store either raw numeric values or formulas.
*   **Formula Parsing**: Formulas are parsed to extract cell dependencies and convert them into an evaluable format.
*   **Dependency Graph**: A directed acyclic graph (DAG) is maintained to track dependencies between cells. This graph consists of two maps: `dependencies` (what a cell depends on) and `dependents` (what cells depend on it).
*   **Cycle Detection**: A Depth-First Search (DFS) algorithm is employed to detect circular dependencies. If a cycle is detected, all involved cells are marked with the `&#x23;CYCLE!` error.
*   **Recalculation**: When a cell's value changes, the system identifies all downstream dependent cells. These cells are then recomputed in the correct order using topological sorting to ensure data consistency.
*   **Error Handling**: The system handles common spreadsheet errors:
    *   `&#x23;DIV/0!`: Division by zero.
    *   `&#x23;REF!`: Invalid or non-existent cell references.
    *   `&#x23;CYCLE!`: Circular dependencies.
*   **Error Propagation**: Errors propagate across dependent cells. If a cell depends on another cell that has an error, the dependent cell will also display that error.
*   **Containerization**: The entire system is fully containerized using Docker, ensuring easy deployment and consistent environments.

## How to Run

1.  Ensure you have Docker and Docker Compose installed.
2.  Navigate to the root directory of this project.
3.  Build and run the containers:
    ```bash
    docker-compose up --build
    ```
    The API will be accessible at `http://localhost:8080` (or the port specified in `.env.example`).

## API Endpoints

### 1. Health Check

Checks the health of the API.

*   **GET** `/health`

**Example Request:**
```bash
curl http://localhost:8080/health
```

**Example Response:**
```json
{
  "status": "healthy"
}
```

### 2. Set Cell Value

Sets the raw value or formula for a specific cell within a sheet.

*   **PUT** `/api/sheets/{sheet_id}/cells/{cell_id}`

**Request Body:**
```json
{
  "value": "123"
}
```
OR
```json
{
  "value": "=A1+B1"
}
```

**Example Request (Set raw value):**
```bash
curl -X PUT http://localhost:8080/api/sheets/sheet1/cells/A1 \
     -H "Content-Type: application/json" \
     -d '{"value": 10}'
```

**Example Request (Set formula):**
```bash
curl -X PUT http://localhost:8080/api/sheets/sheet1/cells/B1 \
     -H "Content-Type: application/json" \
     -d '{"value": "=A1*2"}'
```

**Example Response (Success):**
```json
{
  "value": 20
}
```

**Example Response (Cycle Detected):**
```json
{
  "detail": "Cycle detected involving cell C1"
}
```

### 3. Get Cell Value

Retrieves the computed value of a specific cell within a sheet.

*   **GET** `/api/sheets/{sheet_id}/cells/{cell_id}`

**Example Request:**
```bash
curl http://localhost:8080/api/sheets/sheet1/cells/B1
```

**Example Response:**
```json
{
  "value": 20
}
```

**Example Response (Cell Not Found):**
```json
{
  "detail": "Cell B2 not found in sheet sheet1"
}
```

**Example Response (Error Propagation):**
If A1 = 10, B1 = 0, C1 = "=A1/B1", D1 = "=C1+5"
```bash
curl http://localhost:8080/api/sheets/sheet1/cells/D1
```
```json
{
  "value": "#DIV/0!"
}
```

## Core Concepts

### Dependency Graph
The system maintains a graph where each cell is a node. An edge from cell A to cell B means cell A depends on cell B. This graph is crucial for understanding how changes in one cell affect others. It's represented by two dictionaries: `dependencies` (what a cell needs) and `dependents` (what cells need it).

### Cycle Detection
When a new formula is set, the system performs a Depth-First Search (DFS) on the dependency graph to check for circular references. If a path leads back to the starting cell, a cycle is detected. This prevents infinite recalculations and marks all cells involved in the cycle with `&#x23;CYCLE!`.

### Topological Sorting
After a cell's value or formula is updated, the system identifies all cells that are directly or indirectly affected. These cells are then sorted using a topological sort algorithm. This ensures that cells are recalculated in the correct order, from independent cells to their dependents, guaranteeing accurate results.

### Error Handling
Errors like `&#x23;DIV/0!`, `&#x23;REF!`, and `&#x23;CYCLE!` are not just reported but are also treated as values. If a cell's computed value becomes an error, any other cell that depends on it will also inherit and display that error, ensuring consistent and transparent error propagation throughout the spreadsheet.
