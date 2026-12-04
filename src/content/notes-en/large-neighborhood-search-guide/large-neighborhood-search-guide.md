---
title: "Large Neighborhood Search: Destroy and Repair Part of the Solution, Not the Whole Problem"
description: "A practical guide to Large Neighborhood Search (LNS): the destroy-repair cycle, acceptance criteria, when exact solvers become too slow, and a full Python/CP-SAT implementation skeleton."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./large-neighborhood-search-guide_mini.webp"
minimalImageAlt: "Minimal icon of a map pin marking a route"
image: "./large-neighborhood-search-guide.webp"
imageAlt: "A route diagram with a highlighted segment showing the part being destroyed and rebuilt"
tags: ["Optimization", "Metaheuristics", "CP-SAT", "OR-Tools", "Python", "Vehicle Routing"]
---

For small to medium problems, an exact solver like CP-SAT or a MILP solver will find the optimal solution and prove its optimality. But for large-scale, real-world routing and scheduling problems — thousands of customers, hundreds of vehicles — exact methods can take hours or simply never finish. **Large Neighborhood Search (LNS)** is the standard answer: instead of re-solving the entire problem from scratch, destroy a small part of the current solution and let an exact solver rebuild only that part.

## The Core Idea

![A route diagram with a highlighted segment showing the part being destroyed and rebuilt](./large-neighborhood-search-guide.webp)

Start from any feasible solution — even a poor one. Pick a subset of the decision variables, free them from their current values, and ask an exact solver (or any other efficient method) to re-optimize just that freed subset while keeping everything else fixed. If the new solution is better, keep it; otherwise, discard it and try destroying a different subset. Repeat until you run out of time or improvements stop appearing.

This is deceptively powerful. The freed subset is usually small enough that the exact solver can solve it to optimality (or near-optimality) in a fraction of a second, even though solving the entire original problem exactly would be intractable.

## Why "Large" Neighborhood?

Classic local search methods (2-opt, swap moves) explore a small, fixed neighborhood around the current solution — moving one or two elements at a time. LNS instead explores a **large** neighborhood: potentially hundreds of variables are freed and re-optimized jointly in a single step, using an exact solver for that sub-step rather than a simple heuristic move. This is what makes LNS so effective on routing and scheduling problems: a single "destroy" step can simultaneously fix several loosely related inefficiencies that a one-variable-at-a-time move would never discover together.

## The Destroy-Repair Cycle

![A four-node cycle diagram: current solution, destroy, repair, accept/reject](./large-neighborhood-search-guide-mid.webp)

The algorithm runs in a loop:

1. **Current solution** — start from the best solution found so far, $x^k$.
2. **Destroy** — pick a subset $D$ of variables and release their values.
3. **Repair** — call an exact solver (or a fast heuristic) to re-optimize the released subset $D$, holding everything outside $D$ fixed at its current value.
4. **Accept or reject** — if the repaired solution $x'$ is better than $x^k$ (that is, $c(x') < c(x^k)$), accept it as the new current solution; otherwise, keep $x^k$ and try a different destroy subset.

This cycle repeats until a time budget or iteration budget is exhausted.

## Mathematical View

Let $x$ denote the full solution vector and $c(x)$ its cost. At iteration $k$, we have a current solution $x^k$. We choose a destroy set $D \subset \{1, \ldots, n\}$ and solve:

$$
\min_{x} \; c(x) \quad \text{s.t.} \quad x_i = x^k_i \; \; \forall i \notin D
$$

This sub-problem is identical to the original problem, except that every variable outside $D$ is pinned to its current value. Because $D$ is a small subset, this restricted problem is dramatically easier to solve than the full problem.

The new candidate $x'$ is accepted only if it improves the objective:

$$
x^{k+1} = \begin{cases} x' & \text{if } c(x') < c(x^k) \\ x^k & \text{otherwise} \end{cases}
$$

More elaborate acceptance criteria (simulated-annealing-style acceptance of slightly worse solutions, for instance) are also common, trading a bit of greediness for a better chance of escaping local optima.

## How to Choose What to Destroy

