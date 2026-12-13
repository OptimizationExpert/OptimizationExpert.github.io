---
title: "Bike-Sharing Rebalancing: Routing to Balance a City"
description: "How route optimization rebalances bike-sharing station inventory intelligently: the mathematical model and a Python implementation with OR-Tools CP-SAT."
pubDate: 2026-12-06
author: "dr-soroudi"
minimalImage: "./bike-sharing-rebalancing-problem_mini.webp"
minimalImageAlt: "Minimal icon of a rebalancing van moving bikes toward an empty station"
image: "./bike-sharing-rebalancing-problem.webp"
imageAlt: "A full and an empty bike-sharing station with a rebalancing van moving bikes between them"
tags: ["Transportation Optimization", "Bike Sharing", "Vehicle Routing", "Urban Logistics", "OR-Tools"]
---

If you have used bike sharing in a big city, you know the experience. Sometimes the station near your home is overflowing with bikes; sometimes there is not a single bike to take. This imbalance is not random. Daily commuting patterns move bikes from residential neighborhoods to business districts, leaving full stations on one side of the city and empty ones on the other. Operators have to correct this imbalance every night, and that is exactly the problem this note looks at.

To do so, the operator runs a fleet of vans each night. Each van picks up bikes from full stations and drops them at empty ones, aiming to bring every station close to a target level, usually derived from the next day's demand forecast. But each van's capacity is limited and every kilometer costs money, so both the quantities moved and the order of station visits must be optimized together. In the literature this is the **Bike-Sharing Rebalancing Problem**.

The problem has two main versions: static and dynamic. In the static version, rebalancing happens once, usually in the middle of the night. In the dynamic version it happens during the day, alongside real demand, and has to react to changes in real time, which makes it much harder. Most large operators use a mix of both.

## Why This Matters in the Real World

Bike-sharing systems now run in hundreds of cities. Citi Bike in New York manages thousands of bike moves every day, and without smart route planning the cost of this operation rises sharply. Poor rebalancing also frustrates members: a user who keeps finding an empty or full station usually abandons the service, which hits the operator's revenue and reputation directly.

Optimizing rebalancing routes also reduces fuel and labor costs. In cities with hundreds of stations, even a ten percent reduction in distance driven produces significant savings, which makes the problem very attractive for commercial operators.

![Concept image of moving bikes between a full station and an under-stocked one with a rebalancing van](./bike-sharing-rebalancing-problem-mid.webp)

## Mathematical Formulation

The simplest form of the problem can be modeled as routing with pickups and deliveries. Suppose there are $n$ stations and one van with capacity $Q$. The binary variable $x_{ij}$ equals one if the van travels directly from station $i$ to $j$.

$$
\min \sum_{i} \sum_{j} c_{ij}\, x_{ij}

$$

This objective minimizes total route cost. The next constraint ensures each station is visited exactly once.

$$

\sum_{j} x_{ij} = 1 \qquad \forall i

$$

The van's load must stay within capacity at every moment. The variable $l_i$ is the van's load right after leaving station $i$.

$$

0 \le l_i \le Q \qquad \forall i

$$

In practice, the pickup or drop-off quantity at each station must also be added, usually the difference between current and target inventory. A simpler subproblem only decides how many bikes should move between each pair of stations; the Python section below shows that subproblem with an example. The full model then sets the van's visit order on top of those moves.

## Research Potential

The area still has a lot of room for research. Most classic papers study the static, deterministic case, but real demand changes constantly during the day, so dynamic rebalancing under demand uncertainty is an open direction. Combining machine learning for demand forecasting with route optimization has been a hot topic in recent years.

Other areas also deserve work: electric bikes or vans with battery limits, multi-depot and multi-van rebalancing, and fairness of bike access across neighborhoods. The problem can be a good master's thesis or paper topic, and its close link to the [generalized vehicle routing problem](/en/notes/generalized-vehicle-routing-problem/) widens the research space further.

## Implementing It in Python

No expensive software is needed; open-source Python tools are entirely sufficient. Google's [OR-Tools](https://developers.google.com/optimization) has a dedicated routing module for pickup and delivery problems that handles van capacity and multiple stations well. For the "how many bikes to move" subproblem, the library's CP-SAT module is also a very good fit.

```python
from ortools.sat.python import cp_model

# Current inventory and target level of each station
current = {"A": 6, "B": 1, "C": 3}
target = {"A": 3, "B": 4, "C": 3}
capacity = 4  # Van capacity per direct move

model = cp_model.CpModel()
stations = list(current)
move = {(i, j): model.NewIntVar(0, capacity, f"move_{i}_{j}")
        for i in stations for j in stations if i != j}

for i in stations:
    inflow = sum(move[j, i] for j in stations if j != i)
    outflow = sum(move[i, j] for j in stations if j != i)
    model.Add(current[i] - outflow + inflow == target[i])

model.Minimize(sum(move.values()))

solver = cp_model.CpSolver()
solver.Solve(model)
for (i, j), var in move.items():
    if solver.Value(var) > 0:
        print(f"{solver.Value(var)} bikes from station {i} to {j}")
```

This small model finds the minimum number of bike moves needed between stations. The next step sets the van's visit order over those moves, using the OR-Tools routing module or a library such as [NetworkX](https://networkx.org/). Input data can be read from an Excel or CSV file with each station's coordinates and inventory. For larger problems with hundreds of stations, open-source solvers such as [CBC](https://github.com/coin-or/Cbc) or [HiGHS](https://highs.dev/) are fast options alongside CP-SAT.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>Is bike-sharing rebalancing only relevant for big cities?</h3>
<p>No. Even smaller cities with a few dozen stations benefit from optimal rebalancing. Lower fuel and labor costs are valuable at any scale.</p>

<h3>Which course is good for learning these problems in more depth?</h3>
<p>The <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Vehicle Routing with Python</a> course (in Persian) teaches routing problems like this one with OR-Tools.</p>

<h3>Can this model be implemented for a specific city or organization?</h3>
<p>Yes. To tune the model to your own city's or organization's real data, you can use <a href="/en/services/" style="color:#2563EB; font-weight:bold;">expert consulting</a>.</p>
