# ⚡ RULEFLOW
### Explainable Policy & Eligibility Decision Engine

> **RuleFlow** is a production-grade, deterministic policy evaluation engine and transparent decision platform. It allows organizations to define complex eligibility policies, resolve rule dependency graphs, detect circular dependencies, evaluate applicant cases deterministically, and extract structured human-readable evidence for **why** decisions were made.

---

## 🌟 Key Highlights

- 🎯 **100% Deterministic Evaluation**: Decision logic is executed entirely by the backend rule engine with **zero LLM hallucination risk**.
- 🔍 **Explainable Decision Evidence**: Returns complete step-by-step evidence detailing `inputField`, `actualValue`, `operator`, `expectedValue`, `passed`, and exact human reasons (e.g. `"For field 'attendance': 68 >= 75 is false"`).
- 🕸 **Rule Dependency Graph**: Manages rules using a Directed Acyclic Graph (DAG) and Kahn's Topological Sorting for deterministic rule execution order.
- 🚫 **Policy Cycle Detection**: Depth-First Search (DFS) detects circular rule references (`R1 -> R2 -> R3 -> R1`) and rejects invalid policies with explicit cycle paths.
- 🔄 **Policy Versioning**: Auto-increments policy versions upon rule mutations while retaining historical policy version stamps on decisions.
- 🧪 **Policy Simulator**: Compares decision outcomes between current rules vs proposed rule modifications across dataset cases.
- 📜 **Immutable Audit Trail**: Logs historical system events, rule edits, case evaluations, and simulations.
- 🎨 **Dark-First React UI Platform**: Modern Linear/Stripe/Vercel-inspired developer interface featuring interactive Case Evaluators, Visual Rule Builders, Decision Explanation Trees, and Graph Viewers.
- ☁ **AWS & Serverless Ready**: Abstract repository pattern supporting local memory or AWS DynamoDB, with optional AWS Bedrock AI narrative summaries and Mangum Lambda handlers.

---

## 🏗 System Architecture & Workflows

### 1. End-to-End Platform Architecture

```mermaid
flowchart TD
  subgraph Client ["Frontend Developer Platform (React + Vite)"]
    UI["Dark-First Developer UI<br/>(Overview | Evaluator | Builder | Graph | Simulator | Audit)"]
  end

  subgraph API ["API & Routing Layer"]
    FastAPI["FastAPI App / Mangum ASGI Adapter<br/>(/api/policies | /api/evaluate | /api/decisions)"]
    CORS["Configurable CORS Middleware"]
  end

  subgraph Core ["RuleFlow Decision Core"]
    Graph["RuleDependencyGraph<br/>(DFS Cycle Detection & Topological Sort)"]
    Parser["RuleParser<br/>(Expression Tokenizer & RPN Shunting-Yard)"]
    Evaluator["RuleEvaluator<br/>(Deterministic Comparison & Evidence Generator)"]
    RuleEngine["RuleEngine<br/>(ELIGIBLE / NOT_ELIGIBLE Decision Aggregator)"]
  end

  subgraph Persistence ["Configuration-Driven Persistence"]
    Mem["Memory Repository<br/>(APP_ENV=local)"]
    DDB["AWS DynamoDB Repository<br/>(APP_ENV=aws)"]
    Bedrock["AWS Bedrock Runtime<br/>(Optional Narrative AI Summaries)"]
  end

  UI -->|HTTP REST / JSON| CORS
  CORS --> FastAPI
  FastAPI --> RuleEngine
  RuleEngine --> Graph
  RuleEngine --> Parser
  RuleEngine --> Evaluator
  RuleEngine --> Mem
  RuleEngine --> DDB
  RuleEngine -.->|Optional AI Summary| Bedrock
```

---

### 2. Decision Evaluation & Evidence Sequence

