from __future__ import annotations

from dataclasses import dataclass
import random

SIZE = 6
SUPPORTED_SIZES = (6, 8)
DIRS = [(-1, 0), (1, 0), (0, -1), (0, 1)]
Coord = tuple[int, int]
Edge = tuple[Coord, Coord]

DIFFICULTY_LABELS: dict[int, str] = {
    1: "Starter",
    2: "Very Easy",
    3: "Easy",
    4: "Gentle",
    5: "Moderate",
    6: "Medium",
    7: "Tricky",
    8: "Hard",
    9: "Very Hard",
    10: "Fiendish",
}


@dataclass(frozen=True)
class Puzzle:
    size: int
    start: Coord
    start_edge: str
    end: Coord
    end_edge: str
    row_counts: tuple[int, ...]
    col_counts: tuple[int, ...]
    clues: frozenset[Coord]
    solution: tuple[Coord, ...]
    obstacles: frozenset[Coord] = frozenset()
    water_kind: str | None = None  # "pond" | "river" | None
    level: int = 5  # 1..10
    difficulty_label: str = "Moderate"
    logic_stats: tuple[int, int, int] = (0, 0, 0)  # (tier1, tier2, tier3) steps


def _edge_key(a: Coord, b: Coord) -> Edge:
    return (a, b) if a < b else (b, a)


def _border_cells(size: int = SIZE, allow_corners: bool = False) -> list[tuple[Coord, str]]:
    edges: list[tuple[Coord, str]] = []
    lo = 0 if allow_corners else 1
    hi = size if allow_corners else size - 1
    for c in range(lo, hi):
        edges.append(((0, c), "N"))
        edges.append(((size - 1, c), "S"))
    for r in range(1, size - 1):
        edges.append(((r, 0), "W"))
        edges.append(((r, size - 1), "E"))
    return edges


def _neighbors(r: int, c: int, size: int = SIZE) -> list[Coord]:
    out: list[Coord] = []
    for dr, dc in DIRS:
        nr, nc = r + dr, c + dc
        if 0 <= nr < size and 0 <= nc < size:
            out.append((nr, nc))
    return out


def _manhattan(a: Coord, b: Coord) -> int:
    return abs(a[0] - b[0]) + abs(a[1] - b[1])


def _count_profile(
    row_counts: tuple[int, ...],
    col_counts: tuple[int, ...],
    size: int,
    obstacles: frozenset[Coord] = frozenset(),
) -> tuple[int, int]:
    """Returns (giveaways, extremes) taking uncrossable obstacles into account.
    A line is a giveaway if its target is 0 or equals all remaining open cells.
    """
    obs_row = [0] * size
    obs_col = [0] * size
    for r, c in obstacles:
        obs_row[r] += 1
        obs_col[c] += 1

    giveaways = 0
    extremes = 0
    for i in range(size):
        avail_r = size - obs_row[i]
        rc = row_counts[i]
        if rc == 0 or rc == avail_r:
            giveaways += 1
        elif rc == 1 or rc == avail_r - 1:
            extremes += 1

        avail_c = size - obs_col[i]
        cc = col_counts[i]
        if cc == 0 or cc == avail_c:
            giveaways += 1
        elif cc == 1 or cc == avail_c - 1:
            extremes += 1

    return giveaways, extremes


