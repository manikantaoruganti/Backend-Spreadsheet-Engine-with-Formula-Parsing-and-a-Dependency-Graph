import re
from typing import List, Set, Dict, Tuple, Union, Any
from app.exceptions import InvalidRuleError, InvalidOperatorError

class RuleParser:
    """
    Parser for RuleFlow expressions.
    Parses expressions like:
    - annualIncome <= 250000
    - cgpa >= 7.5 AND attendance >= 75
    - R1 AND R2 AND NOT R3
    - department == "CSE"
    """

    SUPPORTED_COMPARISON_OPS = {"==", "!=", ">=", "<=", ">", "<", "IN", "NOT_IN", "NOT IN"}
    SUPPORTED_LOGICAL_OPS = {"AND", "OR", "NOT", "&&", "||", "!"}

    @classmethod
    def extract_references(cls, expression: str, known_rule_ids: Set[str] = set()) -> Tuple[Set[str], Set[str]]:
        """
        Extracts referenced field names and rule dependencies from an expression.
        Returns (referenced_fields, referenced_rules).
        """
        if not expression or not expression.strip():
            return set(), set()

        # Tokenize identifiers
        tokens = re.findall(r'[a-zA-Z_][a-zA-Z0-9_]*', expression)
        keywords = {"AND", "OR", "NOT", "IN", "TRUE", "FALSE", "true", "false", "null", "None"}
        
        referenced_fields = set()
        referenced_rules = set()

        for token in tokens:
            if token.upper() in keywords:
                continue
            if token in known_rule_ids:
                referenced_rules.add(token)
            else:
                referenced_fields.add(token)

        return referenced_fields, referenced_rules

    @classmethod
    def parse_simple_expression(cls, expr: str) -> Dict[str, Any]:
        """
        Parses a simple binary expression into field, operator, value.
        Example: "annualIncome <= 250000" -> {"field": "annualIncome", "operator": "<=", "value": 250000}
        """
        expr = expr.strip()
        
        # Check operators in order of length (to match >= before >)
        pattern = r'^\s*([a-zA-Z_][a-zA-Z0-9_.]*)\s*(==|!=|>=|<=|>|<|NOT IN|IN)\s*(.+)$'
        match = re.match(pattern, expr, re.IGNORECASE)
        if not match:
            raise InvalidRuleError(f"Could not parse expression: '{expr}'")

        field = match.group(1).strip()
        op = match.group(2).strip().upper()
        raw_val = match.group(3).strip()

        parsed_val = cls._parse_value(raw_val)
        return {
            "field": field,
            "operator": op,
            "expectedValue": parsed_val
        }

    @classmethod
    def _parse_value(cls, val_str: str) -> Any:
        val_str = val_str.strip()
        # String literal with quotes
        if (val_str.startswith('"') and val_str.endswith('"')) or (val_str.startswith("'") and val_str.endswith("'")):
            return val_str[1:-1]
        
        # Boolean
        if val_str.lower() == 'true':
            return True
        if val_str.lower() == 'false':
            return False

        # List/Set e.g. ["CSE", "ECE"]
        if val_str.startswith("[") and val_str.endswith("]"):
            items = val_str[1:-1].split(",")
            return [cls._parse_value(item.strip()) for item in items if item.strip()]

        # Number
        try:
            if '.' in val_str:
                return float(val_str)
            return int(val_str)
        except ValueError:
            return val_str
