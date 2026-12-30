/**
 * Standalone JavaScript port of trax.py (Bella's Loco puzzle generator,
 * 6x6 & 8x8 support, river/pond obstacles, constraint-propagating uniqueness
 * verifier, and 1-10 human-logic difficulty rater).
 */
(() => {
  const DEFAULT_SIZE = 6;
  const SUPPORTED_SIZES = [6, 8];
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

  function pickWaterObstacles(rng, size, adj, pathSet, level) {
    const chance = size >= 8 ? 0.55 : level <= 6 ? 0.5 : 0.38;
    if (rng.random() >= chance) {
      return { obstacles: [], waterKind: null };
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
    if (free.length === 0) return { obstacles: [], waterKind: null };

    const wantRiver = rng.random() < 0.52;
    if (wantRiver && borderFree.length > 0) {
      const targetLen = size <= 6 ? rng.randInt(2, 4) : rng.randInt(3, 6);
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
      return { obstacles: list, waterKind: list.length >= 2 ? "river" : "pond" };
    }

    const targetLen = size <= 6 ? rng.randInt(1, 3) : rng.randInt(2, 4);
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
    return { obstacles: Array.from(waterSet), waterKind: "pond" };
  }

  function generateRandomPath(rng, size, adj, loLen, hiLen, minEpDist, allowCorners, maxAttempts) {
    const borders = borderCells(size, allowCorners);
    const edgeLookup = new Map();
    for (const [idx, side] of borders) {
      if (!edgeLookup.has(idx)) edgeLookup.set(idx, []);
      edgeLookup.get(idx).push(side);
    }

    const total = size * size;
    const stepLimit = size <= 6 ? 350 : 700;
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
          if (path.length >= hiLen || rng.random() < 0.3) {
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
    const root = new LogicState(size, topo, start, end, rowCounts, colCounts, clueList, obstacles);
    let solutions = 0;
    let nodes = 0;
    let aborted = false;

    function search(st) {
      if (solutions >= limit || aborted) return;
      nodes++;
      if (maxNodes !== null && nodes > maxNodes) {
        aborted = true;
        return;
      }
      if (!st.propagate(true).ok) return;
      if (st.isSolved()) {
        if (st.isValidCompleteSolution()) solutions++;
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
          if (solutions >= limit || aborted) return;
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
        if (solutions >= limit || aborted) return;
      }
    }

    search(root);
    return aborted ? -1 : solutions;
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
    maxT3 = 36
  ) {
    const st = new LogicState(size, topo, start, end, rowCounts, colCounts, clueList, obstacles);
    const [giveaways] = countProfile(rowCounts, colCounts, size, obstacles);
    const extraClues = Math.max(0, clueList.length - 2);
    const t1Short = size <= 6 ? 3 : 5;
    const t1Med = size <= 6 ? 4 : 7;

    const r1 = st.propagate(false);
    let t1 = r1.t1;
    if (!r1.ok) return { level: 0, stats: [t1, 0, 0], provedUnique: false };
    if (st.isSolved()) {
      if (!st.isValidCompleteSolution()) return { level: 0, stats: [t1, 0, 0], provedUnique: false };
      if (giveaways >= 3 || (giveaways >= 2 && (t1 <= t1Short || extraClues >= 1))) {
        return { level: 1, stats: [t1, 0, 0], provedUnique: true };
      }
      if (giveaways >= 2 || (giveaways === 1 && (t1 <= t1Short || extraClues >= 1))) {
        return { level: 2, stats: [t1, 0, 0], provedUnique: true };
      }
      if (giveaways === 1 || (extraClues >= 1 && t1 <= t1Med)) {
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
        level: giveaways >= 1 || extraClues >= 1 ? 4 : 5,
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

      // Probe incident edges on TRACK cells first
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

  function levelConstraints(level, size) {
    const area = size * size;
    const scale = size <= 6 ? 1 : 2;
    if (level <= 2) {
      return {
        loLen: Math.max(12, Math.floor(area * 0.36)),
        hiLen: Math.floor(area * 0.64),
        minEpDist: size <= 6 ? 2 : 4,
        allowCorners: true,
        minGiveaways: level === 1 ? 2 : 1,
        maxGiveaways: level === 1 ? 8 : 4,
        maxExtremes: 16,
        extraClueChoices: level === 1 || size >= 8 ? [0, 1, 2] : [0, 1],
        maxTier: 1,
      };
    }
    if (level === 3) {
      return {
        loLen: Math.max(12, Math.floor(area * 0.38)),
        hiLen: Math.floor(area * 0.64),
        minEpDist: size <= 6 ? 3 : 4,
        allowCorners: true,
        minGiveaways: 0,
        maxGiveaways: 1,
        maxExtremes: 16,
        extraClueChoices: size >= 8 ? [0, 1, 2] : [0, 1],
        maxTier: 1,
      };
    }
    if (level === 4) {
      return {
        loLen: Math.max(14, Math.floor(area * 0.40)),
        hiLen: Math.floor(area * 0.64),
        minEpDist: size <= 6 ? 3 : 5,
        allowCorners: false,
        minGiveaways: 0,
        maxGiveaways: 1,
        maxExtremes: 6 * scale,
        extraClueChoices: size >= 8 ? [0, 1, 2] : [0, 1],
        maxTier: 2,
      };
    }
    if (level === 5) {
      return {
        loLen: Math.max(14, Math.floor(area * 0.40)),
        hiLen: Math.floor(area * 0.64),
        minEpDist: Math.max(4, Math.floor(size / 2) + 1),
        allowCorners: false,
        minGiveaways: 0,
        maxGiveaways: 1,
        maxExtremes: 4 * scale,
        extraClueChoices: size >= 8 ? [0, 1, 2] : [0, 1],
        maxTier: 3,
      };
    }
    if (level === 6 || level === 7) {
      return {
        loLen: Math.max(14, Math.floor(area * 0.42)),
        hiLen: Math.floor(area * 0.64),
        minEpDist: Math.max(4, Math.floor(size / 2) + 1),
        allowCorners: false,
        minGiveaways: 0,
        maxGiveaways: 0,
        maxExtremes: (level === 6 ? 3 : 2) * scale,
        extraClueChoices: size >= 8 ? [0, 1] : [0],
        maxTier: 3,
      };
    }
    return {
      loLen: Math.max(15, Math.floor(area * 0.42)),
      hiLen: Math.floor(area * 0.65),
      minEpDist: Math.max(4, Math.floor(size / 2) + 1),
      allowCorners: false,
      minGiveaways: 0,
      maxGiveaways: 0,
      maxExtremes: (level === 8 ? 2 : 1) * scale,
      extraClueChoices: size >= 8 && level === 8 ? [0, 1] : [0],
      maxTier: 3,
    };
  }

  const T3_CAPS = { 5: 1, 6: 1, 7: 3, 8: 6, 9: 9, 10: 14 };

  function generatePuzzle({ seed = null, size = DEFAULT_SIZE, level = 5, maxPathTries = 1200 } = {}) {
    const sz = SUPPORTED_SIZES.includes(Number(size)) ? Number(size) : DEFAULT_SIZE;
    const lvl = Math.max(1, Math.min(10, Math.round(Number(level) || 5)));
    const actualSeed =
      seed !== null && seed !== undefined && seed !== ""
        ? (parseInt(seed, 10) || 1)
        : Math.floor(Math.random() * 999999) + 1;

    const rng = makeRng(actualSeed);
    const adj = buildNeighbors(sz);
    const topo = buildEdgeTopology(sz);
    const cfg = levelConstraints(lvl, sz);

    let bestFallback = null;
    let bestDist = 99;

    for (let t = 0; t < maxPathTries; t++) {
      const gen = generateRandomPath(
        rng,
        sz,
        adj,
        cfg.loLen,
        cfg.hiLen,
        cfg.minEpDist,
        cfg.allowCorners,
        30
      );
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

      const { obstacles, waterKind } = pickWaterObstacles(rng, sz, adj, pathSet, lvl);

      const [giveaways, extremes] = countProfile(rowCounts, colCounts, sz, obstacles);
      if (giveaways < cfg.minGiveaways || giveaways > cfg.maxGiveaways) continue;
      if (extremes > cfg.maxExtremes) continue;

      const interior = path.slice(1, -1);
      rng.shuffle(interior);

      for (const extra of cfg.extraClueChoices) {
        const clueList = [start, end, ...interior.slice(0, extra)];

        if (cfg.maxTier === 3) {
          const sc = countSolutions(
            sz,
            topo,
            start,
            end,
            rowCounts,
            colCounts,
            clueList,
            obstacles,
            2,
            sz >= 8 ? 250 : 500
          );
          if (sc !== 1) continue;
        }

        const { level: rated, stats, provedUnique } = ratePuzzleDifficulty(
          sz,
          topo,
          start,
          end,
          rowCounts,
          colCounts,
          clueList,
          obstacles,
          cfg.maxTier,
          T3_CAPS[lvl] || 0
        );
        if (rated === 0) continue;

        const dist = Math.abs(rated - lvl);
        if (rated !== lvl && dist >= bestDist) continue;

        if (!provedUnique) {
          const sc = countSolutions(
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
          if (sc !== 1) continue;
        }

        const candidate = {
          seed: actualSeed,
          size: sz,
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
          water_kind: waterKind,
          solution: path.map((idx) => idxToCoord(idx, sz)),
        };

        if (rated === lvl) return candidate;
        bestDist = dist;
        bestFallback = candidate;
        break;
      }
    }

    if (bestFallback) return bestFallback;
    throw new Error(`Could not generate a unique ${sz}x${sz} level-${lvl} puzzle.`);
  }

  const api = { generatePuzzle, countSolutions, buildEdgeTopology, DIFFICULTY_LABELS, SUPPORTED_SIZES };
  if (typeof window !== "undefined") {
    window.TraxEngine = api;
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})();