def _pick_water_obstacles(
    rng: random.Random,
    size: int,
    path_set: set[Coord],
    level: int,
) -> tuple[frozenset[Coord], str | None]:
    """Sometimes generate a connected pond or river on non-track cells."""
    # Higher levels get water slightly less often (since obstacles narrow the search space),
    # while 8x8 gets water ~55% of the time and 6x6 ~45% of the time.
    chance = 0.55 if size >= 8 else (0.50 if level <= 6 else 0.38)
    if rng.random() >= chance:
        return frozenset(), None

    free = {(r, c) for r in range(size) for c in range(size) if (r, c) not in path_set}
    if not free:
        return frozenset(), None

    want_river = rng.random() < 0.52
    border_free = [
        (r, c) for (r, c) in free if r in (0, size - 1) or c in (0, size - 1)
    ]

    if want_river and border_free:
        # Grow a meandering stream starting at a border cell
        target_len = rng.randint(2, 4) if size == 6 else rng.randint(3, 6)
        start = rng.choice(border_free)
        water = [start]
        water_set = {start}
        curr = start
        for _ in range(target_len - 1):
            cands = [
                nb
                for nb in _neighbors(curr[0], curr[1], size)
                if nb in free and nb not in water_set
            ]
            if not cands:
                break
            # Prefer continuing cleanly without clumping into a 2x2 blob
            non_clump = [
                nb
                for nb in cands
                if sum(1 for nn in _neighbors(nb[0], nb[1], size) if nn in water_set) == 1
            ]
            nxt = rng.choice(non_clump or cands)
            water.append(nxt)
            water_set.add(nxt)
            curr = nxt
        kind = "river" if len(water_set) >= 2 else "pond"
        return frozenset(water_set), kind

    # Grow a cozy compact pond of 1..3 cells (2..4 on 8x8)
    target_len = rng.randint(1, 3) if size == 6 else rng.randint(2, 4)
    start = rng.choice(list(free))
    water_set = {start}
    for _ in range(target_len - 1):
        frontier = [
            nb
            for cell in water_set
            for nb in _neighbors(cell[0], cell[1], size)
            if nb in free and nb not in water_set
        ]
        if not frontier:
            break
        water_set.add(rng.choice(frontier))
    return frozenset(water_set), "pond"


def _generate_random_path(
    rng: random.Random,
    size: int = SIZE,
    min_length: int = 14,
    max_length: int = 24,
    min_endpoint_dist: int = 3,
    allow_corners: bool = False,
    max_attempts: int = 100,
) -> tuple[list[Coord], str, str] | None:
    edges = _border_cells(size, allow_corners=allow_corners)
    edge_lookup: dict[Coord, list[str]] = {}
    for cell, side in edges:
        edge_lookup.setdefault(cell, []).append(side)

    step_limit = 350 if size <= 6 else 700
    for _ in range(max_attempts):
        start, start_edge = rng.choice(edges)
        path = [start]
        visited = {start}
        steps = 0

        def dfs(curr: Coord) -> list[Coord] | None:
            nonlocal steps
            steps += 1
            if steps > step_limit:
                return None

            if (
                len(path) >= min_length
                and curr != start
                and curr in edge_lookup
                and _manhattan(start, curr) >= min_endpoint_dist
            ):
                if len(path) >= max_length or rng.random() < 0.30:
                    return list(path)

            if len(path) >= max_length:
                return None

            r, c = curr
            candidates = [nxt for nxt in _neighbors(r, c, size) if nxt not in visited]
            rng.shuffle(candidates)

            for nxt in candidates:
                visited.add(nxt)
                path.append(nxt)
                res = dfs(nxt)
                if res is not None:
                    return res
                path.pop()
                visited.remove(nxt)
                if steps > step_limit:
                    return None
            return None

        found = dfs(start)
        if found is not None:
            end = found[-1]
            end_edge = rng.choice(edge_lookup[end])
            return found, start_edge, end_edge
    return None


# ---- Human-Logic Deductive Solver & 1-10 Difficulty Rater ----

_UNK = 0
_YES = 1  # cell=TRACK or edge=ON
_NO = -1  # cell=EMPTY (or obstacle) or edge=OFF


