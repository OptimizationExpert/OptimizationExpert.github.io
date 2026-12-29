---
title: "Green Fleet Size and Mix VRP: Diesel or Electric?"
description: "The green fleet size and mix routing problem: choosing vehicle types, fleet size and delivery routes together to minimize both cost and carbon emissions."
pubDate: 2026-12-06
author: "dr-soroudi"
minimalImage: "./green-fleet-size-mix-vrp_mini.webp"
minimalImageAlt: "Minimal icon of a diesel truck and an electric van next to a delivery route"
image: "./green-fleet-size-mix-vrp.webp"
imageAlt: "A diesel truck and an electric van delivering on two different urban routes"
tags: ["Green Supply Chain", "Supply Chain", "Vehicle Routing", "Mixed Fleet", "OR-Tools", "CP-SAT"]
---

When a distribution company grows its delivery fleet, a simple decision becomes complicated. Should it buy more diesel trucks or switch to electric vans? Electric vans have cheaper energy costs and emit less carbon, but their range is limited and they need charging between routes. Diesel trucks have more range, but higher fuel costs and carbon penalties.

The **green fleet size and mix problem** models exactly this decision: how many vehicles of each type are needed, and which type drives each delivery route, decided together. It is the green version of a classic operations research problem, the **Fleet Size and Mix Vehicle Routing Problem** (FSMVRP).

It differs from [green fleet replacement planning](/en/notes/green-fleet-replacement-planning/), where only the timing of replacing a truck with an electric one is decided. Here the choice of vehicle type and the routing are solved in one model.

## Why This Matters

Many large logistics companies, including UPS, have moved part of their distribution fleet to electric vehicles. But the transition is never overnight or complete; in practice the fleet stays a mix of diesel trucks and electric vans for years. Every day, the fleet manager has to decide which route goes to which vehicle type.

Get this wrong and real costs rise. An electric van with limited range gets stuck on a long suburban route, while a diesel truck on a short urban route burns extra fuel and carbon. A fleet mix optimization model makes this assignment by precise calculation rather than the manager's guess.

Beyond cost savings, many cities restrict polluting vehicles in their centers. The right fleet mix can respect those restrictions automatically, simply by assigning routes inside the zone only to electric vehicles.

![Comparing the cost and carbon emissions of a diesel truck and an electric van on a delivery route](./green-fleet-size-mix-vrp-mid.webp)

## Mathematical Formulation

Let $N=\{0,1,\dots,n\}$ be the set of nodes, where node 0 is the depot and the rest are customers. $K$ is the set of vehicle types, for example diesel truck and electric van. The main decision variable $x_{ijk}$ is binary and indicates whether a type-$k$ vehicle travels from node $i$ to node $j$:

$$
x_{ijk} \in \{0,1\} \quad \forall (i,j) \in A,\ k \in K

$$

The objective minimizes the sum of three cost components: the fixed cost of using vehicles, the variable distance cost and the carbon cost.

$$
\begin{aligned}
&
\min \sum_{k \in K} F_k \sum_{j \neq 0} x_{0jk}\\
&+\,\sum_{k \in K} \sum_{(i,j) \in A} (c_k + p\, e_k)\, d_{ij}\, x_{ijk}

\end{aligned}
$$

Here $F_k$ is the fixed cost of using one type-$k$ vehicle, $c_k$ its variable cost per kilometer, $e_k$ its carbon emission factor and $p$ the price per kilogram of carbon.

The first constraint ensures each customer is served exactly once:

$$

\sum_{k \in K} \sum_{i \neq j} x_{ijk} = 1 \quad \forall j \in N \setminus \{0\}

$$

The second keeps inflow and outflow balanced at each node for each vehicle type:

$$

\sum_{i} x_{ijk} = \sum_{i} x_{jik} \quad \forall j \in N,\ k \in K

$$

Vehicle capacity and the electric van's limited range must also hold. Capacity is handled with a cumulative load variable $u_j$, as in the classic MTZ formulation:

$$

u_j \geq u_i + q_j - Q_k(1 - x_{ijk}) \quad \forall (i,j) \in A,\ k \in K

$$

For electric vans, a separate limit on the total distance of each route is added so that the route never exceeds battery range.

## Research Potential

The problem offers many research opportunities. One direction adds uncertainty in demand or travel time, turning the deterministic model into a two-stage stochastic program.

Another is true multi-objective optimization. Instead of converting carbon to cost with a fixed price, the [epsilon-constraint method](/en/notes/epsilon-constraint-bi-objective/) can map the whole cost–carbon Pareto front.

A third models charging infrastructure in more detail. An electric van may need a partial charge mid-route, which means combining this problem with the electric vehicle routing problem.

A fourth is scalability. For large fleets, exact solvers take a long time, and techniques such as [large neighborhood search](/en/notes/large-neighborhood-search-guide/) become necessary.

## Implementing It in Python

An important advantage is that the problem needs no expensive commercial solver; free, open-source Python tools handle it well. For small and medium instances, Google's [OR-Tools](https://developers.google.com/optimization), and especially its [CP-SAT](https://developers.google.com/optimization/cp/cp_solver) solver, is a good choice.

Instead of a separate model per vehicle type, Boolean arc variables labeled with the vehicle type can be used. Customer and depot coordinates can come from the company's real data.

```python
from ortools.sat.python import cp_model

model = cp_model.CpModel()

num_nodes = len(distance_matrix)
vehicle_types = ["diesel", "electric"]

# Arc variable: does a type-k vehicle travel from node i to node j?
arc = {}
for k in vehicle_types:
    for i in range(num_nodes):
        for j in range(num_nodes):
            if i != j:
                arc[i, j, k] = model.NewBoolVar(f"arc_{i}_{j}_{k}")

# Each customer is served exactly once
for j in range(1, num_nodes):
    model.Add(sum(arc[i, j, k] for i in range(num_nodes)
                   for k in vehicle_types if i != j) == 1)

# Capacity, electric range and the objective are added the same way.
```

This is only the model's skeleton; flow balance, capacity, electric range and the objective must be completed. For larger problems, [PuLP](https://coin-or.github.io/pulp/) is also a good option for a MILP formulation of the same problem.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

With vehicles based at more than one warehouse, the fleet decision is coupled with depot assignment, as in the [multi-depot vehicle routing problem (MDVRP)](/en/notes/multi-depot-vehicle-routing-problem/).

## Frequently Asked Questions

<h3>How is this problem different from ordinary green routing?</h3>
<p>In ordinary green routing, the fleet consists of one fixed vehicle type and only routes or speeds are optimized. In this problem, the type and number of vehicles are decisions themselves.</p>

<h3>Can the model run on a real fleet of several hundred vehicles?</h3>
<p>At that scale the exact solver slows down, and heuristics such as large neighborhood search are needed. The <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Vehicle Routing with Python</a> course (in Persian) also covers this kind of scaling.</p>

<h3>What should I do to implement this model on my company's real data?</h3>
<p>The best path is to start with a small instance and validate the model before scaling up. For a tailored implementation on your company's data and fleet, you can get help through <a href="/en/services/" style="color:#2563EB; font-weight:bold;">expert consulting</a>.</p>