The destroy step is where most of the engineering effort in a good LNS implementation goes. Common strategies include:

- **Random destroy** — pick a random subset of customers or tasks. Simple, and a reasonable baseline.
- **Related destroy** — remove a subset of customers that are geographically close, or that share a vehicle, since jointly re-optimizing related elements is more likely to find a genuine improvement than freeing unrelated ones.
- **Worst destroy** — remove the customers or segments contributing the most to the current cost (the longest detours, the most expensive assignments), since these are the most likely to benefit from being re-placed.

A practical implementation often mixes several of these strategies and adaptively favors whichever one has been producing the most improvements recently (an approach known as Adaptive LNS, or ALNS).

## Python Implementation Skeleton with CP-SAT

```python
import random
from ortools.sat.python import cp_model

def solve_subproblem(fixed_values, free_indices, model_builder):
    """Rebuild the model, fixing every variable not in free_indices."""
    model = cp_model.CpModel()
    variables = model_builder(model)
    for i, var in enumerate(variables):
        if i not in free_indices:
            model.add(var == fixed_values[i])
    solver = cp_model.CpSolver()
    solver.parameters.max_time_in_seconds = 5.0
    status = solver.solve(model)
    if status in (cp_model.OPTIMAL, cp_model.FEASIBLE):
        return [solver.value(v) for v in variables], solver.objective_value
    return fixed_values, None

current_solution = build_initial_solution()
current_cost = evaluate(current_solution)

for iteration in range(max_iterations):
    # Destroy: pick a random subset of variables to free
    free_indices = set(random.sample(range(n), k=destroy_size))

    # Repair: re-optimize just that subset with an exact solver
    candidate, candidate_cost = solve_subproblem(
        current_solution, free_indices, model_builder
    )

    # Accept only if it's an improvement
    if candidate_cost is not None and candidate_cost < current_cost:
        current_solution, current_cost = candidate, candidate_cost
```

The key line is `model.add(var == current_solution[var])` for every variable outside the destroy set — this is what keeps the sub-problem small enough for the exact solver to handle quickly, iteration after iteration.

## A Real Example: UPS's ORION System

UPS's route-optimization system, ORION, is one of the best-known industrial applications of this style of iterative improvement at scale. With hundreds of thousands of delivery points across its network, no exact solver could re-optimize the entire system from scratch on a useful time scale. Instead, systems like ORION repeatedly refine small portions of the existing routing plan — exactly the destroy-and-repair principle described here — delivering measurable fuel and mileage savings system-wide.

## When to Reach for LNS

LNS is the right tool when:

- The problem is too large for an exact solver to solve directly within your time budget.
- You already have (or can cheaply construct) a feasible starting solution.
- The problem decomposes naturally into a "most of it fixed, small piece reoptimized" structure — true for almost all routing, scheduling, and assignment problems.

It is combined naturally with [time-dependent routing models](/en/notes/time-dependent-vrp/): build the full time-dependent model once, then use LNS to scale it to instances too large to solve exactly in one shot.

For a deeper treatment of vehicle routing problems where LNS is a core technique, see the <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Vehicle Routing with Python</a> course.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>How is LNS different from simulated annealing or genetic algorithms?</h3>
<p>Simulated annealing and genetic algorithms typically make small, simple moves or recombinations guided by randomness. LNS instead uses an exact solver to jointly re-optimize a whole freed subset of variables at once, which tends to produce stronger, more targeted improvements per iteration, at the cost of each iteration being more expensive.</p>

<h3>How large should the destroy subset be?</h3>
<p>Large enough that re-optimizing it can meaningfully improve the solution, but small enough that the exact solver can solve the sub-problem quickly (typically within a few seconds). This is usually tuned empirically for each problem, often starting around 10-20% of the total variables and adjusting based on observed solve times.</p>

<h3>What should I do for a custom implementation of this model on my company's real data?</h3>
<p>If you have a large-scale routing or scheduling problem and want a custom LNS implementation built for you, you can raise the project details through <a href="/en/services/" style="color:#2563EB; font-weight:bold;">services</a>.</p>
