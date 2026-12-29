---
title: "Warehouse and Factory Location Optimization in Python"
description: "Spatial optimization for locating warehouses and factories: the facility location problem in supply chain design and how to solve it with Python tools."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./facility-location-problem-mini.webp"
minimalImageAlt: "Simple icon of a central warehouse and the customers around it"
image: "./facility-location-problem.webp"
imageAlt: "Conceptual map of candidate warehouse locations, customers, and chosen supply routes"
tags: ["Supply Chain", "Facility Location", "Constraint Programming", "OR-Tools"]
---

Imagine you're the supply chain manager at Danone France, and you have to decide where to build your regional warehouses. You have dozens of candidate cities, each with a different construction and upkeep cost, and hundreds of stores across the country that need daily deliveries from one of these warehouses.

The same question applies to factories and plants, and in operations research it is known as the **facility location problem**, a classic form of spatial optimization.

Build too few warehouses, and daily shipping costs to distant stores spiral out of control. Build a warehouse in every city, and fixed construction and maintenance costs multiply without necessarily saving anything on transport.

This tension between "the fixed cost of opening a facility" and "the variable cost of shipping goods to the customer" is exactly what operations research calls the **Facility Location Problem**.

![Conceptual map of candidate warehouse locations, customers, and chosen supply routes](./facility-location-problem.webp)

At first glance this might look simple — just pick a few points on a map — but as the number of candidate locations and customers grows, the number of possible configurations explodes. For twenty candidate locations alone, there are more than a million possible subsets of open or closed warehouses, and for each subset you still need to find the best customer-to-warehouse assignment. That's why facility location remains one of the classic, and still genuinely challenging, problems in supply chain network design.

## Mathematical Formulation

The standard, widely-used version of this problem is the **Capacitated Facility Location Problem**. Suppose we have a set of customers $I$ with known demand $d_i$, and a set of candidate warehouse locations $J$, each with a fixed opening cost $f_j$ and maximum capacity $Q_j$. The binary variable $y_j$ indicates whether warehouse $j$ opens, and the continuous variable $x_{ij}$ is the quantity shipped from warehouse $j$ to customer $i$. Let $c_{ij}$ be the cost of shipping one unit from $j$ to $i$. The problem can be written as:

$$
\min \; \sum_{j \in J} f_j y_j + \sum_{i \in I} \sum_{j \in J} c_{ij} x_{ij}
$$

subject to:

$$
\sum_{j \in J} x_{ij} = d_i \quad \forall i \in I
$$

$$
\sum_{i \in I} x_{ij} \leq Q_j y_j \quad \forall j \in J
$$

$$
x_{ij} \geq 0, \quad y_j \in \{0, 1\}
$$

The first constraint ensures every customer's demand is fully met. The second does two things at once: it enforces each warehouse's capacity cap, and if warehouse $j$ is never opened ($y_j = 0$), it blocks any shipment from it entirely. It's this interaction between binary decisions (whether to open) and continuous decisions (how to allocate) that turns the problem from a simple linear program into a computationally harder mixed-integer linear program (MILP).

## Why This Matters

Designing a warehouse and distribution-center network is one of the strategic decisions that directly shapes a company's operating costs for years to come. Unlike day-to-day decisions like shipment scheduling, these choices typically stay fixed for several years, and mistakes aren't easily undone. Large distributors, retail chains, and even e-commerce companies that need fast-delivery fulfillment centers near customers, all periodically re-solve this exact problem to keep pace with shifting demand patterns and market growth.

Interestingly, the same mathematical framework extends well beyond warehouses and goods: siting electric-vehicle charging stations, locating hospitals and emergency centers, placing telecom towers, and even positioning data centers in cloud networks are all different versions of this same facility location problem. That versatility is why it remains one of the most widely used operations research models in industry.

## Room for Academic and Research Work

Facility location is one of the oldest problems in operations research, yet it remains an active research area, because more realistic versions of it are still far from fully solved. **Multi-Echelon Facility Location**, where you simultaneously decide factory, central warehouse, and regional distribution-center locations; **Dynamic Facility Location**, which models decisions across multiple time periods; and **Robust Facility Location**, which accounts for uncertainty in future demand or shipping costs, are all serious topics for a thesis or research paper.

Another research direction getting a lot of attention these days is combining facility location with vehicle routing — deciding simultaneously where to build a warehouse and how to serve customers from it (this combination is called the **Location-Routing Problem**). If the exact timing of deliveries matters to you once warehouse locations are set, the note on [time-dependent vehicle routing](/en/notes/time-dependent-vrp/) looks more closely at that dimension. For students looking for a topic with a solid mathematical foundation, clear industrial application, and the ability to use real geographic data, this is a genuinely rich area.

## Implementation in Python

Facility location is usually solved with mixed-integer linear programming (MILP), but it can also be modeled with a constraint programming approach — one that sometimes offers simpler, more intuitive modeling for combinatorial problems with logical and nonlinear constraints. Google's open-source [OR-Tools](https://developers.google.com/optimization) library and its [CP-SAT](https://developers.google.com/optimization/cp/cp_solver) solver are among the strongest free tools for this. If you also want to analyze the distribution network after solving (say, checking allocated route lengths or plotting the network graph), the [NetworkX](https://networkx.org/) library is a good fit.

