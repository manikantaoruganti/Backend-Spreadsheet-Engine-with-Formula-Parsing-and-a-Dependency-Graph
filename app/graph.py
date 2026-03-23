from collections import defaultdict, deque
from typing import Dict, Set, List, Optional

class CycleError(Exception):
    """Custom exception for cycle detection."""
    def __init__(self, message: str, cycle_path: List[str]):
        super().__init__(message)
        self.cycle_path = cycle_path

class DependencyGraph:
    """
    Manages cell dependencies and dependents, detects cycles, and performs topological sorting.
    """
    def __init__(self):
        # cell_id -> set of cell_ids it depends on
        self.dependencies: Dict[str, Set[str]] = defaultdict(set)
        # cell_id -> set of cell_ids that depend on it
        self.dependents: Dict[str, Set[str]] = defaultdict(set)

    def add_dependencies(self, cell_id: str, new_deps: Set[str]) -> Optional[List[str]]:
        """
        Adds new dependencies for a cell, removing old ones, and checks for cycles.
        Returns the cycle path if a cycle is detected, otherwise None.
        """
        old_deps = self.dependencies[cell_id].copy()
        
        # Remove old dependencies
        for dep in old_deps:
            self.dependents[dep].discard(cell_id)
        
        # Add new dependencies
        self.dependencies[cell_id] = new_deps
        for dep in new_deps:
            self.dependents[dep].add(cell_id)

        # Check for cycles
        cycle_path = self._detect_cycle(cell_id)
        if cycle_path:
            return cycle_path
        return None

    def remove_cell(self, cell_id: str):
        """Removes a cell and all its associated dependencies/dependents from the graph."""
        for dep in self.dependencies[cell_id]:
            self.dependents[dep].discard(cell_id)
        del self.dependencies[cell_id]

        if cell_id in self.dependents:
            del self.dependents[cell_id]
        
        for other_cell_id in list(self.dependencies.keys()):
            self.dependencies[other_cell_id].discard(cell_id)

    def _detect_cycle(self, start_node: str) -> Optional[List[str]]:
        """
        Performs DFS to detect a cycle starting from a given node.
        Returns the cycle path as a list of cell_ids if a cycle is found, None otherwise.
        """
        visited_dfs: Set[str] = set()
        recursion_stack_dfs: Set[str] = set()
        
        def check_path_dfs(node: str, current_path: List[str]) -> Optional[List[str]]:
            visited_dfs.add(node)
            recursion_stack_dfs.add(node)
            current_path.append(node)

            for neighbor in self.dependencies[node]:
                if neighbor in recursion_stack_dfs:
                    # Cycle detected! The cycle path is from 'neighbor' back to 'neighbor'
                    cycle_start_index = current_path.index(neighbor)
                    return current_path[cycle_start_index:] + [neighbor]
                if neighbor not in visited_dfs:
                    cycle = check_path_dfs(neighbor, current_path)
                    if cycle:
                        return cycle
            
            current_path.pop()
            recursion_stack_dfs.remove(node)
            return None
        
        return check_path_dfs(start_node, [])

    def get_all_cycle_nodes(self, start_node: str) -> Set[str]:
        """
        Returns all nodes involved in a cycle starting from start_node.
        Useful to mark #CYCLE! for all affected cells.
        """
        cycle_path = self._detect_cycle(start_node)
        if not cycle_path:
            return set()
        return set(cycle_path)

    def get_downstream_dependents(self, cell_id: str) -> Set[str]:
        """
        Finds all cells that are directly or indirectly dependent on cell_id.
        Uses BFS to traverse the 'dependents' graph.
        """
        affected_cells: Set[str] = set()
        q = deque([cell_id])
        
        while q:
            current_cell = q.popleft()
            if current_cell in affected_cells:
                continue
            
            affected_cells.add(current_cell)
            q.extend(self.dependents[current_cell])
        
        return affected_cells

    def topological_sort(self, nodes: Set[str]) -> List[str]:
        """
        Performs a topological sort on a subset of nodes.
        Returns the nodes in an order suitable for recalculation.
        Assumes no cycles exist within the subset of nodes.
        """
        in_degree: Dict[str, int] = defaultdict(int)
        
        for node in nodes:
            in_degree[node] = len(self.dependencies[node].intersection(nodes))

        q = deque([node for node in nodes if in_degree[node] == 0])
        sorted_list: List[str] = []

        while q:
            current_node = q.popleft()
            sorted_list.append(current_node)

            for dependent_node in self.dependents[current_node]:
                if dependent_node in nodes:
                    in_degree[dependent_node] -= 1
                    if in_degree[dependent_node] == 0:
                        q.append(dependent_node)
        
        return sorted_list