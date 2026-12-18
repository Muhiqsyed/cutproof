# CutProof | Reclaimed stock planner

A small furniture repair or reuse workshop may have enough stock overall but need to open an extra board because a quick, longest-first placement gets stuck. CutProof maps the damaged spans and compares that quick plan against the fewest boards that can fit the complete order.

## Run on Windows
1. Extract the ZIP (or download the private GitHub source).
2. Double-click `index.html` from the extracted folder in a current Edge or Chrome browser. Keep `solver.js` and `ui.js` beside it. No account, server or network access is needed.
3. Start with the sample, edit the board and part lists, and click **Compare plans**. Download the cut list as CSV.

The standalone HTML included in the ZIP contains the same app in one file. It can also be opened directly.

## The 45-second demo
- The default order has six parts. With a 2 mm cut allowance, the quick plan uses three boards. The optimizer fits the order into two, leaving the third board untouched. The proof shows that smaller sets were ruled out.
- Try a single 100 mm board with a defect entered as `100 40-60`, a 78 mm part, and a zero allowance. Even though the clear spans total 80 mm, a continuous 78 mm part cannot fit. The app reports infeasibility.
- The cut-list CSV records the board, part number, start, end, and end including the cut allowance; all coordinates are in mm from the same board end.

## How it works
The solver splits each board into clear intervals, tries subsets of boards from smallest to largest, and uses a bounded backtracking search to assign each part to a clear interval. It stops exploring repeated states with the same remaining capacities at the same part index. The symmetry check is valid because the current objective depends on feasibility of the board subset, not where within that subset a particular part lands. An independent exhaustive oracle cross-checks the optimization on 250 deterministic cases. A hard search limit returns an unproven status rather than claiming success or infeasibility.

## Dependencies and limits
The app is plain HTML, CSS and JavaScript, with no npm or Python dependencies. Optional tests use Node.js 18+ and built-in modules: run `node --test test.cjs` from the source folder. On Windows, use that command in PowerShell after installing Node.
Maximum 8 boards, 12 pieces, and 4 non-overlapping defects per board. It assumes equal widths, planar one-dimensional stock, and integer millimeters. Each piece consumes its length plus the allowance, including a piece ending at the cut boundary. The output does not optimize cut order, consider end trim or grain, validate material safety, or control machinery. Use synthetic measurements for the demo; verify real measurements and usable margins independently.

AI-assisted portfolio prototype. The sample boards and parts are fictional. Demonstrate and explain the design before claiming any personal contributions.
