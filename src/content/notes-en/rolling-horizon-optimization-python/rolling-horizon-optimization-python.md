---
title: "Rolling Horizon Optimization: Dynamic Planning in Python"
description: "We cover rolling horizon optimization with its mathematical formulation, a production planning example, and a Pyomo implementation in Python."
pubDate: 2026-12-15
author: "dr-soroudi"
minimalImage: "./rolling-horizon-optimization-python_mini.webp"
minimalImageAlt: "Minimal icon of a planning window overlapping across several time periods"
image: "./rolling-horizon-optimization-python.webp"
imageAlt: "A six-month production timeline with two overlapping planning windows shifting forward by one month, with month one marked as locked in"
tags: ["Rolling Horizon", "Pyomo", "production planning", "multi-period optimization", "dynamic planning"]
relatedCourses: ["optimization-modeling"]
relatedNotes: ["gams-to-python-production-inventory", "pyomo-optimization-guide", "pyomo-solvers"]
---

Most production planning models solve a multi-month horizon once, from start to finish. But actual demand each month rarely matches the original forecast exactly. If we build the plan once and follow it to the end, the very first forecast error makes it stale. Rolling horizon optimization solves exactly this problem. The idea is simple: solve the model over a short, limited window. Only the first period is actually implemented. Then, with fresh data in hand, we solve again, and the window slides forward by one period.

## Why This Matters

A company like Nestle plans food production against demand that shifts almost every week. A single fixed six-month plan is nearly useless for a business like that. Actual store-level demand always lands a bit above or below the original forecast.

The practical answer is repeated planning, not a one-shot plan. Advanced planning systems, or APS, in food, pharmaceutical, and automotive industries are built on exactly this principle. Every time new data arrives, the model is re-solved over the remaining horizon. Only the decision for the nearest period is actually carried out.

## Problem Framework

Suppose the full planning horizon spans $T$ periods, say the next six months. Instead of solving that entire horizon at once, we solve a shorter window of length $H$ periods, say three months. From that solution, we implement only the first period's decision.

Time then moves forward by one period. Demand data for the newly visible periods gets updated. The solve window also shifts forward by one period, and the same model is solved again. This cycle repeats until the full horizon is covered.

The key difference between a rolling horizon and a static plan is this repetition and updating. A static plan decides once. A rolling horizon keeps revising its decision as fresh data comes in.

## Mathematical Formulation

The base model is a standard multi-period production planning problem. The variable $x_t$ is the production quantity in period $t$. The variable $I_t$ is ending inventory in period $t$. The parameter $d_t$ is forecast demand for period $t$.

The inventory balance constraint ties these variables together:

$$
I_{t-1} + x_t - d_t = I_t \qquad \forall t \in \{1, \dots, H\}
$$

The capacity constraint caps monthly production:

$$
x_t \le Cap_t \qquad \forall t \in \{1, \dots, H\}
$$

The objective minimizes total production and holding cost across the window:

$$
\min \sum_{t=1}^{H} \left( c_t \, x_t + h_t \, I_t \right)
$$

This is exactly the same model you've seen in the note on [production and inventory planning](/en/notes/gams-to-python-production-inventory/). What makes rolling horizon different is how repeatedly we reuse this same model, not the formulation itself.

## A Worked Numeric Example

Suppose the full horizon is six months, but the solve window covers only three. In round one, the model sees months one through three. Forecast demand for these three months is 200, 220, and 210 units.

The solver finds the best production plan for all three months. But only month one's production is actually released to the factory floor. Months two and three remain, for now, just a draft.

Month one now ends. Its actual demand turned out to be 215 units, slightly above the 200-unit forecast. The solve window shifts forward too, now covering months two through four. Demand forecast for month four has also been updated.

The model is solved again, this time with month one's real outcome and month four's fresh forecast. The new plan for month two usually differs slightly from what round one had suggested. This small difference is exactly what's called plan nervousness.

