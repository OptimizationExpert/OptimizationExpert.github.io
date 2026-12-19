---
title: "Goal Programming in Pyomo: Balancing Multiple Targets"
description: "Goal programming turns each target into a deviation-based goal, balancing several conflicting objectives at once with Pyomo."
pubDate: 2026-12-18
author: "dr-soroudi"
minimalImage: "./goal-programming-pyomo_mini.webp"
minimalImageAlt: "A target icon with an arrow landing near, but not exactly on, its center"
image: "./goal-programming-pyomo.webp"
imageAlt: "Three simultaneous production goals -profit, overtime, and output- each with a target value and its actual deviation"
tags: ["Goal Programming", "Multi-Objective Optimization", "Pyomo", "Multi-Criteria Decision Making"]
---

When a real problem has several different objectives, satisfying every single one is rarely possible. A planner has to strike some balance between profit, time, and delivery commitments. Goal programming is built exactly for this situation. It turns each objective into a "goal" with a stated target value, then minimizes the distance from that target.

## Why This Problem Matters

A single objective function is rarely enough in the real world. A production manager cares about profit, about overtime hours, and about delivery commitments, all at once. These goals often conflict with each other.

A company like Unilever faces exactly this mix of goals when planning production at its factories. Higher profit sometimes requires more overtime. Cutting overtime, in turn, can put a customer delivery commitment at risk.

Common multi-objective methods, like the [epsilon-constraint technique](/en/notes/epsilon-constraint-bi-objective/), trace out the entire Pareto frontier. A real manager usually wants just one clear answer, not the whole frontier. They want to know: "given my goals, what's the best balance available?" Goal programming answers exactly that question.

## Framing the Problem

Suppose there are $m$ goals, each with a stated target value. Instead of a hard constraint, every goal becomes an equation with two deviation variables. Variable $n_k$ captures the shortfall below the target. Variable $p_k$ captures the surplus above it.

If a goal means reaching at least some value, like profit, only $n_k$ gets penalized in the objective. If a goal means staying under a cap, like overtime, only $p_k$ gets penalized. Sometimes both deviations are undesirable, for instance when a goal is an exact equality.

There are two main ways to combine these deviations. In weighted goal programming, every undesirable deviation gets a weight and they're all summed into one objective. In preemptive (lexicographic) goal programming, goals are ranked by priority. A lower priority is only considered once every higher priority is fully locked in. This second approach closely resembles [lexicographic optimization](/en/notes/lexicographic-optimization-or-tools/).

## Mathematical Formulation

For each goal $k=1,\dots,m$, one deviation equation is defined:

$$
f_k(x) + n_k - p_k = t_k, \qquad n_k, p_k \ge 0
$$

Here, $f_k(x)$ is goal $k$'s actual value in terms of the decision variables, and $t_k$ is its target value.

In weighted goal programming, the objective minimizes a weighted sum of the undesirable deviations:

$$
\min \; \sum_{k=1}^{m} \left( w_k^{-} n_k + w_k^{+} p_k \right)
$$

Weights $w_k^-$ and $w_k^+$ set each deviation's relative importance. If goal $k$ only needs its shortfall minimized, weight $w_k^+$ is set to zero, and vice versa.

In the preemptive version, several problems are solved in priority order instead of one combined objective. The first problem only minimizes the top-priority deviation. The second keeps that optimal solution fixed and minimizes the second-priority deviation. This pattern continues down to the last priority.

