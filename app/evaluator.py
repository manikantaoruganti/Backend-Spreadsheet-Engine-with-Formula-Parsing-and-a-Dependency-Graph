import re
from typing import Dict, Any, List, Optional, Union, Tuple
from app.models import Rule, DecisionEvidence
from app.exceptions import InvalidOperatorError, InvalidRuleError, MissingInputFieldError
from app.parser import RuleParser

class RuleEvaluator:
    """
    Deterministic rule evaluation engine that computes decision evidence and detailed explanations.
    """

    VALID_OPERATORS = {"==", "=", "!=", ">=", "<=", ">", "<", "IN", "NOT_IN", "NOT IN"}

    @classmethod
    def evaluate_rule(
        cls,
        rule: Rule,
        case_data: Dict[str, Any],
        evaluated_rules: Dict[str, bool],
        evaluated_evidence: Dict[str, DecisionEvidence]
    ) -> DecisionEvidence:
        """
        Evaluates a single rule against case input data and previously evaluated rules.
        """
        if not rule.enabled:
            return DecisionEvidence(
                ruleId=rule.id,
                ruleName=rule.name,
                inputField=rule.field,
                actualValue=None,
                actual=None,
                operator=rule.operator,
                expectedValue=rule.expectedValue,
                expected=rule.expectedValue,
                passed=True,
                result="PASSED",
                reason="Rule is disabled (skipped)"
            )

        # 1. Simple Rule with explicitly defined field, operator, expectedValue
        if rule.field and rule.operator is not None:
            return cls._evaluate_simple_rule(rule, case_data)

        # 2. Expression Rule (or rule with expression string)
        if rule.expression and rule.expression.strip():
            return cls._evaluate_expression_rule(rule, case_data, evaluated_rules, evaluated_evidence)

        # 3. Rule depending strictly on other rules (e.g., dependsOn without expression)
        if rule.dependsOn:
            return cls._evaluate_dependent_rule(rule, evaluated_rules, evaluated_evidence)

        # Fallback if rule has no criteria
        return DecisionEvidence(
            ruleId=rule.id,
            ruleName=rule.name,
            inputField=None,
            actualValue=None,
            actual=None,
            operator=None,
            expectedValue=None,
            expected=None,
            passed=True,
            result="PASSED",
            reason="Rule has no conditional expressions (default pass)"
        )

    @classmethod
    def _evaluate_simple_rule(cls, rule: Rule, case_data: Dict[str, Any]) -> DecisionEvidence:
        field = rule.field
        op = rule.operator.strip().upper() if rule.operator else "=="
        expected = rule.expectedValue

        if field not in case_data:
            return DecisionEvidence(
                ruleId=rule.id,
                ruleName=rule.name,
                inputField=field,
                actualValue=None,
                actual=None,
                operator=op,
                expectedValue=expected,
                expected=expected,
                passed=False,
                result="FAILED",
                reason=f"Field '{field}' is missing in input case data"
            )

        actual = case_data[field]
        passed, reason = cls.compare_values(actual, op, expected, field_name=field)

        return DecisionEvidence(
            ruleId=rule.id,
            ruleName=rule.name,
            inputField=field,
            actualValue=actual,
            actual=actual,
            operator=op,
            expectedValue=expected,
            expected=expected,
            passed=passed,
            result="PASSED" if passed else "FAILED",
            reason=reason
        )

    @classmethod
    def _evaluate_expression_rule(
        cls,
        rule: Rule,
        case_data: Dict[str, Any],
        evaluated_rules: Dict[str, bool],
        evaluated_evidence: Dict[str, DecisionEvidence]
    ) -> DecisionEvidence:
        expr = rule.expression.strip()

        # Check if expression is a simple comparison like "annualIncome <= 250000"
        try:
            parsed = RuleParser.parse_simple_expression(expr)
            field = parsed["field"]
            op = parsed["operator"]
            expected = parsed["expectedValue"]

            if field in case_data:
                actual = case_data[field]
                passed, reason = cls.compare_values(actual, op, expected, field_name=field)
                return DecisionEvidence(
                    ruleId=rule.id,
                    ruleName=rule.name,
                    inputField=field,
                    actualValue=actual,
                    actual=actual,
                    operator=op,
                    expectedValue=expected,
                    expected=expected,
                    passed=passed,
                    result="PASSED" if passed else "FAILED",
                    reason=reason
                )
            elif field in evaluated_rules:
                actual = evaluated_rules[field]
                passed, reason = cls.compare_values(actual, op, expected, field_name=field)
                return DecisionEvidence(
                    ruleId=rule.id,
                    ruleName=rule.name,
                    inputField=field,
                    actualValue=actual,
                    actual=actual,
                    operator=op,
                    expectedValue=expected,
                    expected=expected,
                    passed=passed,
                    result="PASSED" if passed else "FAILED",
                    reason=reason
                )
            else:
                return DecisionEvidence(
                    ruleId=rule.id,
                    ruleName=rule.name,
                    inputField=field,
                    actualValue=None,
                    actual=None,
                    operator=op,
                    expectedValue=expected,
                    expected=expected,
                    passed=False,
                    result="FAILED",
                    reason=f"Field '{field}' is missing in input case data"
                )
        except Exception:
            pass  # Not a simple binary expression, try compound/logical parsing below

        # Compound expression evaluation (e.g. "R1 AND R2", "income <= 250000 AND cgpa >= 7.5")
        passed, reason, primary_field, actual_val, op_val, exp_val = cls._evaluate_compound_expression(
            rule, expr, case_data, evaluated_rules, evaluated_evidence
        )

        return DecisionEvidence(
            ruleId=rule.id,
            ruleName=rule.name,
            inputField=primary_field or rule.field,
            actualValue=actual_val,
            actual=actual_val,
            operator=op_val or rule.operator,
            expectedValue=exp_val or rule.expectedValue,
            expected=exp_val or rule.expectedValue,
            passed=passed,
            result="PASSED" if passed else "FAILED",
            reason=reason
        )

    @classmethod
    def _evaluate_dependent_rule(
        cls,
        rule: Rule,
        evaluated_rules: Dict[str, bool],
        evaluated_evidence: Dict[str, DecisionEvidence]
    ) -> DecisionEvidence:
        deps = rule.dependsOn
        all_passed = True
        reasons = []

        for dep_id in deps:
            dep_pass = evaluated_rules.get(dep_id, False)
            dep_ev = evaluated_evidence.get(dep_id)
            dep_name = dep_ev.ruleName if dep_ev else dep_id
            if not dep_pass:
                all_passed = False
                reasons.append(f"Dependent rule '{dep_name}' FAILED")
            else:
                reasons.append(f"Dependent rule '{dep_name}' PASSED")

        result_reason = "All dependent rules passed" if all_passed else "; ".join(reasons)
        return DecisionEvidence(
            ruleId=rule.id,
            ruleName=rule.name,
            inputField=None,
            actualValue=None,
            actual=None,
            operator="AND",
            expectedValue=True,
            expected=True,
            passed=all_passed,
            result="PASSED" if all_passed else "FAILED",
            reason=result_reason
        )

    @classmethod
    def _evaluate_compound_expression(
        cls,
        rule: Rule,
        expr: str,
        case_data: Dict[str, Any],
        evaluated_rules: Dict[str, bool],
        evaluated_evidence: Dict[str, DecisionEvidence]
    ) -> Tuple[bool, str, Optional[str], Any, Optional[str], Any]:
        """
        Evaluates compound expressions containing AND, OR, NOT operators.
        Returns (passed, reason, input_field, actual_value, operator, expected_value)
        """
        # Replace rule references with boolean outcomes
        tokens = re.split(r'(\bAND\b|\bOR\b|\bNOT\b|\&\&|\|\||\!|\(|\))', expr, flags=re.IGNORECASE)
        processed_parts = []
        details = []
        primary_field = None
        actual_val = None
        op_val = None
        exp_val = None

        for token in tokens:
            stripped = token.strip()
            if not stripped:
                continue
            if stripped.upper() in {"AND", "OR", "NOT", "&&", "||", "!", "(", ")"}:
                processed_parts.append(stripped.upper())
            elif stripped in evaluated_rules:
                res = evaluated_rules[stripped]
                processed_parts.append(str(res))
                ev = evaluated_evidence.get(stripped)
                name = ev.ruleName if ev else stripped
                details.append(f"{name}: {'PASSED' if res else 'FAILED'}")
            else:
                # Try evaluating as simple condition
                try:
                    parsed = RuleParser.parse_simple_expression(stripped)
                    f_name = parsed["field"]
                    f_op = parsed["operator"]
                    f_exp = parsed["expectedValue"]
                    primary_field = primary_field or f_name
                    op_val = op_val or f_op
                    exp_val = exp_val or f_exp

                    if f_name in case_data:
                        act = case_data[f_name]
                        actual_val = actual_val or act
                        sub_pass, sub_reason = cls.compare_values(act, f_op, f_exp, field_name=f_name)
                        processed_parts.append(str(sub_pass))
                        details.append(sub_reason)
                    else:
                        processed_parts.append("False")
                        details.append(f"Field '{f_name}' missing")
                except Exception:
                    # Identifier variable or raw bool
                    if stripped.lower() in ('true', 'false'):
                        processed_parts.append(stripped.capitalize())
                    elif stripped in case_data:
                        val = bool(case_data[stripped])
                        processed_parts.append(str(val))
                        details.append(f"{stripped}={case_data[stripped]}")
                    else:
                        processed_parts.append("False")
                        details.append(f"Unknown token '{stripped}'")

        # Evaluate python boolean string safety
        eval_str = " ".join(processed_parts)
        eval_str = eval_str.replace("AND", "and").replace("OR", "or").replace("NOT", "not")
        eval_str = eval_str.replace("&&", "and").replace("||", "or").replace("!", "not ")

        try:
            passed = bool(eval(eval_str, {"__builtins__": None}, {}))
        except Exception:
            passed = False
            details.append(f"Failed to evaluate expression syntax: {expr}")

        if passed:
            reason = f"Expression '{expr}' evaluated to true"
        else:
            reason = f"Expression '{expr}' evaluated to false ({'; '.join(details)})"

        return passed, reason, primary_field, actual_val, op_val, exp_val

    @classmethod
    def compare_values(cls, actual: Any, operator: str, expected: Any, field_name: str = "") -> Tuple[bool, str]:
        """
        Executes a deterministic comparison between actual and expected values.
        """
        op = operator.upper().strip()
        if op == "=":
            op = "=="

        if op not in cls.VALID_OPERATORS:
            raise InvalidOperatorError(operator)

        # Normalize number types if both numeric
        if isinstance(actual, (int, float)) and isinstance(expected, (int, float)):
            actual_num = float(actual)
            expected_num = float(expected)
        else:
            actual_num = actual
            expected_num = expected

        try:
            if op == "==":
                passed = (actual == expected)
            elif op == "!=":
                passed = (actual != expected)
            elif op == ">":
                passed = (actual_num > expected_num)
            elif op == ">=":
                passed = (actual_num >= expected_num)
            elif op == "<":
                passed = (actual_num < expected_num)
            elif op == "<=":
                passed = (actual_num <= expected_num)
            elif op == "IN":
                if isinstance(expected, (list, tuple, set)):
                    passed = actual in expected
                elif isinstance(expected, str):
                    passed = str(actual) in expected
                else:
                    passed = False
            elif op in ("NOT_IN", "NOT IN"):
                if isinstance(expected, (list, tuple, set)):
                    passed = actual not in expected
                elif isinstance(expected, str):
                    passed = str(actual) not in expected
                else:
                    passed = True
            else:
                passed = False
        except Exception as e:
            return False, f"Comparison error ({actual} {op} {expected}): {str(e)}"

        status_str = "true" if passed else "false"
        field_prefix = f"For field '{field_name}': " if field_name else ""
        reason = f"{field_prefix}{actual} {op} {expected} is {status_str}"

        return passed, reason