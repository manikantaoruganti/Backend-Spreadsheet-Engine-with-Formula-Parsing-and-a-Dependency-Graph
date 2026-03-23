from typing import List, Union, Dict, Any
from app.utils import is_error_value

class Evaluator:
    """
    Evaluates a formula in Reverse Polish Notation (RPN).
    Handles arithmetic operations, cell references, and error propagation.
    """

    def evaluate_rpn(self, rpn_tokens: List[Any], cell_values: Dict[str, Union[str, int, float]]) -> Union[str, int, float]:
        """
        Evaluates an RPN token list using a stack.
        `cell_values` is a map of cell_id -> computed_value.
        """

        stack: List[Union[int, float, str]] = []

        for token in rpn_tokens:
            if isinstance(token, (int, float)):
                stack.append(token)

            elif isinstance(token, str) and token in {'+', '-', '*', '/'}:
                if len(stack) < 2:
                    return "#REF!"  # Malformed RPN or insufficient operands

                operand2 = stack.pop()
                operand1 = stack.pop()

                # Propagate errors immediately if operands are errors
                if is_error_value(operand1):
                    return operand1
                if is_error_value(operand2):
                    return operand2

                if not isinstance(operand1, (int, float)) or not isinstance(operand2, (int, float)):
                    return "#REF!"  # Operands must be numbers for arithmetic

                if token == '+':
                    stack.append(operand1 + operand2)
                elif token == '-':
                    stack.append(operand1 - operand2)
                elif token == '*':
                    stack.append(operand1 * operand2)
                elif token == '/':
                    if operand2 == 0:
                        return "#DIV/0!"
                    stack.append(operand1 / operand2)

            elif isinstance(token, str):  # Must be a cell reference
                if token not in cell_values:
                    return "#REF!"  # Reference to a non-existent cell

                ref_value = cell_values[token]

                if is_error_value(ref_value):
                    return ref_value  # Propagate error from referenced cell

                if isinstance(ref_value, (int, float)):
                    stack.append(ref_value)
                else:
                    return "#REF!"  # Non-numeric value in arithmetic

            else:
                return "#REF!"  # Unknown token type

        if len(stack) != 1:
            return "#REF!"  # Malformed RPN, too many/few operands/operators

        result = stack[0]

        # Convert float results that are whole numbers to int
        if isinstance(result, float) and result.is_integer():
            return int(result)

        return result