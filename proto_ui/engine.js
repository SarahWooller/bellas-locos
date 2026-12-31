/**
 * Standalone JavaScript puzzle engine for Bella's Loco:
 * - Supports 6x6, 8x8, and 10x10 grids
 * - Classic mode (occasional ponds/rivers) & Scenic mode (ponds, rivers, cottages, mountains, pine woods)
 * - Fast constraint-propagating uniqueness verifier with counterexample-guided obstacle/clue refinement
 * - 1-10 human-logic difficulty rater
 */
(() => {
  const DEFAULT_SIZE = 6;
  const SUPPORTED_SIZES = [6, 8, 10];
  const DIRS = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];

  const DIFFICULTY_LABELS = {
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
  };

  function makeRng(seed) {
    let a = (seed >>> 0) || 1;
    return {
      random() {
        a |= 0;
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      },
      randInt(lo, hi) {
        return lo + Math.floor(this.random() * (hi - lo + 1));
      },
      choice(arr) {
        return arr[Math.floor(this.random() * arr.length)];
      },
      shuffle(arr) {
        for (let i = arr.length - 1; i > 0; i--) {
          const j = Math.floor(this.random() * (i + 1));
          const tmp = arr[i];
          arr[i] = arr[j];
          arr[j] = tmp;
        }
        return arr;
      },
    };
  }

  function cellIdx(r, c, size) {
    return r * size + c;
  }

  function idxToCoord(idx, size) {
    return [Math.floor(idx / size), idx % size];
  }

  function coordKey(r, c) {
    return `${r},${c}`;
  }

  function manhattan(a, b, size) {
    const ar = Math.floor(a / size);
    const ac = a % size;
    const br = Math.floor(b / size);
    const bc = b % size;
    return Math.abs(ar - br) + Math.abs(ac - bc);
  }

  function buildNeighbors(size) {
    const total = size * size;
    const adj = new Array(total);
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const list = [];
        for (const [dr, dc] of DIRS) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < size && nc >= 0 && nc < size) {
            list.push(cellIdx(nr, nc, size));
          }
        }
        adj[cellIdx(r, c, size)] = list;
      }
    }
    return adj;
  }

  function borderCells(size, allowCorners) {
    const edges = [];
    const lo = allowCorners ? 0 : 1;
    const hi = allowCorners ? size : size - 1;
    for (let c = lo; c < hi; c++) {
      edges.push([cellIdx(0, c, size), "N"]);
      edges.push([cellIdx(size - 1, c, size), "S"]);
    }
    for (let r = 1; r < size - 1; r++) {
      edges.push([cellIdx(r, 0, size), "W"]);
      edges.push([cellIdx(r, size - 1, size), "E"]);
    }
    return edges;
  }

  function countProfile(rowCounts, colCounts, size, obstacles) {
    const obsRow = new Int32Array(size);
    const obsCol = new Int32Array(size);
    for (let i = 0; i < obstacles.length; i++) {
      const idx = obstacles[i];
      obsRow[Math.floor(idx / size)]++;
      obsCol[idx % size]++;
    }
    let giveaways = 0;
    let extremes = 0;
    for (let i = 0; i < size; i++) {
      const availR = size - obsRow[i];
      const rc = rowCounts[i];
      if (rc === 0 || rc === availR) giveaways++;
      else if (rc === 1 || rc === availR - 1) extremes++;

      const availC = size - obsCol[i];
      const cc = colCounts[i];
      if (cc === 0 || cc === availC) giveaways++;
      else if (cc === 1 || cc === availC - 1) extremes++;
    }
    return [giveaways, extremes];
  }

  function pickClassicWater(rng, size, adj, pathSet, level) {
    const chance = size >= 10 ? 0.65 : size >= 8 ? 0.55 : level <= 6 ? 0.5 : 0.38;
    if (rng.random() >= chance) {
      return { obstacles: [], kinds: new Map(), waterKind: null };
    }

    const total = size * size;
    const free = [];
    const isFree = new Uint8Array(total);
    const borderFree = [];
    for (let idx = 0; idx < total; idx++) {
      if (pathSet.has(idx)) continue;
      free.push(idx);
      isFree[idx] = 1;
      const r = Math.floor(idx / size);
      const c = idx % size;
      if (r === 0 || r === size - 1 || c === 0 || c === size - 1) {
        borderFree.push(idx);
      }
    }
    if (free.length === 0) return { obstacles: [], kinds: new Map(), waterKind: null };

    const wantRiver = rng.random() < 0.52;
    const kinds = new Map();
    if (wantRiver && borderFree.length > 0) {
      const targetLen = size <= 6 ? rng.randInt(2, 4) : size <= 8 ? rng.randInt(3, 6) : rng.randInt(4, 8);
      const start = rng.choice(borderFree);
      const waterSet = new Set([start]);
      let curr = start;
      for (let step = 1; step < targetLen; step++) {
        const cands = adj[curr].filter((nb) => isFree[nb] && !waterSet.has(nb));
        if (cands.length === 0) break;
        const nonClump = cands.filter(
          (nb) => adj[nb].reduce((acc, nn) => acc + (waterSet.has(nn) ? 1 : 0), 0) === 1
        );
        const nxt = rng.choice(nonClump.length > 0 ? nonClump : cands);
        waterSet.add(nxt);
        curr = nxt;
      }
      const list = Array.from(waterSet);
      const wk = list.length >= 2 ? "river" : "pond";
      for (const idx of list) kinds.set(idx, wk);
      return { obstacles: list, kinds, waterKind: wk };
    }

    const targetLen = size <= 6 ? rng.randInt(1, 3) : size <= 8 ? rng.randInt(2, 4) : rng.randInt(3, 5);
    const start = rng.choice(free);
    const waterSet = new Set([start]);
    for (let step = 1; step < targetLen; step++) {
      const frontier = [];
      for (const cell of waterSet) {
        for (const nb of adj[cell]) {
          if (isFree[nb] && !waterSet.has(nb)) frontier.push(nb);
        }
      }
      if (frontier.length === 0) break;
      waterSet.add(rng.choice(frontier));
    }
    const list = Array.from(waterSet);
    for (const idx of list) kinds.set(idx, "pond");
    return { obstacles: list, kinds, waterKind: "pond" };
  }

  function scenicBudget(size, level) {
    // More scenic obstacles on easier levels (replacing 0/N giveaway rows),
    // tapering down gracefully on harder levels while still keeping scenery on 8x8 and 10x10.
    if (size <= 6) {
      if (level <= 2) return [6, 9];
      if (level <= 4) return [4, 7];
      if (level <= 6) return [3, 5];
      if (level <= 8) return [2, 4];
      return [1, 3];
    }
    if (size <= 8) {
      if (level <= 2) return [12, 17];
      if (level <= 4) return [9, 14];
      if (level <= 6) return [6, 10];
      if (level <= 8) return [4, 8];
      return [3, 6];
    }
    // 10x10: generous room for picturesque countryside even on Hard/Fiendish!
    if (level <= 2) return [24, 30];
    if (level <= 4) return [15, 21];
    if (level <= 6) return [11, 16];
    if (level <= 8) return [8, 13];
    return [6, 10];
  }

  function pickScenicObstacles(rng, size, adj, pathSet, level) {
    const total = size * size;
    const free = [];
    const isFree = new Uint8Array(total);
    const borderFree = [];
    for (let idx = 0; idx < total; idx++) {
      if (pathSet.has(idx)) continue;
      free.push(idx);
      isFree[idx] = 1;
      const r = Math.floor(idx / size);
      const c = idx % size;
      if (r === 0 || r === size - 1 || c === 0 || c === size - 1) {
        borderFree.push(idx);
      }
    }
    if (free.length === 0) return { obstacles: [], kinds: new Map(), waterKind: null };

    const [minObs, maxObs] = scenicBudget(size, level);
    const targetObs = Math.min(free.length - 1, rng.randInt(minObs, maxObs));
    if (targetObs <= 0) return { obstacles: [], kinds: new Map(), waterKind: null };

    const used = new Set();
    const kinds = new Map();
    let waterKind = null;

    function growCluster(kind, wantLen, preferBorder = false) {
      const pool = (preferBorder ? borderFree : free).filter((x) => !used.has(x));
      if (pool.length === 0) return 0;
      const start = rng.choice(pool);
      const cluster = [start];
      used.add(start);
      kinds.set(start, kind);
      let curr = start;

      for (let step = 1; step < wantLen && used.size < targetObs; step++) {
        let cands;
        if (kind === "river") {
          cands = adj[curr].filter((nb) => isFree[nb] && !used.has(nb));
          const nonClump = cands.filter(
            (nb) => adj[nb].reduce((acc, nn) => acc + (kinds.get(nn) === "river" ? 1 : 0), 0) === 1
          );
          if (nonClump.length > 0) cands = nonClump;
        } else {
          cands = [];
          for (const cell of cluster) {
            for (const nb of adj[cell]) {
              if (isFree[nb] && !used.has(nb)) cands.push(nb);
            }
          }
        }
        if (cands.length === 0) break;
        const nxt = rng.choice(cands);
        cluster.push(nxt);
        used.add(nxt);
        kinds.set(nxt, kind);
        curr = nxt;
      }
      return cluster.length;
    }

    // 1. Place one water feature (pond or river) if budget allows
    if (targetObs >= 2 && rng.random() < 0.78) {
      const wantRiver = borderFree.length > 0 && rng.random() < 0.48;
      const wLen = Math.min(
        targetObs,
        wantRiver
          ? rng.randInt(2, size >= 10 ? 6 : size >= 8 ? 5 : 3)
          : rng.randInt(2, size >= 10 ? 4 : 3)
      );
      const placed = growCluster(wantRiver ? "river" : "pond", wLen, wantRiver);
      if (placed > 0) {
        if (wantRiver && placed === 1) {
          for (const [k, v] of kinds.entries()) {
            if (v === "river") kinds.set(k, "pond");
          }
          waterKind = "pond";
        } else {
          waterKind = wantRiver ? "river" : "pond";
        }
      }
    }

    // 2. Fill remaining scenic budget with mountains, pine groves, and cozy cottages
    const landKinds = ["mountain", "trees", "cottage"];
    let guard = 0;
    while (used.size < targetObs && guard < 40) {
      guard++;
      const rem = targetObs - used.size;
      const kind = rng.choice(landKinds);
      const wantLen =
        kind === "cottage"
          ? 1
          : kind === "mountain"
            ? Math.min(rem, rng.randInt(1, size >= 8 ? 3 : 2))
            : Math.min(rem, rng.randInt(1, size >= 8 ? 3 : 2));
      const placed = growCluster(kind, wantLen, false);
      if (placed === 0) break;
    }

    return { obstacles: Array.from(used), kinds, waterKind };
  }

  function generateRandomPath(rng, size, adj, loLen, hiLen, minEpDist, allowCorners, maxAttempts) {
    const borders = borderCells(size, allowCorners);
    const edgeLookup = new Map();
    for (const [idx, side] of borders) {
      if (!edgeLookup.has(idx)) edgeLookup.set(idx, []);
      edgeLookup.get(idx).push(side);
    }

    const total = size * size;
    const stepLimit = size <= 6 ? 350 : size <= 8 ? 700 : 1400;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const [start, startEdge] = rng.choice(borders);
      const path = [start];
      const visited = new Uint8Array(total);
      visited[start] = 1;
      let steps = 0;

      function dfs(curr) {
        steps++;
        if (steps > stepLimit) return null;

        if (
          path.length >= loLen &&
          curr !== start &&
          edgeLookup.has(curr) &&
          manhattan(start, curr, size) >= minEpDist
        ) {
          if (path.length >= hiLen || rng.random() < 0.28) {
            return path.slice();
          }
        }
        if (path.length >= hiLen) return null;

        const cands = [];
        for (const nxt of adj[curr]) {
          if (!visited[nxt]) cands.push(nxt);
        }
        rng.shuffle(cands);

        for (const nxt of cands) {
          visited[nxt] = 1;
          path.push(nxt);
          const res = dfs(nxt);
          if (res !== null) return res;
          path.pop();
          visited[nxt] = 0;
          if (steps > stepLimit) return null;
        }
        return null;
      }

      const found = dfs(start);
      if (found !== null) {
        const end = found[found.length - 1];
        const endEdge = rng.choice(edgeLookup.get(end));
        return { path: found, startEdge, endEdge };
      }
    }
    return null;
  }

  function generateFixedEndpointPath(rng, size, adj, startIdx, endIdx, loLen, hiLen, maxAttempts) {
    const total = size * size;
    const stepLimit = size <= 6 ? 450 : 950;
    const targetParity = manhattan(startIdx, endIdx, size) & 1;

    // Pick feasible lengths matching grid parity
    let effLo = loLen;
    if (((effLo - 1) & 1) !== targetParity) effLo++;
    let effHi = hiLen;
    if (((effHi - 1) & 1) !== targetParity) effHi--;
    if (effLo > effHi) return null;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const path = [startIdx];
      const visited = new Uint8Array(total);
      visited[startIdx] = 1;
      let steps = 0;

      function dfs(curr) {
        steps++;
        if (steps > stepLimit) return null;

        if (curr === endIdx) {
          return path.length >= effLo && path.length <= effHi ? path.slice() : null;
        }
        if (path.length >= effHi) return null;

        const remMax = effHi - path.length;
        const cands = [];
        for (const nxt of adj[curr]) {
          if (visited[nxt]) continue;
          if (nxt === endIdx && path.length + 1 < effLo) continue;
          const distToEnd = manhattan(nxt, endIdx, size);
          if (distToEnd > remMax - 1) continue;
          cands.push(nxt);
        }
        if (cands.length === 0) return null;
        rng.shuffle(cands);
        // Slightly prefer entering endIdx once we're comfortably inside [effLo, effHi]
        if (path.length + 1 >= effLo && rng.random() < 0.35) {
          const ei = cands.indexOf(endIdx);
          if (ei > 0) {
            cands.splice(ei, 1);
            cands.unshift(endIdx);
          }
        }

        for (const nxt of cands) {
          visited[nxt] = 1;
          path.push(nxt);
          const res = dfs(nxt);
          if (res !== null) return res;
          path.pop();
          visited[nxt] = 0;
          if (steps > stepLimit) return null;
        }
        return null;
      }

      const found = dfs(startIdx);
      if (found !== null) return found;
    }
    return null;
  }

  // ---- Human-Logic Deductive Solver & Constraint-Propagating Counter ----
  const UNK = 0;
  const YES = 1;
  const NO = -1;

  function buildEdgeTopology(size) {
    const edges = [];
    const cellEdges = Array.from({ length: size * size }, () => []);
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const u = cellIdx(r, c, size);
        if (c + 1 < size) {
          const v = cellIdx(r, c + 1, size);
          const eid = edges.length;
          edges.push([u, v]);
          cellEdges[u].push(eid);
          cellEdges[v].push(eid);
        }
        if (r + 1 < size) {
          const v = cellIdx(r + 1, c, size);
          const eid = edges.length;
          edges.push([u, v]);
          cellEdges[u].push(eid);
          cellEdges[v].push(eid);
        }
      }
    }
    return { edges, cellEdges };
  }

  class LogicState {
    constructor(
      size,
      topo,
      start,
      end,
      rowCounts,
      colCounts,
      clueList,
      obstacles = [],
      cells = null,
      edgeVals = null
    ) {
      this.size = size;
      this.topo = topo;
      this.start = start;
      this.end = end;
      this.rowCounts = rowCounts;
      this.colCounts = colCounts;
      let total = 0;
      for (let i = 0; i < size; i++) total += rowCounts[i];
      this.targetTotal = total;

      if (cells && edgeVals) {
        this.cells = cells;
        this.edgeVals = edgeVals;
      } else {
        this.cells = new Int8Array(size * size);
        for (const obs of obstacles) this.cells[obs] = NO;
        for (const cl of clueList) this.cells[cl] = YES;
        this.cells[start] = YES;
        this.cells[end] = YES;
        this.edgeVals = new Int8Array(topo.edges.length);
      }
    }

    clone() {
      return new LogicState(
        this.size,
        this.topo,
        this.start,
        this.end,
        this.rowCounts,
        this.colCounts,
        null,
        null,
        this.cells.slice(),
        this.edgeVals.slice()
      );
    }

    setCell(u, val) {
      const cur = this.cells[u];
      if (cur === val) return 0;
      if (cur !== UNK) return -1;
      this.cells[u] = val;
      return 1;
    }

    setEdge(eid, val) {
      const cur = this.edgeVals[eid];
      if (cur === val) return 0;
      if (cur !== UNK) return -1;
      this.edgeVals[eid] = val;
      if (val === YES) {
        const [a, b] = this.topo.edges[eid];
        if (this.setCell(a, YES) < 0 || this.setCell(b, YES) < 0) return -1;
      }
      return 1;
    }

    isSolved() {
      for (let i = 0; i < this.cells.length; i++) if (this.cells[i] === UNK) return false;
      for (let i = 0; i < this.edgeVals.length; i++) if (this.edgeVals[i] === UNK) return false;
      return true;
    }

    isValidCompleteSolution() {
      if (!this.isSolved()) return false;
      const n = this.size;
      for (let r = 0; r < n; r++) {
        let cnt = 0;
        for (let c = 0; c < n; c++) if (this.cells[r * n + c] === YES) cnt++;
        if (cnt !== this.rowCounts[r]) return false;
      }
      for (let c = 0; c < n; c++) {
        let cnt = 0;
        for (let r = 0; r < n; r++) if (this.cells[r * n + c] === YES) cnt++;
        if (cnt !== this.colCounts[c]) return false;
      }
      const { edges, cellEdges } = this.topo;
      const seen = new Uint8Array(n * n);
      let curr = this.start;
      let prev = -1;
      seen[curr] = 1;
      let count = 1;
      while (true) {
        let nextNode = -1;
        let nextCount = 0;
        const inc = cellEdges[curr];
        for (let i = 0; i < inc.length; i++) {
          const eid = inc[i];
          if (this.edgeVals[eid] !== YES) continue;
          const e = edges[eid];
          const nb = e[0] === curr ? e[1] : e[0];
          if (nb === prev) continue;
          nextNode = nb;
          nextCount++;
        }
        if (curr === this.end) return nextCount === 0 && count === this.targetTotal;
        if (nextCount !== 1 || seen[nextNode]) return false;
        seen[nextNode] = 1;
        count++;
        prev = curr;
        curr = nextNode;
      }
    }

    reachableFromStart(skipCell = -1) {
      const total = this.size * this.size;
      const seen = new Uint8Array(total);
      if (skipCell === this.start) return seen;
      const q = new Int32Array(total);
      seen[this.start] = 1;
      q[0] = this.start;
      let head = 0;
      let tail = 1;
      const { edges, cellEdges } = this.topo;

      while (head < tail) {
        const u = q[head++];
        const inc = cellEdges[u];
        for (let i = 0; i < inc.length; i++) {
          const eid = inc[i];
          if (this.edgeVals[eid] === NO) continue;
          const e = edges[eid];
          const nb = e[0] === u ? e[1] : e[0];
          if (nb === skipCell || this.cells[nb] === NO || seen[nb]) continue;
          seen[nb] = 1;
          q[tail++] = nb;
        }
      }
      return seen;
    }

    tier1Step() {
      const n = this.size;
      const { edges, cellEdges } = this.topo;
      let progress = 0;

      for (let r = 0; r < n; r++) {
        let yes = 0;
        const unk = [];
        const base = r * n;
        for (let c = 0; c < n; c++) {
          const v = this.cells[base + c];
          if (v === YES) yes++;
          else if (v === UNK) unk.push(base + c);
        }
        const target = this.rowCounts[r];
        if (yes > target || yes + unk.length < target) return -1;
        if (yes === target && unk.length > 0) {
          for (const u of unk) {
            const res = this.setCell(u, NO);
            if (res < 0) return -1;
            progress += res;
          }
        } else if (yes + unk.length === target && unk.length > 0) {
          for (const u of unk) {
            const res = this.setCell(u, YES);
            if (res < 0) return -1;
            progress += res;
          }
        }
      }

      for (let c = 0; c < n; c++) {
        let yes = 0;
        const unk = [];
        for (let r = 0; r < n; r++) {
          const u = r * n + c;
          const v = this.cells[u];
          if (v === YES) yes++;
          else if (v === UNK) unk.push(u);
        }
        const target = this.colCounts[c];
        if (yes > target || yes + unk.length < target) return -1;
        if (yes === target && unk.length > 0) {
          for (const u of unk) {
            const res = this.setCell(u, NO);
            if (res < 0) return -1;
            progress += res;
          }
        } else if (yes + unk.length === target && unk.length > 0) {
          for (const u of unk) {
            const res = this.setCell(u, YES);
            if (res < 0) return -1;
            progress += res;
          }
        }
      }

      for (let eid = 0; eid < edges.length; eid++) {
        const ev = this.edgeVals[eid];
        if (ev === NO) continue;
        const [a, b] = edges[eid];
        if (this.cells[a] === NO || this.cells[b] === NO) {
          if (ev === YES) return -1;
          const res = this.setEdge(eid, NO);
          if (res < 0) return -1;
          progress += res;
        }
      }

      const total = n * n;
      for (let u = 0; u < total; u++) {
        const cv = this.cells[u];
        if (cv === NO) continue;
        let onCnt = u === this.start || u === this.end ? 1 : 0;
        const unkE = [];
        const inc = cellEdges[u];
        for (let i = 0; i < inc.length; i++) {
          const eid = inc[i];
          const ev = this.edgeVals[eid];
          if (ev === YES) onCnt++;
          else if (ev === UNK) unkE.push(eid);
        }
        if (cv === YES) {
          if (onCnt > 2 || onCnt + unkE.length < 2) return -1;
          if (onCnt === 2 && unkE.length > 0) {
            for (const eid of unkE) {
              const res = this.setEdge(eid, NO);
              if (res < 0) return -1;
              progress += res;
            }
          } else if (onCnt + unkE.length === 2 && unkE.length > 0) {
            for (const eid of unkE) {
              const res = this.setEdge(eid, YES);
              if (res < 0) return -1;
              progress += res;
            }
          }
        } else {
          if (onCnt > 0) {
            const res = this.setCell(u, YES);
            if (res < 0) return -1;
            progress += res;
          } else if (onCnt + unkE.length < 2) {
            const res = this.setCell(u, NO);
            if (res < 0) return -1;
            progress += res;
          }
        }
      }

      return progress;
    }

    tier2Step() {
      const total = this.size * this.size;
      const { edges, cellEdges } = this.topo;
      let progress = 0;

      const compId = new Int32Array(total).fill(-1);
      const comps = [];
      for (let u = 0; u < total; u++) {
        if (this.cells[u] !== YES || compId[u] !== -1) continue;
        const cid = comps.length;
        const comp = [];
        const stack = [u];
        compId[u] = cid;
        let degSum = 0;
        let hasS = false;
        let hasE = false;

        while (stack.length > 0) {
          const x = stack.pop();
          comp.push(x);
          if (x === this.start) hasS = true;
          if (x === this.end) hasE = true;
          const inc = cellEdges[x];
          for (let i = 0; i < inc.length; i++) {
            const eid = inc[i];
            if (this.edgeVals[eid] !== YES) continue;
            degSum++;
            const e = edges[eid];
            const nb = e[0] === x ? e[1] : e[0];
            if (compId[nb] === -1) {
              compId[nb] = cid;
              stack.push(nb);
            }
          }
        }

        const compEdges = degSum >> 1;
        if (compEdges >= comp.length) return -1;
        if (hasS && hasE && comp.length < this.targetTotal) return -1;
        comps.push({ nodes: comp, hasS, hasE });
      }

      const startCid = compId[this.start];
      const endCid = compId[this.end];

      for (let eid = 0; eid < edges.length; eid++) {
        if (this.edgeVals[eid] !== UNK) continue;
        const [a, b] = edges[eid];
        const ca = compId[a];
        const cb = compId[b];
        if (ca !== -1 && cb !== -1) {
          if (ca === cb) {
            const res = this.setEdge(eid, NO);
            if (res < 0) return -1;
            progress += res;
          } else if (
            startCid !== -1 &&
            endCid !== -1 &&
            ((ca === startCid && cb === endCid) || (ca === endCid && cb === startCid)) &&
            comps[ca].nodes.length + comps[cb].nodes.length < this.targetTotal
          ) {
            const res = this.setEdge(eid, NO);
            if (res < 0) return -1;
            progress += res;
          }
        }
      }

      const seen = this.reachableFromStart(-1);
      if (!seen[this.end]) return -1;
      const yesCells = [];
      const unkReachable = [];
      for (let u = 0; u < total; u++) {
        const cv = this.cells[u];
        if (!seen[u]) {
          if (cv === YES) return -1;
          if (cv === UNK) {
            const res = this.setCell(u, NO);
            if (res < 0) return -1;
            progress += res;
          }
        } else {
          if (cv === YES) yesCells.push(u);
          else if (cv === UNK) unkReachable.push(u);
        }
      }

      if (progress === 0 && unkReachable.length > 0) {
        for (const u of unkReachable) {
          const withoutU = this.reachableFromStart(u);
          let disconnects = false;
          for (let i = 0; i < yesCells.length; i++) {
            if (!withoutU[yesCells[i]]) {
              disconnects = true;
              break;
            }
          }
          if (disconnects) {
            const res = this.setCell(u, YES);
            if (res < 0) return -1;
            progress += res;
            break;
          }
        }
      }

      if (progress > 0) return progress;

      for (let cid = 0; cid < comps.length; cid++) {
        const comp = comps[cid];
        if (comp.hasS && comp.hasE) continue;
        const needed = comp.hasS || comp.hasE ? 1 : 2;
        const boundary = [];
        for (const u of comp.nodes) {
          const inc = cellEdges[u];
          for (let i = 0; i < inc.length; i++) {
            const eid = inc[i];
            if (this.edgeVals[eid] !== UNK) continue;
            const e = edges[eid];
            const other = e[0] === u ? e[1] : e[0];
            if (compId[other] !== cid) boundary.push(eid);
          }
        }
        if (boundary.length < needed) return -1;
        if (boundary.length === needed) {
          for (const eid of boundary) {
            const res = this.setEdge(eid, YES);
            if (res < 0) return -1;
            progress += res;
          }
          if (progress > 0) return progress;
        }
      }

      return progress;
    }

    propagate(allowTier2 = true) {
      let t1 = 0;
      let t2 = 0;
      while (true) {
        const p1 = this.tier1Step();
        if (p1 < 0) return { ok: false, t1, t2 };
        if (p1 > 0) {
          t1++;
          continue;
        }
        if (!allowTier2) return { ok: true, t1, t2 };
        const p2 = this.tier2Step();
        if (p2 < 0) return { ok: false, t1, t2 };
        if (p2 > 0) {
          t2++;
          continue;
        }
        return { ok: true, t1, t2 };
      }
    }
  }

  function findSolutions(
    size,
    topo,
    start,
    end,
    rowCounts,
    colCounts,
    clueList,
    obstacles = [],
    limit = 2,
    maxNodes = 500
  ) {
    const root = new LogicState(size, topo, start, end, rowCounts, colCounts, clueList, obstacles);
    const foundCells = [];
    let nodes = 0;
    let aborted = false;

    function search(st) {
      if (foundCells.length >= limit || aborted) return;
      nodes++;
      if (maxNodes !== null && nodes > maxNodes) {
        aborted = true;
        return;
      }
      if (!st.propagate(true).ok) return;
      if (st.isSolved()) {
        if (st.isValidCompleteSolution()) {
          foundCells.push(st.cells.slice());
        }
        return;
      }

      const { edges } = st.topo;
      let branchEdge = -1;
      for (let eid = 0; eid < edges.length; eid++) {
        if (st.edgeVals[eid] !== UNK) continue;
        const [a, b] = edges[eid];
        if (st.cells[a] === YES || st.cells[b] === YES) {
          branchEdge = eid;
          break;
        }
      }

      if (branchEdge !== -1) {
        for (const val of [YES, NO]) {
          const child = st.clone();
          if (child.setEdge(branchEdge, val) >= 0) search(child);
          if (foundCells.length >= limit || aborted) return;
        }
        return;
      }

      let branchCell = -1;
      for (let u = 0; u < st.cells.length; u++) {
        if (st.cells[u] === UNK) {
          branchCell = u;
          break;
        }
      }
      if (branchCell === -1) return;
      for (const val of [YES, NO]) {
        const child = st.clone();
        if (child.setCell(branchCell, val) >= 0) search(child);
        if (foundCells.length >= limit || aborted) return;
      }
    }

    search(root);
    return { count: aborted ? -1 : foundCells.length, solutions: foundCells };
  }

  function countSolutions(
    size,
    topo,
    start,
    end,
    rowCounts,
    colCounts,
    clueList,
    obstacles = [],
    limit = 2,
    maxNodes = 500
  ) {
    return findSolutions(size, topo, start, end, rowCounts, colCounts, clueList, obstacles, limit, maxNodes).count;
  }

  function ratePuzzleDifficulty(
    size,
    topo,
    start,
    end,
    rowCounts,
    colCounts,
    clueList,
    obstacles = [],
    maxTier = 3,
    maxT3 = 36,
    scenic = false
  ) {
    const st = new LogicState(size, topo, start, end, rowCounts, colCounts, clueList, obstacles);
    const [giveaways] = countProfile(rowCounts, colCounts, size, obstacles);
    const extraClues = Math.max(0, clueList.length - 2);
    const obsRatio = obstacles.length / (size * size);
    const t1Short = size <= 6 ? 3 : size <= 8 ? 5 : 7;
    const t1Med = size <= 6 ? 4 : size <= 8 ? 7 : 10;

    const r1 = st.propagate(false);
    let t1 = r1.t1;
    if (!r1.ok) return { level: 0, stats: [t1, 0, 0], provedUnique: false };
    if (st.isSolved()) {
      if (!st.isValidCompleteSolution()) return { level: 0, stats: [t1, 0, 0], provedUnique: false };
      if (scenic) {
        // In Scenic mode, grade Tier-1 levels smoothly by scenery density & wave depth (not 0/N rows!)
        const hiObs = size >= 10 ? 0.25 : size >= 8 ? 0.22 : 0.20;
        const midObs = size >= 10 ? 0.19 : size >= 8 ? 0.16 : 0.15;
        const loObs = size >= 10 ? 0.14 : size >= 8 ? 0.11 : 0.10;
        if (obsRatio >= hiObs || t1 <= t1Short) return { level: 1, stats: [t1, 0, 0], provedUnique: true };
        if (obsRatio >= midObs || t1 <= t1Med) return { level: 2, stats: [t1, 0, 0], provedUnique: true };
        if (obsRatio >= loObs || extraClues >= 1) return { level: 3, stats: [t1, 0, 0], provedUnique: true };
        return { level: 4, stats: [t1, 0, 0], provedUnique: true };
      }
      const clueBonus = size >= 10 ? Math.floor(extraClues / 3) : 0;
      const effGiveaways = giveaways + clueBonus;
      if (effGiveaways >= 3 || (effGiveaways >= 2 && (t1 <= t1Short || extraClues >= 1))) {
        return { level: 1, stats: [t1, 0, 0], provedUnique: true };
      }
      if (effGiveaways >= 2 || (effGiveaways === 1 && (t1 <= t1Short || extraClues >= 1))) {
        return { level: 2, stats: [t1, 0, 0], provedUnique: true };
      }
      if (effGiveaways === 1 || (extraClues >= 1 && t1 <= t1Med)) {
        return { level: 3, stats: [t1, 0, 0], provedUnique: true };
      }
      return { level: 4, stats: [t1, 0, 0], provedUnique: true };
    }

    if (maxTier < 2) return { level: 0, stats: [t1, 0, 0], provedUnique: false };

    const r2 = st.propagate(true);
    t1 += r2.t1;
    let t2 = r2.t2;
    if (!r2.ok) return { level: 0, stats: [t1, t2, 0], provedUnique: false };
    if (st.isSolved()) {
      if (!st.isValidCompleteSolution()) return { level: 0, stats: [t1, t2, 0], provedUnique: false };
      return {
        level: giveaways >= 1 || extraClues >= 1 || (scenic && obsRatio >= 0.14) ? 4 : 5,
        stats: [t1, t2, 0],
        provedUnique: true,
      };
    }

    if (maxTier < 3) return { level: 0, stats: [t1, t2, 0], provedUnique: false };

    let t3 = 0;
    let stuckAfterT3 = false;
    const total = size * size;
    const { edges } = topo;

    for (let iter = 0; iter <= maxT3; iter++) {
      if (st.isSolved()) break;
      if (t3 >= 10 && maxT3 >= 10) return { level: 10, stats: [t1, t2, t3], provedUnique: false };
      if (t3 > maxT3) return { level: 0, stats: [t1, t2, t3], provedUnique: false };

      let made = false;

      for (let eid = 0; eid < edges.length; eid++) {
        if (st.edgeVals[eid] !== UNK) continue;
        const [a, b] = edges[eid];
        if (st.cells[a] !== YES && st.cells[b] !== YES) continue;

        const pOn = st.clone();
        if (pOn.setEdge(eid, YES) < 0 || !pOn.propagate(true).ok) {
          if (st.setEdge(eid, NO) < 0) return { level: 0, stats: [t1, t2, t3], provedUnique: false };
          t3++;
          const pr = st.propagate(true);
          t1 += pr.t1;
          t2 += pr.t2;
          if (!pr.ok) return { level: 0, stats: [t1, t2, t3], provedUnique: false };
          made = true;
          break;
        }

        const pOff = st.clone();
        if (pOff.setEdge(eid, NO) < 0 || !pOff.propagate(true).ok) {
          if (st.setEdge(eid, YES) < 0) return { level: 0, stats: [t1, t2, t3], provedUnique: false };
          t3++;
          const pr = st.propagate(true);
          t1 += pr.t1;
          t2 += pr.t2;
          if (!pr.ok) return { level: 0, stats: [t1, t2, t3], provedUnique: false };
          made = true;
          break;
        }
      }

      if (made) continue;

      for (let u = 0; u < total; u++) {
        if (st.cells[u] !== UNK) continue;

        const pYes = st.clone();
        if (pYes.setCell(u, YES) < 0 || !pYes.propagate(true).ok) {
          if (st.setCell(u, NO) < 0) return { level: 0, stats: [t1, t2, t3], provedUnique: false };
          t3++;
          const pr = st.propagate(true);
          t1 += pr.t1;
          t2 += pr.t2;
          if (!pr.ok) return { level: 0, stats: [t1, t2, t3], provedUnique: false };
          made = true;
          break;
        }

        const pNo = st.clone();
        if (pNo.setCell(u, NO) < 0 || !pNo.propagate(true).ok) {
          if (st.setCell(u, YES) < 0) return { level: 0, stats: [t1, t2, t3], provedUnique: false };
          t3++;
          const pr = st.propagate(true);
          t1 += pr.t1;
          t2 += pr.t2;
          if (!pr.ok) return { level: 0, stats: [t1, t2, t3], provedUnique: false };
          made = true;
          break;
        }
      }

      if (!made) {
        stuckAfterT3 = true;
        break;
      }
    }

    const provedUnique = st.isSolved() && st.isValidCompleteSolution();
    if (stuckAfterT3 || t3 >= 10) return { level: 10, stats: [t1, t2, Math.max(t3, 10)], provedUnique };
    if (t3 >= 7) return { level: 9, stats: [t1, t2, t3], provedUnique };
    if (t3 >= 4) return { level: 8, stats: [t1, t2, t3], provedUnique };
    if (t3 >= 2) return { level: 7, stats: [t1, t2, t3], provedUnique };
    if (giveaways >= 1 || extraClues >= 1) return { level: 5, stats: [t1, t2, t3], provedUnique };
    return { level: 6, stats: [t1, t2, t3], provedUnique };
  }

  function levelConstraints(level, size, scenic) {
    const area = size * size;
    const scale = size <= 6 ? 1 : size <= 8 ? 2 : 3;

    if (scenic) {
      // Scenic mode: avoid raw 0/size giveaway rows even on easy levels — let the scenery guide you!
      return {
        loLen: Math.max(12, Math.floor(area * (size >= 10 ? 0.36 : 0.38))),
        hiLen: Math.floor(area * (size >= 10 ? 0.56 : 0.62)),
        minEpDist: level <= 2 ? Math.max(3, Math.floor(size / 2)) : Math.max(4, Math.floor(size / 2) + 1),
        allowCorners: level <= 2,
        minRawZeroFull: 0,
        maxRawZeroFull: level <= 2 ? 1 : 0,
        minGiveaways: 0,
        maxGiveaways: level <= 2 ? 6 : level <= 4 ? 3 : level <= 5 ? 2 : 1,
        maxExtremes: level <= 4 ? 20 : level <= 6 ? 4 * scale : 3 * scale,
        maxTier: level <= 3 ? 1 : level === 4 ? 2 : 3,
      };
    }

    if (level <= 2) {
      return {
        loLen: Math.max(12, Math.floor(area * 0.36)),
        hiLen: Math.floor(area * (size >= 10 ? 0.56 : 0.64)),
        minEpDist: size <= 6 ? 2 : 4,
        allowCorners: true,
        minRawZeroFull: 0,
        maxRawZeroFull: 20,
        minGiveaways: level === 1 ? 2 : 1,
        maxGiveaways: level === 1 ? 10 : 5,
        maxExtremes: 20,
        maxTier: 1,
      };
    }
    if (level === 3) {
      return {
        loLen: Math.max(12, Math.floor(area * 0.38)),
        hiLen: Math.floor(area * (size >= 10 ? 0.56 : 0.64)),
        minEpDist: size <= 6 ? 3 : 4,
        allowCorners: true,
        minRawZeroFull: 0,
        maxRawZeroFull: 20,
        minGiveaways: 0,
        maxGiveaways: 2,
        maxExtremes: 20,
        maxTier: 1,
      };
    }
    if (level === 4) {
      return {
        loLen: Math.max(14, Math.floor(area * 0.40)),
        hiLen: Math.floor(area * (size >= 10 ? 0.56 : 0.64)),
        minEpDist: size <= 6 ? 3 : 5,
        allowCorners: false,
        minRawZeroFull: 0,
        maxRawZeroFull: 1,
        minGiveaways: 0,
        maxGiveaways: 1,
        maxExtremes: 6 * scale,
        maxTier: 2,
      };
    }
    if (level === 5) {
      return {
        loLen: Math.max(14, Math.floor(area * 0.40)),
        hiLen: Math.floor(area * (size >= 10 ? 0.56 : 0.64)),
        minEpDist: Math.max(4, Math.floor(size / 2) + 1),
        allowCorners: false,
        minRawZeroFull: 0,
        maxRawZeroFull: 1,
        minGiveaways: 0,
        maxGiveaways: 1,
        maxExtremes: 4 * scale,
        maxTier: 3,
      };
    }
    if (level === 6 || level === 7) {
      return {
        loLen: Math.max(14, Math.floor(area * 0.42)),
        hiLen: Math.floor(area * (size >= 10 ? 0.58 : 0.64)),
        minEpDist: Math.max(4, Math.floor(size / 2) + 1),
        allowCorners: false,
        minRawZeroFull: 0,
        maxRawZeroFull: size >= 10 ? 1 : 0,
        minGiveaways: 0,
        maxGiveaways: size >= 10 ? 2 : 0,
        maxExtremes: size >= 10 ? 10 : (level === 6 ? 3 : 2) * scale,
        maxTier: 3,
      };
    }
    return {
      loLen: Math.max(15, Math.floor(area * 0.42)),
      hiLen: Math.floor(area * (size >= 10 ? 0.58 : 0.65)),
      minEpDist: Math.max(4, Math.floor(size / 2) + 1),
      allowCorners: false,
      minRawZeroFull: 0,
      maxRawZeroFull: size >= 10 ? 1 : 0,
      minGiveaways: 0,
      maxGiveaways: size >= 10 ? 2 : 0,
      maxExtremes: size >= 10 ? 9 : (level === 8 ? 2 : 1) * scale,
      maxTier: 3,
    };
  }

  const T3_CAPS = { 5: 1, 6: 1, 7: 3, 8: 6, 9: 9, 10: 14 };

  function generatePuzzle({
    seed = null,
    size = DEFAULT_SIZE,
    level = 5,
    scenic = false,
    fixedStart = null,
    fixedEnd = null,
    maxPathTries = 900,
  } = {}) {
    const sz = SUPPORTED_SIZES.includes(Number(size)) ? Number(size) : DEFAULT_SIZE;
    const lvl = Math.max(1, Math.min(10, Math.round(Number(level) || 5)));
    const isScenic = Boolean(scenic);
    const hasFixed = Boolean(fixedStart && fixedEnd);
    const actualSeed =
      seed !== null && seed !== undefined && seed !== ""
        ? (parseInt(seed, 10) || 1)
        : Math.floor(Math.random() * 999999) + 1;

    const rng = makeRng(actualSeed);
    const adj = buildNeighbors(sz);
    const topo = buildEdgeTopology(sz);
    const cfg = levelConstraints(lvl, sz, isScenic);
    const tries = sz >= 10 ? Math.min(maxPathTries, 220) : hasFixed ? Math.min(maxPathTries, 450) : maxPathTries;
    const tStart = Date.now();

    const fixedStartIdx = hasFixed ? cellIdx(fixedStart.coord[0], fixedStart.coord[1], sz) : -1;
    const fixedEndIdx = hasFixed ? cellIdx(fixedEnd.coord[0], fixedEnd.coord[1], sz) : -1;

    let bestFallback = null;
    let bestDist = 99;
    const landKinds = ["mountain", "trees", "cottage"];

    for (let t = 0; t < tries; t++) {
      // Soft time guard once a close unique puzzle is already found
      if ((sz >= 10 || (hasFixed && sz >= 8)) && bestFallback !== null) {
        const elapsed = Date.now() - tStart;
        if ((bestDist <= 1 && elapsed > 220) || elapsed > 450) {
          return bestFallback;
        }
      }

      const relaxed = hasFixed && t >= Math.floor(tries * 0.45);
      let gen;
      if (hasFixed) {
        const loLen = relaxed ? Math.max(10, cfg.loLen - 4) : cfg.loLen;
        const hiLen = relaxed ? Math.min(sz * sz - 4, cfg.hiLen + 4) : cfg.hiLen;
        const foundPath = generateFixedEndpointPath(rng, sz, adj, fixedStartIdx, fixedEndIdx, loLen, hiLen, 18);
        gen = foundPath
          ? { path: foundPath, startEdge: fixedStart.edge, endEdge: fixedEnd.edge }
          : null;
      } else {
        gen = generateRandomPath(
          rng,
          sz,
          adj,
          cfg.loLen,
          cfg.hiLen,
          cfg.minEpDist,
          cfg.allowCorners,
          24
        );
      }
      if (!gen) continue;

      const { path, startEdge, endEdge } = gen;
      const start = path[0];
      const end = path[path.length - 1];
      const pathSet = new Set(path);

      const rowCounts = new Array(sz).fill(0);
      const colCounts = new Array(sz).fill(0);
      for (const idx of path) {
        rowCounts[Math.floor(idx / sz)]++;
        colCounts[idx % sz]++;
      }

      // Check raw 0/size giveaway rows BEFORE adding obstacles (especially important in Scenic mode!)
      let rawZeroFull = 0;
      for (let i = 0; i < sz; i++) {
        if (rowCounts[i] === 0 || rowCounts[i] === sz) rawZeroFull++;
        if (colCounts[i] === 0 || colCounts[i] === sz) rawZeroFull++;
      }
      if (!relaxed && (rawZeroFull < cfg.minRawZeroFull || rawZeroFull > cfg.maxRawZeroFull)) continue;

      const initialObs = isScenic
        ? pickScenicObstacles(rng, sz, adj, pathSet, lvl)
        : pickClassicWater(rng, sz, adj, pathSet, lvl);

      const obstacles = initialObs.obstacles.slice();
      const kinds = new Map(initialObs.kinds);
      const waterKind = initialObs.waterKind;

      const [giveaways, extremes] = countProfile(rowCounts, colCounts, sz, obstacles);
      if (!relaxed) {
        if (giveaways < cfg.minGiveaways || giveaways > cfg.maxGiveaways) continue;
        if (extremes > cfg.maxExtremes) continue;
      }

      const clueList = [start, end];
      const clueSet = new Set(clueList);
      let uniqueFound = false;

      // Fast logic-guided seeding for easy/gentle 10x10 puzzles:
      // Add clues (Classic) or scenery (Scenic) onto still-unknown cells until Tier-1 / Tier-2 solves cleanly.
      if (sz >= 10 && lvl <= 4) {
        const allowT2 = lvl === 4;
        const maxSteps = isScenic ? 14 : 16;
        const maxObsCap = isScenic ? (lvl <= 2 ? 32 : 23) : 0;
        for (let step = 0; step <= maxSteps; step++) {
          const st = new LogicState(sz, topo, start, end, rowCounts, colCounts, clueList, obstacles);
          const pr = st.propagate(allowT2);
          if (!pr.ok) break;
          if (st.isSolved() && st.isValidCompleteSolution()) {
            uniqueFound = true;
            break;
          }
          if (step === maxSteps) break;
          const unkPath = [];
          const unkOff = [];
          for (let u = 0; u < sz * sz; u++) {
            if (st.cells[u] !== UNK) continue;
            if (pathSet.has(u) && !clueSet.has(u)) unkPath.push(u);
            else if (!pathSet.has(u) && !kinds.has(u)) unkOff.push(u);
          }
          if (isScenic && unkOff.length > 0 && obstacles.length < maxObsCap) {
            const pick = rng.choice(unkOff);
            obstacles.push(pick);
            kinds.set(pick, rng.choice(landKinds));
          } else if (unkPath.length > 0) {
            const pick = rng.choice(unkPath);
            clueList.push(pick);
            clueSet.add(pick);
          } else {
            break;
          }
        }
      } else {
        // Seed a few initial interior clues on 10x10 Classic medium/hard so MAC converges rapidly
        if (sz >= 10 && !isScenic) {
          const interior = path.slice(1, -1);
          rng.shuffle(interior);
          const initExtra = lvl <= 6 ? 4 : 3;
          for (let i = 0; i < Math.min(initExtra, interior.length); i++) {
            clueList.push(interior[i]);
            clueSet.add(interior[i]);
          }
        }

        const maxRefineSteps = sz >= 10 ? 10 : sz >= 8 ? 5 : isScenic ? 4 : 1;
        const nodeBudget = sz >= 10 ? 90 : sz >= 8 ? 220 : 400;

        // Counterexample-guided uniqueness refinement:
        // - If 2 solutions exist, place a scenic obstacle on alt\path or clue on path\alt.
        // - If search aborts (-1) on 10x10 because too unconstrained, tighten an UNK cell.
        for (let ref = 0; ref <= maxRefineSteps; ref++) {
          const res = findSolutions(
            sz,
            topo,
            start,
            end,
            rowCounts,
            colCounts,
            clueList,
            obstacles,
            2,
            nodeBudget
          );
          if (res.count === 1) {
            uniqueFound = true;
            break;
          }
          if (ref === maxRefineSteps) break;

          if (res.count === -1 && sz >= 10) {
            const st = new LogicState(sz, topo, start, end, rowCounts, colCounts, clueList, obstacles);
            if (!st.propagate(true).ok) break;
            const unkPath = [];
            const unkOff = [];
            for (let u = 0; u < sz * sz; u++) {
              if (st.cells[u] !== UNK) continue;
              if (pathSet.has(u) && !clueSet.has(u)) unkPath.push(u);
              else if (!pathSet.has(u) && !kinds.has(u)) unkOff.push(u);
            }
            if (isScenic && unkOff.length > 0 && obstacles.length < 28) {
              const pick = rng.choice(unkOff);
              obstacles.push(pick);
              kinds.set(pick, rng.choice(landKinds));
            } else if (unkPath.length > 0 && clueList.length < 14) {
              const pick = rng.choice(unkPath);
              clueList.push(pick);
              clueSet.add(pick);
            } else {
              break;
            }
            continue;
          }

          if (res.count !== 2) break;

          // Find cells distinguishing the alternate solution from our intended path
          const alt = res.solutions.find((sol) => {
            for (let i = 0; i < sol.length; i++) {
              if ((sol[i] === YES) !== pathSet.has(i)) return true;
            }
            return false;
          });
          if (!alt) break; // edge-only ambiguity on identical cell set — try another path

          const altOnly = [];
          const pathOnly = [];
          for (let u = 0; u < sz * sz; u++) {
            if (alt[u] === YES && !pathSet.has(u) && !kinds.has(u)) altOnly.push(u);
            if (pathSet.has(u) && alt[u] !== YES && !clueSet.has(u)) pathOnly.push(u);
          }

          if (isScenic && altOnly.length > 0 && obstacles.length < Math.floor(sz * sz * 0.34)) {
            const pick = rng.choice(altOnly);
            obstacles.push(pick);
            kinds.set(pick, rng.choice(landKinds));
          } else if (pathOnly.length > 0 && (sz >= 8 || lvl <= 5)) {
            const pick = rng.choice(pathOnly);
            clueList.push(pick);
            clueSet.add(pick);
          } else if (altOnly.length > 0 && isScenic) {
            const pick = rng.choice(altOnly);
            obstacles.push(pick);
            kinds.set(pick, rng.choice(landKinds));
          } else {
            break;
          }
        }
      }

      if (!uniqueFound) continue;

      const evalMaxTier = bestFallback === null && (sz >= 10 || relaxed) ? 3 : cfg.maxTier;
      const { level: rated, stats, provedUnique } = ratePuzzleDifficulty(
        sz,
        topo,
        start,
        end,
        rowCounts,
        colCounts,
        clueList,
        obstacles,
        evalMaxTier,
        evalMaxTier === 3 ? (T3_CAPS[lvl] || 14) : 0,
        isScenic
      );
      if (rated === 0) continue;

      const dist = absDiff(rated, lvl);
      if (rated !== lvl && dist >= bestDist) continue;

      if (!provedUnique) {
        const verify = countSolutions(
          sz,
          topo,
          start,
          end,
          rowCounts,
          colCounts,
          clueList,
          obstacles,
          2,
          500
        );
        if (verify !== 1) continue;
      }

      const obstacleKindsObj = {};
      for (const idx of obstacles) {
        const [r, c] = idxToCoord(idx, sz);
        obstacleKindsObj[coordKey(r, c)] = kinds.get(idx) || waterKind || "pond";
      }

      const candidate = {
        seed: actualSeed,
        size: sz,
        scenic: isScenic,
        level: rated,
        difficulty_label: DIFFICULTY_LABELS[rated],
        logic_stats: { tier1: stats[0], tier2: stats[1], tier3: stats[2] },
        start: idxToCoord(start, sz),
        start_edge: startEdge,
        end: idxToCoord(end, sz),
        end_edge: endEdge,
        row_counts: rowCounts,
        col_counts: colCounts,
        clues: clueList.map((idx) => idxToCoord(idx, sz)),
        obstacles: obstacles.map((idx) => idxToCoord(idx, sz)),
        obstacle_kinds: obstacleKindsObj,
        water_kind: waterKind,
        solution: path.map((idx) => idxToCoord(idx, sz)),
      };

      if (rated === lvl) return candidate;
      bestDist = dist;
      bestFallback = candidate;
    }

    if (bestFallback) return bestFallback;
    throw new Error(`Could not generate a unique ${sz}x${sz} level-${lvl} puzzle.`);
  }

  function absDiff(a, b) {
    return a > b ? a - b : b - a;
  }

  // ---- 5x4 Linked Railway Map Route Generator ----
  const STATION_NAMES = [
    "Willow Creek",
    "Bramble Ridge",
    "Oakhollow",
    "Cloverbend",
    "Briarwood",
    "Sunlit Glen",
    "Thistleford",
    "Pebblebrook",
    "Pinecrest",
    "Honeyvale",
    "Copperhill",
    "Fernbank",
    "Foxglove",
    "Larkspur",
    "Stonebridge",
    "Hazelwood",
    "Buttercup",
    "Starlight Pass",
  ];

  function edgePosToCoord(edge, pos, size) {
    if (edge === "N") return [0, pos];
    if (edge === "S") return [size - 1, pos];
    if (edge === "W") return [pos, 0];
    return [pos, size - 1];
  }

  function mapDirBetween(a, b) {
    const dr = b[0] - a[0];
    const dc = b[1] - a[1];
    if (dr === -1 && dc === 0) return ["N", "S"];
    if (dr === 1 && dc === 0) return ["S", "N"];
    if (dr === 0 && dc === -1) return ["W", "E"];
    return ["E", "W"];
  }

  function outerEdgesOfMapTile(r, c, rows, cols) {
    const out = [];
    if (r === 0) out.push("N");
    if (r === rows - 1) out.push("S");
    if (c === 0) out.push("W");
    if (c === cols - 1) out.push("E");
    return out;
  }

  function generateHamiltonianMapRoute(rng, rows, cols) {
    const total = rows * cols;
    const isOuter = (r, c) => r === 0 || r === rows - 1 || c === 0 || c === cols - 1;
    const outerTiles = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (isOuter(r, c)) outerTiles.push([r, c]);
      }
    }
    // On odd x odd grids (e.g. 3x5 Taiwan or 5x5 Spain), a Hamiltonian path must start on even parity (r+c)%2 === 0
    const startPool =
      total % 2 === 1 ? outerTiles.filter(([r, c]) => (r + c) % 2 === 0) : outerTiles;

    for (let attempt = 0; attempt < 90; attempt++) {
      const [sr, sc] = rng.choice(startPool);
      const vis = Array.from({ length: rows }, () => new Uint8Array(cols));
      vis[sr][sc] = 1;
      const route = [[sr, sc]];
      let steps = 0;

      function deg(r, c) {
        let d = 0;
        for (const [dr, dc] of DIRS) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && !vis[nr][nc]) d++;
        }
        return d;
      }

      function dfs(r, c) {
        steps++;
        if (steps > 6000) return false;
        if (route.length === total) {
          return isOuter(r, c);
        }

        const cands = [];
        for (const [dr, dc] of DIRS) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr < 0 || nr >= rows || nc < 0 || nc >= cols || vis[nr][nc]) continue;
          cands.push([nr, nc, deg(nr, nc), rng.random()]);
        }
        if (cands.length === 0) return false;

        // Warnsdorff heuristic with randomized tie-breaking for lively, varied routes
        cands.sort((a, b) => (a[2] !== b[2] ? a[2] - b[2] : a[3] - b[3]));
        for (const [nr, nc] of cands) {
          vis[nr][nc] = 1;
          route.push([nr, nc]);
          if (dfs(nr, nc)) return true;
          route.pop();
          vis[nr][nc] = 0;
          if (steps > 6000) return false;
        }
        return false;
      }

      if (dfs(sr, sc)) return route;
    }

    // Deterministic boustrophedon fallback (always valid on any rows x cols grid!)
    const fallback = [];
    for (let r = 0; r < rows; r++) {
      for (let i = 0; i < cols; i++) {
        fallback.push([r, r % 2 === 0 ? i : cols - 1 - i]);
      }
    }
    return fallback;
  }

  function generateRailwayMap({
    seed = null,
    cols = 5,
    rows = 4,
    tileSize = 6,
    maxLevel = 7,
    countryId = null,
    tileNames = null,
  } = {}) {
    const sz = tileSize === 8 ? 8 : 6;
    const capLvl = Math.max(1, Math.min(10, Math.round(Number(maxLevel) || 7)));
    const actualSeed =
      seed !== null && seed !== undefined && seed !== ""
        ? (parseInt(seed, 10) || 1)
        : Math.floor(Math.random() * 9999) + 1;

    const rng = makeRng(actualSeed * 7919 + sz * 131 + capLvl * 17 + cols * 29 + rows * 53);
    const route = generateHamiltonianMapRoute(rng, rows, cols);
    const names = STATION_NAMES.slice();
    rng.shuffle(names);

    const posChoices = [];
    for (let p = 1; p <= sz - 2; p++) posChoices.push(p);

    const tiles = [];
    const firstOut = outerEdgesOfMapTile(route[0][0], route[0][1], rows, cols);
    let entryEdge = rng.choice(firstOut);
    let entryPos = rng.choice(posChoices);

    for (let i = 0; i < route.length; i++) {
      const [mr, mc] = route[i];
      let exitEdge;
      let exitPos;
      let nextEntryEdge = null;

      if (i < route.length - 1) {
        const [dir, opp] = mapDirBetween(route[i], route[i + 1]);
        exitEdge = dir;
        nextEntryEdge = opp;
        const preferred = posChoices.filter((p) => p !== entryPos);
        exitPos = rng.choice(preferred.length > 0 && rng.random() < 0.7 ? preferred : posChoices);
      } else {
        const lastOut = outerEdgesOfMapTile(mr, mc, rows, cols).filter((e) => e !== entryEdge);
        exitEdge = rng.choice(lastOut.length > 0 ? lastOut : outerEdgesOfMapTile(mr, mc, rows, cols));
        exitPos = rng.choice(posChoices);
      }

      const regionalName =
        Array.isArray(tileNames) && tileNames[mr] && typeof tileNames[mr][mc] === "string"
          ? tileNames[mr][mc]
          : null;
      const name =
        regionalName ||
        (i === 0
          ? "Meadowbrook Start"
          : i === route.length - 1
            ? "Grand Terminus"
            : names[(i - 1) % names.length]);

      tiles.push({
        index: i,
        mr,
        mc,
        name,
        seed: ((actualSeed * 97 + (i + 1) * 389) % 899999) + 1000,
        entryEdge,
        entryPos,
        entryCoord: edgePosToCoord(entryEdge, entryPos, sz),
        exitEdge,
        exitPos,
        exitCoord: edgePosToCoord(exitEdge, exitPos, sz),
      });

      entryEdge = nextEntryEdge;
      entryPos = exitPos;
    }

    return {
      code: `M${sz}-${capLvl}-${actualSeed}`,
      countryId: countryId || null,
      seed: actualSeed,
      cols,
      rows,
      tileSize: sz,
      maxLevel: capLvl,
      startLevel: Math.max(1, capLvl - 3),
      tiles,
    };
  }

  const api = {
    generatePuzzle,
    generateRailwayMap,
    countSolutions,
    buildEdgeTopology,
    DIFFICULTY_LABELS,
    SUPPORTED_SIZES,
  };
  if (typeof window !== "undefined") {
    window.TraxEngine = api;
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})();
