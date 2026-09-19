from collections import defaultdict, deque
from typing import Dict, Set, List, Optional
from app.exceptions import CircularRuleDependencyError

class RuleDependencyGraph:
    """
    Manages Rule dependencies, detects cycles in policies, and performs topological sorting
    for rule evaluation order.
    """
    def __init__(self):
        # rule_id -> set of rule_ids it depends on
        self.dependencies: Dict[str, Set[str]] = defaultdict(set)
        # rule_id -> set of rule_ids that depend on it
        self.dependents: Dict[str, Set[str]] = defaultdict(set)
        # All tracked nodes
        self.nodes: Set[str] = set()

    def clear(self):
        self.dependencies.clear()
        self.dependents.clear()
        self.nodes.clear()

    def add_rule(self, rule_id: str, depends_on: Set[str]):
        """
        Adds a rule and its dependencies to the graph.
        """
        self.nodes.add(rule_id)
        # Remove old dependencies for rule_id
        old_deps = self.dependencies[rule_id].copy()
        for dep in old_deps:
            self.dependents[dep].discard(rule_id)
        
        # Add new dependencies
        self.dependencies[rule_id] = set(depends_on)
        for dep in depends_on:
            self.nodes.add(dep)
            self.dependents[dep].add(rule_id)

    def remove_rule(self, rule_id: str):
        """
        Removes a rule and its associated dependencies/dependents from the graph.
        """
        if rule_id in self.nodes:
            self.nodes.remove(rule_id)
        
        for dep in self.dependencies[rule_id]:
            self.dependents[dep].discard(rule_id)
        if rule_id in self.dependencies:
            del self.dependencies[rule_id]
        
        if rule_id in self.dependents:
            del self.dependents[rule_id]
            
        for other_id in list(self.dependencies.keys()):
            self.dependencies[other_id].discard(rule_id)

    def detect_cycle(self) -> Optional[List[str]]:
        """
        Checks for cycles across the entire dependency graph.
        Returns cycle path as List[str] if found, None otherwise.
        """
        visited: Set[str] = set()
        recursion_stack: Set[str] = set()

        def dfs(node: str, path: List[str]) -> Optional[List[str]]:
            visited.add(node)
            recursion_stack.add(node)
            path.append(node)

            for neighbor in self.dependencies[node]:
                if neighbor in recursion_stack:
                    # Cycle detected!
                    idx = path.index(neighbor)
                    return path[idx:] + [neighbor]
                if neighbor not in visited:
                    cycle = dfs(neighbor, path)
                    if cycle:
                        return cycle

            path.pop()
            recursion_stack.remove(node)
            return None

        for node in list(self.nodes):
            if node not in visited:
                cycle = dfs(node, [])
                if cycle:
                    return cycle
        return None

    def validate_no_cycles(self):
        """
        Validates that there are no circular dependencies in the policy graph.
        Raises CircularRuleDependencyError if a cycle exists.
        """
        cycle = self.detect_cycle()
        if cycle:
            raise CircularRuleDependencyError(cycle=cycle)

    def get_downstream_dependents(self, rule_id: str) -> Set[str]:
        """
        Finds all rules directly or indirectly dependent on rule_id.
        """
        affected: Set[str] = set()
        q = deque([rule_id])
        while q:
            curr = q.popleft()
            if curr in affected:
                continue
            affected.add(curr)
            q.extend(self.dependents[curr])
        return affected

    def topological_sort(self, subset_nodes: Optional[Set[str]] = None) -> List[str]:
        """
        Performs a topological sort on rules so dependencies are evaluated before dependent rules.
        """
        nodes_to_sort = subset_nodes if subset_nodes is not None else set(self.nodes)
        in_degree: Dict[str, int] = defaultdict(int)

        for node in nodes_to_sort:
            # Count how many dependencies of 'node' are in 'nodes_to_sort'
            in_degree[node] = len(self.dependencies[node].intersection(nodes_to_sort))

        # Queue nodes with 0 in-degree (no dependencies)
        q = deque([node for node in nodes_to_sort if in_degree[node] == 0])
        sorted_list: List[str] = []

        while q:
            curr = q.popleft()
            sorted_list.append(curr)

            for dependent in self.dependents[curr]:
                if dependent in nodes_to_sort:
                    in_degree[dependent] -= 1
                    if in_degree[dependent] == 0:
                        q.append(dependent)

        # If sorted_list doesn't contain all nodes, there's a cycle
        if len(sorted_list) < len(nodes_to_sort):
            cycle = self.detect_cycle()
            if cycle:
                raise CircularRuleDependencyError(cycle=cycle)
            # Fallback if any unvisited nodes remain
            remaining = [n for n in nodes_to_sort if n not in sorted_list]
            sorted_list.extend(remaining)

        return sorted_list