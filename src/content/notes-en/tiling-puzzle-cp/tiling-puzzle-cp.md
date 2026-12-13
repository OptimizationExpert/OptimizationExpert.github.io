---
title: "Solving a Tiling Puzzle with OR-Tools"
description: "Mathematical formulation and implementation of a grid tiling puzzle with Python and CP-SAT in OR-Tools; from defining combinations to coverage constraints and solving the model."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./tiling-puzzle-cp-mini.webp"
minimalImageAlt: "Minimal optimization icon"
image: "./tiling_puzzle_thumb.webp"
imageAlt: "Solving a tiling puzzle with OR-Tools and Constraint Programming"
tags: ["CP", "Mathematical Puzzle", "Constraint Programming", "OR-Tools"]
---

Once upon a time, two sets $\{0,1,2,3\}$ and $\{0,1,2,3\}$ sat down together and built every *unique* pairwise combination out of themselves. Let's call this set of combinations $S$:

$$
S = \{\,\{0,0\},\{0,1\},\{0,2\},\{0,3\},\{1,1\},\{1,2\},\{1,3\},\{2,2\},\{2,3\},\{3,3\}\,\}

$$

These combinations were already sitting inside a grid, between neighboring cells. Then **OR-Tools** stepped in as a matchmaker, to find, for each combination, exactly the right pair of neighboring cells — so that every combination "meets" its partner **exactly once**.

