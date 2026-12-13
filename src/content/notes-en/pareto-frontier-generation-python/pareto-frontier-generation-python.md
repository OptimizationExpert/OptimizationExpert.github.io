---
title: "Generating the Pareto Frontier in Python"
description: "A step-by-step guide to generating the full Pareto frontier for a two-objective problem in Python, with dominance filtering and a worked example."
pubDate: 2026-12-06
author: "dr-soroudi"
minimalImage: "./pareto-frontier-generation-python_mini.webp"
minimalImageAlt: "Minimal chart of a few dominated points and a downward-sloping Pareto frontier"
image: "./pareto-frontier-generation-python.webp"
imageAlt: "Scatter plot of cost versus carbon emissions showing the Pareto frontier and dominated solutions"
tags: ["Multi-Objective Optimization", "Pareto Frontier", "Supply Chain", "Green Supply Chain", "OR-Tools", "CP-SAT"]
---

In many real decisions, a single objective is never enough. Cutting cost usually comes with a rise in some other measure, such as emissions. When two objectives genuinely conflict, there is no single "best solution." Instead, there is a set of optimal solutions called the Pareto frontier. This article shows how to generate that entire frontier systematically in Python.

## Why This Problem Matters

Multi-objective decision-making is a real industrial need, not a theoretical exercise. A supply chain manager wants lower cost, and also wants a smaller carbon footprint. These two goals are almost always in tension with each other.

A company like Unilever faces exactly this trade-off when designing its global production and distribution network. Cheaper production usually comes with higher carbon emissions. The decision-maker needs to see the full range of possible trade-offs, not just one arbitrary point on it.

Manually generating a handful of scattered solutions is not enough. If only a few random points get solved, the best trade-offs can easily be missed. A systematic method is needed, one that guarantees no better solution is left out.

## Framing the Problem

Suppose there are two objective functions, $Z_1$ and $Z_2$, both to be minimized. A solution is Pareto-optimal if no other solution can improve both objectives at once. Such a solution is also called non-dominated.

The set of all these solutions is the Pareto frontier. This article's goal isn't proving that definition — it's building a Python routine that finds this entire set. The core method is an epsilon-constraint sweep. One objective becomes the objective function, and the other becomes a constraint with a variable cap. The theory behind this method is covered in [this note on the epsilon-constraint technique](/en/notes/epsilon-constraint-bi-objective/). The focus here is its practical implementation in Python.

## Mathematical Formulation

The base model has two linear objective functions:

$$
Z_1(x) = \sum_i c_i x_i \qquad Z_2(x) = \sum_i e_i x_i

$$

The $x_i$ are the problem's decision variables. $c_i$ and $e_i$ are coefficients for two different criteria — say, cost and pollutant emissions. The constraint set $x \in \mathcal{X}$ captures the problem's physical limits.

In the epsilon-constraint method, the first objective is minimized while the second becomes a capped constraint:

$$

\min_{x \in \mathcal{X}} Z_1(x) \quad \text{s.t.} \quad Z_2(x) \le \varepsilon

$$

By sweeping $\varepsilon$ across the range between the minimum and maximum possible $Z_2$, the model is re-solved each time. Every solve produces one point of the Pareto frontier. The number of points depends on how many $\varepsilon$ values get tried.

One key detail is filtering the results. Some collected solutions may be dominated by another one, especially in integer problems. Before the final frontier is drawn, a dominance check must run over the whole set:

$$

x \text{ dominates } y \iff Z_1(x) \le Z_1(y) \text{ and } Z_2(x) \le Z_2(y) \text{, with at least one strict inequality}

$$

Only solutions with no dominance against them survive into the final Pareto frontier.

![The dominance concept on a Pareto frontier: a better solution eliminates its entire upper-right region](./pareto-frontier-generation-python-mid.webp)

## A Numerical Example

A small manufacturing unit makes two products. Product one costs \$50 to produce and emits 30 kg of carbon per unit. Product two is pricier, at \$80, but emits only 10 kg. Labor capacity caps twice the units of product one plus three times the units of product two at 60 hours. A delivery commitment also requires at least 20 total units produced.

