# Train Tracks App — Aim & Broad Roadmap

## Eventual Aim

Turn [trax.py](trax.py) into a polished **Train Tracks** puzzle app running natively (or near-natively) on **Windows**, **Apple (macOS & iOS/iPadOS)**, and **Android**, designed to feel great on both **laptop/desktop** (mouse & keyboard) and **mobile/tablet** (touch).

---

## Where We Are Today

`trax.py` is a self-contained ~280-line pure-Python prototype that:
- Generates a 6×6 self-avoiding path between two edge cells.
- Computes row/column track counts and checks uniqueness via backtracking DFS.
- Adds interior clues if needed for uniqueness and prints an ASCII grid.

Because the core logic is small and dependency-free, we have a clean slate for architecture decisions.

---

## Broad Overall Steps

### 0. Quick Local Browser Prototype (Current Step)
Before locking down the final cross-platform stack, build a zero-install local browser prototype backed directly by `trax.py` so it runs immediately on both **macOS** and **Windows**:
- **Local server**: Lightweight Python standard-library HTTP server serving the UI and generating puzzles via `trax.py`.
- **Visual track board**: Render straight and curved track pieces, entrance/exit markers, and row/column target counts.
- **Core controls**:
  - Click or use arrow keys (`↑ ↓ ← →`) to move between cells.
  - From any cell with track in it, press `Shift` + arrow keys to extend the train (straight or curved).
  - Press `X` to mark a cell as not occupied; press `Y` to mark a cell as occupied.
- **Lives & feedback**: Start with 3 lives; wrong choices cost a life and are not shown on the board.
- **Difficulty tuning (1–10 scale)**: Fine-grained 1–10 difficulty rating (`1 Starter` through `10 Fiendish`) combining giveaway/count balance, non-corner `S`/`E` placement, and a tiered human-logic deductive solver (basic counting → anti-loop/reachability/articulation points → lookahead depth).
- **Goal**: Playtest the puzzle feel, controls, and rules quickly, and feed lessons learned into Step 1 and Step 2.

### 1. Lock Down Game Rules & Product Scope
Before building a UI or choosing a framework, clarify what the finished game actually is:
- **Exact puzzle rules**: Decide whether clues show specific track pieces (straight/corner orientation) or just occupied cells, and ensure entrance/exit edge directions are part of the rules and solver.
- **Difficulty & grid sizes**: e.g., 6×6, 8×8, 10×10, plus how difficulty is graded (grid size, clue count, or human-solving techniques required).
- **Core features (MVP vs. later)**: Puzzle generation/packs, undo/redo, "mark cell empty (X)", hints, error checking, timer/stats, daily puzzle, offline play vs. cloud sync/accounts.
- **Business model (if any)**: Free, paid, ad-supported, or tip jar/puzzle packs (affects store requirements and privacy disclosures).

### 2. Choose the Cross-Platform Tech Stack
A key early decision is whether to **keep Python** or **port the small puzzle engine** to a stronger cross-platform app stack:
- **Flutter (Dart)** — Single codebase targeting Windows, macOS, iOS, and Android with strong touch + desktop support and smooth custom canvas rendering for tracks.
- **Web stack (TypeScript + React/Svelte) + Capacitor (iOS/Android) + Tauri/Electron (Windows/macOS)** — Familiar web tooling, easy responsive layouts, optional web version for free.
- **Python-based (e.g., Flet, Kivy, BeeWare)** — Reuses `trax.py` directly, though mobile/App Store packaging and native polish tend to have more friction.
- *Decision point*: Pick one stack early so the engine and UI don't have to be rewritten twice.

### 3. Harden & Expand the Puzzle Engine
Build a rock-solid, UI-independent puzzle library (in Python first as a reference, or directly in the chosen target language):
- **Rule accuracy**: Incorporate track segment shapes/connections and entrance/exit edge constraints into uniqueness checking.
- **Performance**: Optimize the solver/generator so larger grids (8×8, 10×10+) generate quickly even on older phones—or introduce pre-generated puzzle packs.
- **Difficulty & quality**: Add heuristics/metrics so generated puzzles feel fair and interesting rather than arbitrary.
- **Serialization & tests**: Define a clean puzzle/save format (e.g., JSON) and build an automated test suite covering edge cases and uniqueness guarantees.

### 4. Design the UI & Cross-Device UX
Design one cohesive visual style that adapts cleanly across screen sizes and input methods:
- **Board rendering**: Crisp track tiles, entrance/exit indicators, row/column count headers that update/highlight as counts are met or exceeded.
- **Input ergonomics**:
  - *Mobile/tablet*: Drag-to-draw tracks, tap to toggle empty markers (`X`), comfortable hit targets, portrait and landscape support.
  - *Laptop/desktop*: Left-click/drag to draw, right-click to mark empty, keyboard shortcuts (undo/redo/reset), resizable window.
- **Polish & accessibility**: Light/dark themes, colorblind-friendly error/clue indicators, subtle animations and optional sound effects.

### 5. Build the Application (MVP)
Implement the end-to-end playable app around the engine:
- Interactive game board connected to live validation and win detection.
- Essential player tools: Undo/redo, clear/reset, mistake check, smart hint system.
- Navigation & progression: Home screen, difficulty/size selector, puzzle library or infinite generator.
- Local persistence: Auto-save in-progress puzzles, completion history, stats/streaks, and user preferences (all working offline).

### 6. Test Across Platforms & Form Factors
Verify correctness, performance, and feel before packaging for stores:
- Automated unit tests for the puzzle engine and UI/widget tests for core flows.
- Playtesting on real hardware (Windows laptop, Mac, iPhone/iPad, Android phone) to catch touch, layout, DPI scaling, and performance issues.
- Beta distribution to a small group of testers (TestFlight for Apple, Google Play Internal Testing for Android, direct installer for Windows).

### 7. Package, Sign & Publish to Each Platform
Handle platform-specific build, signing, and store requirements:
- **Apple (iOS & macOS)**: Apple Developer Program enrollment, Xcode code signing/notarization, App Store Connect review (icons, screenshots, privacy labels).
- **Android**: Google Play Console setup, signed Android App Bundle (`.aab`), Play Store listing and review.
- **Windows**: Signed installer/MSIX package for Microsoft Store and/or direct download.
- **Release automation**: Set up a repeatable build pipeline (e.g., GitHub Actions) so updates ship smoothly to all platforms.

### 8. Launch & Iterate
- Monitor crashes, bug reports, and player feedback across platforms.
- Roll out post-MVP enhancements (e.g., daily puzzles, larger grids, custom themes, cloud sync across devices).
