---
title: "Lexicographic Optimization: Ordering Objectives in OR-Tools"
description: "A practical guide to lexicographic optimization for prioritized objectives using Google OR-Tools and CP-SAT, with a fleet-dispatch example and Python code."
pubDate: 2026-12-07
author: "dr-soroudi"
minimalImage: "./lexicographic-optimization-or-tools-en_mini.webp"
minimalImageAlt: "Minimal icon of a two-step ladder of priority objectives in lexicographic optimization"
image: "./lexicographic-optimization-or-tools-en.webp"
imageAlt: "A ladder of priority objectives in lexicographic optimization next to a fleet of delivery vehicles"
tags: ["Multi-Objective Optimization", "OR-Tools", "CP-SAT", "Lexicographic Optimization"]
relatedCourses: ["vrp-python"]
relatedNotes: ["epsilon-constraint-bi-objective", "pareto-frontier-generation-python", "augmecon-multi-objective-optimization"]
hubCluster: techniques
---

When a problem has several objectives that are not equally important, a weighted sum or a Pareto frontier is not enough. Sometimes one objective must come first, no matter what. A delivery company might insist on using the fewest vehicles possible. Only after that is fixed does total travel distance start to matter. Lexicographic optimization is built exactly for this kind of strict, non-negotiable priority order.

In this method, objectives are solved one at a time, in priority order. Every later objective must keep the optimal value of every earlier one untouched. This article builds the idea with Google OR-Tools and the CP-SAT solver.

## Why This Problem Matters

A company like DHL splits hundreds of parcels across dozens of vehicles every single day. The first priority is always clear: fewer vehicles means lower fixed fleet cost. Among all plans that use the same number of vehicles, though, total distance can still differ a lot. That is exactly where the second objective, minimizing total distance, comes in.

Combining these two goals with a plain weighted sum creates a real risk. A poorly chosen weight might let the solver trade away one fewer vehicle for a shorter route, or the reverse. Lexicographic optimization removes that risk entirely. The top priority always stays fixed and non-negotiable.

This pattern is not limited to transportation. In nurse scheduling, every critical shift must be covered first; only afterward does fairness across the roster start to matter. Wherever a strict ordering of priorities is required, the lexicographic approach is the right tool.

## Framing the Problem

The core idea resembles climbing a ladder one rung at a time. First, only the top objective is solved, and its optimal value becomes a new constraint. Then the second objective is solved, but now with one extra constraint: the first objective must keep that same optimal value. This process repeats all the way to the last objective.

You can think of this as a stricter cousin of the [epsilon-constraint method](/notes/epsilon-constraint-bi-objective/). The key difference is that in epsilon-constraint, you choose the cap on each secondary objective yourself. In the lexicographic approach, that cap is set exactly equal to the previous stage's optimal value. Nothing more, nothing less.

The order of objectives matters enormously. Swapping two priorities can change the final solution completely. That ordering should come from the real business logic, not from an analyst's personal guess.

## Mathematical Formulation

Suppose we have $k$ objective functions ranked by priority: $f_1, f_2, \dots, f_k$. The feasible region of the problem is $X$.

The first stage solves only the most important objective:

$$ z_1^{*} = \min_{x \in X} f_1(x) $$

Every later stage repeats the same pattern, adding one more constraint:

$$ z_i^{*} = \min_{x \in X} f_i(x) \quad \text{s.t.} \quad f_j(x) = z_j^{*} ,\ \ j = 1, \dots, i-1 $$

This continues until $i=k$. The final solution is the $x$ obtained at the very last stage. In practice, to avoid numerical issues, a small allowed tolerance is often used instead of an exact equality:

$$ f_j(x) \le z_j^{*} + \delta_j $$

where $\delta_j$ is a very small number close to zero.

![A two-step ladder of priority objectives in lexicographic optimization: each step only opens once the step above stays untouched](./lexicographic-optimization-or-tools-en-mid.webp)

## A Worked Example

A distribution company has eight parcels to deliver today. Each vehicle can carry four parcels. Two priority objectives are defined. The first minimizes the number of vehicles used. The second minimizes the total distance traveled.