Sweeping $\varepsilon$ over the emissions cap produces part of the Pareto frontier below:

| Product 1 units | Product 2 units | Total cost (\$) | Total emissions (kg) |
|---|---|---|---|
| 20 | 0 | 1000 | 600 |
| 15 | 5 | 1150 | 500 |
| 10 | 10 | 1300 | 400 |
| 5 | 15 | 1450 | 300 |
| 0 | 20 | 1600 | 200 |

This table is the Pareto frontier itself, not a single answer. The decision-maker can now pick how much extra cost is worth paying for each cut in emissions. In this example, every 100 kg emissions cut costs exactly \$150 more — a fixed, linear exchange rate.

## Room for Academic Work

Generating the Pareto frontier is itself a serious computational challenge in large-scale problems. When a problem has several hundred integer variables, a plain epsilon sweep may need hundreds of re-solves — slow and expensive.

One active research direction cuts down the number of required iterations. Methods like AUGMECON add a correction term to the objective function, removing duplicate or dominated solutions from the start. Another direction generalizes to more than two objectives. The one-dimensional $\varepsilon$ sweep then becomes a multi-dimensional grid, and combinatorial explosion sets in.

A third direction combines Pareto-frontier generation with machine learning. A learned model could predict which $\varepsilon$ values are likely to yield new, non-duplicate solutions, skipping wasted solves. This combination makes a strong thesis topic at the intersection of optimization and machine learning.

## Python Implementation

This method runs entirely on free, open-source tools. Since this example's variables are integers, the [CP-SAT](https://developers.google.com/optimization/cp/cp_solver) solver from [OR-Tools](https://developers.google.com/optimization) is a solid fit. The general idea is writing a function that builds and solves the model for one $\varepsilon$ value. That function is then called in a loop over several $\varepsilon$ values.

A basic skeleton of that function starts like this:

```python
from ortools.sat.python import cp_model

def solve_for_epsilon(epsilon):
    model = cp_model.CpModel()
    x1 = model.NewIntVar(0, 30, "x1")
    x2 = model.NewIntVar(0, 20, "x2")

    model.Add(2 * x1 + 3 * x2 <= 60)
    model.Add(x1 + x2 >= 20)
    model.Add(30 * x1 + 10 * x2 <= epsilon)  # emissions cap
    model.Minimize(50 * x1 + 80 * x2)
```

Solving the model, extracting the solution, and looping over different $\varepsilon$ values are all written the same way. At the end, a dominance filter runs over all collected solutions, and the result is plotted with [matplotlib](https://matplotlib.org/).

## Conclusion

When two objectives genuinely conflict, don't look for one single answer. Look for the whole Pareto frontier. An epsilon-constraint sweep, paired with a simple dominance filter, generates that frontier completely and reliably. The final call stays where it belongs, with the decision-maker.

## Frequently Asked Questions

<h3>Why use an epsilon sweep instead of simple weighted-sum combinations?</h3>
<p>Because simple weighting, in integer problems, can completely miss parts of the Pareto frontier. The epsilon sweep doesn't have that problem, and it also finds non-convex points on the frontier.</p>

<h3>Does this method work for more than two objectives?</h3>
<p>Yes, but the number of required iterations grows fast. For three or more objectives, methods like AUGMECON are usually more efficient than a plain sweep.</p>

<h3>Which course covers multi-objective modeling in more depth?</h3>
<p>The <a href="/courses/optimization-modeling/" style="color:#2563EB; font-weight:bold;">Mathematical Modeling for Optimization Problems</a> course covers exactly these foundational multi-objective modeling skills.</p>

<h3>Can this method be adapted to our own real problem?</h3>
<p>Yes. The number of objectives, the variable types, and the problem's scale all affect which Pareto-generation method fits best. To fit it precisely to your own data, reach out through our <a href="/consultation/" style="color:#2563EB; font-weight:bold;">consultation</a> page.</p>

<!-- Paired with the Persian version: potential/pareto-frontier-generation-python/pareto-frontier-generation-python.md (same slug minus "-en"). This English file is a courtesy translation, not part of the site's publishing schema. -->