```mermaid
sequenceDiagram
  autonumber
  actor User as Candidate / API Client
  participant API as FastAPI / API Gateway
  participant Engine as RuleEngine
  participant Graph as RuleDependencyGraph
  participant Evaluator as RuleEvaluator
  participant DB as Repository (Memory / DynamoDB)
  participant AI as Bedrock (Optional)

  User->>API: POST /api/policies/{policyId}/evaluate (Case Data JSON)
  API->>Engine: Evaluate Case Request
  Engine->>Graph: Validate Cycles & Get Topological Sort
  alt Cycle Detected
    Graph-->>Engine: CircularRuleDependencyError (cycle path)
    Engine-->>API: 400 Bad Request (CIRCULAR_RULE_DEPENDENCY)
  else Valid DAG
    Graph-->>Engine: Sorted Rule Execution Order [R1, R2, R3...]
    loop For Each Rule in Topological Order
      Engine->>Evaluator: Evaluate Rule (Field, Operator, Expected, Case Data)
      Evaluator-->>Engine: DecisionEvidence (Actual, Expected, Passed, Reason)
    end
    Engine->>Engine: Aggregate Decision (ELIGIBLE if 0 failed else NOT_ELIGIBLE)
    Engine->>DB: Save Decision & Log Audit Record
    opt AI Explanation Enabled
      Engine->>AI: Format Narrative Summary (Decision Evidence)
      AI-->>Engine: Human-Readable AI Narrative
    end
    Engine-->>API: Return Decision Object + Structured Evidence
    API-->>User: 200 OK Decision Response
  end
```

---

### 3. Policy Dependency Graph vs Circular Dependency Detection

```mermaid
flowchart LR
  subgraph ValidDAG ["Valid Policy DAG (Topological Order)"]
    R1["R1: annualIncome <= 250k"] --> R4["R4: Final Eligibility (R1 AND R2 AND R3)"]
    R2["R2: cgpa >= 7.5"] --> R4
    R3["R3: attendance >= 75"] --> R4
  end

  subgraph InvalidCycle ["Circular Dependency (Rejected with Error)"]
    C1["Rule A"] -->|depends on| C2["Rule B"]
    C2 -->|depends on| C3["Rule C"]
    C3 -->|depends on| C1
  end

  classDef valid fill:#10B98115,stroke:#10B981,color:#34D399;
  classDef invalid fill:#F43F5E15,stroke:#F43F5E,color:#FB7185;
  class R1,R2,R3,R4 valid;
  class C1,C2,C3 invalid;
```

---

## 🔄 Domain Model Transformation

| Concept | Description | Key Attributes |
| :--- | :--- | :--- |
| **`Policy`** | Collection of evaluation rules representing a domain policy | `id`, `name`, `version`, `status`, `rules`, `createdAt` |
| **`Rule`** | Single deterministic condition or compound logic expression | `id`, `name`, `field`, `operator`, `expectedValue`, `expression`, `dependsOn`, `enabled` |
| **`Case`** | Candidate application or entity being evaluated | `caseId`, `data` (JSON map of inputs) |
| **`Decision`** | Deterministic result computed by RuleEngine | `id`, `policyId`, `policyVersion`, `decision` (`ELIGIBLE` / `NOT_ELIGIBLE`), `passedRules`, `failedRules` |
| **`DecisionEvidence`** | Structured explanation for rule outcome | `ruleId`, `inputField`, `actualValue`, `operator`, `expectedValue`, `passed`, `reason` |
| **`AuditRecord`** | Historical system audit entry | `id`, `policyId`, `caseId`, `decisionId`, `action`, `timestamp`, `metadata` |

---

## 💻 Interactive Developer Platform Pages

The React SPA frontend includes 10 dedicated platform screens:

