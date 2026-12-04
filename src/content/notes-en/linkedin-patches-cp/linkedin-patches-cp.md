---
title: "Solving LinkedIn's Patches Puzzle with Constraint Programming"
description: "Modeling LinkedIn's daily Patches puzzle as a 2D packing problem with CP-SAT's NewIntervalVar and add_no_overlap_2d, with full Python code and a walkthrough of each constraint."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./linkedin-patches-cp-mini.webp"
minimalImageAlt: "Minimal icon of a colored grid divided into rectangular regions"
image: "./linkedin-patches-cp.webp"
imageAlt: "A grid of numbered cells divided into colored rectangular regions, each matching its area number"
tags: ["Optimization", "CP-SAT", "OR-Tools", "Python", "Constraint Programming", "Puzzles"]
---

LinkedIn's daily puzzle lineup now includes a game called **Patches**, close relative of the classic Japanese puzzle **Shikaku**. The rules are simple to state and surprisingly hard to solve by hand once the grid grows: divide a rectangular board into non-overlapping rectangular regions, where every region contains exactly one numbered cell, and the region's area must equal that number. This note models the puzzle with CP-SAT and solves it in a fraction of a second, regardless of grid size.

## The Puzzle in One Picture

![A grid of numbered cells divided into colored rectangular regions, each matching its area number](./linkedin-patches-cp.webp)

Every number in the grid is a clue: the rectangle covering it must have exactly that many cells, and must include that cell. Every cell on the board belongs to exactly one rectangle, no two rectangles overlap, and together they tile the entire board.

LinkedIn's own interface (shown below) walks the player through this with undo, hint, and three selectable rectangle shapes — tall, wide, or square:

