---
title: "Two-Stage Stochastic Optimization in Pyomo"
description: "Two-stage stochastic optimization separates today's decision from tomorrow's risk, weighing demand scenarios at once and solving the model in Pyomo."
pubDate: 2026-12-31
author: "dr-soroudi"
minimalImage: "./two-stage-stochastic-optimization-pyomo_mini.webp"
minimalImageAlt: "A minimal icon of one shared decision branching into three colored scenario paths"
image: "./two-stage-stochastic-optimization-pyomo.webp"
imageAlt: "Today's capacity decision branching into low, medium and high demand scenarios, each with its own recourse response"
tags: ["Stochastic Programming", "Uncertainty", "Pyomo", "Modeling Techniques", "Optimization"]
---

Many real decisions have to be made today, even though their final payoff depends on something that is still unknown. Production capacity has to be built right now; actual demand only becomes clear months later. Two-stage stochastic optimization is built exactly for this gap. It separates "here-and-now" decisions from "wait-and-see" decisions, then places both inside one combined mathematical model.

## Why This Problem Matters

Most classical optimization models assume every parameter is already known. In the real world, though, demand, prices, and even production costs are often uncertain.

A company like Coca-Cola, when setting packaging-line capacity ahead of the hot season, faces exactly this challenge. Capacity has to be ordered months in advance, while summer demand depends on weather and consumer behavior.

If a model only considers one average scenario, the answer is often fragile. Too little capacity means lost sales in a hot year. Too much capacity wastes money in an ordinary year. Two-stage stochastic optimization weighs several likely scenarios at once. It then finds a first-stage decision that performs well, on average, across every one of them.

## Framing the Problem

The problem splits into two kinds of variables. First-stage variables are the "here-and-now" decisions, such as how much capacity to build. These variables don't depend on any scenario, and they get fixed before the uncertainty is resolved.

Second-stage variables are the "wait-and-see" decisions: once the real scenario is known, how do we react? In the capacity example, that reaction can mean overtime to cover extra demand, or accepting some amount of lost sales. Every scenario carries its own values for these variables.

The key idea is "non-anticipativity." The first-stage decision must not depend on any specific scenario, since at decision time nobody yet knows which one will occur. In the formulation below, this constraint is built naturally into the variable structure itself.

## Mathematical Formulation

Let $K$ be the first-stage variable, such as capacity. The scenario set is written as $s \in S$, and each scenario has probability $p_s$. For each scenario, regular production $r_s$, overtime $o_s$, and lost sales $u_s$ are defined.

The objective adds the deterministic first-stage cost to the expected second-stage cost:

$$
\min_{K \ge 0} \; c_K K + \sum_{s \in S} p_s \left( c_r r_s + c_o o_s + c_u u_s \right)
$$

The constraints are written separately for every scenario $s \in S$:

$$
r_s + o_s + u_s = d_s, \qquad r_s \le K, \qquad r_s, o_s, u_s \ge 0
$$

Here, $d_s$ is scenario $s$'s demand. Since $K$ carries no scenario index, non-anticipativity holds automatically. This is exactly the structural detail that sets this model apart from a simple deterministic one.

![Two-stage structure: one shared decision K at the top, carrying no scenario index, branching into three scenarios with separate production, overtime, and shortfall variables below](./two-stage-stochastic-optimization-pyomo-mid.webp)

## A Numerical Example

Suppose capacity $K$ for a new production line has to be set. Three demand scenarios are considered. Low demand is 800 units with probability 0.3. Medium demand is 1,200 units with probability 0.5; high demand is 1,800 units with probability 0.2.

Capacity costs 10 per unit, regular production costs 5, overtime costs 9, and each unit of lost sales is penalized at 20. Overtime is capped at 300 units in every scenario.

Solving the model suggests an optimal capacity of $K^*=900$ units — not matched to the low, medium, or high scenario alone. The table below shows each scenario's response.

| Scenario | Demand | Regular production | Overtime | Lost sales |
|---|---|---|---|---|
| Low (p=0.3) | 800 | 800 | 0 | 0 |
| Medium (p=0.5) | 1,200 | 900 | 300 | 0 |
| High (p=0.2) | 1,800 | 900 | 300 | 600 |

The expected total cost is 17,640. The model prefers covering part of the high-demand scenario with overtime, and even some lost sales. Building enough capacity to leave it idle 80% of the time isn't a better choice. This is exactly the trade-off a simple deterministic model cannot see.

## Room for Academic Work

One common research direction is computing the "Value of the Stochastic Solution." This metric shows how much better the two-stage answer is compared with a simple deterministic model built on average scenario values.

A second direction is scalability. As the number of scenarios grows, the model becomes very large. Decomposition methods like Benders or Progressive Hedging are built exactly for solving these large models at industrial scale.

A third direction is generating the scenarios themselves. Instead of assuming a handful of manual scenarios, scenario-reduction methods or Monte Carlo sampling can build a smaller, representative set. That smaller set still captures the overall behavior of the uncertainty.

## Python Implementation

This model runs entirely on free, open-source tools. Since the problem is linear, the [HiGHS](https://highs.dev/) solver through the [Pyomo](https://www.pyomo.org/) library is a fast, free option. The general idea is defining one scenario set and writing constraints for every member of it.

A basic skeleton of this model starts like this:

```python
from pyomo.environ import *

scenarios = ["low", "medium", "high"]
prob = {"low": 0.3, "medium": 0.5, "high": 0.2}
demand = {"low": 800, "medium": 1200, "high": 1800}

m = ConcreteModel()
m.S = Set(initialize=scenarios)
m.K = Var(within=NonNegativeReals)
m.r = Var(m.S, within=NonNegativeReals)
m.o = Var(m.S, within=NonNegativeReals, bounds=(0, 300))

m.cap_link = Constraint(m.S, rule=lambda m, s: m.r[s] <= m.K)
```

The demand-balance constraint for each scenario, and the objective's weighted cost sum, are written the same way. Building models like this is exactly the skill taught in the [Uncertainty Modeling](/courses/uncertainty-modeling/) course.

## Conclusion

Two-stage stochastic optimization separates today's decision from tomorrow's response. The first-stage variable is set without knowing the real scenario. Second-stage variables react separately to each one. This simple structure turns the model into a powerful tool for capacity and investment decisions under uncertainty.

## Frequently Asked Questions

<h3>How does two-stage stochastic optimization differ from the newsvendor model?</h3>
<p>The newsvendor model has a closed-form formula for one simple decision. The two-stage model generalizes that same idea to several explicit scenarios and richer constraints, like capacity or overtime.</p>

<h3>How many scenarios are enough for a real model?</h3>
<p>It depends on how spread out the uncertainty is. Typically, somewhere between ten and a few hundred scenarios strikes a good balance between accuracy and solve time.</p>

<h3>Which course covers uncertainty modeling in more depth?</h3>
<p>The <a href="/courses/uncertainty-modeling/" style="color:#2563EB; font-weight:bold;">Uncertainty Modeling</a> course teaches exactly these foundational skills from the ground up.</p>

<h3>Can our own business scenarios be built into a model like this?</h3>
<p>Yes. Building real scenarios from your historical data, and tuning the model precisely, is entirely doable. Reach out through our <a href="/consultation/" style="color:#2563EB; font-weight:bold;">consultation</a> page to get started.</p>

<!-- Paired with the Persian version: potential/two-stage-stochastic-optimization-pyomo/two-stage-stochastic-optimization-pyomo.md (same slug). This English file is a courtesy translation, not part of the site's publishing schema. -->
