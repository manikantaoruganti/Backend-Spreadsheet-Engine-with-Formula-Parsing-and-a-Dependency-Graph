from typing import Dict, List, Optional, Any
from datetime import datetime
import uuid

from app.models import (
    Policy, PolicyCreate, PolicyUpdate,
    Rule, RuleCreate, RuleUpdate,
    CaseEvaluationRequest, Decision, DecisionEvidence,
    AuditRecord, SimulationRequest, SimulationResponse, GraphResponse
)
from app.exceptions import (
    PolicyNotFoundError, RuleNotFoundError, DecisionNotFoundError,
    CircularRuleDependencyError, InvalidRuleError, InvalidPolicyError
)
from app.graph import RuleDependencyGraph
from app.engine import RuleEngine
from app.parser import RuleParser
from app.repository import get_repository, BasePolicyRepository
from app.bedrock_service import BedrockExplanationService
from app.config import settings

class PolicyService:
    """
    Service managing Policy lifecycles, Rule configurations, Versioning, Case Evaluations,
    Graph Inspections, Policy Simulations, and Audit Trail persistence.
    Uses centralized configuration and abstract repository (Memory or AWS DynamoDB).
    """

    def __init__(self, repo: Optional[BasePolicyRepository] = None):
        self.repo = repo or get_repository()
        self.bedrock = BedrockExplanationService()

    def _log_audit(self, action: str, policy_id: str, case_id: Optional[str] = None, decision_id: Optional[str] = None, metadata: Optional[Dict[str, Any]] = None):
        record = AuditRecord(
            id=f"AUD-{uuid.uuid4().hex[:10].upper()}",
            policyId=policy_id,
            caseId=case_id,
            decisionId=decision_id,
            action=action,
            timestamp=datetime.utcnow().isoformat() + "Z",
            metadata=metadata or {}
        )
        self.repo.save_audit(record)

    def _build_rule(self, rule_input: RuleCreate, policy_id: str, index: int) -> Rule:
        rule_id = rule_input.id or f"rule-{index+1}"
        expected_val = rule_input.expectedValue if rule_input.expectedValue is not None else rule_input.value
        rule_type = rule_input.ruleType or ("EXPRESSION" if rule_input.expression else "SIMPLE")

        return Rule(
            id=rule_id,
            policyId=policy_id,
            name=rule_input.name,
            description=rule_input.description,
            expression=rule_input.expression,
            operator=rule_input.operator,
            field=rule_input.field,
            expectedValue=expected_val,
            ruleType=rule_type,
            dependsOn=rule_input.dependsOn,
            priority=rule_input.priority,
            enabled=rule_input.enabled
        )

    def _validate_policy_graph(self, policy: Policy):
        graph = RuleDependencyGraph()
        rule_map = {r.id: r for r in policy.rules}
        known_ids = set(rule_map.keys())

        for r in policy.rules:
            deps = set(r.dependsOn) if r.dependsOn else set()
            if r.expression:
                _, expr_deps = RuleParser.extract_references(r.expression, known_rule_ids=known_ids)
                deps.update(expr_deps)
            graph.add_rule(r.id, deps)

        graph.validate_no_cycles()

    def create_policy(self, policy_create: PolicyCreate) -> Policy:
        policy_id = policy_create.id or f"pol-{uuid.uuid4().hex[:8]}"
        now = datetime.utcnow().isoformat() + "Z"

        rules: List[Rule] = []
        for i, r_in in enumerate(policy_create.rules):
            rule = self._build_rule(r_in, policy_id, i)
            rules.append(rule)

        policy = Policy(
            id=policy_id,
            name=policy_create.name,
            description=policy_create.description,
            version=1,
            status="ACTIVE",
            rules=rules,
            createdAt=now,
            updatedAt=now
        )

        self._validate_policy_graph(policy)
        self.repo.save_policy(policy)
        self._log_audit("POLICY_CREATED", policy_id=policy_id, metadata={"ruleCount": len(rules)})
        return policy

    def list_policies(self) -> List[Policy]:
        return self.repo.list_policies()

    def get_policy(self, policy_id: str) -> Policy:
        policy = self.repo.get_policy(policy_id)
        if not policy:
            raise PolicyNotFoundError(policy_id)
        return policy

    def create_rule(self, policy_id: str, rule_create: RuleCreate) -> Rule:
        policy = self.get_policy(policy_id)
        new_rule = self._build_rule(rule_create, policy_id, len(policy.rules))

        if any(r.id == new_rule.id for r in policy.rules):
            raise InvalidRuleError(f"Rule with ID '{new_rule.id}' already exists in policy '{policy_id}'.")

        policy.rules.append(new_rule)

        try:
            self._validate_policy_graph(policy)
        except CircularRuleDependencyError as e:
            policy.rules.pop()  # Revert
            raise e

        policy.version += 1
        policy.updatedAt = datetime.utcnow().isoformat() + "Z"
        self.repo.save_policy(policy)
        self._log_audit("RULE_CREATED", policy_id=policy_id, metadata={"ruleId": new_rule.id, "newVersion": policy.version})
        return new_rule

    def update_rule(self, rule_id: str, rule_update: RuleUpdate) -> Rule:
        policies = self.list_policies()
        target_policy: Optional[Policy] = None
        target_rule: Optional[Rule] = None

        for p in policies:
            for r in p.rules:
                if r.id == rule_id:
                    target_policy = p
                    target_rule = r
                    break
            if target_rule:
                break

        if not target_rule or not target_policy:
            raise RuleNotFoundError(rule_id)

        backup = target_rule.model_copy()

        if rule_update.name is not None:
            target_rule.name = rule_update.name
        if rule_update.description is not None:
            target_rule.description = rule_update.description
        if rule_update.expression is not None:
            target_rule.expression = rule_update.expression
        if rule_update.operator is not None:
            target_rule.operator = rule_update.operator
        if rule_update.field is not None:
            target_rule.field = rule_update.field
        if rule_update.expectedValue is not None or rule_update.value is not None:
            target_rule.expectedValue = rule_update.expectedValue if rule_update.expectedValue is not None else rule_update.value
        if rule_update.ruleType is not None:
            target_rule.ruleType = rule_update.ruleType
        if rule_update.dependsOn is not None:
            target_rule.dependsOn = rule_update.dependsOn
        if rule_update.priority is not None:
            target_rule.priority = rule_update.priority
        if rule_update.enabled is not None:
            target_rule.enabled = rule_update.enabled

        try:
            self._validate_policy_graph(target_policy)
        except CircularRuleDependencyError as e:
            idx = target_policy.rules.index(target_rule)
            target_policy.rules[idx] = backup
            raise e

        target_policy.version += 1
        target_policy.updatedAt = datetime.utcnow().isoformat() + "Z"
        self.repo.save_policy(target_policy)
        self._log_audit("RULE_UPDATED", policy_id=target_policy.id, metadata={"ruleId": rule_id, "newVersion": target_policy.version})
        return target_rule

    def delete_rule(self, rule_id: str):
        policies = self.list_policies()
        target_policy: Optional[Policy] = None
        target_rule: Optional[Rule] = None

        for p in policies:
            for r in p.rules:
                if r.id == rule_id:
                    target_policy = p
                    target_rule = r
                    break
            if target_rule:
                break

        if not target_rule or not target_policy:
            raise RuleNotFoundError(rule_id)

        target_policy.rules.remove(target_rule)
        target_policy.version += 1
        target_policy.updatedAt = datetime.utcnow().isoformat() + "Z"
        self.repo.save_policy(target_policy)
        self._log_audit("RULE_DELETED", policy_id=target_policy.id, metadata={"ruleId": rule_id, "newVersion": target_policy.version})

    def evaluate_case(self, policy_id: str, case_request: CaseEvaluationRequest) -> Decision:
        policy = self.get_policy(policy_id)
        decision = RuleEngine.evaluate_policy(policy, case_request)
        self.repo.save_decision(decision)
        self._log_audit(
            action="POLICY_EVALUATED",
            policy_id=policy_id,
            case_id=decision.caseId,
            decision_id=decision.id,
            metadata={"decision": decision.decision, "policyVersion": decision.policyVersion}
        )
        return decision

    def get_decision(self, decision_id: str) -> Decision:
        decision = self.repo.get_decision(decision_id)
        if not decision:
            raise DecisionNotFoundError(decision_id)
        return decision

    def get_decision_explanation(self, decision_id: str) -> Dict[str, Any]:
        decision = self.get_decision(decision_id)
        policy = self.repo.get_policy(decision.policyId)

        ai_summary = self.bedrock.generate_explanation(decision)

        return {
            "decisionId": decision.id,
            "policyId": decision.policyId,
            "policyName": policy.name if policy else "Unknown",
            "policyVersion": decision.policyVersion,
            "caseId": decision.caseId,
            "decision": decision.decision,
            "passedRules": decision.passedRules,
            "failedRules": decision.failedRules,
            "rulesSummary": decision.rules,
            "evidence": decision.evidence,
            "aiNarrativeExplanation": ai_summary
        }

    def get_policy_graph(self, policy_id: str) -> GraphResponse:
        policy = self.get_policy(policy_id)
        graph = RuleDependencyGraph()
        rule_map = {r.id: r for r in policy.rules}
        known_ids = set(rule_map.keys())

        nodes: List[Dict[str, Any]] = []
        edges: List[Dict[str, str]] = []

        for r in policy.rules:
            nodes.append({
                "id": r.id,
                "name": r.name,
                "ruleType": r.ruleType,
                "field": r.field,
                "operator": r.operator,
                "enabled": r.enabled
            })

            deps = set(r.dependsOn) if r.dependsOn else set()
            if r.expression:
                _, expr_deps = RuleParser.extract_references(r.expression, known_rule_ids=known_ids)
                deps.update(expr_deps)

            graph.add_rule(r.id, deps)
            for dep in deps:
                edges.append({"source": dep, "target": r.id})

        cycle = graph.detect_cycle()
        has_cycle = cycle is not None
        topological_order = []
        if not has_cycle:
            topological_order = graph.topological_sort()

        return GraphResponse(
            policyId=policy_id,
            nodes=nodes,
            edges=edges,
            topologicalOrder=topological_order,
            hasCycle=has_cycle,
            cycle=cycle
        )

    def simulate_policy(self, policy_id: str, sim_req: SimulationRequest) -> SimulationResponse:
        current_policy = self.get_policy(policy_id)

        if sim_req.proposedRules is not None:
            proposed_rules = [
                self._build_rule(r_in, policy_id, i)
                for i, r_in in enumerate(sim_req.proposedRules)
            ]
            proposed_policy = Policy(
                id=f"{policy_id}-sim",
                name=f"{current_policy.name} (Simulation)",
                version=current_policy.version + 1,
                rules=proposed_rules,
                createdAt=current_policy.createdAt,
                updatedAt=datetime.utcnow().isoformat() + "Z"
            )
        else:
            proposed_policy = current_policy

        before_eligible = 0
        before_not_eligible = 0
        after_eligible = 0
        after_not_eligible = 0
        changed_count = 0
        details = []

        for i, c in enumerate(sim_req.cases):
            case_id = c.get("caseId") or f"SIM-CASE-{i+1}"
            data = c.get("data") or c.get("inputData") or c
            req = CaseEvaluationRequest(caseId=case_id, data=data)

            res_before = RuleEngine.evaluate_policy(current_policy, req)
            res_after = RuleEngine.evaluate_policy(proposed_policy, req)

            if res_before.decision == "ELIGIBLE":
                before_eligible += 1
            else:
                before_not_eligible += 1

            if res_after.decision == "ELIGIBLE":
                after_eligible += 1
            else:
                after_not_eligible += 1

            changed = (res_before.decision != res_after.decision)
            if changed:
                changed_count += 1

            details.append({
                "caseId": case_id,
                "beforeDecision": res_before.decision,
                "afterDecision": res_after.decision,
                "changed": changed,
                "beforeFailedRules": res_before.failedRules,
                "afterFailedRules": res_after.failedRules
            })

        self._log_audit(
            action="SIMULATION_RUN",
            policy_id=policy_id,
            metadata={"casesCount": len(sim_req.cases), "changedCases": changed_count}
        )

        return SimulationResponse(
            before={"eligible": before_eligible, "notEligible": before_not_eligible, "total": len(sim_req.cases)},
            after={"eligible": after_eligible, "notEligible": after_not_eligible, "total": len(sim_req.cases)},
            changedCases=changed_count,
            details=details
        )

    def get_audit_history(self, policy_id: Optional[str] = None) -> List[AuditRecord]:
        return self.repo.get_audit_history(policy_id)
