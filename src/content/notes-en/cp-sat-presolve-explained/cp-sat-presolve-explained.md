---
title: "Presolve in CP-SAT: Why the Solver Gets Faster"
description: "How CP-SAT's presolve rewrites your model before search starts: bound tightening, redundant removal, and coefficient strengthening, explained with math."
pubDate: 2026-12-09
author: "dr-soroudi"
minimalImage: "./cp-sat-presolve-explained_mini.webp"
minimalImageAlt: "Minimal icon of several squares passing through a presolve funnel and shrinking in number"
image: "./cp-sat-presolve-explained.webp"
imageAlt: "An initial model with wide-range variables passing through a presolve funnel into a smaller, tighter model"
tags: ["CP-SAT", "OR-Tools", "Constraint Programming", "solver performance", "optimization"]
relatedCourses: ["vrp-python"]
relatedNotes: ["cpsat-scheduling-guide", "cp-sat-conflicting-constraints", "airline-crew-planning"]
hubCluster: techniques
---

You hand a scheduling model with a few thousand variables to the CP-SAT solver. Before a single search node even opens, the log shows something odd. The variable and constraint counts have suddenly dropped. Nothing is broken; this is the normal output of a step called presolve. This note shows exactly what presolve does. It also explains why it changes solve speed so much, and how you can control it in CP-SAT.

## Why This Matters

At industrial scale, model size is itself a threat. A company like Delta Air Lines builds crew and fleet scheduling models with tens of thousands of binary variables. If the solver had to search that raw space directly, even strong hardware would struggle. This is exactly where presolve steps in. Before the real search begins, it rewrites the model. Much of the hard work happens right here, cheaply and fast.