The first stage only minimizes vehicle count. With eight parcels and a capacity of four per vehicle, at least two vehicles are needed: $z_1^{*}=2$.

Among all two-vehicle assignments, though, several different options exist. The table below shows three possible options and their distances:

| Option | Vehicle 1 (parcels) | Vehicle 2 (parcels) | Total distance (km) |
|---|---|---|---|
| A | 1,2,3,4 | 5,6,7,8 | 62 |
| B | 1,2,5,6 | 3,4,7,8 | 47 |
| C | 1,3,5,7 | 2,4,6,8 | 55 |

All three options use exactly $z_1^{*}=2$ vehicles. Yet their distances range from 47 to 62 kilometers. The second lexicographic stage, holding vehicle count fixed at two, picks option B as the final answer: $z_2^{*}=47$.

## Room for Academic and Research Work

One interesting research direction is the sensitivity of the final solution to objective order. For the same problem, different orderings of the same objectives change the outcome. Total cost or final fairness can shift by very different amounts.

A second direction combines the lexicographic method with smart tolerances. Instead of an exact equality at each stage, the earlier objective could be allowed to worsen slightly. This small sacrifice is traded for a much larger gain in the next objective. Automatically choosing that allowed tolerance is still an open problem.

A third direction is scalability on large instances. As the number of objectives or the problem size grows, solving the model repeatedly becomes computationally expensive. Combining the lexicographic approach with solver warm-start techniques is a fresh and practical research topic.

## Python Implementation

The good news is that this method needs no expensive commercial solver. This example's model has integer variables and logical constraints. For such a model, [OR-Tools](https://developers.google.com/optimization) and specifically the [CP-SAT](https://developers.google.com/optimization/cp/cp_solver) solver is a free and highly capable choice.

The general idea is to write one function that builds the CP-SAT model for each stage. Every call also adds the constraints fixed by earlier stages.

The initial skeleton of that function starts like this:

```python
from ortools.sat.python import cp_model

def solve_stage(n_packages, n_vehicles_max, fixed_constraints=None):
    model = cp_model.CpModel()
    assign = {}
    for p in range(n_packages):
        for v in range(n_vehicles_max):
            assign[p, v] = model.NewBoolVar(f"x_{p}_{v}")

    used = [model.NewBoolVar(f"used_{v}") for v in range(n_vehicles_max)]
    for p in range(n_packages):
        model.AddExactlyOne(assign[p, v] for v in range(n_vehicles_max))
```

The remaining capacity constraints are written the same way. So are the link between `used` and `assign`, and the constraint carried over from the previous stage. These same CP-SAT modeling skills are taught as hands-on projects in the [Vehicle Routing with Python](/courses/vrp-python/) course.

## Summary

When your problem's objectives have a clear, non-negotiable priority order, lexicographic optimization is the right tool. It solves each objective in turn, keeping every earlier one untouched. Implementing it with OR-Tools and CP-SAT is simple and completely free.

## Frequently Asked Questions

<h3>When is lexicographic optimization better than a weighted sum of objectives?</h3>
<p>When the objectives are genuinely not equal in importance, and one must take absolute priority. A weighted sum always leaves room for an unwanted trade-off between objectives.</p>

<h3>Can the order of objectives be changed later?</h3>
<p>Yes, but the final solution changes completely. Reordering the objectives effectively defines a new decision problem, not just a re-tuned version of the same model.</p>

<h3>Which course teaches hands-on modeling with CP-SAT and OR-Tools?</h3>
<p>The <a href="/courses/vrp-python/" style="color:#2563EB; font-weight:bold;">Vehicle Routing with Python</a> course teaches exactly these CP-SAT modeling skills on real-world problems.</p>

<h3>Can this method be implemented for our own multi-objective problem?</h3>
<p>Yes. The number of objectives, the correct priority order, and the types of decision variables in your problem all shape the model design. For a tailored implementation on your own data, you can reach us through the <a href="/consultation/" style="color:#2563EB; font-weight:bold;">consultation</a> page.</p>

<!-- Paired with the Persian version: potential/lexicographic-optimization-or-tools/lexicographic-optimization-or-tools.md (same slug minus "-en"). This English file is a courtesy translation, not part of the site's publishing schema. -->