![Inventory balance for one production period: opening inventory plus production minus demand equals ending inventory](./rolling-horizon-optimization-python-mid.webp)

## Research and Academic Potential

Rolling horizon remains an active research area in production planning and supply chains. One open question is choosing the right window length. Too short a window gives too little foresight. Too long a window raises solve time for no real benefit.

A second direction targets reducing plan nervousness. One common fix is freezing the first few periods, meaning near-term decisions no longer change on the next re-solve. A third direction combines rolling horizon with stochastic or robust optimization, to better handle demand uncertainty.

A fourth direction compares this method with Model Predictive Control from control engineering. Both ideas share one core principle: repeatedly solving over a moving horizon. That overlap is fertile ground for an interdisciplinary thesis.

## Python Implementation

The good news is that rolling horizon needs no expensive commercial solver. Using [Pyomo](https://www.pyomo.org/) and the free [HiGHS](https://highs.dev/) solver, this repeated-solve loop is straightforward to build.

The code structure has one function that builds the model, and an outer loop that advances the window. Below is the initial skeleton for both pieces.

```python
from pyomo.environ import *

def build_window_model(demand_window, capacity, hold_cost, prod_cost, opening_inv):
    model = ConcreteModel()
    periods = range(len(demand_window))
    model.x = Var(periods, domain=NonNegativeReals)
    model.I = Var(periods, domain=NonNegativeReals)

    model.balance = ConstraintList()
    prev_inv = opening_inv
    for t in periods:
        model.balance.add(prev_inv + model.x[t] - demand_window[t] == model.I[t])
        prev_inv = model.I[t]
    # The remaining capacity constraints and the objective are defined the same way
    return model

# Outer rolling-horizon loop: each round implements only the first period, then slides forward
current_inventory = 0
for start in range(total_periods - window_size + 1):
    window_demand = demand_forecast[start:start + window_size]
    model = build_window_model(window_demand, capacity, hold_cost, prod_cost, current_inventory)
    SolverFactory('highs').solve(model)
    # Only model.x[0] is actually implemented, and current_inventory gets updated
```

The key detail here is the separate `build_window_model` function. That separation lets us rebuild the model with fresh data on every round, without duplicating code.

## Summary

Rolling horizon optimization is a practical answer to a changing real world. Instead of one static, quickly outdated plan, the model keeps updating as fresh data arrives. This approach plays a central role across industries with unstable demand, from production planning to inventory management.

If you want to go deeper into the mathematical modeling foundations behind this method, here's a solid place to start. The Persian-language course on <a href="/courses/optimization-modeling/" hreflang="fa" style="color:#2563EB; font-weight:bold;">mathematical modeling and optimization with Python</a> covers exactly that ground.

## Frequently Asked Questions

<h3>How is rolling horizon different from a plain multi-period model?</h3>
<p>A plain model is solved once and stays fixed for the entire horizon. Rolling horizon solves the same model repeatedly with fresh data, implementing only the nearest decision each time.</p>

<h3>Does the plan always change between rounds?</h3>
<p>Not always, but it often changes a little. This is called plan nervousness. Freezing the first few periods is a common way to reduce it.</p>

<h3>Where should I start to go deeper on modeling problems like this?</h3>
<p>The Persian-language course on <a href="/courses/optimization-modeling/" hreflang="fa" style="color:#2563EB; font-weight:bold;">mathematical modeling and optimization with Python</a> starts from exactly these multi-period models.</p>

<h3>Can you help implement this method on my own business data?</h3>
<p>For building a rolling-horizon model tailored to your own planning horizon and real data, you can book a <a href="/consultation/" style="color:#2563EB; font-weight:bold;">consultation</a>.</p>

<!-- Paired with the Persian version: potential/rolling-horizon-optimization-python/rolling-horizon-optimization-python.md (same slug). This English file is a courtesy translation, not part of the site's publishing schema. -->