class _LogicState:
    __slots__ = ("size", "start", "end", "row_counts", "col_counts", "target_total", "cells", "edges")

    def __init__(
        self,
        size: int,
        start: Coord,
        end: Coord,
        row_counts: tuple[int, ...],
        col_counts: tuple[int, ...],
        clues: frozenset[Coord],
        obstacles: frozenset[Coord] = frozenset(),
        cells: dict[Coord, int] | None = None,
        edges: dict[Edge, int] | None = None,
    ) -> None:
        self.size = size
        self.start = start
        self.end = end
        self.row_counts = row_counts
        self.col_counts = col_counts
        self.target_total = sum(row_counts)

        if cells is not None and edges is not None:
            self.cells = cells
            self.edges = edges
        else:
            self.cells = {(r, c): _UNK for r in range(size) for c in range(size)}
            for obs in obstacles:
                self.cells[obs] = _NO
            for cl in clues:
                self.cells[cl] = _YES
            self.cells[start] = _YES
            self.cells[end] = _YES

            self.edges = {}
            for r in range(size):
                for c in range(size):
                    if c + 1 < size:
                        self.edges[((r, c), (r, c + 1))] = _UNK
                    if r + 1 < size:
                        self.edges[((r, c), (r + 1, c))] = _UNK

    def clone(self) -> _LogicState:
        return _LogicState(
            self.size,
            self.start,
            self.end,
            self.row_counts,
            self.col_counts,
            frozenset(),
            cells=dict(self.cells),
            edges=dict(self.edges),
        )

    def ext_deg(self, u: Coord) -> int:
        return 1 if (u == self.start or u == self.end) else 0

    def incident_edges(self, u: Coord) -> list[Edge]:
        r, c = u
        return [_edge_key(u, nb) for nb in _neighbors(r, c, self.size)]

    def set_cell(self, u: Coord, val: int) -> bool | None:
        cur = self.cells[u]
        if cur == val:
            return False
        if cur != _UNK:
            return None
        self.cells[u] = val
        return True

    def set_edge(self, e: Edge, val: int) -> bool | None:
        cur = self.edges[e]
        if cur == val:
            return False
        if cur != _UNK:
            return None
        self.edges[e] = val
        if val == _YES:
            if self.set_cell(e[0], _YES) is None or self.set_cell(e[1], _YES) is None:
                return None
        return True

    def is_solved(self) -> bool:
        if any(v == _UNK for v in self.cells.values()):
            return False
        if any(v == _UNK for v in self.edges.values()):
            return False
        return True

    def is_valid_complete_solution(self) -> bool:
        """Confirm a solved state forms a single simple path from start to end with exact counts."""
        if not self.is_solved():
            return False
        n = self.size
        for r in range(n):
            if sum(1 for c in range(n) if self.cells[(r, c)] == _YES) != self.row_counts[r]:
                return False
        for c in range(n):
            if sum(1 for r in range(n) if self.cells[(r, c)] == _YES) != self.col_counts[c]:
                return False
        seen = {self.start}
        curr = self.start
        prev: Coord | None = None
        while True:
            nexts = [
                (e[1] if e[0] == curr else e[0])
                for e in self.incident_edges(curr)
                if self.edges[e] == _YES and (e[1] if e[0] == curr else e[0]) != prev
            ]
            if curr == self.end:
                return len(nexts) == 0 and len(seen) == self.target_total
            if len(nexts) != 1:
                return False
            nxt = nexts[0]
            if nxt in seen:
                return False
            seen.add(nxt)
            prev, curr = curr, nxt

    def _reachable_from_start(self, skip_cell: Coord | None = None) -> set[Coord]:
        if skip_cell == self.start:
            return set()
        seen = {self.start}
        q = [self.start]
        qi = 0
        while qi < len(q):
            u = q[qi]
            qi += 1
            for e in self.incident_edges(u):
                if self.edges[e] == _NO:
                    continue
                nb = e[1] if e[0] == u else e[0]
                if nb == skip_cell or self.cells[nb] == _NO or nb in seen:
                    continue
                seen.add(nb)
                q.append(nb)
        return seen

    def tier1_step(self) -> int:
        n = self.size
        progress = 0

        for r in range(n):
            yes = 0
            unk: list[Coord] = []
            for c in range(n):
                v = self.cells[(r, c)]
                if v == _YES:
                    yes += 1
                elif v == _UNK:
                    unk.append((r, c))
            target = self.row_counts[r]
            if yes > target or yes + len(unk) < target:
                return -1
            if yes == target and unk:
                for u in unk:
                    res = self.set_cell(u, _NO)
                    if res is None:
                        return -1
                    progress += int(res)
            elif yes + len(unk) == target and unk:
                for u in unk:
                    res = self.set_cell(u, _YES)
                    if res is None:
                        return -1
                    progress += int(res)

        for c in range(n):
            yes = 0
            unk = []
            for r in range(n):
                v = self.cells[(r, c)]
                if v == _YES:
                    yes += 1
                elif v == _UNK:
                    unk.append((r, c))
            target = self.col_counts[c]
            if yes > target or yes + len(unk) < target:
                return -1
            if yes == target and unk:
                for u in unk:
                    res = self.set_cell(u, _NO)
                    if res is None:
                        return -1
                    progress += int(res)
            elif yes + len(unk) == target and unk:
                for u in unk:
                    res = self.set_cell(u, _YES)
                    if res is None:
                        return -1
                    progress += int(res)

        for e, ev in list(self.edges.items()):
            if ev == _NO:
                continue
            if self.cells[e[0]] == _NO or self.cells[e[1]] == _NO:
                if ev == _YES:
                    return -1
                res = self.set_edge(e, _NO)
                if res is None:
                    return -1
                progress += int(res)

        for u, cv in list(self.cells.items()):
            if cv == _NO:
                continue
            on_cnt = self.ext_deg(u)
            unk_e: list[Edge] = []
            for e in self.incident_edges(u):
                ev = self.edges[e]
                if ev == _YES:
                    on_cnt += 1
                elif ev == _UNK:
                    unk_e.append(e)

            if cv == _YES:
                if on_cnt > 2 or on_cnt + len(unk_e) < 2:
                    return -1
                if on_cnt == 2 and unk_e:
                    for e in unk_e:
                        res = self.set_edge(e, _NO)
                        if res is None:
                            return -1
                        progress += int(res)
                elif on_cnt + len(unk_e) == 2 and unk_e:
                    for e in unk_e:
                        res = self.set_edge(e, _YES)
                        if res is None:
                            return -1
                        progress += int(res)
            else:
                if on_cnt > 0:
                    res = self.set_cell(u, _YES)
                    if res is None:
                        return -1
                    progress += int(res)
                elif on_cnt + len(unk_e) < 2:
                    res = self.set_cell(u, _NO)
                    if res is None:
                        return -1
                    progress += int(res)

        return progress

    def tier2_step(self) -> int:
        progress = 0

        on_adj: dict[Coord, list[Coord]] = {u: [] for u in self.cells}
        for (a, b), ev in self.edges.items():
            if ev == _YES:
                on_adj[a].append(b)
                on_adj[b].append(a)

        comp_id: dict[Coord, int] = {}
        comps: list[set[Coord]] = []
        for u, cv in self.cells.items():
            if cv != _YES or u in comp_id:
                continue
            cid = len(comps)
            stack = [u]
            comp: set[Coord] = set()
            comp_edges = 0
            while stack:
                x = stack.pop()
                if x in comp:
                    continue
                comp.add(x)
                comp_id[x] = cid
                for nb in on_adj[x]:
                    comp_edges += 1
                    if nb not in comp:
                        stack.append(nb)
            comp_edges //= 2
            if comp_edges >= len(comp):
                return -1
            if self.start in comp and self.end in comp and len(comp) < self.target_total:
                return -1
            comps.append(comp)

        start_cid = comp_id.get(self.start)
        end_cid = comp_id.get(self.end)

        for e, ev in list(self.edges.items()):
            if ev != _UNK:
                continue
            a, b = e
            ca = comp_id.get(a)
            cb = comp_id.get(b)
            if ca is not None and cb is not None:
                if ca == cb:
                    res = self.set_edge(e, _NO)
                    if res is None:
                        return -1
                    progress += int(res)
                elif (
                    start_cid is not None
                    and end_cid is not None
                    and {ca, cb} == {start_cid, end_cid}
                    and len(comps[ca]) + len(comps[cb]) < self.target_total
                ):
                    res = self.set_edge(e, _NO)
                    if res is None:
                        return -1
                    progress += int(res)

        seen = self._reachable_from_start()
        if self.end not in seen:
            return -1
        yes_cells: list[Coord] = []
        unk_reachable: list[Coord] = []
        for u, cv in list(self.cells.items()):
            if u not in seen:
                if cv == _YES:
                    return -1
                if cv == _UNK:
                    res = self.set_cell(u, _NO)
                    if res is None:
                        return -1
                    progress += int(res)
            else:
                if cv == _YES:
                    yes_cells.append(u)
                elif cv == _UNK:
                    unk_reachable.append(u)

        if progress == 0 and unk_reachable:
            for u in unk_reachable:
                without_u = self._reachable_from_start(skip_cell=u)
                if any(y not in without_u for y in yes_cells):
                    res = self.set_cell(u, _YES)
                    if res is None:
                        return -1
                    progress += int(res)
                    break

        if progress > 0:
            return progress

        for comp in comps:
            has_s = self.start in comp
            has_e = self.end in comp
            if has_s and has_e:
                continue
            needed_exits = 1 if (has_s or has_e) else 2
            boundary_unk: list[Edge] = []
            for u in comp:
                for e in self.incident_edges(u):
                    if self.edges[e] == _UNK:
                        other = e[1] if e[0] == u else e[0]
                        if other not in comp:
                            boundary_unk.append(e)
            if len(boundary_unk) < needed_exits:
                return -1
            if len(boundary_unk) == needed_exits:
                for e in boundary_unk:
                    res = self.set_edge(e, _YES)
                    if res is None:
                        return -1
                    progress += int(res)
                if progress > 0:
                    return progress

        return progress

    def propagate_basic_and_medium(self, allow_tier2: bool = True) -> tuple[bool, int, int]:
        t1 = 0
        t2 = 0
        while True:
            p1 = self.tier1_step()
            if p1 < 0:
                return False, t1, t2
            if p1 > 0:
                t1 += 1
                continue
            if not allow_tier2:
                return True, t1, t2
            p2 = self.tier2_step()
            if p2 < 0:
                return False, t1, t2
            if p2 > 0:
                t2 += 1
                continue
            return True, t1, t2


