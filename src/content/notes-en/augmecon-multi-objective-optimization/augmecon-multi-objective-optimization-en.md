---
title: "Multi-Objective Optimization with AUGMECON"
description: "AUGMECON adds a slack variable to the epsilon-constraint method, removing weakly efficient solutions and speeding up a three-objective Pareto search."
pubDate: 2026-12-06
author: "dr-soroudi"
minimalImage: "./augmecon-multi-objective-optimization-en_mini.webp"
minimalImageAlt: "Minimal Pareto frontier chart with a weakly efficient point next to its corrected solution"
image: "./augmecon-multi-objective-optimization-en.webp"
imageAlt: "Conceptual chart of a three-objective Pareto frontier showing a weakly efficient point next to the AUGMECON-corrected solution"
tags: ["Multi-Objective Optimization", "Pareto Frontier", "AUGMECON", "Epsilon-Constraint", "Pyomo"]
---

The epsilon-constraint method is a simple tool for tracing the Pareto frontier. But once a problem has three objectives or more, that simplicity carries two hidden costs. Sometimes it produces a solution that isn't really on the strong Pareto frontier. Sometimes dozens of iterations just reproduce the same solution again. AUGMECON is a corrected version of this same technique that fixes both problems at once.

## Why This Problem Matters

Three- or four-objective optimization is far more common in practice than the two-objective case. A production planner wants lower cost, lower emissions, and faster delivery, all at the same time.

A company like Nestlé faces exactly this kind of multi-way trade-off when designing its global production and distribution network. Cutting transport cost usually comes with higher carbon emissions or slower delivery. A decision tool needs to show all three dimensions at once, not just two of them.

Once the number of objectives passes two, a plain epsilon sweep turns into a multi-dimensional grid. The number of required combinations grows fast, and solving the model becomes slow and expensive. AUGMECON is built to control exactly this combinatorial explosion.

## Framing the Problem

Suppose there are $p$ objective functions: $z_1, z_2, \dots, z_p$. One of them, say $z_1$, is maximized. Every other objective becomes a capped constraint with a variable bound $\varepsilon_k$. This is the core idea behind the [epsilon-constraint technique](/notes/epsilon-constraint-bi-objective/).

The plain version of this method has two weaknesses. First, some solutions only satisfy a constraint as a tight equality. But they aren't truly the best possible solution at that point; these are called weakly efficient solutions. Second, many of the tried $\varepsilon$ combinations reproduce the exact same solution as before. Those repeats are pure waste.

AUGMECON fixes both problems by adding auxiliary variables and one small correction term to the objective function. The idea was first published by Mavrotas in 2009.

## Mathematical Formulation

AUGMECON's core idea is turning each epsilon constraint into an equality. This is done with a non-negative auxiliary variable $s_k$:

$$ z_k(x) + s_k = \varepsilon_k, \qquad s_k \ge 0, \qquad k = 2, \dots, p $$

Those same auxiliary variables are then added to the main objective, with a very small coefficient:

$$ \max \; z_1(x) + \epsilon \sum_{k=2}^{p} \frac{s_k}{r_k} $$

Here, $r_k$ is objective $k$'s feasible range — its maximum minus its minimum over the whole feasible region. $\epsilon$ is a very small number, say between 0.001 and 0.000001. Dividing by $r_k$ puts every secondary objective on the same comparable scale.

This correction term forces the solver's hand. While maximizing $z_1$, it also pushes the auxiliary variables as large as possible. The result is a solution that sits on the strong Pareto frontier, without needlessly sacrificing any other objective.

Each solve's final $s_k$ value carries an extra bonus. A large $s_k$ means several of the next $\varepsilon_k$ grid values would reproduce this exact same solution. Those values can be skipped outright, jumping straight to the next useful combination. This is called the "bypass" technique, and it sharply cuts the number of solves needed.

![The bypass idea in AUGMECON: a large slack means several upcoming epsilon-grid steps need no re-solving](./augmecon-multi-objective-optimization-en-mid.webp)

## A Numerical Example

A manufacturing unit makes two products. Product one earns $70 profit and emits 28 kg of carbon per unit. Product two earns $50 profit and emits 10 kg per unit. Product one needs 0.2 overtime hours per unit; product two needs 0.5. Regular labor capacity caps twice the units of product one plus three times the units of product two at 60 hours. A delivery commitment also requires at least 20 total units produced.

The first objective maximizes profit. The second minimizes carbon emissions. The third minimizes overtime hours. This is the same two-objective production example seen earlier, now with a third objective added.

Computing $r_k$ first requires each secondary objective's feasible range. Emissions range from 200 to 840 kg here, so $r_2=640$. Overtime ranges from 4 to 10 hours, so $r_3=6$.

