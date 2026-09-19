from pydantic import BaseModel, Field, model_validator
from typing import Union, Set, List, Dict, Any, Optional
from datetime import datetime
import uuid

class RuleCreate(BaseModel):
    id: Optional[str] = None
    name: str
    description: Optional[str] = None
    expression: Optional[str] = None
    operator: Optional[str] = None
    field: Optional[str] = None
    expectedValue: Optional[Any] = None
    value: Optional[Any] = None  # Alias support for value
    ruleType: Optional[str] = None
    dependsOn: List[str] = Field(default_factory=list)
    priority: int = 0
    enabled: bool = True

    @model_validator(mode='before')
    @classmethod
    def populate_expected_value(cls, data: Any) -> Any:
        if isinstance(data, dict):
            if 'value' in data and data.get('expectedValue') is None:
                data['expectedValue'] = data['value']
            elif 'expectedValue' in data and data.get('value') is None:
                data['value'] = data['expectedValue']
        return data

class RuleUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    expression: Optional[str] = None
    operator: Optional[str] = None
    field: Optional[str] = None
    expectedValue: Optional[Any] = None
    value: Optional[Any] = None
    ruleType: Optional[str] = None
    dependsOn: Optional[List[str]] = None
    priority: Optional[int] = None
    enabled: Optional[bool] = None

    @model_validator(mode='before')
    @classmethod
    def populate_expected_value(cls, data: Any) -> Any:
        if isinstance(data, dict):
            if 'value' in data and data.get('expectedValue') is None:
                data['expectedValue'] = data['value']
            elif 'expectedValue' in data and data.get('value') is None:
                data['value'] = data['expectedValue']
        return data

class Rule(BaseModel):
    id: str
    policyId: Optional[str] = None
    name: str
    description: Optional[str] = None
    expression: Optional[str] = None
    operator: Optional[str] = None
    field: Optional[str] = None
    expectedValue: Optional[Any] = None
    ruleType: str = "SIMPLE"  # SIMPLE, EXPRESSION, COMPOSITE
    dependsOn: List[str] = Field(default_factory=list)
    priority: int = 0
    enabled: bool = True

class PolicyCreate(BaseModel):
    id: Optional[str] = None
    name: str
    description: Optional[str] = None
    rules: List[RuleCreate] = Field(default_factory=list)

class PolicyUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = None

class Policy(BaseModel):
    id: str
    name: str
    description: Optional[str] = None
    version: int = 1
    status: str = "ACTIVE"
    rules: List[Rule] = Field(default_factory=list)
    createdAt: str
    updatedAt: str

class CaseEvaluationRequest(BaseModel):
    caseId: Optional[str] = None
    data: Dict[str, Any] = Field(default_factory=dict)
    inputData: Optional[Dict[str, Any]] = None  # Alias support

    @model_validator(mode='before')
    @classmethod
    def populate_data(cls, data: Any) -> Any:
        if isinstance(data, dict):
            if 'inputData' in data and not data.get('data'):
                data['data'] = data['inputData']
            elif 'data' in data and not data.get('inputData'):
                data['inputData'] = data['data']
        return data

class DecisionEvidence(BaseModel):
    decisionId: Optional[str] = None
    ruleId: str
    ruleName: str
    inputField: Optional[str] = None
    actualValue: Optional[Any] = None
    actual: Optional[Any] = None
    operator: Optional[str] = None
    expectedValue: Optional[Any] = None
    expected: Optional[Any] = None
    passed: bool
    result: str  # PASSED or FAILED
    reason: str

    @model_validator(mode='before')
    @classmethod
    def sync_actual_expected(cls, data: Any) -> Any:
        if isinstance(data, dict):
            if 'actualValue' in data and data.get('actual') is None:
                data['actual'] = data['actualValue']
            elif 'actual' in data and data.get('actualValue') is None:
                data['actualValue'] = data['actual']

            if 'expectedValue' in data and data.get('expected') is None:
                data['expected'] = data['expectedValue']
            elif 'expected' in data and data.get('expectedValue') is None:
                data['expectedValue'] = data['expected']
        return data

class DecisionRuleSummary(BaseModel):
    ruleId: Optional[str] = None
    name: str
    passed: bool
    status: Optional[str] = None

class Decision(BaseModel):
    id: str
    policyId: str
    policyVersion: int
    caseId: Optional[str] = None
    decision: str  # ELIGIBLE or NOT_ELIGIBLE
    evaluatedAt: str
    passedRules: int
    failedRules: int
    rules: List[Dict[str, Any]]
    evidence: List[DecisionEvidence]

class AuditRecord(BaseModel):
    id: str
    policyId: str
    caseId: Optional[str] = None
    decisionId: Optional[str] = None
    action: str
    timestamp: str
    metadata: Dict[str, Any] = Field(default_factory=dict)

class SimulationRequest(BaseModel):
    cases: List[Dict[str, Any]] = Field(default_factory=list)
    proposedRules: Optional[List[RuleCreate]] = None

class SimulationResponse(BaseModel):
    before: Dict[str, Any]
    after: Dict[str, Any]
    changedCases: int
    details: List[Dict[str, Any]] = Field(default_factory=list)

class GraphResponse(BaseModel):
    policyId: str
    nodes: List[Dict[str, Any]]
    edges: List[Dict[str, str]]
    topologicalOrder: List[str]
    hasCycle: bool
    cycle: Optional[List[str]] = None