The practical difference is often dramatic. A real scheduling model may solve in a few minutes with presolve on. The same model, with presolve off, sometimes never finishes after hours. That is why understanding presolve matters for anyone working with [CP-SAT](https://developers.google.com/optimization/cp). It is a core skill, not a footnote you can skip.

## What Presolve Actually Does

Presolve is a sequence of mathematical transformations. It turns the model into an equivalent one that is smaller and tighter. "Equivalent" means the feasible set and the optimal value stay exactly the same. Only the representation handed to the solver gets simpler. Four main families of transformation repeat across CP-SAT and most modern solvers.

First, **bound tightening** shrinks a variable's domain through constraint propagation when it was larger than necessary. Second, **redundant elimination** removes a constraint that always holds, or a variable whose value is already fixed by other constraints. Third, **coefficient strengthening** is shown with a worked example below. Fourth, **probing** temporarily fixes a binary variable to zero or one and traces the logical consequences. If that assumption leads to a contradiction, the solver learns the model is infeasible before any real search. That is exactly the subject of the note [Conflicting Constraints in CP-SAT](/en/notes/cp-sat-conflicting-constraints/).

## Mathematical Formulation

The formal definition of presolve is simple. For a problem $\mathcal{P}$, presolve rewrites it into a problem $\mathcal{P}'$ such that:

$$
\begin{aligned}
&\text{Feasible}(\mathcal{P}) \;\leftrightarrow\; \text{Feasible}(\mathcal{P}')\\
&\text{and}\\
&\text{Opt}(\mathcal{P}) = \text{Opt}(\mathcal{P}')
\end{aligned}
$$

One of the simplest, most provable transformations is coefficient strengthening by greatest common divisor, or gcd. For a constraint of this form, with nonnegative integer variables:

$$

\sum_{i=1}^{n} a_i x_i \le b

$$

let $g = \gcd(a_1, a_2, \dots, a_n)$. Then the constraint above is exactly equivalent to this tighter one:

$$

\sum_{i=1}^{n} \frac{a_i}{g}\, x_i \;\le\; \left\lfloor \frac{b}{g} \right\rfloor

$$

This transformation drops no integer solution at all. It only compresses the right-hand side to the nearest achievable integer.

## A Worked Numeric Example

Consider the constraint below, with three nonnegative integer variables:

$$

4x_1 + 6x_2 + 8x_3 \le 15

$$

The greatest common divisor of the coefficients, $\gcd(4,6,8)$, equals 2. Following the rule above, we divide the right-hand side by the same number and round down: $\lfloor 15/2 \rfloor = 7$. The tighter, equivalent constraint becomes:

$$

2x_1 + 3x_2 + 4x_3 \le 7

$$

Every integer triple satisfying the first constraint satisfies the second, and the reverse holds too. But the solver now searches a smaller, denser space. Across thousands of such constraints in one model, these small reductions add up to a noticeably smaller problem overall.

![Transforming the original constraint into a gcd-strengthened constraint during presolve](./cp-sat-presolve-explained-mid.webp)

## Research and Academic Potential

Presolve remains one of the liveliest research areas in integer optimization. One open question is the best order to apply different presolve techniques. Since each technique changes the model the next one sees, ordering changes the final outcome. Another direction is learning to predict which presolve pass helps a given instance most.

A third direction looks at the interaction between presolve and symmetry breaking, since presolve sometimes destroys symmetries that would otherwise help. A fourth looks at presolve rules specific to scheduling constraints, such as optional interval variables and no-overlap. This area offers both strong theoretical depth and direct industrial relevance for a thesis.

## Python Implementation

The good news is that presolve in [OR-Tools](https://developers.google.com/optimization) is enabled by default, with no need for expensive commercial solvers. Using this same free, open-source CP-SAT, you can measure and compare the effect of presolve directly.

```python
from ortools.sat.python import cp_model

model = cp_model.CpModel()

# Building the same gcd-strengthened constraint example here
x1 = model.NewIntVar(0, 100, "x1")
x2 = model.NewIntVar(0, 100, "x2")
x3 = model.NewIntVar(0, 100, "x3")
model.Add(4 * x1 + 6 * x2 + 8 * x3 <= 15)

solver = cp_model.CpSolver()
solver.parameters.log_search_progress = True
# For comparison, try running once with presolve disabled:
# solver.parameters.cp_model_presolve = False
status = solver.Solve(model)
# The remaining constraints and objective are defined the same way
```

With `log_search_progress = True`, the solver reports exactly how many variables and constraints the model had before and after presolve. Comparing two runs, with and without presolve, is the best way to feel its real effect on solve time.

## Summary

Presolve is a free preprocessing pass that every CP-SAT model goes through before real search begins. Bound tightening, redundant removal, coefficient strengthening, and probing are its four main pillars. In large industrial models, this single step can be the difference between minutes and hours of solve time. Next time you see that sudden drop in constraint counts in the solver log, it will no longer feel like a mystery.

## Frequently Asked Questions

<h3>Is turning off presolve always a bad idea?</h3>
<p>Not always. Sometimes, for debugging or reproducing an exact behavior, you need to disable presolve temporarily. But for production runs on large models, presolve on is almost always faster.</p>

<h3>Can presolve ever change the correct answer?</h3>
<p>No. Every presolve transformation is backed by a mathematical proof of equivalence. The feasible set and the optimal value never change; only the representation handed to the solver gets simpler.</p>

<h3>Where should I start to go deeper on CP-SAT scheduling?</h3>
<p>The course <a href="/courses/vrp-python/" style="color:#2563EB; font-weight:bold;">Supply Chain and Transportation Optimization with Python</a> starts from these exact CP-SAT foundations and builds up to real models.</p>

<h3>What if my model is still slow even with presolve on?</h3>
<p>In that case the bottleneck is usually the model's structure or constraint types, not presolve itself. For a close look at your own model and a tailored implementation, you can book a <a href="/consultation/" style="color:#2563EB; font-weight:bold;">consultation</a>.</p>

<!-- Paired with the Persian version: potential/cp-sat-presolve-explained/cp-sat-presolve-explained.md. This English file is a courtesy translation, not part of the site's publishing schema. -->
