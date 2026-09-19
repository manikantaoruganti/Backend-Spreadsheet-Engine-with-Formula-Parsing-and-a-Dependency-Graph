from typing import List, Optional, Any
from fastapi import HTTPException, status

class RuleFlowException(HTTPException):
    def __init__(self, status_code: int, error_code: str, message: str, details: Optional[Any] = None):
        self.error_code = error_code
        self.message = message
        self.details = details
        detail_payload = {
            "error": error_code,
            "message": message
        }
        if details is not None:
            if isinstance(details, dict):
                detail_payload.update(details)
            else:
                detail_payload["details"] = details
        super().__init__(status_code=status_code, detail=detail_payload)

class PolicyNotFoundError(RuleFlowException):
    def __init__(self, policy_id: str):
        super().__init__(
            status_code=status.HTTP_404_NOT_FOUND,
            error_code="POLICY_NOT_FOUND",
            message=f"Policy with ID '{policy_id}' was not found."
        )

class RuleNotFoundError(RuleFlowException):
    def __init__(self, rule_id: str):
        super().__init__(
            status_code=status.HTTP_404_NOT_FOUND,
            error_code="RULE_NOT_FOUND",
            message=f"Rule with ID '{rule_id}' was not found."
        )

class DecisionNotFoundError(RuleFlowException):
    def __init__(self, decision_id: str):
        super().__init__(
            status_code=status.HTTP_404_NOT_FOUND,
            error_code="DECISION_NOT_FOUND",
            message=f"Decision with ID '{decision_id}' was not found."
        )

class InvalidRuleError(RuleFlowException):
    def __init__(self, message: str, details: Optional[Any] = None):
        super().__init__(
            status_code=status.HTTP_400_BAD_REQUEST,
            error_code="INVALID_RULE",
            message=message,
            details=details
        )

class InvalidOperatorError(RuleFlowException):
    def __init__(self, operator: str):
        super().__init__(
            status_code=status.HTTP_400_BAD_REQUEST,
            error_code="INVALID_OPERATOR",
            message=f"Unsupported operator '{operator}'."
        )

class MissingInputFieldError(RuleFlowException):
    def __init__(self, field_name: str):
        super().__init__(
            status_code=status.HTTP_400_BAD_REQUEST,
            error_code="MISSING_INPUT_FIELD",
            message=f"Required input field '{field_name}' is missing in case data."
        )

class InvalidInputTypeError(RuleFlowException):
    def __init__(self, field_name: str, expected_type: str, actual_value: Any):
        super().__init__(
            status_code=status.HTTP_400_BAD_REQUEST,
            error_code="INVALID_INPUT_TYPE",
            message=f"Field '{field_name}' has invalid type. Expected {expected_type}, got {type(actual_value).__name__}."
        )

class CircularRuleDependencyError(RuleFlowException):
    def __init__(self, cycle: List[str]):
        super().__init__(
            status_code=status.HTTP_400_BAD_REQUEST,
            error_code="CIRCULAR_RULE_DEPENDENCY",
            message="Policy contains a circular dependency",
            details={"cycle": cycle}
        )

class PolicyEvaluationError(RuleFlowException):
    def __init__(self, message: str, details: Optional[Any] = None):
        super().__init__(
            status_code=status.HTTP_400_BAD_REQUEST,
            error_code="POLICY_EVALUATION_ERROR",
            message=message,
            details=details
        )

class InvalidPolicyError(RuleFlowException):
    def __init__(self, message: str, details: Optional[Any] = None):
        super().__init__(
            status_code=status.HTTP_400_BAD_REQUEST,
            error_code="INVALID_POLICY",
            message=message,
            details=details
        )