![Deviation variables n and p on either side of a target, with goal programming's core equation](./goal-programming-pyomo-mid.webp)

## A Numerical Example

A manufacturing unit makes two products, A and B. Product A earns $40 profit per unit; product B earns $30. Product A needs 1 labor hour per unit; product B needs 2. Regular labor capacity is 40 hours; overtime is possible but undesirable. Product A's production line is also capped at 15 units a day.

Three goals are defined. The first is reaching at least $1,000 in profit. The second is staying within the 40-hour regular capacity. The third is producing exactly 25 units, under a contractual commitment.

The model is solved with equal weights, so every unit of shortfall or surplus counts the same. The optimal solution looks like this:

| Goal | Target | Actual | Undesirable deviation |
|---|---|---|---|
| Profit ($) | at least 1,000 | 1,020 | no shortfall |
| Labor hours | cap 40 | 43 | $p_2=3$ |
| Production (units) | exactly 25 | 29 | $p_3=4$ |

The solver produces 15 units of A and 14 of B. Product A's limited capacity keeps all three goals from being hit exactly. Profit lands a bit above target; since only its shortfall is penalized, that extra profit is free. Both labor hours and production volume, though, run past their own targets. This is exactly the balance goal programming is built to find.

## Room for Academic Work

Choosing the weights in weighted goal programming is itself a serious challenge. Poorly chosen weights can push the solution toward favoring just one goal. Normalizing deviations, say by dividing by each goal's feasible range, and running sensitivity analysis on the weights are both active research areas.

A second direction combines goal programming with uncertainty. When a target value or the coefficients in $f_k(x)$ aren't deterministic, fuzzy or stochastic goal programming can be used instead. This combination still holds plenty of open research room.

A third direction is automatically eliciting priorities for the preemptive version. Instead of an analyst fixing priorities upfront, they can be drawn out interactively from the decision-maker's own preferences. This bridges goal programming with interactive multi-criteria decision-making methods.

## Python Implementation

This model runs entirely on free, open-source tools. Since the constraints and objective are linear here, the [CBC](https://github.com/coin-or/Cbc) solver through the [Pyomo](https://www.pyomo.org/) library is a solid fit. The general idea is defining deviation variables for each goal and adding its matching equation.

A basic skeleton of this model starts like this:

```python
from pyomo.environ import *

m = ConcreteModel()
m.xA = Var(within=NonNegativeIntegers, bounds=(0, 15))
m.xB = Var(within=NonNegativeIntegers)
m.n1 = Var(within=NonNegativeReals)  # profit shortfall against the goal
m.p2 = Var(within=NonNegativeReals)  # overtime against the goal

m.profit_goal = Constraint(expr=40*m.xA + 30*m.xB + m.n1 >= 1000)
m.hours_goal = Constraint(expr=m.xA + 2*m.xB - m.p2 <= 40)
m.obj = Objective(expr=m.n1 + m.p2, sense=minimize)
```

For simplicity, since only one direction of each goal matters here, its other deviation variable isn't defined at all. The third goal (where both directions matter) and the final weight tuning are written the same way. These are exactly the skills taught in the [Mathematical Modeling for Optimization Problems](/courses/optimization-modeling/) course.

## Conclusion

When a problem carries several conflicting objectives, goal programming offers a practical way to decide. Every objective becomes a goal with deviation variables attached. The solver then finds the best available balance across those deviations. That conceptual simplicity, combined with flexible weighting and prioritization, has made it a popular tool for industrial decision-making.

## Frequently Asked Questions

<h3>How does goal programming differ from the epsilon-constraint method?</h3>
<p>Epsilon-constraint traces the entire Pareto frontier. Goal programming skips the full frontier and goes straight for one balanced solution, based on each goal's target value.</p>

<h3>How do I choose between weighted and preemptive goal programming?</h3>
<p>If the goals are genuinely comparable, the weighted version is simpler. If some goals, like safety, are absolutely more important, the preemptive version guarantees their priority.</p>

<h3>Which course covers multi-objective modeling in more depth?</h3>
<p>The <a href="/courses/optimization-modeling/" style="color:#2563EB; font-weight:bold;">Mathematical Modeling for Optimization Problems</a> course covers exactly these foundational multi-objective modeling skills.</p>

<h3>Can the weights and priorities be tuned for our own business?</h3>
<p>Yes. Choosing weights and priorities depends entirely on your own decision-making structure. To fit them precisely to your real data, reach out through our <a href="/consultation/" style="color:#2563EB; font-weight:bold;">consultation</a> page.</p>

<!-- Paired with the Persian version: potential/goal-programming-pyomo/goal-programming-pyomo.md (same slug). This English file is a courtesy translation, not part of the site's publishing schema. -->