def _count_solutions(
    size: int,
    start: Coord,
    end: Coord,
    row_counts: tuple[int, ...],
    col_counts: tuple[int, ...],
    clues: frozenset[Coord],
    obstacles: frozenset[Coord] = frozenset(),
    limit: int = 2,
    max_nodes: int | None = 800,
) -> int:
    """Constraint-propagating solution counter (fast on both 6x6 and 8x8)."""
    if sum(row_counts) != sum(col_counts):
        return 0
    if start in obstacles or end in obstacles:
        return 0

    root = _LogicState(size, start, end, row_counts, col_counts, clues, obstacles=obstacles)
    solutions = 0
    nodes = 0
    aborted = False

    def search(st: _LogicState) -> None:
        nonlocal solutions, nodes, aborted
        if solutions >= limit or aborted:
            return
        nodes += 1
        if max_nodes is not None and nodes > max_nodes:
            aborted = True
            return

        ok, _, _ = st.propagate_basic_and_medium(allow_tier2=True)
        if not ok:
            return
        if st.is_solved():
            if st.is_valid_complete_solution():
                solutions += 1
            return

        # Branch on an UNKNOWN edge incident to an existing TRACK cell first (most constrained),
        # otherwise branch on an UNKNOWN cell.
        branch_edge: Edge | None = None
        for e, ev in st.edges.items():
            if ev == _UNK and (st.cells[e[0]] == _YES or st.cells[e[1]] == _YES):
                branch_edge = e
                break

        if branch_edge is not None:
            for val in (_YES, _NO):
                child = st.clone()
                if child.set_edge(branch_edge, val) is not None:
                    search(child)
                if solutions >= limit or aborted:
                    return
            return

        branch_cell = next((u for u, v in st.cells.items() if v == _UNK), None)
        if branch_cell is None:
            return
        for val in (_YES, _NO):
            child = st.clone()
            if child.set_cell(branch_cell, val) is not None:
                search(child)
            if solutions >= limit or aborted:
                return

    search(root)
    return -1 if aborted else solutions


