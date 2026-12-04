---
title: "Solving the Domino Fit Puzzle with OR-Tools"
description: "Solving the Domino Fit puzzle with a mathematical formulation, Constraint Programming, and Python code in OR-Tools; a practical example for learning CP modeling."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./domino-fit-CP-mini.webp"
minimalImageAlt: "Minimal icon of an optimization symbol"
image: "./dominofit.webp"
imageAlt: "Solving the Domino Fit puzzle with OR-Tools | CP modeling in Python"
tags: ["OR-Tools", "CP-SAT", "CP", "Math Puzzle", "Constraint Programming"]
---

The **Domino Fit** puzzle is an appealing placement problem in which dominoes must be placed on a fixed grid so that every allowed cell is covered, and so that the sum of each row and column matches a given target value.

The puzzle has two kinds of pieces:

- **Vertical domino**: placed vertically over two consecutive cells, with a value of 1.
- **Horizontal domino**: placed over two adjacent cells in the same row, with a value of 2.

Some cells in the grid are also blocked, and no domino can cover them.

Beside every row and column, the expected sum is given. The goal is to find an arrangement of dominoes that satisfies all of these constraints at the same time.

---

## Why Constraint Programming?

At first glance, this might look like a simple search problem, but the number of possible configurations grows very quickly as the grid size increases.

For example, on a $25 \times 25$ grid, checking every possible configuration by brute force is practically infeasible.
**Constraint Programming** is a great fit for problems like this, because we can hand the solver the rules directly, and it discards invalid configurations without exhaustively checking them.

In this note we use the **CP-SAT** solver from the OR-Tools library.

---

## Step Zero: Understanding the Problem Data

To define any instance of the puzzle, we need the following information:

1. The number of rows and columns in the grid
2. The location of blocked cells
3. The target sum for each row
4. The target sum for each column

For example:

```python
n_rows = 5
n_cols = 5

blocked_cells = {
    (0, 2),
    (2, 1),
    (4, 3),
}

row_targets = [6, 7, 5, 8, 4]
col_targets = [5, 7, 6, 4, 8]
```

We index cells as $(i,j)$, where:

- i: row number
- j: column number

---

## Step One: Defining the Decision Variables

We need to decide where each domino is placed.

We define two sets of binary variables.

### Vertical domino variable

$U^v_{i,j} \in \{0,1\}$ is a binary variable.

If this variable equals one, a vertical domino starts at cell $(i,j)$ and covers the cells:

$$
(i,j),\qquad (i+1,j)
$$

### Horizontal domino variable

$$
U^h_{i,j} \in \{0,1\}
$$

If this variable equals one, a horizontal domino starts at cell $(i,j)$ and covers the cells:

$$
(i,j),\qquad (i,j+1)
$$

---

## Variable Size Matters

On a $25 \times 25$ grid, at first glance it might seem we need 25 vertical and 25 horizontal variables per row/column.

But many of these variables are invalid from the start.

For example, a horizontal domino cannot:

- start in the last column;
- be placed on a blocked cell;
- cover a cell whose right neighbor is blocked.

Similarly, a vertical domino cannot:

- start in the last row;
- be placed on a blocked cell;
- cover a cell whose bottom neighbor is blocked.

So it's better to only create variables for positions that are actually valid.

```python
vertical_positions = []

for i in range(n_rows - 1):
    for j in range(n_cols):
        if (
            (i, j) not in blocked_cells
            and (i + 1, j) not in blocked_cells
        ):
            vertical_positions.append((i, j))
```

For horizontal dominoes:

```python
horizontal_positions = []

for i in range(n_rows):
    for j in range(n_cols - 1):
        if (
            (i, j) not in blocked_cells
            and (i, j + 1) not in blocked_cells
        ):
            horizontal_positions.append((i, j))
```

Removing unnecessary variables makes the model smaller and faster to solve.

In a $25 \times 25$ instance, after removing invalid positions, only the following variables might remain:

$$
|U^v|=10
$$

$$
|U^h|=9
$$

This reduction becomes even more important on larger grids.

---

## Step Two: Cell Coverage Constraint

Every unblocked cell must be covered by exactly one domino.

For every valid cell $(i,j)$, we need to find all the dominoes that can cover it.

A cell can be covered by at most four configurations:

1. A horizontal domino starting at that same cell;
2. A horizontal domino starting at the cell to the left;
3. A vertical domino starting at that same cell;
4. A vertical domino starting at the cell above.

So the coverage constraint for cell $(i,j)$ is written as:

$$
U^h_{i,j}
+
U^h_{i,j-1}
+
U^v_{i,j}
+
U^v_{i-1,j}
=1
$$

Of course, only variables that are actually defined are included in this relation.

This constraint does two things:

- it doesn't allow a cell to remain uncovered;
- it doesn't allow two dominoes to overlap on one cell.

---

## Step Three: Row Sum Constraint

In every row, the sum of the cell values must equal the given number.

Assuming cells covered by a vertical domino have value 1 and cells covered by a horizontal domino have value 2, for every row $i$ we write:

$$
\sum_{j} \text{Value}_{i,j}
=
R_i
$$

where $R_i$ is the target sum for row $i$.
To build this relation, we need to compute the contribution of every domino that covers a cell in that row.

---

## Step Four: Column Sum Constraint

For every column $j$ we similarly have:

$$
\sum_i \text{Value}_{i,j} = C_j
$$

where $C_j$ is the target sum for column $j$.
These constraints mean that simply covering the grid isn't enough; the type and direction of the dominoes must also be consistent with the numbers around the grid.

---

## Implementing the Model with OR-Tools

First, install the library:

```bash
pip install ortools
```

Then we build the CP-SAT model.

```python
from ortools.sat.python import cp_model


def solve_domino_fit(
    n_rows,
    n_cols,
    blocked_cells,
    row_targets,
    col_targets,
):
    model = cp_model.CpModel()

    blocked_cells = set(blocked_cells)

    # -----------------------------
    # Feasible starting positions
    # -----------------------------

    vertical_positions = [
        (i, j)
        for i in range(n_rows - 1)
        for j in range(n_cols)
        if (
            (i, j) not in blocked_cells
            and (i + 1, j) not in blocked_cells
        )
    ]

    horizontal_positions = [
        (i, j)
        for i in range(n_rows)
        for j in range(n_cols - 1)
        if (
            (i, j) not in blocked_cells
            and (i, j + 1) not in blocked_cells
        )
    ]

    # -----------------------------
    # Decision variables
    # -----------------------------

    uv = {
        position: model.new_bool_var(
            f"uv_{position[0]}_{position[1]}"
        )
        for position in vertical_positions
    }

    uh = {
        position: model.new_bool_var(
            f"uh_{position[0]}_{position[1]}"
        )
        for position in horizontal_positions
    }

    # -----------------------------
    # Variables representing
    # the value of each cell
    # -----------------------------

    cell_value = {}

    for i in range(n_rows):
        for j in range(n_cols):
            if (i, j) in blocked_cells:
                continue

            cell_value[i, j] = model.new_int_var(
                1,
                2,
                f"value_{i}_{j}",
            )

    # -----------------------------
    # Coverage constraints
    # -----------------------------

    for i in range(n_rows):
        for j in range(n_cols):
            if (i, j) in blocked_cells:
                continue

            covering_variables = []
            vertical_covering = []
            horizontal_covering = []

            if (i, j) in uv:
                covering_variables.append(uv[i, j])
                vertical_covering.append(uv[i, j])

            if (i - 1, j) in uv:
                covering_variables.append(uv[i - 1, j])
                vertical_covering.append(uv[i - 1, j])

            if (i, j) in uh:
                covering_variables.append(uh[i, j])
                horizontal_covering.append(uh[i, j])

            if (i, j - 1) in uh:
                covering_variables.append(uh[i, j - 1])
                horizontal_covering.append(uh[i, j - 1])

            model.add(sum(covering_variables) == 1)

            model.add(
                cell_value[i, j]
                == sum(vertical_covering)
                + 2 * sum(horizontal_covering)
            )

    # -----------------------------
    # Row totals
    # -----------------------------

    for i in range(n_rows):
        row_cells = [
            cell_value[i, j]
            for j in range(n_cols)
            if (i, j) not in blocked_cells
        ]

        model.add(sum(row_cells) == row_targets[i])

    # -----------------------------
    # Column totals
    # -----------------------------

    for j in range(n_cols):
        column_cells = [
            cell_value[i, j]
            for i in range(n_rows)
            if (i, j) not in blocked_cells
        ]

        model.add(sum(column_cells) == col_targets[j])

    # -----------------------------
    # Solve
    # -----------------------------

    solver = cp_model.CpSolver()
    status = solver.solve(model)

    if status not in (
        cp_model.OPTIMAL,
        cp_model.FEASIBLE,
    ):
        print("No feasible solution was found.")
        return None

    selected_vertical = [
        position
        for position, variable in uv.items()
        if solver.value(variable) == 1
    ]

    selected_horizontal = [
        position
        for position, variable in uh.items()
        if solver.value(variable) == 1
    ]

    return {
        "vertical": selected_vertical,
        "horizontal": selected_horizontal,
        "cell_values": {
            position: solver.value(variable)
            for position, variable in cell_value.items()
        },
    }
```

---

## Displaying the Solution

Once the model is solved, we can display the grid as text.