Sweeping $\varepsilon_2$ and $\varepsilon_3$ across these ranges builds part of the three-dimensional Pareto frontier below:

| Emissions cap $\varepsilon_2$ | Overtime cap $\varepsilon_3$ | Product 1 | Product 2 | Profit ($) | $s_2$ | $s_3$ |
|---|---|---|---|---|---|---|
| 840 | 10 | 30 | 0 | 2100 | 0 | 4 |
| 500 | 6 | 16 | 5 | 1370 | 2 | 0.3 |
| 400 | 7 | 11 | 9 | 1220 | 2 | 0.3 |
| 350 | 8 | 8 | 12 | 1160 | 6 | 0.4 |

The first row has $s_3=4$. That means the optimal solution won't change until $\varepsilon_3$ drops by at least 4 units. The intermediate grid steps in between can be skipped entirely — the same bypass technique explained above. Without this check, the solver would re-solve each one for nothing.

## Room for Academic Work

Computing the $r_k$ range itself isn't trivial in large problems. The standard approach builds a payoff table through lexicographic optimization of each objective, which itself takes several solves.

Another research direction is smarter grid-step selection. Instead of a uniform sweep, each solve's result can set the next step. Its slack value, in particular, drives the bypass technique described above. Pairing this idea with machine learning, to predict which grid regions hold new solutions, makes for a fresh and compelling research direction.

A third direction extends AUGMECON to stochastic, two-stage problems, where the $z_k$ values themselves aren't deterministic. This combination hasn't matured as much as the deterministic version, leaving good room for a thesis.

## Python Implementation

This method runs entirely on free, open-source tools. Since this example's model is mixed-integer linear, the [HiGHS](https://highs.dev/) solver through the [Pyomo](https://www.pyomo.org/) library is a solid fit. The general idea is writing a function that builds and solves the model for one $(\varepsilon_2,\varepsilon_3)$ pair.

A basic skeleton of that function starts like this:

```python
from pyomo.environ import *

def solve_for_epsilon(eps2, eps3, r2, r3, tiny_eps=1e-5):
    m = ConcreteModel()
    m.x1 = Var(within=NonNegativeIntegers, bounds=(0, 30))
    m.x2 = Var(within=NonNegativeIntegers, bounds=(0, 20))
    m.s2 = Var(within=NonNegativeReals)
    m.s3 = Var(within=NonNegativeReals)

    m.emission_eq = Constraint(expr=28*m.x1 + 10*m.x2 + m.s2 == eps2)
    m.overtime_eq = Constraint(expr=0.2*m.x1 + 0.5*m.x2 + m.s3 == eps3)
    m.obj = Objective(
        expr=70*m.x1 + 50*m.x2 + tiny_eps*(m.s2/r2 + m.s3/r3),
        sense=maximize)
```

The remaining regular constraints, solving the model, and extracting slack values for the bypass decision are written the same way. These are exactly the skills taught step by step in the [Mathematical Modeling for Optimization Problems](/courses/optimization-modeling/) course.

## Conclusion

When a problem has more than two objectives, a plain epsilon sweep isn't enough. AUGMECON adds one auxiliary variable and one small correction term to the model. That single change removes weak solutions and cuts the number of required solves. It has become the standard tool for industrial multi-objective optimization because of this combination.

## Frequently Asked Questions

<h3>Why is AUGMECON better than a plain epsilon-constraint sweep?</h3>
<p>Because a plain sweep can produce weakly efficient solutions and runs many redundant iterations. AUGMECON's small correction term fixes both problems at once.</p>

<h3>Does this method only work for linear models?</h3>
<p>No. Adding an auxiliary variable and a correction term doesn't depend on the problem type. Nonlinear or integer models work the same way, as long as the right solver is picked for that problem type.</p>

<h3>Which course covers multi-objective modeling in more depth?</h3>
<p>The <a href="/courses/optimization-modeling/" style="color:#2563EB; font-weight:bold;">Mathematical Modeling for Optimization Problems</a> course covers exactly these foundational multi-objective modeling skills.</p>

<h3>Can this method be adapted to our own real problem?</h3>
<p>Yes. The number of objectives, variable types, and problem scale all affect the best AUGMECON setup. To fit it precisely to your own data, reach out through our <a href="/consultation/" style="color:#2563EB; font-weight:bold;">consultation</a> page.</p>

<!-- Paired with the Persian version: potential/augmecon-multi-objective-optimization/augmecon-multi-objective-optimization.md (same slug minus "-en"). This English file is a courtesy translation, not part of the site's publishing schema. -->