def rate_puzzle_difficulty(
    size: int,
    start: Coord,
    end: Coord,
    row_counts: tuple[int, ...],
    col_counts: tuple[int, ...],
    clues: frozenset[Coord],
    obstacles: frozenset[Coord] = frozenset(),
    max_tier: int = 3,
    max_t3: int = 36,
) -> tuple[int, tuple[int, int, int], bool]:
    """Rate human-solving difficulty on a 1..10 scale (0 if invalid or exceeds max_tier).

    Returns (level_1_to_10, (tier1_rounds, tier2_rounds, tier3_deductions), proved_unique).
    """
    st = _LogicState(size, start, end, row_counts, col_counts, clues, obstacles=obstacles)
    giveaways, _ = _count_profile(row_counts, col_counts, size, obstacles)
    extra_clues = max(0, len(clues) - 2)
    # 8x8 puzzles have more cells to track; scale Tier-1 wave thresholds gently
    t1_short = 3 if size <= 6 else 5
    t1_med = 4 if size <= 6 else 7

    ok, t1, _ = st.propagate_basic_and_medium(allow_tier2=False)
    if not ok:
        return 0, (t1, 0, 0), False
    if st.is_solved():
        if not st.is_valid_complete_solution():
            return 0, (t1, 0, 0), False
        if giveaways >= 3 or (giveaways >= 2 and (t1 <= t1_short or extra_clues >= 1)):
            return 1, (t1, 0, 0), True
        if giveaways >= 2 or (giveaways == 1 and (t1 <= t1_short or extra_clues >= 1)):
            return 2, (t1, 0, 0), True
        if giveaways == 1 or (extra_clues >= 1 and t1 <= t1_med):
            return 3, (t1, 0, 0), True
        return 4, (t1, 0, 0), True

    if max_tier < 2:
        return 0, (t1, 0, 0), False

    ok, dt1, t2 = st.propagate_basic_and_medium(allow_tier2=True)
    t1 += dt1
    if not ok:
        return 0, (t1, t2, 0), False
    if st.is_solved():
        if not st.is_valid_complete_solution():
            return 0, (t1, t2, 0), False
        if giveaways >= 1 or extra_clues >= 1:
            return 4, (t1, t2, 0), True
        return 5, (t1, t2, 0), True

    if max_tier < 3:
        return 0, (t1, t2, 0), False

    t3 = 0
    stuck_after_t3 = False
    for _ in range(max_t3 + 1):
        if st.is_solved():
            break
        if t3 >= 10 and max_t3 >= 10:
            return 10, (t1, t2, t3), False
        if t3 > max_t3:
            return 0, (t1, t2, t3), False
        made_deduction = False

        # Probe UNKNOWN edges incident to TRACK first (much faster on 8x8!)
        cand_edges = [
            e
            for e, ev in st.edges.items()
            if ev == _UNK and (st.cells[e[0]] == _YES or st.cells[e[1]] == _YES)
        ]
        for e in cand_edges:
            probe_on = st.clone()
            if probe_on.set_edge(e, _YES) is None or not probe_on.propagate_basic_and_medium(True)[0]:
                if st.set_edge(e, _NO) is None:
                    return 0, (t1, t2, t3), False
                t3 += 1
                ok, dt1, dt2 = st.propagate_basic_and_medium(True)
                t1 += dt1
                t2 += dt2
                if not ok:
                    return 0, (t1, t2, t3), False
                made_deduction = True
                break

            probe_off = st.clone()
            if probe_off.set_edge(e, _NO) is None or not probe_off.propagate_basic_and_medium(True)[0]:
                if st.set_edge(e, _YES) is None:
                    return 0, (t1, t2, t3), False
                t3 += 1
                ok, dt1, dt2 = st.propagate_basic_and_medium(True)
                t1 += dt1
                t2 += dt2
                if not ok:
                    return 0, (t1, t2, t3), False
                made_deduction = True
                break

        if made_deduction:
            continue

        unk_cells = [u for u, v in st.cells.items() if v == _UNK]
        for u in unk_cells:
            probe_yes = st.clone()
            if probe_yes.set_cell(u, _YES) is None or not probe_yes.propagate_basic_and_medium(True)[0]:
                if st.set_cell(u, _NO) is None:
                    return 0, (t1, t2, t3), False
                t3 += 1
                ok, dt1, dt2 = st.propagate_basic_and_medium(True)
                t1 += dt1
                t2 += dt2
                if not ok:
                    return 0, (t1, t2, t3), False
                made_deduction = True
                break

            probe_no = st.clone()
            if probe_no.set_cell(u, _NO) is None or not probe_no.propagate_basic_and_medium(True)[0]:
                if st.set_cell(u, _YES) is None:
                    return 0, (t1, t2, t3), False
                t3 += 1
                ok, dt1, dt2 = st.propagate_basic_and_medium(True)
                t1 += dt1
                t2 += dt2
                if not ok:
                    return 0, (t1, t2, t3), False
                made_deduction = True
                break

        if not made_deduction:
            stuck_after_t3 = True
            break

    proved_unique = st.is_solved() and st.is_valid_complete_solution()
    if stuck_after_t3 or t3 >= 10:
        return 10, (t1, t2, max(t3, 10)), proved_unique
    if t3 >= 7:
        return 9, (t1, t2, t3), proved_unique
    if t3 >= 4:
        return 8, (t1, t2, t3), proved_unique
    if t3 >= 2:
        return 7, (t1, t2, t3), proved_unique
    if giveaways >= 1 or extra_clues >= 1:
        return 5, (t1, t2, t3), proved_unique
    return 6, (t1, t2, t3), proved_unique