This puzzle is taken from the [lpcp-contest-2024](https://github.com/lpcp-contest/lpcp-contest-2024/tree/main) competition.

## Problem Statement

We have a rectangular grid where every cell carries a number from $\{0,1,2,3\}$. We need to find all neighboring cell-pairs (neighboring meaning sharing an edge — horizontal or vertical, not diagonal) such that:

- The two cells' values exactly match one of the combinations in set $S$;
- Each combination $s \in S$ is chosen exactly once;
- No cell appears in more than one selected pair.

In other words, we need to find a **perfect, non-overlapping matching** between neighboring cells that covers every required combination exactly once.

![The tiling puzzle problem statement](./puzzle_tiling_0.webp)

## Problem Formulation

As always, the key part of the work is properly preparing the data, before a single line of the optimization model is even written.

### Data Preparation

1. Every grid cell is represented as a triple $(r, c, v)$, where $r$ is the row, $c$ is the column, and $v$ is the number inside that cell.
2. All *unique* pairwise combinations of the possible values (here $\{0,1,2,3\}$) are built — that's set $S$ above.
3. Every cell is assigned a unique node ID, $i \in \{1, \dots, N\}$, where $N$ is the total number of cells in the grid.
4. Valid adjacency is detected using Manhattan distance: cells $i$ and $j$ are neighbors if and only if

$$

|r_i - r_j| + |c_i - c_j| = 1

$$

meaning only cells sharing one edge (up/down/left/right), not diagonal cells.

### Sets and Parameters

| Symbol | Definition |
|---|---|
| $N$ | the set of grid cells (nodes) |
| $v_i$ | the numeric value inside cell $i$ |
| $E$ | the set of neighboring cell-pairs: $E = \{(i,j) \mid i,j \in N,\ i > j,\ \lvert r_i-r_j\rvert+\lvert c_i-c_j\rvert = 1\}$ |
| $S$ | the set of unique pairwise combinations of possible values |

### Decision Variable

For each neighboring pair $(i,j) \in E$ and each combination $s \in S$ whose values exactly match that pair's cell values (that is, $\{v_i, v_j\} = s$), a binary decision variable is defined:

$$

u_{i,j,s} =
\begin{cases}
1 & (i,j,s) \text{ selected} \\
0 & \text{otherwise}
\end{cases}

$$

That is, $u_{i,j,s}=1$ if neighboring pair $(i,j)$ is chosen to cover combination $s$, and $u_{i,j,s}=0$ otherwise.

Important note: this variable is only created for pairs that are **both neighbors and** a value match for the combination in question — meaning the search space is kept dramatically small from the start (this is exactly what the following line of Python code does):

```python
u = {(i, j, s): model.new_bool_var(f"u_{i}_{j}_{s}") for (i, j) in neighbours
     for s, set_vals in s_dic.items() if {nodes[i][2], nodes[j][2]} == set_vals}
```

### Constraints

**Constraint 1 — Every combination must be covered exactly once:**

$$

\sum_{(i,j)\, :\, (i,j,s) \in u} u_{i,j,s} = 1 \qquad \forall\, s \in S

$$

In the code, this constraint is implemented with `add_exactly_one`:

```python
for s in s_dic:
    expr = [u[i, j, s] for (i, j) in neighbours if (i, j, s) in u]
    model.add_exactly_one(expr)
```

**Constraint 2 — Each cell may appear in only one selected combination:**

For any two variables $u_{i,j,s_1}$ and $u_{i',j',s_2}$ sharing a cell (that is, $\{i,j\} \cap \{i',j'\} \neq \emptyset$) but whose cell sets aren't identical, we must have:

$$

u_{i,j,s_1} + u_{i',j',s_2} \le 1

$$

In the code:

```python
for (i, j, s1), v1 in u.items():
    for (ii, jj, s2), v2 in u.items():
        A = {i, j}
        B = {ii, jj}
        if A & B and A != B:
            model.add_at_most_one([v1, v2])
```

In plain terms: if you consider three consecutive cells 5–6–7, OR-Tools can choose the pair (5,6) or the pair (6,7), but never both — because cell 6 can't participate in two different combinations at the same time.

### The Complete Optimization Model

The problem can be summarized as follows (this is a **constraint-satisfaction** problem, not an optimization one — there's no objective to minimize or maximize, we just need to find a *feasible* answer):

$$

\begin{aligned}
\text{find} \quad & u_{i,j,s} \in \{0,1\} \\
\text{s.t.} \quad & \sum_{(i,j)\,:\,(i,j,s)\in u} u_{i,j,s} = 1 & \forall\, s \in S \\
& u_{i,j,s_1} + u_{i',j',s_2} \le 1 & \forall\, (i,j,s_1),(i',j',s_2) \in u,\ \{i,j\}\cap\{i',j'\}\neq\emptyset,\ \{i,j\}\neq\{i',j'\}
\end{aligned}

$$

Since the grid's cell values are fixed and known in advance (they don't move), all the model has to do is *choose* the right pairs among predetermined candidates — not place or arrange numbers.

## Complete Python Code

```python
from ortools.sat.python import cp_model

cells = [
    (1, 1, 2), (1, 2, 0), (1, 3, 1), (1, 4, 2), (1, 5, 1),
    (2, 1, 1), (2, 2, 3), (2, 3, 3), (2, 4, 3), (2, 5, 0),
    (3, 1, 2), (3, 2, 1), (3, 3, 0), (3, 4, 0), (3, 5, 2),
    (4, 1, 0), (4, 2, 1), (4, 3, 3), (4, 4, 3), (4, 5, 2),
]

# build the set of unique combinations from values 0 to 3
values = range(4)
s_vals = []
s_dic = {}
s = 0
for i in values:
    for j in values:
        if (i, j) not in s_vals and (j, i) not in s_vals:
            s_vals.append((i, j))
            s += 1
            s_dic[s] = {i, j}

# every cell gets a node ID
nodes = {i: cells[i] for i in range(len(cells))}

# detect neighbors using Manhattan distance
neighbours = [(i, j) for i in nodes for j in nodes if
              i > j and abs(nodes[i][0] - nodes[j][0]) + abs(nodes[i][1] - nodes[j][1]) == 1]

model = cp_model.CpModel()

# decision variable: only for neighboring pairs matching a combination
u = {(i, j, s): model.new_bool_var(f"u_{i}_{j}_{s}") for (i, j) in neighbours
     for s, set_vals in s_dic.items() if {nodes[i][2], nodes[j][2]} == set_vals}

# constraint 1: each combination covered exactly once
for s in s_dic:
    expr = [u[i, j, s] for (i, j) in neighbours if (i, j, s) in u]
    model.add_exactly_one(expr)

# constraint 2: no cell appears in two different combinations
for (i, j, s1), v1 in u.items():
    for (ii, jj, s2), v2 in u.items():
        A = {i, j}
        B = {ii, jj}
        if A & B and A != B:
            model.add_at_most_one([v1, v2])

solver = cp_model.CpSolver()
status = solver.solve(model)
print(f"Status = {solver.status_name(status)}")

for (i, j, s), v in u.items():
    if solver.value(v) > 0:
        print(f"combination {s_dic[s]} → cells {nodes[i]} and {nodes[j]}")
```

## Why Is Constraint Programming (CP) a Good Fit for This Problem?

This problem looks like a simple search at first glance, but as the grid grows larger, the number of possible pair assignments grows very quickly, and checking every case by brute force becomes practically impossible. **CP-SAT** in OR-Tools is designed for exactly this kind of problem: the problem's constraints (here `add_exactly_one` and `add_at_most_one`) are given directly to the model, and the solver intelligently prunes invalid branches without exhaustive search.

## The Problem's Solution
![The final solution to the tiling puzzle](./puzzle_tiling_10.webp)

## Visualization: How Does the Grid-Drawing Code Work?

After solving the model, the second part of the code (with Matplotlib) draws the result on the grid. This part has three stages:

### Stage 1 — Drawing the Raw Grid (No Color)

```python
plt.figure()
for i in nodes:
    (x0, y0, v0) = nodes[i]
    rect = Rectangle((x0 - 0.5, y0 - 0.5), 1, 1, fill=False, linewidth=2)
    plt.gca().add_patch(rect)
    plt.text(x0, y0, s=str(nodes[i][2]), zorder=2, fontsize=10, fontweight="bold")
```

For every cell $i$ in `nodes`, an **uncolored** (`fill=False`) 1×1 rectangle is drawn exactly at that cell's coordinates $(x_0, y_0)$, and the number inside that cell (`nodes[i][2]`) is printed in the center of the rectangle. The result of this stage is the raw shape of the grid with the original numbers — exactly like the problem statement, before solving.

### Stage 2 — Printing the Combination List (Legend) Beside the Grid

```python
for s in s_dic:
    set_list = s_dic[s]
    f = lambda s: (s if s <= 5 else s - 5, 0 if s <= 5 else 1)
    p, m = f(s)
    plt.text(m + 5, p, s=str(set_list))
```

Since we have 10 combinations ($s=1$ through $s=10$), this lambda function splits them into two columns: combinations $1$ through $5$ in the first column ($m=0$) and combinations $6$ through $10$ in the second column ($m=1$), with $p$ giving the row position. The `m + 5` offset makes these labels print **to the right of the main grid** (which only extends to $x=5$) rather than on top of the grid itself — a small legend of all the required combinations, next to the grid.

At the end of these two stages, `plt.savefig("Tiling_0.png")` saves an image of the raw grid along with the combination legend — this is the "problem statement" image.

### Stage 3 — Gradually Coloring in Each Solved Combination

```python
for ss in range(1, 11):
    for (i, j, s), v in u.items():
        if solver.value(v) > 0 and s == ss:
            ...
            rect1 = Rectangle(..., fill=True, facecolor=KOLORS[s], alpha=0.5)
            rect2 = Rectangle(..., fill=True, facecolor=KOLORS[s], alpha=0.5)
            plt.gca().add_patch(rect1)
            plt.gca().add_patch(rect2)
            ...
            plt.savefig(f"Tiling_{s}.png")
```

This loop runs from combination $1$ through $10$. For each combination `ss`, it looks among all the `u` variables for one that both belongs to that same combination (`s == ss`) and was selected in the final answer (`solver.value(v) > 0` — meaning its value in the solver's answer is 1, not just that it was defined). When such a variable is found, its two corresponding cells ($i$ and $j$) are colored, semi-transparently (`alpha=0.5`), with a color from the `KOLORS` palette (each combination has its own dedicated color).

A subtle but important detail: since `plt.gca()` returns the same *one* figure every time and nothing is cleared between iterations, every time `plt.savefig(f"Tiling_{s}.png")` is called, the colored rectangles from *all previous combinations* are still on the image too. That is:

- `Tiling_1.png` → only the first combination is colored
- `Tiling_2.png` → the first and second combinations are colored together
- ...
- `Tiling_10.png` → the whole grid, with all 10 combinations colored in

So this code actually produces a **step-by-step image sequence** that could be used to build a teaching GIF or show the puzzle "being solved before the user's eyes" — each frame has exactly one new combination added compared to the previous frame. At the end, `plt.show()` also displays the final state (the fully colored grid) in a window.

## Practical Applications of This Pattern

This pattern — "pairwise, non-overlapping matching over a neighborhood graph" — isn't just a fun puzzle; its mathematical structure is exactly what shows up in many real assignment and scheduling problems:

- Assigning workers to tasks, when each worker can only receive one assignment

- Pairing students with project teammates based on compatibility rules

- Scheduling and pairing staff or shifts, when one person can't be in two shifts at once

- Assigning delivery orders to available vehicles

- Assigning patients to appointment slots

- Pairing machines with production jobs

- Assigning warehouse orders to picking resources

- Selecting non-overlapping connections in network or telecom routing

- Pairing teams or players in sports matchups each round, with no repeated participant

- Pairing donors and recipients under compatibility constraints (such as organ matching)

- Assigning roommates based on preferences and constraints

- Assigning aircraft to gates or parking stands

- Assigning charging slots to electric vehicles

- Pairing parts along production or assembly lines

- Selecting compatible edges in a graph, as in network design or scheduling

In all of these examples, the common core is the same two simple constraints we saw in this puzzle: **every requirement must be satisfied exactly once**, and **no resource may be used in two different assignments at the same time**.

If you'd like to review the fundamentals of mathematical modeling before coding, the note on [mathematical modeling and why it matters](/en/notes/mathematical-modeling-art/) is a good starting point. To run the code above without installing anything on your own system, the [Google Colab](/en/notes/google-colab/) guide helps, and if you'd rather use a MILP model in Pyomo instead of CP-SAT, see the note on [three practical ways to use solvers in Pyomo](/en/notes/pyomo-solvers/).

If you need [help with an optimization project](/en/services/) of your own, the services page is a good place to start.
