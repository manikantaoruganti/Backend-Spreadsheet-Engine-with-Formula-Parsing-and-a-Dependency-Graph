from fastapi import FastAPI, HTTPException, status, Query
from fastapi.middleware.cors import CORSMiddleware
from typing import List, Optional, Dict, Any

from app.models import (
    Policy, PolicyCreate, PolicyUpdate,
    Rule, RuleCreate, RuleUpdate,
    CaseEvaluationRequest, Decision, DecisionEvidence,
    AuditRecord, SimulationRequest, SimulationResponse, GraphResponse
)
from app.policy_service import PolicyService
from app.config import settings
from app.exceptions import RuleFlowException

app = FastAPI(
    title="RULEFLOW: Policy & Eligibility Decision Engine API",
    description="Deterministic, explainable rule-based policy decision engine with dependency graphs, circular dependency detection, versioning, audit trail, simulations, and AWS DynamoDB/Bedrock integration.",
    version="2.0.0"
)

# Configurable CORS Middleware
origins = [
    "http://localhost:3000",
    "http://localhost:5173",
    "http://127.0.0.1:3000",
    "http://127.0.0.1:5173",
]
if settings.api.frontend_url:
    origins.append(settings.api.frontend_url)

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

try:
    from mangum import Mangum
    handler = Mangum(app)
except ImportError:
    handler = None



policy_service = PolicyService()

# Seed default policies on startup if running in local memory mode and empty
@app.on_event("startup")
def seed_default_policies():
    try:
        existing = policy_service.list_policies()
        if len(existing) == 0:
            scholarship_policy = PolicyCreate(
                id="scholarship-v1",
                name="Scholarship Eligibility Policy",
                description="Eligibility criteria for student merit-and-need scholarship award",
                rules=[
                    RuleCreate(id="age", name="Minimum Age", field="age", operator=">=", expectedValue=18),
                    RuleCreate(id="income", name="Maximum Income", field="annualIncome", operator="<=", expectedValue=250000),
                    RuleCreate(id="cgpa", name="Minimum CGPA", field="cgpa", operator=">=", expectedValue=7.5),
                    RuleCreate(id="attendance", name="Minimum Attendance", field="attendance", operator="=", expectedValue=75),
                    RuleCreate(id="backlogs", name="No Backlogs", field="backlogs", operator="==", expectedValue=0)
                ]
            )
            policy_service.create_policy(scholarship_policy)
    except Exception:
        pass


@app.get("/health", summary="Health Check")
async def health_check():
    return {
        "status": "healthy",
        "service": "RuleFlow Engine",
        "appEnv": settings.app_env,
        "storageMode": settings.storage_mode
    }


@app.get("/api/config", summary="Get Sanitized Engine Configuration")
async def get_config():
    """Returns safe, sanitized system configuration without exposing any AWS credentials."""
    return settings.get_sanitized()


@app.post("/api/policies", response_model=Policy, status_code=status.HTTP_201_CREATED, summary="Create Policy")
async def create_policy(policy_input: PolicyCreate):
    return policy_service.create_policy(policy_input)


@app.get("/api/policies", response_model=List[Policy], summary="List Policies")
async def list_policies():
    return policy_service.list_policies()


@app.get("/api/policies/{policyId}", response_model=Policy, summary="Get Policy Details")
async def get_policy(policyId: str):
    return policy_service.get_policy(policyId)


@app.post("/api/policies/{policyId}/rules", response_model=Rule, status_code=status.HTTP_201_CREATED, summary="Create Rule in Policy")
async def create_rule(policyId: str, rule_input: RuleCreate):
    return policy_service.create_rule(policyId, rule_input)


@app.put("/api/rules/{ruleId}", response_model=Rule, summary="Update Rule")
async def update_rule(ruleId: str, rule_input: RuleUpdate):
    return policy_service.update_rule(ruleId, rule_input)


@app.delete("/api/rules/{ruleId}", status_code=status.HTTP_200_OK, summary="Delete Rule")
async def delete_rule(ruleId: str):
    policy_service.delete_rule(ruleId)
    return {"status": "success", "message": f"Rule '{ruleId}' deleted successfully."}


@app.post("/api/policies/{policyId}/evaluate", response_model=Decision, summary="Evaluate Case against Policy")
async def evaluate_case(policyId: str, case_input: CaseEvaluationRequest):
    return policy_service.evaluate_case(policyId, case_input)


@app.get("/api/decisions/{decisionId}", response_model=Decision, summary="Get Decision Details")
async def get_decision(decisionId: str):
    return policy_service.get_decision(decisionId)


@app.get("/api/decisions/{decisionId}/explanation", summary="Get Decision Structured Explanation")
async def get_decision_explanation(decisionId: str):
    return policy_service.get_decision_explanation(decisionId)


@app.get("/api/policies/{policyId}/graph", response_model=GraphResponse, summary="Get Policy Dependency Graph")
async def get_policy_graph(policyId: str):
    return policy_service.get_policy_graph(policyId)


@app.post("/api/policies/{policyId}/simulate", response_model=SimulationResponse, summary="Run Policy Simulation")
async def simulate_policy(policyId: str, sim_input: SimulationRequest):
    return policy_service.simulate_policy(policyId, sim_input)


@app.get("/api/audit", response_model=List[AuditRecord], summary="Get Decision/Audit History")
async def get_audit_history(policyId: Optional[str] = Query(None)):
    return policy_service.get_audit_history(policyId)

