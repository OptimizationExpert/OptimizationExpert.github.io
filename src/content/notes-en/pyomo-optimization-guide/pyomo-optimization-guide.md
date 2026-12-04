---
title: "Optimization with Pyomo: A Guide to Linear Programming Modeling"
description: "A complete guide to Pyomo for optimization modeling; from building a model and solving the transportation problem to sensitivity analysis with dual variables."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./pyomo-optimization-guide_mini.webp"
minimalImageAlt: "Minimal icon of a transportation network with two factories and two customers"
image: "./pyomo-optimization-guide.webp"
imageAlt: "A transportation network with two factories on one side and three customers on the other, with flow lines between them"
tags: ["Python", "Optimization", "Pyomo", "Linear Programming", "Transportation Problem"]
---

[Pyomo](https://www.pyomo.org/) is an open-source Python library for mathematical optimization modeling. With it you can write linear, integer, and nonlinear optimization problems and solve them with a variety of solvers. This note is your guide to getting started with Pyomo. Its main focus is a classic, widely used problem called the Transportation Problem.

Installing Pyomo takes a single command:

```bash
pip install pyomo
```

Besides Pyomo itself, you'll also need a solver. [CBC](https://github.com/coin-or/Cbc) and [HiGHS](https://highs.dev/) are two free, powerful options for linear and integer problems. You can see how to install these solvers in the note on [three practical ways to get a solver working with Pyomo](/en/notes/pyomo-solvers/).

## The Basic Structure of a Pyomo Model

Every Pyomo model is built from a few main pieces: sets, parameters, decision variables, an objective function, and constraints. The core object for building a model is `ConcreteModel`.

```python
from pyomo.environ import *

model = ConcreteModel()
model.x = Var(within=NonNegativeReals)
model.obj = Objective(expr=model.x**2 - 4*model.x)

solver = SolverFactory('cbc')
solver.solve(model)

print(value(model.x))
```

This example has only a single variable. In real problems, you usually define a whole set of variables over different indices. The transportation problem has exactly this indexed structure, which makes it a great starting point for learning how to model with Pyomo.

## The Transportation Problem: Problem Statement

Suppose a number of factories produce a good, and a number of customers have ordered it. Each factory has a limited production capacity, and each customer has a specific demand. The cost of shipping one unit of the good from each factory to each customer is also known in advance. The goal is to find the cheapest shipping pattern — one that respects every factory's capacity and meets every customer's demand.

This is one of the oldest and best-known problems in linear programming. Its two-sided structure — factories on one side, customers on the other — has made it the foundation for many larger supply chain models. A company like Unilever faces larger versions of exactly this problem every day in distributing consumer goods worldwide: which warehouse should ship to which store to minimize total shipping cost.

## Mathematical Formulation

Let $S$ be the set of factories and $C$ the set of customers. Factory $s$'s capacity is $Supply_s$, and customer $c$'s demand is $Demand_c$. Let $T_{c,s}$ be the cost of shipping one unit from $s$ to $c$. The decision variable $x_{c,s}$ is the quantity shipped from factory $s$ to customer $c$.

The model's objective is to minimize total shipping cost:

$$
\min \sum_{c \in C} \sum_{s \in S} T_{c,s} \, x_{c,s}
$$

The capacity constraint guarantees no factory ships more than it can produce:

$$
\sum_{c \in C} x_{c,s} \le Supply_s \qquad \forall s \in S
$$

The demand constraint guarantees every customer's need is fully met:

$$
\sum_{s \in S} x_{c,s} \ge Demand_c \qquad \forall c \in C
$$

![A transportation network: two factories with limited capacity on one side, three customers with specific demand on the other, and flow lines between them](./pyomo-optimization-guide-mid.webp)

## Full Implementation in Pyomo

Problem data can be read directly in code or from a CSV file. Here, for simplicity, we define the data directly in code; for larger problems, reading these same parameters from an Excel or CSV file with pandas is completely standard.

```python
from pyomo.environ import *

customers = ['customer1', 'customer2', 'customer3']
sources   = ['factory1', 'factory2']

supply = {'factory1': 350, 'factory2': 600}
demand = {'customer1': 300, 'customer2': 400, 'customer3': 150}

cost = {
    ('customer1', 'factory1'): 2.5, ('customer1', 'factory2'): 3.5,
    ('customer2', 'factory1'): 1.7, ('customer2', 'factory2'): 2.2,
    ('customer3', 'factory1'): 4.0, ('customer3', 'factory2'): 1.0,
}

model = ConcreteModel()
model.x = Var(customers, sources, domain=NonNegativeReals)

model.cost = Objective(
    expr=sum(cost[c, s] * model.x[c, s] for c in customers for s in sources),
    sense=minimize,
)

model.supply_con = ConstraintList()
for s in sources:
    model.supply_con.add(sum(model.x[c, s] for c in customers) <= supply[s])

model.demand_con = ConstraintList()
for c in customers:
    model.demand_con.add(sum(model.x[c, s] for s in sources) >= demand[c])

solver = SolverFactory('cbc')
solver.solve(model)

print(f"Optimal total cost: {value(model.cost):.1f}")
for c in customers:
    for s in sources:
        qty = value(model.x[c, s])
        if qty > 1e-6:
            print(f"{s} -> {c}: {qty:.0f} units")
```

The output of this model shows the exact shipping pattern: which factory should send how much to which customer. In this small example, the solver typically saturates the cheaper factory for each customer as much as possible, and only turns to the more expensive factory when it has to. You can see this same pattern in the image above: most of the active routes are the cheaper ones, and only a few of them are actually used.

## Sensitivity Analysis with Dual Values

One of the most powerful features of linear models is dual values. These values show how much the optimal total cost would change if a factory's capacity or a customer's demand changed by one unit. This value is also called the shadow price.

To turn this feature on in Pyomo, you need to add a `Suffix` before solving the model:

```python
model.dual = Suffix(direction=Suffix.IMPORT)
solver.solve(model)

for i, s in enumerate(sources, start=1):
    print(f"Shadow price of {s}'s capacity: {model.dual[model.supply_con[i]]:.2f}")
```

If a factory's shadow price is zero, that factory has spare capacity; increasing its capacity wouldn't lower total cost. If the shadow price is positive, that factory is a bottleneck, and every extra unit of capacity there reduces total cost by exactly that amount. This analysis is a valuable tool for deciding where to invest in capacity, without having to re-solve the model from scratch.

## Practical Notes

Switching solvers in Pyomo only takes changing a single string. For nonlinear problems, `SolverFactory('ipopt')` is used instead of CBC. For larger industrial problems, [HiGHS](https://highs.dev/) is usually faster than CBC, and it's free too.

Once you have real data from hundreds of factories and customers, manually defining the `cost` dictionary stops being practical. At that point, reading data from a CSV file with pandas and building Python dictionaries from it is the standard approach. Typical columns in such a file include the source name, destination name, unit cost, capacity, and demand.

## Summary

The transportation problem is an ideal starting point for learning Pyomo: it has a simple structure, a transparent mathematical formulation, and is exactly the pattern that many larger supply chain models are built from. If you want to practice these skills on more realistic problems like fleet routing and distribution networks, the Persian-language course on <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">supply chain and transportation optimization with Python</a> follows exactly this path.

For a deeper foundation in the mathematical modeling language itself, before moving into more specialized problems, the Persian-language course on <a href="/courses/optimization-modeling/" hreflang="fa" style="color:#2563EB; font-weight:bold;">mathematical modeling and optimization with Python</a> builds a solid base.

If you need [help with an optimization project](/en/services/) of your own, the services page is a good place to start.