def _level_constraints(level: int, size: int) -> dict:
    area = size * size
    scale = 1 if size <= 6 else 2
    if level <= 2:
        return {
            "lo_len": max(12, int(area * 0.36)),
            "hi_len": int(area * 0.64),
            "min_ep_dist": 2 if size <= 6 else 4,
            "allow_corners": True,
            "min_giveaways": 2 if level == 1 else 1,
            "max_giveaways": 8 if level == 1 else 4,
            "max_extremes": 16,
            "extra_clue_choices": (0, 1, 2) if level == 1 else (0, 1, 2) if size >= 8 else (0, 1),
            "max_tier": 1,
        }
    if level == 3:
        return {
            "lo_len": max(12, int(area * 0.38)),
            "hi_len": int(area * 0.64),
            "min_ep_dist": 3 if size <= 6 else 4,
            "allow_corners": True,
            "min_giveaways": 0,
            "max_giveaways": 1,
            "max_extremes": 16,
            "extra_clue_choices": (0, 1, 2) if size >= 8 else (0, 1),
            "max_tier": 1,
        }
    if level == 4:
        return {
            "lo_len": max(14, int(area * 0.40)),
            "hi_len": int(area * 0.64),
            "min_ep_dist": 3 if size <= 6 else 5,
            "allow_corners": False,
            "min_giveaways": 0,
            "max_giveaways": 1,
            "max_extremes": 6 * scale,
            "extra_clue_choices": (0, 1, 2) if size >= 8 else (0, 1),
            "max_tier": 2,
        }
    if level == 5:
        return {
            "lo_len": max(14, int(area * 0.40)),
            "hi_len": int(area * 0.64),
            "min_ep_dist": max(4, size // 2 + 1),
            "allow_corners": False,
            "min_giveaways": 0,
            "max_giveaways": 1,
            "max_extremes": 4 * scale,
            "extra_clue_choices": (0, 1, 2) if size >= 8 else (0, 1),
            "max_tier": 3,
        }
    if level in (6, 7):
        return {
            "lo_len": max(14, int(area * 0.42)),
            "hi_len": int(area * 0.64),
            "min_ep_dist": max(4, size // 2 + 1),
            "allow_corners": False,
            "min_giveaways": 0,
            "max_giveaways": 0,
            "max_extremes": (3 if level == 6 else 2) * scale,
            "extra_clue_choices": (0, 1) if size >= 8 else (0,),
            "max_tier": 3,
        }
    return {
        "lo_len": max(15, int(area * 0.42)),
        "hi_len": int(area * 0.65),
        "min_ep_dist": max(4, size // 2 + 1),
        "allow_corners": False,
        "min_giveaways": 0,
        "max_giveaways": 0,
        "max_extremes": (2 if level == 8 else 1) * scale,
        "extra_clue_choices": (0, 1) if size >= 8 and level == 8 else (0,),
        "max_tier": 3,
    }


def generate_puzzle(
    seed: int | None = None,
    size: int = SIZE,
    level: int = 5,
    max_path_tries: int = 1200,
) -> Puzzle:
    if size not in SUPPORTED_SIZES:
        raise ValueError(f"Unsupported size {size!r}; choose from {SUPPORTED_SIZES}.")
    if not isinstance(level, int) or not (1 <= level <= 10):
        raise ValueError(f"Level must be an integer between 1 and 10 (got {level!r}).")

    rng = random.Random(seed)
    cfg = _level_constraints(level, size)
    best_fallback: Puzzle | None = None
    best_dist = 99
    t3_cap = {5: 1, 6: 1, 7: 3, 8: 6, 9: 9, 10: 14}.get(level, 0)
    tries = min(max_path_tries, 350) if size >= 8 else max_path_tries

    for _ in range(tries):
        generated = _generate_random_path(
            rng,
            size=size,
            min_length=cfg["lo_len"],
            max_length=cfg["hi_len"],
            min_endpoint_dist=cfg["min_ep_dist"],
            allow_corners=cfg["allow_corners"],
            max_attempts=30,
        )
        if generated is None:
            continue
        path, start_edge, end_edge = generated
        path_set = set(path)

        row_counts = tuple(sum(1 for r, _ in path if r == i) for i in range(size))
        col_counts = tuple(sum(1 for _, c in path if c == j) for j in range(size))

        obstacles, water_kind = _pick_water_obstacles(rng, size, path_set, level)

        giveaways, extremes = _count_profile(row_counts, col_counts, size, obstacles)
        if not (cfg["min_giveaways"] <= giveaways <= cfg["max_giveaways"]):
            continue
        if extremes > cfg["max_extremes"]:
            continue

        interior = list(path_set - {path[0], path[-1]})
        rng.shuffle(interior)

        for extra in cfg["extra_clue_choices"]:
            clues = frozenset({path[0], path[-1], *interior[:extra]})

            # For Tier 3 levels, reject non-unique puzzles quickly before lookahead probes
            if cfg["max_tier"] == 3:
                sol_count = _count_solutions(
                    size,
                    path[0],
                    path[-1],
                    row_counts,
                    col_counts,
                    clues,
                    obstacles=obstacles,
                    limit=2,
                    max_nodes=80 if size >= 8 else 300,
                )
                if sol_count != 1:
                    continue

            rated, stats, proved_unique = rate_puzzle_difficulty(
                size,
                path[0],
                path[-1],
                row_counts,
                col_counts,
                clues,
                obstacles=obstacles,
                max_tier=cfg["max_tier"],
                max_t3=t3_cap,
            )
            if rated == 0:
                continue

            dist = abs(rated - level)
            if rated != level and dist >= best_dist:
                continue

            if not proved_unique:
                sol_count = _count_solutions(
                    size,
                    path[0],
                    path[-1],
                    row_counts,
                    col_counts,
                    clues,
                    obstacles=obstacles,
                    limit=2,
                    max_nodes=500,
                )
                if sol_count != 1:
                    continue

            candidate = Puzzle(
                size=size,
                start=path[0],
                start_edge=start_edge,
                end=path[-1],
                end_edge=end_edge,
                row_counts=row_counts,
                col_counts=col_counts,
                clues=clues,
                solution=tuple(path),
                obstacles=obstacles,
                water_kind=water_kind,
                level=rated,
                difficulty_label=DIFFICULTY_LABELS[rated],
                logic_stats=stats,
            )

            if rated == level:
                return candidate

            best_dist = dist
            best_fallback = candidate
            break

    if best_fallback is not None:
        return best_fallback

    raise RuntimeError(
        f"Could not generate a unique {size}x{size} level-{level} puzzle within attempt limit."
    )


def format_puzzle(puzzle: Puzzle, show_solution: bool = False) -> str:
    n = puzzle.size
    sol_index = {coord: i for i, coord in enumerate(puzzle.solution)}
    lines: list[str] = []

    header = "    " + " ".join(f"{c:2d}" for c in puzzle.col_counts)
    lines.append(header)
    lines.append("   +" + "---" * n + "+")

    for r in range(n):
        row_cells: list[str] = []
        for c in range(n):
            coord = (r, c)
            if coord == puzzle.start:
                glyph = " S "
            elif coord == puzzle.end:
                glyph = " E "
            elif coord in puzzle.obstacles:
                glyph = " ~ "
            elif show_solution and coord in sol_index:
                glyph = " # "
            elif coord in puzzle.clues:
                glyph = " o "
            else:
                glyph = " . "
            row_cells.append(glyph)
        lines.append(f"{puzzle.row_counts[r]:2d} |" + "".join(row_cells) + "|")

    lines.append("   +" + "---" * n + "+")
    t1, t2, t3 = puzzle.logic_stats
    water_info = f"  |  Water: {puzzle.water_kind} ({len(puzzle.obstacles)})" if puzzle.obstacles else ""
    lines.append(
        f"Entrance: {puzzle.start} ({puzzle.start_edge})  |  "
        f"Exit: {puzzle.end} ({puzzle.end_edge})  |  "
        f"Track length: {len(puzzle.solution)}  |  "
        f"Difficulty: {puzzle.level}/10 ({puzzle.difficulty_label}) [T1={t1}, T2={t2}, T3={t3}]{water_info}"
    )
    return "\n".join(lines)


if __name__ == "__main__":
    for sz in SUPPORTED_SIZES:
        puzzle = generate_puzzle(seed=42, size=sz, level=5)
        print(f"=== {sz}x{sz} LEVEL {puzzle.level}/10 ({puzzle.difficulty_label}) ===")
        print(format_puzzle(puzzle, show_solution=False))
        print()
