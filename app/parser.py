import re
from typing import List, Set, Tuple, Union, Any
from app.utils import is_valid_cell_id

class FormulaSyntaxError(Exception):
    """Custom exception for formula parsing errors."""
    pass

class Parser:
    """
    A recursive descent parser for spreadsheet formulas.
    Supports numbers, cell references, +, -, *, /, and parentheses.
    Extracts dependencies and converts the formula into Reverse Polish Notation (RPN).
    """
    def __init__(self, formula_string: str):
        if not formula_string.startswith("="):
            raise FormulaSyntaxError("Formula must start with '='")
        self.formula_string = formula_string[1:].strip() # Remove leading '='
        self.tokens: List[str] = self._tokenize(self.formula_string)
        self.current_token_index = 0
        self.dependencies: Set[str] = set()
        self.rpn_output: List[Union[str, int, float]] = []
        self.operator_stack: List[str] = []

        self.precedence = {
            '+': 1, '-': 1,
            '*': 2, '/': 2
        }

    def _tokenize(self, formula: str) -> List[str]:
        """Tokenizes the formula string."""
        # Regex to match numbers, cell IDs, operators, and parentheses
        token_pattern = re.compile(r"([A-Z]+[1-9][0-9]*|\d+\.\d+|\d+|[+\-*/()])")
        tokens = token_pattern.findall(formula)
        
        # Handle negative numbers at the start or after an operator/parenthesis
        processed_tokens = []
        i = 0
        while i < len(tokens):
            token = tokens[i]
            if token == '-' and (i == 0 or tokens[i-1] in ['(', '+', '-', '*', '/']):
                # This might be a unary minus
                if i + 1 < len(tokens) and (re.fullmatch(r"\d+(\.\d+)?", tokens[i+1]) or is_valid_cell_id(tokens[i+1])):
                    # It's a unary minus followed by a number or cell reference
                    processed_tokens.append(token) # Keep the minus as an operator
                else:
                    # It's a binary minus, or an invalid unary minus context
                    processed_tokens.append(token)
            else:
                processed_tokens.append(token)
            i += 1
        return processed_tokens


    def _peek(self) -> Union[str, None]:
        """Returns the current token without advancing."""
        if self.current_token_index < len(self.tokens):
            return self.tokens[self.current_token_index]
        return None

    def _consume(self) -> str:
        """Consumes and returns the current token, advancing the index."""
        if self.current_token_index >= len(self.tokens):
            raise FormulaSyntaxError("Unexpected end of formula")
        token = self.tokens[self.current_token_index]
        self.current_token_index += 1
        return token

    def _expect(self, expected_token: str):
        """Consumes the current token if it matches the expected token."""
        token = self._consume()
        if token != expected_token:
            raise FormulaSyntaxError(f"Expected '{expected_token}', got '{token}'")

    def parse(self) -> Tuple[List[Union[str, int, float]], Set[str]]:
        """
        Parses the formula and returns the RPN token list and dependencies.
        Implements Shunting-yard algorithm for RPN conversion.
        """
        try:
            self._expression()
            while self.operator_stack:
                op = self.operator_stack.pop()
                if op == '(' or op == ')':
                    raise FormulaSyntaxError("Mismatched parentheses")
                self.rpn_output.append(op)

            if self.current_token_index < len(self.tokens):
                raise FormulaSyntaxError(f"Unexpected token '{self._peek()}' at end of formula")

            return self.rpn_output, self.dependencies
        except IndexError:
            raise FormulaSyntaxError("Incomplete formula or unexpected end")

    def _expression(self):
        """Handles addition and subtraction."""
        self._term()
        while self._peek() in ('+', '-'):
            op = self._consume()
            while (self.operator_stack and self.operator_stack[-1] != '(' and
                   self.precedence.get(self.operator_stack[-1], 0) >= self.precedence[op]):
                self.rpn_output.append(self.operator_stack.pop())
            self.operator_stack.append(op)
            self._term()

    def _term(self):
        """Handles multiplication and division."""
        self._factor()
        while self._peek() in ('*', '/'):
            op = self._consume()
            while (self.operator_stack and self.operator_stack[-1] != '(' and
                   self.precedence.get(self.operator_stack[-1], 0) >= self.precedence[op]):
                self.rpn_output.append(self.operator_stack.pop())
            self.operator_stack.append(op)
            self._factor()

    def _factor(self):
        """Handles numbers, cell references, and parenthesized expressions."""
        token = self._peek()
        if token is None:
            raise FormulaSyntaxError("Unexpected end of formula in factor")

        if token == '(':
            self._consume() # Consume '('
            self.operator_stack.append('(')
            self._expression()
            self._expect(')') # Consume ')'
            while self.operator_stack and self.operator_stack[-1] != '(':
                self.rpn_output.append(self.operator_stack.pop())
            if not self.operator_stack or self.operator_stack[-1] != '(':
                raise FormulaSyntaxError("Mismatched parentheses")
            self.operator_stack.pop() # Pop '('
        elif re.fullmatch(r"\d+(\.\d+)?", token):
            # Number
            self.rpn_output.append(float(self._consume()) if '.' in token else int(self._consume()))
        elif is_valid_cell_id(token):
            # Cell reference
            self.dependencies.add(token)
            self.rpn_output.append(self._consume())
        else:
            raise FormulaSyntaxError(f"Unexpected token '{token}'")