In the code below:

- `V` indicates a vertical domino;
- `H` indicates a horizontal domino;
- `#` indicates a blocked cell.

```python
def print_solution(
    n_rows,
    n_cols,
    blocked_cells,
    solution,
):
    grid = [
        ["." for _ in range(n_cols)]
        for _ in range(n_rows)
    ]

    for i, j in blocked_cells:
        grid[i][j] = "#"

    for i, j in solution["vertical"]:
        grid[i][j] = "V"
        grid[i + 1][j] = "V"

    for i, j in solution["horizontal"]:
        grid[i][j] = "H"
        grid[i][j + 1] = "H"

    for row in grid:
        print(" ".join(row))
```

Usage:

```python
solution = solve_domino_fit(
    n_rows=n_rows,
    n_cols=n_cols,
    blocked_cells=blocked_cells,
    row_targets=row_targets,
    col_targets=col_targets,
)

if solution is not None:
    print_solution(
        n_rows,
        n_cols,
        blocked_cells,
        solution,
    )
```

---

## Solving Larger Grids

The advantage of this model is that its structure doesn't depend on a specific size.

The same code can also be used for grids like:

- $45 \times 45$
![A 45-by-45 domino puzzle grid](./dominofit_2.webp)

It's enough to simply change the grid dimensions, the blocked cells, and the row and column sums.

Of course, solve time depends on several factors:

- the number of free cells
- the number of blocked cells
- how strict the row and column sums are
- the number of possible solutions
- whether an objective function is present

---

## Adding an Objective Function

So far, the goal was just to find a single valid solution.

But Constraint Programming isn't only for feasibility problems. An objective function can also be added to the model.

### Maximizing the number of vertical dominoes

```python
model.maximize(sum(uv.values()))
```

With this objective, among all valid solutions, the solver picks the configuration with the most vertical dominoes.

### Maximizing the number of horizontal dominoes

```python
model.maximize(sum(uh.values()))
```

In this case, the final solution will include as many horizontal dominoes as possible, while the coverage and row/column sum constraints are still respected.

### A combined objective

Different weights can be assigned to each direction:

```python
model.maximize(
    3 * sum(uv.values())
    + 2 * sum(uh.values())
)
```

Or a separate cost can be defined for each position:

```python
model.minimize(
    sum(
        vertical_cost[position] * variable
        for position, variable in uv.items()
    )
    +
    sum(
        horizontal_cost[position] * variable
        for position, variable in uh.items()
    )
)
```

---

## How Domino Fit Relates to Logistics Problems

This puzzle isn't just a mathematical pastime. Its structure closely resembles real-world logistics and load-planning problems.

The grid can be thought of as a two-dimensional view of a ship's deck:

- grid cells: usable positions on the deck
- blocked cells: fixed equipment or areas that can't be loaded
- dominoes: containers or shipments
- row and column sums: weight, balance, or unloading-order constraints

The model can be extended with other operational rules.

### Fleet load planning

Each piece can represent a shipment, and the model decides which vehicle or position each shipment goes to.

### Weight distribution on deck

A weight constraint can be defined for each zone to keep the ship balanced.

### Warehouse layout during peak demand

Grid cells can represent warehouse positions, and pieces can represent pallets or orders.

### Placing specific shipments near the edge

For faster unloading, some containers can be forced to sit near an edge or exit.

For example:

```python
preferred_variables = [
    variable
    for (i, j), variable in uh.items()
    if j >= n_cols - 2
]

model.maximize(sum(preferred_variables))
```

### Preventing incompatible shipments from being adjacent

If two types of cargo must not sit next to each other, a non-adjacency constraint can be defined.

### Respecting unloading order

Shipments delivered earlier can be placed closer to the exit.

---

## Summary

The Domino Fit puzzle is a small example of a much larger class of decision problems:

- we have a number of positions;
- a number of pieces must be placed in them;
- overlap isn't allowed;
- every area must be covered;
- row and column sums must be respected;
- and we may want to optimize a criterion as well.

Constraint Programming lets us combine all of these rules in a single model.

**One model, several rules, and one or more valid solutions.**

This same structure can be extended from a math puzzle all the way to real placement, loading, warehousing, and scheduling problems.

If you want to learn full modeling and solving step-by-step in Python with OR-Tools, this is covered project-by-project in the <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Transportation and Supply Chain Optimization course</a>. For the conceptual basics of modeling, see the note on [mathematical modeling](/en/notes/mathematical-modeling-art/); and if you want to run the code without installing anything, the [Google Colab](/en/notes/google-colab/) guide and the [note on using solvers in Pyomo](/en/notes/pyomo-solvers/) can help.

If you need [help with an optimization project](/en/services/) of your own, the services page is a good place to start.