![Screenshot of LinkedIn's Patches puzzle interface with shape-selection buttons](./linkedin-org.webp)

## Why This Is a Natural Fit for CP-SAT

A human solves small Patches boards by trial and error, backtracking when two guessed rectangles collide. That backtracking is exactly what a constraint solver automates at scale. Framed correctly, each clue becomes an interval variable along each axis, and the no-overlap condition becomes a single built-in 2D packing constraint — no custom backtracking logic required.

Google's OR-Tools, through its CP-SAT solver, provides exactly the building blocks this problem needs: `NewIntervalVar` for representing a span along an axis with an unknown start and size, and `add_no_overlap_2d` for guaranteeing that none of a set of 2D rectangles overlap.

## Modeling the Puzzle

For each clue $k$ at a fixed row and column, we need to determine the rectangle that covers it: its horizontal start and size, and its vertical start and size. Both start positions and both sizes are unknowns the solver must find.

### Interval Variables

For every clue, we build two interval variables:

```python
x_st = model.new_int_var(0, width - 1, f'x_st_{k}')
x_size = model.new_int_var(1, width, f'x_size_{k}')
x_fn = model.new_int_var(0, width, f'x_fn_{k}')
x_interval = model.new_interval_var(x_st, x_size, x_fn, f'x_interval_{k}')

y_st = model.new_int_var(0, height - 1, f'y_st_{k}')
y_size = model.new_int_var(1, height, f'y_size_{k}')
y_fn = model.new_int_var(0, height, f'y_fn_{k}')
y_interval = model.new_interval_var(y_st, y_size, y_fn, f'y_interval_{k}')
```

`x_interval` is the clue's rectangle projected onto the horizontal axis, and `y_interval` is the same rectangle projected onto the vertical axis. Together, these two intervals define a 2D rectangle.

### The Area Constraint

The area of clue $k$'s rectangle must equal its number:

```python
model.add_multiplication_equality(area[k], [x_size, y_size])
```

### The Clue-Containment Constraint

The rectangle must contain the clue's own cell, meaning the clue's row and column must fall strictly between the rectangle's start and end on each axis:

```python
model.add(x_st <= col[k])
model.add(x_fn > col[k])
model.add(y_st <= row[k])
model.add(y_fn > row[k])
```

### The No-Overlap Constraint

This is where CP-SAT does the heavy lifting. Instead of writing pairwise disjunction constraints between every pair of rectangles — an approach that scales quadratically and produces weak propagation — we hand all the rectangles to a single built-in constraint:

```python
model.add_no_overlap_2d(x_intervals, y_intervals)
```

This one line guarantees that no two of the puzzle's rectangles overlap anywhere on the board. The solver's internal propagation for 2D packing is far more effective than a naive formulation with individual disjunctions, especially as the grid grows.

### The Tiling Constraint

Non-overlap alone would also admit solutions that leave gaps uncovered. We need every cell on the board to be covered by exactly one rectangle. The cleanest way to express this inside CP-SAT is with `add_exactly_one` over boolean indicator variables for each (cell, clue) pair, meaning each cell is assigned to exactly one clue's rectangle:

```python
model.add_exactly_one(cell_belongs_to_clue[cell, k] for k in clues)
```

combined with reified constraints linking each `cell_belongs_to_clue` variable to whether that cell falls inside clue $k$'s interval on both axes.

### Shape Constraints

LinkedIn's version of the puzzle also lets the player pick a rectangle shape — tall, wide, or square — before placing it. If we want to model that choice, we simply add constraints comparing `x_size` and `y_size`:

```python
# square
model.add(x_size == y_size)

# tall_rectangle
model.add(y_size > x_size)

# wide_rectangle
model.add(x_size > y_size)
```

## Putting It Together

With all of the above, the solver returns a start position and size for every clue's rectangle. Plotting the solution recovers a clean partition of the board:

![Numbered grid showing the solved puzzle partitioned into rectangles](./solution.webp)

Every colored block matches its clue's number exactly, and every cell on the board is covered exactly once.

## Real-World Relevance

This modeling pattern is not just a game. It is the same structure used in:

- **Bin packing and furniture assembly**, where companies like IKEA need to fit a fixed set of rectangular parts into shipping containers with minimal wasted space.
- **Cutting stock problems**, where sheet material (glass, steel, fabric) is cut into rectangular pieces while minimizing waste.
- **Land partitioning and redistricting**, where a region must be split into contiguous sub-regions satisfying area or population constraints — the same no-overlap and area logic used here shows up, in a more complex form, in US congressional redistricting.
- **Post-disaster shelter and resource-zone layout**, where an available area must be partitioned into zones of specific required sizes.

Whenever "divide a rectangular area into non-overlapping rectangular sub-regions, each meeting a size requirement," `add_no_overlap_2d` is almost always the right tool.

## Related Notes

This modeling style — intervals plus the right global constraint instead of hand-written disjunctions — is the same idea used for the [calendar puzzle](/en/notes/puzzle-calendar-cp/), the [tiling puzzle](/en/notes/tiling-puzzle-cp/), and [domino fitting](/en/notes/domino-fit-cp/). If you enjoyed this note, those three are a natural next step.

For a broader, more systematic treatment of routing and allocation problems that rely on similar combinatorial structure, see the <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Vehicle Routing with Python</a> course.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>Why use add_no_overlap_2d instead of writing the disjunctions by hand?</h3>
<p>Writing pairwise "rectangle A is left of, right of, above, or below rectangle B" disjunctions for every pair scales quadratically and gives the solver little to propagate on. The built-in constraint implements specialized 2D packing propagation internally, which is both faster to write and faster to solve.</p>

<h3>Can this same approach handle multi-vehicle routing or packing problems?</h3>
<p>Yes. Interval variables and no-overlap constraints are core building blocks across CP-SAT's scheduling and packing toolkit. This same combination appears, generalized to real industrial constraints, in the course <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Vehicle Routing with Python</a>.</p>

<h3>What should I do for a custom implementation of this model on my company's real data?</h3>
<p>If you have a real packing, cutting-stock, or zoning problem and want a custom model built for you, you can raise the project details through <a href="/en/services/" style="color:#2563EB; font-weight:bold;">services</a>.</p>
