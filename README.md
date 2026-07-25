# 📊 Spreadsheet Engine Backend API

A production-style backend service that powers a spreadsheet engine with support for formulas, dependency tracking, automatic recalculation, circular dependency detection, and spreadsheet-style error propagation.

Designed with scalability, correctness, and maintainability in mind, this project demonstrates strong backend engineering principles including graph algorithms, parser design, dependency management, and containerized deployment.

---

# 🚀 Key Highlights

- ✅ Spreadsheet formula evaluation engine
- ✅ Dependency Graph (Directed Acyclic Graph)
- ✅ Automatic recalculation of dependent cells
- ✅ Circular dependency detection using DFS
- ✅ Topological sorting for efficient recomputation
- ✅ Spreadsheet error handling and propagation
- ✅ RESTful API design
- ✅ Dockerized deployment
- ✅ Clean architecture with modular components
- ✅ Designed for extensibility and testing

---

# 🏗 System Architecture

```
                    +----------------+
                    | REST API Layer |
                    +--------+-------+
                             |
                             |
                    +--------v-------+
                    | Cell Service   |
                    +--------+-------+
                             |
        -----------------------------------------
        |                  |                    |
        |                  |                    |
+-------v------+   +-------v-------+   +--------v--------+
| Formula      |   | Dependency    |   | Cell Storage    |
| Parser       |   | Graph Manager |   |                 |
+-------+------+   +-------+-------+   +--------+--------+
        |                  |                    |
        |                  |                    |
        -----------------------------------------
                             |
                    +--------v-------+
                    | Recalculation  |
                    | Engine         |
                    +--------+-------+
                             |
                    +--------v-------+
                    | Error Handling |
                    +----------------+
```

---

# ✨ Features

## Cell Storage

Each spreadsheet cell can store either:

- Numeric values
- Mathematical formulas
- References to other cells

Example:

```
A1 = 10
A2 = 20
A3 = =A1+A2
```

---

## Formula Parsing

The parser:

- Parses mathematical expressions
- Identifies referenced cells
- Converts formulas into an evaluable format
- Validates syntax before execution

Example:

```
=A1+B2/C3
```

Extracted dependencies:

```
A1
B2
C3
```

---

## Dependency Graph

The engine maintains a Directed Acyclic Graph (DAG).

Two internal maps are maintained:

### Dependencies

```
A3 -> [A1, A2]
```

Meaning:

A3 depends on A1 and A2.

---

### Dependents

```
A1 -> [A3]
A2 -> [A3]
```

Meaning:

Whenever A1 or A2 changes, A3 must be recalculated.

---

# 🔄 Automatic Recalculation

Whenever a cell value changes:

1. Update dependency graph
2. Find all downstream dependents
3. Perform topological sorting
4. Recalculate cells in dependency order
5. Update computed values

This guarantees:

- Correct evaluation order
- No redundant calculations
- Consistent spreadsheet state

---

# 🔍 Circular Dependency Detection

The engine prevents invalid spreadsheet states by detecting circular references using **Depth-First Search (DFS)**.

Example:

```
A1 = B1 + 2
B1 = C1 + 3
C1 = A1 + 5
```

Detected cycle:

```
A1
 ↓
B1
 ↓
C1
 ↑
└───
```

All cells participating in the cycle are marked with:

```
#CYCLE!
```

---

# ⚠ Spreadsheet Error Handling

The engine supports common spreadsheet errors.

| Error | Description |
|--------|-------------|
| `#DIV/0!` | Division by zero |
| `#REF!` | Invalid or missing cell reference |
| `#CYCLE!` | Circular dependency detected |

---

# 🔁 Error Propagation

Errors automatically propagate through dependent cells.

Example

```
A1 = 10/0
```

Result

```
A1 = #DIV/0!
```

Now

```
B1 = A1 + 5
```

Result

```
B1 = #DIV/0!
```

This behavior closely matches modern spreadsheet applications.

---

# ⚙ Algorithms Used

| Algorithm | Purpose |
|-----------|----------|
| Depth First Search (DFS) | Cycle detection |
| Topological Sort | Dependency evaluation |
| Directed Acyclic Graph (DAG) | Dependency tracking |
| Graph Traversal | Downstream recalculation |
| Expression Parsing | Formula evaluation |

---

# 📦 REST API

## Health Check

```
GET /health
```

Response

```json
{
  "status": "healthy"
}
```

---

## Update Cell

```
PUT /api/sheets/{sheet_id}/cells/{cell_id}
```

Example

```json
{
  "value": "=A1+B2"
}
```

---

## Get Cell

```
GET /api/sheets/{sheet_id}/cells/{cell_id}
```

Returns

- Raw value
- Formula
- Evaluated value
- Error (if any)

---

# 🐳 Docker Deployment

Build and run the application

```bash
docker-compose up --build
```

API

```
http://localhost:8080
```

---

# 📁 Project Structure

```
.
├── api/
├── parser/
├── graph/
├── services/
├── models/
├── routes/
├── utils/
├── Dockerfile
├── docker-compose.yml
├── .env.example
└── README.md
```

---

# 🛠 Engineering Practices

- Modular architecture
- Separation of concerns
- RESTful API design
- Dependency graph management
- Error-first computation model
- Containerized deployment
- Scalable service design
- Clean code principles
- Maintainable project structure

---

# 🎯 Technical Skills Demonstrated

- Backend Development
- Graph Algorithms
- Directed Acyclic Graph (DAG)
- Topological Sorting
- Depth First Search (DFS)
- Formula Parsing
- Dependency Resolution
- Error Propagation
- REST API Development
- Docker
- Containerization
- Data Structures
- Software Design
- Clean Architecture

---

# 🚀 Future Enhancements

- Support for functions (`SUM`, `AVG`, `MIN`, `MAX`)
- Range references (`A1:A10`)
- Undo/Redo operations
- Version history
- Persistent database storage
- Concurrent sheet editing
- Authentication & authorization
- Unit, integration, and load testing
- WebSocket-based real-time collaboration
- Spreadsheet import/export (CSV/XLSX)

---

# 📈 Why This Project Matters

This project demonstrates practical backend engineering by combining graph algorithms, parser implementation, dependency management, REST API design, and containerization to emulate the core behavior of modern spreadsheet software. It highlights problem-solving skills, system design, and reliability—qualities highly valued in Software Quality Engineering (SQE), Backend Engineering, and SDET roles.
