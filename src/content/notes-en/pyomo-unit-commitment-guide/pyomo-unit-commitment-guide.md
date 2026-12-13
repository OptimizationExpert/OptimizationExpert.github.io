---
title: "Unit Commitment with Pyomo: Two Modeling Approaches"
description: "A Unit Commitment reference covering both the classic binary formulation and Generalized Disjunctive Programming (GDP) with the hull transform, with full Pyomo code for each."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./pyomo-unit-commitment-guide_mini.webp"
minimalImageAlt: "Minimal icon of a thermal plant, a thermal plant with striped stacks, and a hydro dam"
image: "./pyomo-unit-commitment-guide.webp"
imageAlt: "Unit on/off commitment schedule for power generation units across time periods"
tags: ["Python", "Optimization", "Pyomo", "Power Systems", "Unit Commitment", "GDP"]
---

Unit Commitment is the problem of deciding, period by period, which generating units should be on or off and how much each should produce — a core scheduling problem covered in the <a href="/courses/advanced-power-system/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Advanced Power Systems</a> course. This note implements it twice with Pyomo: once with the classic binary formulation, and once with Generalized Disjunctive Programming (GDP) and the hull transform.

## Problem Statement and the Classic Formulation

In the classic formulation, each unit $n$ in period $t$ has an output $x_{n,t}$ and a binary on/off state $u_{n,t}$:

$$
\min \sum_{n \in N} \sum_{t \in T} \left( a_n x_{n,t} + b_n u_{n,t} \right)

$$

$$

\sum_{n \in N} x_{n,t} = d_t \qquad \forall t \in T

$$

$$

p_n^{min} \, u_{n,t} \le x_{n,t} \le p_n^{max} \, u_{n,t} \qquad \forall n \in N, \; \forall t \in T

$$

Here $a_n$ is the variable (per-unit output) cost, $b_n$ is the fixed cost of keeping unit $n$ on, and $d_t$ is demand in period $t$. Minimum up/down time, ramp rates, and maintenance periods are active areas of research built on top of this core formulation.

![Diagram of a GDP seasonal commitment schedule](./pyomo-unit-commitment-guide-mid.webp)

## Classic Implementation in Pyomo

```python
from pyomo.environ import *
import random

random.seed(2021)
N = 5  # number of generating units
T = 20  # number of time periods

units = [f"unit_{n}" for n in range(N)]
periods = list(range(T))

demand = {t: random.uniform(100, 200) for t in periods}
a = {n: random.uniform(20, 30) for n in units}
b = {n: random.uniform(100, 500) for n in units}
p_max = {n: 2 * sum(demand.values()) / (T * N) for n in units}
p_min = {n: 0.6 * p_max[n] for n in units}

model = ConcreteModel()
model.x = Var(units, periods, domain=NonNegativeReals)
model.u = Var(units, periods, domain=Binary)

model.cost = Objective(
    expr=sum(a[n] * model.x[n, t] + b[n] * model.u[n, t] for n in units for t in periods),
    sense=minimize,
)

model.demand_con = ConstraintList()
for t in periods:
    model.demand_con.add(sum(model.x[n, t] for n in units) == demand[t])

model.min_power = ConstraintList()
model.max_power = ConstraintList()
for n in units:
    for t in periods:
        model.min_power.add(model.x[n, t] >= p_min[n] * model.u[n, t])
        model.max_power.add(model.x[n, t] <= p_max[n] * model.u[n, t])

solver = SolverFactory('cbc')
solver.solve(model)

print(f"Optimal total cost: {value(model.cost):.1f}")
```

## Second Approach: Generalized Disjunctive Programming (GDP)

Instead of linking output to a binary variable through big-M constraints, GDP expresses the "off or on" choice directly as a disjunction between two logical blocks (`Disjunct`s), tied together with a `Disjunction`:

```python
from pyomo.environ import *
from pyomo.gdp import Disjunct, Disjunction

model = ConcreteModel()
model.x = Var(units, periods, domain=NonNegativeReals, bounds=(0, max(p_max.values())))

model.off = Disjunct(units, periods)
model.on = Disjunct(units, periods)

for n in units:
    for t in periods:
        model.off[n, t].c = Constraint(expr=model.x[n, t] == 0)
        model.on[n, t].c1 = Constraint(expr=model.x[n, t] >= p_min[n])
        model.on[n, t].c2 = Constraint(expr=model.x[n, t] <= p_max[n])

model.unit_state = Disjunction(
    units, periods,
    rule=lambda m, n, t: [m.off[n, t], m.on[n, t]],
)

model.demand_con = ConstraintList()
for t in periods:
    model.demand_con.add(sum(model.x[n, t] for n in units) == demand[t])

model.cost = Objective(
    expr=sum(a[n] * model.x[n, t] for n in units for t in periods)
    + sum(b[n] * model.on[n, t].indicator_var for n in units for t in periods),
    sense=minimize,
)

TransformationFactory('gdp.hull').apply_to(model)
solver = SolverFactory('cbc')
solver.solve(model)
```

`gdp.hull` rewrites each disjunction as an equivalent, tighter set of linear constraints — generally a stronger relaxation than the classic big-M formulation. `gdp.bigm`, the alternative transformation, is simpler and faster to build but gives a looser LP relaxation, which can mean a slower branch-and-bound search on harder instances.

## Practical Notes

Minimum up-time is commonly added with a sliding-window constraint: for every window of `min_up_time` consecutive periods starting right after a unit turns on, the unit's on-state must sum to at least one full window. A similar sliding window, built on the complement of the on/off variable, enforces minimum down-time. Both patterns extend naturally to either formulation above.

## Summary

Unit Commitment can be modeled either with the classic binary big-M formulation or with Generalized Disjunctive Programming. The classic approach is simpler to set up; GDP with `gdp.hull` often gives a tighter relaxation at the cost of a larger transformed model. Which one is faster in practice depends on instance size and structure, and is usually worth testing both ways.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.
