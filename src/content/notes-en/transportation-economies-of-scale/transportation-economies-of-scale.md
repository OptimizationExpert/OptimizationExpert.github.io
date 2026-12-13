---
title: "Transportation With Economies of Scale and Volume Discounts"
description: "The transportation problem with tiered freight rates and volume discounts, from the MILP formulation to a Python model for distribution design."
pubDate: 2026-12-06
author: "dr-soroudi"
minimalImage: "./transportation-economies-of-scale_mini.webp"
minimalImageAlt: "Two trucks of different sizes; the small one with a high rate label and the large one with a lower rate"
image: "./transportation-economies-of-scale.webp"
imageAlt: "A central warehouse serving three stores with small and large shipments at different freight rates"
tags: ["Transportation", "Supply Chain", "MILP", "Distribution Network", "OR-Tools"]
---

A food distribution company sends dozens of shipments to different stores every week. Each lane has several shipping options: a small shipment pays a higher rate per tonne, while a larger one benefits from the carrier's volume discount. The logistics manager has to decide at the same time which warehouse ships to which store, and in what volume. The choice looks simple, but the tiered cost structure makes it complex.

This is an extension of the classic transportation problem. The simple model assumes a fixed cost per unit, independent of shipment size. In the real world, most carriers offer tiered rates: a shipment under forty tonnes pays a high rate, while one over forty tonnes pays a lower rate. That cost structure turns a simple linear program into a mixed-integer model.

## Why This Matters in the Real World

Ignoring volume discounts badly misjudges the real cost of transport. A company such as Walmart moves thousands of shipments a day between distribution centers and stores, and the size of each shipment directly affects total fleet cost. Consolidating several small orders into one larger shipment can sometimes save tens of percent on freight.

The topic is also tied directly to distribution network design. Which warehouse serves which store depends on the freight cost structure of each lane. The [facility location problem](/en/notes/facility-location-problem/) studies exactly this interaction between fixed costs and variable transport costs.

![Tiered freight cost structure: the rate per tonne steps down at each volume threshold](./transportation-economies-of-scale-mid.webp)

## Mathematical Formulation

Let $I$ be the set of origins (warehouses) and $J$ the set of destinations (stores). Warehouse $i$ has supply $s_i$ and destination $j$ has demand $d_j$. Each lane $(i,j)$ has a tiered freight cost function with $K$ rate levels, volume thresholds $q_0=0 < q_1 < \ldots < q_K$ and decreasing rates $c_1 > c_2 > \ldots > c_K$.

The variable $x_{ijk}$ is the quantity shipped on lane $(i,j)$ at rate level $k$, and the binary variable $y_{ijk}$ indicates whether the lane uses rate level $k$. The model minimizes total freight cost:

$$
\min \sum_{i \in I} \sum_{j \in J} \sum_{k=1}^{K} c_k\, x_{ijk}

$$

Each lane can activate only one rate level, and the quantity shipped at that level must stay between its two thresholds:

$$

q_{k-1}\, y_{ijk} \le x_{ijk} \le q_k\, y_{ijk} \qquad \forall i,j,k

$$

$$

\sum_{k=1}^{K} y_{ijk} \le 1 \qquad \forall i,j

$$

Warehouse capacity and store demand must also hold:

$$

\sum_{j \in J} \sum_{k=1}^{K} x_{ijk} \le s_i \qquad \forall i \in I

$$

$$

\sum_{i \in I} \sum_{k=1}^{K} x_{ijk} \ge d_j \qquad \forall j \in J

$$

This formulation prices a lane's entire volume at the rate of its active level, just like real freight contracts: once a shipment crosses a threshold, all of it is charged at the lower rate, not just the extra part. Mathematically the cost function is concave, because the marginal rate per unit falls as volume grows.

## Research Potential

The area has plenty of room for research. One direction considers uncertainty in each store's demand. A second combines the model with vehicle route choice, optimizing shipment size and delivery sequence together. A third models multi-year contracts with carriers, where the rate thresholds themselves are negotiated.

Another angle compares exact methods with heuristics on large networks. As the number of lanes and rate levels grows, the mixed-integer model grows quickly, and when an exact method stops being practical is an important question and a good thesis or paper topic. Adding the carbon cost of transport also brings the model close to green supply chain design.

## Implementing It in Python

Solving this model needs no expensive commercial solver. Google's [OR-Tools](https://developers.google.com/optimization), with its linear solver wrapper, handles this kind of mixed-integer model well, using open-source solvers such as [CBC](https://github.com/coin-or/Cbc) or [HiGHS](https://highs.dev/) behind the scenes. For more flexible modeling, [Pyomo](http://www.pyomo.org/) is also a good option.

Data can be read from an Excel or CSV file with the warehouses and stores, the supply and demand of each, and the thresholds and rates of each lane's tiers. The code below solves a simple version with two warehouses, three stores and two rate levels:

```python
from ortools.linear_solver import pywraplp

solver = pywraplp.Solver.CreateSolver("CBC")

origins = ["Warehouse A", "Warehouse B"]
destinations = ["Store 1", "Store 2", "Store 3"]
supply = {"Warehouse A": 120, "Warehouse B": 150}
demand = {"Store 1": 80, "Store 2": 90, "Store 3": 100}

# Rate levels per lane: (upper threshold in tonnes, rate per tonne)
tiers = [(40, 12.0), (200, 7.5)]

x, y = {}, {}
for i in origins:
    for j in destinations:
        for k, (cap, rate) in enumerate(tiers):
            prev_cap = tiers[k - 1][0] if k > 0 else 0
            x[i, j, k] = solver.NumVar(0, cap, f"x_{i}_{j}_{k}")
            y[i, j, k] = solver.IntVar(0, 1, f"y_{i}_{j}_{k}")
            solver.Add(x[i, j, k] >= prev_cap * y[i, j, k])
            solver.Add(x[i, j, k] <= cap * y[i, j, k])
        solver.Add(sum(y[i, j, k] for k in range(len(tiers))) <= 1)

for i in origins:
    solver.Add(sum(x[i, j, k] for j in destinations for k in range(len(tiers))) <= supply[i])

for j in destinations:
    solver.Add(sum(x[i, j, k] for i in origins for k in range(len(tiers))) >= demand[j])

solver.Minimize(
    sum(tiers[k][1] * x[i, j, k] for i in origins for j in destinations for k in range(len(tiers)))
)

status = solver.Solve()
if status == pywraplp.Solver.OPTIMAL:
    for i in origins:
        for j in destinations:
            shipped = sum(x[i, j, k].solution_value() for k in range(len(tiers)))
            if shipped > 0.01:
                print(f"{i} to {j}: {shipped:.1f} tonnes")
```

The output shows the best shipping mix from each warehouse to each store. As lanes and rate levels grow, the same structure of variables and constraints extends easily; just read each lane's rate table from the carrier's real data.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>Is this model only for large distribution companies?</h3>
<p>No. Any business facing several shipment-size options and tiered freight rates benefits from it. Even two or three simple rate levels produce noticeable savings.</p>

<h3>Which course teaches modeling distribution network decisions like this?</h3>
<p>The <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Vehicle Routing with Python</a> course (in Persian) covers the foundations of modeling allocation and distribution network problems like this one.</p>

<h3>Can this model be implemented specifically for our distribution network?</h3>
<p>Yes. The number of warehouses, each lane's rate levels and even fleet capacity constraints can all be set from your real data. We can review your project through <a href="/en/services/" style="color:#2563EB; font-weight:bold;">expert consulting</a>.</p>