To make this concrete, let's build a small example for Danone France: the company has three candidate cities for a new warehouse (Paris, Lyon, and Marseille) and needs to supply four customer cities (Lille, Toulouse, Nice, and Strasbourg). The table below shows each candidate warehouse's fixed cost and capacity, and the per-unit shipping cost from each warehouse to each customer:

| candidate_warehouse | fixed_cost | capacity |
|---|---|---|
| Paris | 5000 | 800 |
| Lyon | 3500 | 500 |
| Marseille | 4000 | 600 |

| customer | demand |
|---|---|
| Lille | 300 |
| Toulouse | 250 |
| Nice | 200 |
| Strasbourg | 150 |

The code below uses [OR-Tools CP-SAT](https://developers.google.com/optimization/cp/cp_solver) to model and solve this problem, determining which warehouses should open and which warehouse serves each customer. Since CP-SAT works with integers, we model the per-unit shipping cost as an integer quantity allocated to each customer rather than a continuous variable:

```python
from ortools.sat.python import cp_model

warehouses = {"Paris": (5000, 800), "Lyon": (3500, 500), "Marseille": (4000, 600)}
customers = {"Lille": 300, "Toulouse": 250, "Nice": 200, "Strasbourg": 150}

# per-unit shipping cost from each warehouse to each customer
cost = {
    ("Paris", "Lille"): 2, ("Paris", "Toulouse"): 6, ("Paris", "Nice"): 8, ("Paris", "Strasbourg"): 4,
    ("Lyon", "Lille"): 7, ("Lyon", "Toulouse"): 4, ("Lyon", "Nice"): 3, ("Lyon", "Strasbourg"): 6,
    ("Marseille", "Lille"): 9, ("Marseille", "Toulouse"): 3, ("Marseille", "Nice"): 2, ("Marseille", "Strasbourg"): 8,
}

model = cp_model.CpModel()

# y[w] = 1 if warehouse w opens
y = {w: model.NewBoolVar(f"open_{w}") for w in warehouses}
# x[w, c] = quantity shipped from warehouse w to customer c
x = {
    (w, c): model.NewIntVar(0, min(warehouses[w][1], customers[c]), f"ship_{w}_{c}")
    for w in warehouses for c in customers
}

# every customer's demand must be fully met
for c, d in customers.items():
    model.Add(sum(x[w, c] for w in warehouses) == d)

# warehouse capacity, and shipments only from open warehouses
for w in warehouses:
    model.Add(sum(x[w, c] for c in customers) <= warehouses[w][1]).OnlyEnforceIf(y[w])
    model.Add(sum(x[w, c] for c in customers) == 0).OnlyEnforceIf(y[w].Not())

# objective: fixed cost of opening warehouses + shipping cost
model.Minimize(
    sum(warehouses[w][0] * y[w] for w in warehouses)
    + sum(cost[w, c] * x[w, c] for w in warehouses for c in customers)
)

solver = cp_model.CpSolver()
status = solver.Solve(model)

if status in (cp_model.OPTIMAL, cp_model.FEASIBLE):
    for w in warehouses:
        if solver.Value(y[w]) == 1:
            print(f"Warehouse {w} opens.")
```

Running this code, the [CP-SAT](https://developers.google.com/optimization/cp/cp_solver) solver finds the best combination of open warehouses and customer assignments in a fraction of a second — the same kind of decision that, in the real world, can save a company like Danone France millions of euros a year in operating costs.

> **Note:** if you'd like to see the same model with a mixed-integer linear programming (MILP) approach instead, you can use the [PuLP](https://coin-or.github.io/pulp/) library with the [CBC](https://github.com/coin-or/Cbc) solver; the model logic is identical, only the way variables and constraints are defined in the constraint-programming framework differs slightly.

## Frequently Asked Questions

<h3>How is facility location different from vehicle routing?</h3>
<p>Facility location is about the strategic decision of "where to build a warehouse," while vehicle routing (VRP) is about the operational decision of "how to serve customers with the vehicles you have." In practice these two problems are often linked, and are sometimes modeled together as a combined Location-Routing problem.</p>

<h3>Is this model worth it for small companies too?</h3>
<p>Yes. Since tools like <a href="https://developers.google.com/optimization">OR-Tools</a> and its CP-SAT solver, or alternatively <a href="https://coin-or.github.io/pulp/">PuLP</a> and <a href="https://github.com/coin-or/Cbc">CBC</a>, are completely free and open-source, even a small distribution company with a handful of candidate cities can make a mathematically rigorous location decision without any license cost. If you'd like help applying this model to your own business data, you can get in touch through the <a href="/en/services/" style="color:#2563EB; font-weight:bold;">services page</a>.</p>

<h3>Where should I start if I want to learn to model this kind of problem in Python?</h3>
<p>Once you're comfortable with the basics of constraint programming and modeling network problems in Python, facility location becomes quite approachable. A good next step is the Persian-language course on <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">supply chain routing and optimization with Python</a>, which builds a solid foundation for this kind of network problem.</p>

If you need [help with an optimization project](/en/services/) of your own, that's a good place to start.
