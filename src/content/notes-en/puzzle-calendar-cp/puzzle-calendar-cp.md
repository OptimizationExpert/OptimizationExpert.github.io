---
title: "Solving a Calendar Puzzle with OR-Tools"
description: "Formulating and coding a calendar puzzle with Constraint Programming and OR-Tools; a teaching example of turning a logic puzzle into a solvable mathematical model."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./puzzle-calendar-mini.webp"
minimalImageAlt: "Minimal optimization icon"
image: "./puzzle_calendar_base.webp"
imageAlt: "Solving a calendar puzzle with Constraint Programming and OR-Tools"
tags: ["Constraint Programming", "Mathematical Puzzle", "OR-Tools"]
---

Usually when you look at a calendar, you just want to know the date for one particular day, say today. But when a friend asks your opinion on a calendar-related puzzle, things get a little different.

You know the date, and you have to arrange eight different wooden pieces on a board so that every cell is covered, except for the two cells for the target month and day. You're allowed to rotate, flip, and move every piece horizontally or vertically to find the right arrangement for any given day. This is a popular toy among math enthusiasts.

I tried to solve this problem with constraint programming (if you're not familiar with the idea of mathematical modeling before coding, the note on [mathematical modeling and why it matters](/en/notes/mathematical-modeling-art/) is a good introduction).
First, you need to know the pieces. Here they are:

```python
shapes = [
    np.array([
        [1,0,1],
        [1,1,1]
    ]),
    np.array([
        [1,1,1],
        [1,1,1]
    ]),
    np.array([
        [1,1,1,0],
        [0,0,1,1]
    ]),
    np.array([
        [1,1,0],
        [0,1,0],
        [0,1,1]
    ]),
    np.array([
        [1,0,0],
        [1,0,0],
        [1,1,1]
    ]),
    np.array([
        [0,1,0,0],
        [1,1,1,1]
    ]),
    np.array([
        [0,0,0,1],
        [1,1,1,1]
    ]),
    np.array([
        [1,1,1],
        [0,1,1]
    ])
]
```

One of the ways to arrange them is this:

![One sample arrangement of the calendar puzzle](./puzzle_calendar_1.webp)

Using the numpy library, we can easily rotate and flip each piece to see whether a new shape results. After this step, each original shape may have several variants.

* For each original shape: exactly one of its variants must be placed on the board.
* Every cell on the board must be covered by exactly one piece (except the date cells, which must stay uncovered).
* When placing pieces on the board, they must not extend past the board's edges or land on blocked (black) cells.
* And of course, you need to know the coordinates and the value written on every cell of the board.

![The board with coordinates and the value of each cell](./puzzle_calendar_2.webp)

## Sets

* $\Omega = \{0,1,\dots,7\}$: the set of 8 original shapes (`shapes`)
* $\mathcal{V}_\omega$: the set of all distinct geometric states (rotation by 0°/90°/180°/270° and horizontal/vertical reflection) of original shape $\omega$ (`comprehensive_shapes[i]`)
* $\mathcal{S} = \bigcup_{\omega \in \Omega} \mathcal{V}_\omega$: the set of all unique geometric states across all shapes (`shapes_all`)
* $\mathcal{N}$: the set of valid board cells — cells carrying a month or day label (`candidates`)
* $\mathcal{D} \subset \mathcal{N}$: the exact two cells corresponding to the current month and day, which must stay visible (uncovered) (`actual_date`)

## Parameters

* $C_s$: the set of relative coordinates of the cells occupied by shape $s$, relative to its reference cell (`all_shapes[s]`)
* $\text{valid}(s,n) \in \{0,1\}$: equals 1 if shape $s$ can be placed on the board with its reference cell at $n$, without extending off the board, colliding with blocked cells, or covering any cell in $\mathcal{D}$ (the function `check(s, n)`)
* $\text{cov}(s,m,n) \in \{0,1\}$: equals 1 if placing shape $s$ with reference cell $m$ causes cell $n$ to be covered (the function `covers(m, n, s)`)

## Decision Variables

* $U_s \in \{0,1\}$ for each $s \in \mathcal{S}$: whether this particular geometric state was chosen as the representative of its original shape (`U[s]`)
* $\text{Place}_{s,n} \in \{0,1\}$ for each valid pair $(s,n)$: whether shape $s$ with reference cell $n$ is placed on the board (`place[s,n]`)
* $\text{Cov}_n \in \{0,1\}$ for each $n \in \mathcal{N}$: whether cell $n$ ends up covered (`covered[n]`)

## Objective Function

$$
\text{find any feasible } (U, \text{Place}, \text{Cov})
$$

**Note:** unlike a typical optimization model, this model has no `Minimize`/`Maximize` at all. The whole problem is a constraint-satisfaction problem: we just need to find one feasible arrangement of the 8 pieces that satisfies all the constraints below. The CP-SAT solver reports the status "OPTIMAL" as soon as it finds the first feasible solution, since there's no objective left to improve.

## Constraints

### Exactly One Geometric State per Original Shape

$$
\sum_{s \in \mathcal{V}_\omega} U_s = 1 \qquad \forall \omega \in \Omega
\tag{1}
$$

**Note:** since each original shape can appear in several rotated/reflected states, this constraint guarantees that exactly one of those states is chosen to be placed on the board. In the code, this is implemented with `model.AddExactlyOne(expr)`.

### Each Chosen Shape Is Placed Exactly Once

$$
\sum_{\substack{n \in \mathcal{N} \\ \text{valid}(s,n)=1}} \text{Place}_{s,n} = U_s \qquad \forall s \in \mathcal{S}
\tag{2}
$$

**Note:** if geometric state $s$ is chosen ($U_s=1$), it must be placed on the board exactly once; if it isn't chosen ($U_s=0$), it must not be placed anywhere. The sum only runs over the cells $n$ where placing shape $s$ is geometrically allowed.

### The Current Date's Cells Stay Empty

$$
\text{Cov}_n = 0 \qquad \forall n \in \mathcal{D}
\tag{3}
$$

**Note:** the two cells representing the current month and day must always stay visible. In the code this is enforced both directly (`model.Add(covered[open_c] == 0)`) and indirectly, since the function `valid(s,n)` never allows any shape to cover these two cells in the first place.

### Linking Piece Placement to Cell Coverage

$$
\text{Cov}_n \;\ge\; \sum_{s \in \mathcal{S}} \sum_{\substack{m \in \mathcal{N} \\ \text{valid}(s,m)=1 \\ \text{cov}(s,m,n)=1}} \text{Place}_{s,m} \qquad \forall n \in \mathcal{N}
\tag{4}
$$

**Note:** this relation ties the boolean variable $\text{Cov}_n$ to the piece-placement decisions: if any piece, wherever it's placed, covers cell $n$, then $\text{Cov}_n$ must be at least 1. Notice this is an inequality (≥), not an equality; on its own it doesn't prevent two pieces from overlapping on one cell, and it doesn't directly force complete board coverage either.

What actually guarantees a complete, non-overlapping tiling in practice is the geometric fact that the total area of the 8 pieces (41 cells) exactly equals the number of free cells on the board (43 valid cells minus the 2 date cells). In other words, constraint (2) together with the `valid` function squeezes the solution space tightly enough that it usually leads to a correct arrangement, even though the model has no explicit "no overlap" or "exact coverage" constraint.

Let's move on to the fun part (coding).

## Explaining the Model's Constraints in Python

### Constraint One

```python
for open_c in actual_date:
    model.Add(covered[open_c] == 0)
```

**Explanation:** for every cell that represents the current month or day (`actual_date`), that cell's `covered` variable is fixed at zero. That is, this constraint explicitly says no piece is allowed to cover these two cells; they must always stay visible.

### Constraint Two

```python
for org_shape, ll in comprehensive_shapes.items():
    expr = [U[s] for s in ll]
    model.AddExactlyOne(expr)
```

**Explanation:** for each original shape (`org_shape`), out of all of its rotated/reflected states (`ll`), exactly one must be chosen — meaning exactly one of the `U[s]` variables in that group equals 1. This guarantees all 8 original shapes appear exactly once each, in one of their possible orientations, in the final answer — no more, no less.

### Constraint Three

```python
for s in shapes_all:
    model.Add(sum(place[s, n] for n in candidates if (s, n) in place) == U[s])
```

**Explanation:** for every geometric state `s`, the sum of all its placement variables `place[s, n]` (over all valid cells `n`) must equal `U[s]`. That is, if that state is chosen (`U[s] = 1`), it must be placed on the board exactly once; if it isn't chosen (`U[s] = 0`), it must not be placed anywhere. This constraint links the shape-selection variables (`U`) to the placement variables (`place`).

### Constraint Four

```python
for n in candidates:
    expr1 = [
        place[s, m]
        for s in shapes_all
        for m in candidates
        if (s, m) in place and covers(m, n, s)
    ]
    model.Add(covered[n] >= sum(expr1))
```

**Explanation:** for every cell `n`, the `covered[n]` variable must be at least as large as the number of pieces covering that cell (per the `covers` function). Since `covered` is a boolean variable, this effectively means "if at least one piece covers this cell, `covered[n]` must be 1." Note this is an inequality (`>=`), not an equality, so on its own it doesn't prevent two pieces from overlapping on one cell; what actually guarantees a correct tiling in practice is that the total area of the 8 pieces equals the number of free cells on the board.

## Scientific and Industrial Applications

This type of model (non-overlapping piece covering/tiling with constraint programming) underlies several real industrial and scientific applications:

* **Cutting Stock:** optimally cutting fabric, glass, sheet metal, or wood from a large sheet so waste is minimized.

* **Bin/Pallet Packing:** arranging cartons or packages on pallets, in containers, or in a warehouse for maximum use of space.

* **Truck and Container Loading:** determining the optimal order and orientation of loads within a vehicle's limited space.

* **VLSI/PCB Floorplanning:** placing components or circuit blocks on a chip surface without physical interference.

* **Nesting in Additive Manufacturing and Laser Cutting:** arranging two-dimensional parts on a 3D printer's bed or a cutting table with minimal wasted space.

* **Resource and Project Scheduling:** assigning tasks to machines or time slots under non-overlap constraints, similar in structure to "exactly one placement."

* **Facility Location / Covering:** choosing the optimal location of antennas, sensors, or stations to fully cover an area with the fewest facilities.

* **Frequency and Channel Allocation in Telecom:** assigning frequencies to receivers without interference, with a structure similar to the coverage constraint.

* **Facility Layout Design:** placing workstations in a production hall to minimize material-handling distance.

* **Algorithmic Research and Teaching:** using puzzles like this one as a testbed for benchmarking CP-SAT solver performance and comparing constraint-modeling approaches.

I asked the code to find a few arrangements for days in the month of September.

![One sample arrangement of the calendar puzzle for September](./puzzle_calendar_3.webp)

The complete Python code is also available if needed.

The same structure can be extended from a math puzzle to real-world layout, loading, warehousing, and scheduling problems.

If you want to learn the full modeling and solving process step by step in Python with OR-Tools, this topic is covered project-based in the <a href="/courses/vrp-python/" hreflang="fa" class="content-link">Routing and Optimization course</a>. If you want to run the code above without installing anything, the [Google Colab](/en/notes/google-colab/) guide helps; and for optimization problems (not just constraint satisfaction), also see the note on [three practical ways to use solvers in Pyomo](/en/notes/pyomo-solvers/).

If you need [help with an optimization project](/en/services/) of your own, the services page is a good place to start.