1. 📊 **Overview Dashboard (`/`)**: Executive statistics, approval ratio donut chart, and recent decision audits.
2. 📋 **Policies Directory (`/policies`)**: Directory of policies with version badges, rule counts, and policy creation modals.
3. ⚙ **Policy Configuration (`/policies/:id`)**: Detailed rule list, rule management, and cycle detection alerts.
4. 🛠 **Visual Policy Builder (`/policies/:id/builder`)**: Interactive rule composer supporting `ALL` (AND), `ANY` (OR), or `SINGLE` logic with **Live Expression Preview**.
5. 🧪 **Case Evaluator (`/evaluate`)**: *Primary Demo Screen* with input forms, sample presets (`Eligible Sample`, `Ineligible Sample`), `EVALUATE CASE` trigger, and decision result badges.
6. 🌳 **Decision Explanation (`/decisions/:id/explanation`)**: *The "WHY?" Screen* with a vertical decision timeline rendering rule-by-rule evidence.
7. 🕸 **Dependency Graph (`/policies/:id/graph`)**: Graph node viewer detailing rule dependencies, cycle alerts, and topological execution order.
8. 🔄 **Policy Simulator (`/simulator`)**: Policy comparison tool comparing decision outcomes between current rules vs proposed rule modifications.
9. 📜 **Audit History (`/audit`)**: Historical audit log table with policy filters.
10. 🖥 **System Telemetry (`/system`)**: Backend API health check, ping latency monitor, and framework specs.

---

## 🚀 Quick Start Guide

### Prerequisites
- **Python 3.10+**
- **Node.js v18+** & `npm`

---

### 1. Run Backend API
```bash
# Install dependencies
pip install -r requirements.txt

# Start FastAPI dev server
uvicorn app.main:app --reload --port 8000
```
- API Documentation: `http://localhost:8000/docs`
- Health Check: `http://localhost:8000/health`

---

### 2. Run Frontend Platform
```bash
# Navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Start Vite dev server
npm run dev
```
- Frontend Platform: `http://localhost:3000` (or `http://localhost:5173`)

---

## 📦 API Reference Summary

### Evaluate Case against Policy
```http
POST /api/policies/scholarship-v1/evaluate
Content-Type: application/json

{
  "caseId": "STU-1001",
  "data": {
    "age": 20,
    "annualIncome": 180000,
    "cgpa": 8.1,
    "attendance": 86,
    "backlogs": 0
  }
}
```

#### Sample Response (`ELIGIBLE`):
```json
{
  "id": "DEC-8F92A1B3",
  "policyId": "scholarship-v1",
  "policyVersion": 1,
  "caseId": "STU-1001",
  "decision": "ELIGIBLE",
  "evaluatedAt": "2026-09-19T10:00:00Z",
  "passedRules": 5,
  "failedRules": 0,
  "rules": [
    {"name": "Minimum Age", "passed": true},
    {"name": "Maximum Income", "passed": true},
    {"name": "Minimum CGPA", "passed": true},
    {"name": "Minimum Attendance", "passed": true},
    {"name": "No Backlogs", "passed": true}
  ],
  "evidence": [
    {
      "ruleId": "attendance",
      "ruleName": "Minimum Attendance",
      "inputField": "attendance",
      "actualValue": 86,
      "operator": ">=",
      "expectedValue": 75,
      "passed": true,
      "result": "PASSED",
      "reason": "For field 'attendance': 86 >= 75 is true"
    }
  ]
}
```

---

## ⚙ AWS & Environment Configuration

Copy `.env.example` to `.env` to configure deployment modes:

```env
# Mode: 'local' (In-Memory) or 'aws' (DynamoDB)
APP_ENV=local
STORAGE_MODE=memory

# AWS Credentials & Region
AWS_REGION=us-east-1

# DynamoDB Table Names
DYNAMODB_POLICIES_TABLE=ruleflow-policies
DYNAMODB_DECISIONS_TABLE=ruleflow-decisions
DYNAMODB_AUDIT_TABLE=ruleflow-audit

# Optional Bedrock AI Explanation (Prose Summary)
AI_EXPLANATION_ENABLED=false
BEDROCK_REGION=us-east-1
BEDROCK_MODEL_ID=anthropic.claude-3-haiku-20240307-v1:0

# Frontend Base API URL
VITE_API_BASE_URL=http://localhost:8000
```

---

## 🛡 Security & Design Principles

1. **Deterministic RuleEngine**: Source of truth is always Policy + Rules + Case Data + Evaluation Engine. AI never makes decision calls.
2. **Zero Hardcoded Secrets**: All AWS credentials, table names, regions, and URLs are loaded dynamically through `app/config.py`.
3. **Frontend Security**: No AWS credentials exist in frontend code or client browser bundles.
