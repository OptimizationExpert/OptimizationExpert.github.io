---
title: "Hydrothermal Coordination: Joint Scheduling of Power Generation"
description: "Mathematical modeling of hydrothermal coordination for jointly scheduling a hydroelectric dam and a thermal plant, with an optimization formulation and a practical Pyomo implementation."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./hydrothermal-scheduling_mini.webp"
minimalImageAlt: "Simple icon of a hydroelectric dam and a thermal plant connected to the power grid"
image: "./hydrothermal-scheduling.webp"
imageAlt: "Hydrothermal coordination in joint power generation scheduling from a dam and a thermal plant"
tags: ["Power Systems", "Optimization", "Pyomo", "Energy Management", "Generation Scheduling"]
---

Suppose a grid operator controls both a hydroelectric dam and a thermal plant. The water in the dam's reservoir is free, but limited. The thermal plant's fuel is always available, but expensive. Every hour brings the same decision: how much of demand should be met with water, and how much with fuel? This is exactly the hydrothermal coordination problem — one of the oldest and most practical optimization problems in the power industry.

## What Is the Real Problem?

Releasing a lot of water from the reservoir today lowers thermal generation and fuel cost. But tomorrow there may not be enough water left for a peak-demand period. Hold the water back instead, and today's fuel bill goes up. This trade-off — between using water today and preserving its value for tomorrow — is the heart of the problem. The solution is a multi-period schedule that optimizes reservoir water use jointly with thermal generation.

## Why This Matters

Real power grids rarely rely on a single generation source. Most combine hydro, thermal, and sometimes renewable generation. A utility like the Tennessee Valley Authority in the US, with dozens of dams and several thermal plants, has faced exactly this problem for decades. A poor water-release decision is costly in either direction: water is wasted and more expensive fuel is needed later, or dams are drawn down too cautiously and today's fuel cost rises without reason.

This problem matters just as much in Iran, where many of the country's hydroelectric plants sit alongside gas- and steam-fired thermal plants as part of one integrated grid. The daily decision about how much reservoir water to release directly affects national fuel costs and even strategic water reserves. A good optimization model turns this decision from guesswork and personal experience into a transparent, defensible calculation.

## Mathematical Formulation

To build the model, the planning horizon is divided into several periods (hours or days, say). In each period we must decide how much water to release and how much the thermal plant should generate. The first key variable is the amount of water released in each period:

$$
R_t \quad \text{(water released in period } t \text{)}

$$

Reservoir storage at the end of each period must also be tracked, since today's storage affects tomorrow's capacity:

$$

S_t = S_{t-1} + I_t - R_t - Spill_t

$$

Here $I_t$ is the natural inflow into the reservoir, and $Spill_t$ is any overflow spillage. Reservoir storage must always stay between its minimum and maximum allowed levels:

$$

S_{\min} \le S_t \le S_{\max}, \qquad R_{\min} \le R_t \le R_{\max}

$$

Hydro power output is related to the water release by an approximately linear relationship:

$$

P^{hydro}_t = k \cdot R_t

$$

where $k$ is the water-to-electricity conversion coefficient, depending on the head (drop height) and turbine efficiency. Demand in every period must be covered exactly by the sum of hydro and thermal generation:

$$

P^{hydro}_t + P^{thermal}_t = D_t

$$

The objective is to minimize total thermal fuel cost over the entire planning horizon, not just a single period:

$$

\min \sum_{t} \left( a + b \cdot P^{thermal}_t + c \cdot \left(P^{thermal}_t\right)^2 \right)

$$

One more important constraint is needed: reservoir storage at the end of the horizon must not be too low. Otherwise the model would consume all the water today and place no value on the future beyond the planning horizon.

## A Simple Numerical Example

Consider a reservoir with an initial storage of 100 units. In the first period, demand is low and inflow is high, so the model stores water and accepts a slightly higher fuel cost. In the second period, demand peaks, and the stored water is exactly what's needed. The result is an intelligent release schedule, not a fixed rule like "release the same amount of water every day." This intelligent behavior is precisely what distinguishes an optimal schedule from an empirical one.

![Reservoir water balance in each time period, including inflow, release, and power generation](./hydrothermal-scheduling-mid.webp)

## Scope for Academic and Research Work

This problem is a rich bed for research. The deterministic version shown above assumes the water inflow is known in advance exactly. In the real world, however, river inflow is uncertain and depends on rainfall and snowmelt. Modeling this uncertainty with stochastic programming or robust optimization is a serious research direction.

Another direction is adding several cascaded reservoirs along a river, where the upstream reservoir's release becomes the downstream reservoir's inflow. Combining this problem with variable renewable sources like wind and solar is also a hot research topic today — reservoir water can act like a giant battery, offsetting fluctuations in renewable generation.

## Implementation in Python

The good news is that solving this problem doesn't require expensive software. With the open-source [Pyomo](https://www.pyomo.org/) library, the model can be written and solved with free solvers like [HiGHS](https://highs.dev/) or [IPOPT](https://coin-or.github.io/Ipopt/). If you're not sure which solver to choose, the note [three practical ways to use solvers in Pyomo](/en/notes/pyomo-solvers/) is a good guide — the same solver-selection logic applies here too.

The model's input is usually a simple table of demand and water-inflow forecasts for each period, which can be read from an Excel file. The basic Pyomo model structure starts like this:

```python
from pyomo.environ import *

model = ConcreteModel()
model.T = RangeSet(1, 24)  # 24-period horizon

model.R = Var(model.T, within=NonNegativeReals)      # water release
model.S = Var(model.T, within=NonNegativeReals)      # reservoir storage
model.Pthermal = Var(model.T, within=NonNegativeReals)

def water_balance_rule(m, t):
    prev_storage = m.S[t - 1] if t > 1 else S0
    return m.S[t] == prev_storage + inflow[t] - m.R[t]

model.water_balance = Constraint(model.T, rule=water_balance_rule)

# The remaining constraints (demand, reservoir limits) and the objective
# are defined the same way.
```

If you treat fuel cost as linear, the problem becomes a simple linear program, covered in the <a href="/courses/advanced-power-system/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Advanced Power Systems</a> course. If you treat cost as quadratic, you get a nonlinear problem that [IPOPT](https://coin-or.github.io/Ipopt/) handles well.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>Does this model only work for one dam and one thermal plant?</h3>
<p>No, the model generalizes easily to several dams and several thermal plants. Just add a second index for the plant number and write the demand constraint over the sum of all units.</p>

<h3>Why is a constraint needed on end-of-horizon storage too?</h3>
<p>Without this constraint, the model would consume all the reservoir's water to minimize today's cost, leaving nothing for periods beyond the planning horizon. This constraint preserves the future value of water in the model.</p>

<h3>If I want to implement this model for my own real power grid, where should I start?</h3>
<p>To learn similar power-system formulations systematically, the <a href="/courses/advanced-power-system/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Advanced Power Systems</a> course is a good starting point. For a custom implementation on your own grid's real data, you can also reach me through <a href="/en/services/" style="color:#2563EB; font-weight:bold;">services</a>.</p>
