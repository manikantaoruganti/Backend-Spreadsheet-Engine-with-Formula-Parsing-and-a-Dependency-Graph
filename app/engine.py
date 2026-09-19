from typing import Dict, Any, List, Optional, Tuple
from datetime import datetime
import uuid

from app.models import Policy, Rule, Decision, DecisionEvidence, CaseEvaluationRequest
from app.graph import RuleDependencyGraph
from app.evaluator import RuleEvaluator
from app.parser import RuleParser
from app.exceptions import CircularRuleDependencyError, PolicyEvaluationError

class RuleEngine:
    """
    Deterministic policy evaluation engine.
    Constructs rule dependency graph, validates against circular dependencies,
    evaluates rules in topological order, and computes structured decisions with complete evidence.
    """

    @classmethod
    def evaluate_policy(cls, policy: Policy, case_request: CaseEvaluationRequest) -> Decision:
        """
        Evaluates a case against a policy deterministically.
        """
        case_data = case_request.data or case_request.inputData or {}
        case_id = case_request.caseId or f"CASE-{uuid.uuid4().hex[:8].upper()}"

        # 1. Build Dependency Graph
        graph = RuleDependencyGraph()
        rule_map: Dict[str, Rule] = {rule.id: rule for rule in policy.rules}
        known_rule_ids = set(rule_map.keys())

        for rule in policy.rules:
            # Combine explicit dependsOn and referenced rules in expression
            deps = set(rule.dependsOn) if rule.dependsOn else set()
            if rule.expression:
                _, expr_deps = RuleParser.extract_references(rule.expression, known_rule_ids=known_rule_ids)
                deps.update(expr_deps)
            # Add to graph
            graph.add_rule(rule.id, deps)

        # 2. Check for Circular Dependencies
        graph.validate_no_cycles()

        # 3. Get Topological Sort Order for deterministic evaluation
        topological_order = graph.topological_sort()

        # 4. Evaluate Rules in Topological Order
        evaluated_rules: Dict[str, bool] = {}
        evaluated_evidence: Dict[str, DecisionEvidence] = {}
        rule_summaries: List[Dict[str, Any]] = []

        passed_count = 0
        failed_count = 0

        for rule_id in topological_order:
            rule = rule_map.get(rule_id)
            if not rule:
                continue

            evidence = RuleEvaluator.evaluate_rule(
                rule=rule,
                case_data=case_data,
                evaluated_rules=evaluated_rules,
                evaluated_evidence=evaluated_evidence
            )

            evaluated_rules[rule.id] = evidence.passed
            evaluated_evidence[rule.id] = evidence

            if evidence.passed:
                passed_count += 1
            else:
                failed_count += 1

            rule_summaries.append({
                "ruleId": rule.id,
                "name": rule.name,
                "passed": evidence.passed,
                "status": "PASSED" if evidence.passed else "FAILED"
            })

        # 5. Determine Overall Decision
        # Decision is ELIGIBLE if all enabled rules pass, else NOT_ELIGIBLE
        overall_decision = "ELIGIBLE" if failed_count == 0 else "NOT_ELIGIBLE"

        decision_id = f"DEC-{uuid.uuid4().hex[:12].upper()}"
        timestamp = datetime.utcnow().isoformat() + "Z"

        # Attach decisionId to evidence items
        evidence_list: List[DecisionEvidence] = []
        for rule_id in topological_order:
            if rule_id in evaluated_evidence:
                ev = evaluated_evidence[rule_id]
                ev.decisionId = decision_id
                evidence_list.append(ev)

        return Decision(
            id=decision_id,
            policyId=policy.id,
            policyVersion=policy.version,
            caseId=case_id,
            decision=overall_decision,
            evaluatedAt=timestamp,
            passedRules=passed_count,
            failedRules=failed_count,
            rules=rule_summaries,
            evidence=evidence_list
        )
