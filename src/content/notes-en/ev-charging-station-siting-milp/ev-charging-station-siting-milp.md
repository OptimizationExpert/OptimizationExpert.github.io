---
title: "Siting EV Charging Stations: Where to Build, How Big?"
description: "How a mixed-integer linear programming model decides the location and capacity of fast EV charging stations at the same time as the distribution feeder capacity behind them."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./ev-charging-station-siting-milp_mini.webp"
minimalImageAlt: "Minimal icon of a substation connected to an EV charging station"
image: "./ev-charging-station-siting-milp.webp"
imageAlt: "A substation connected to several EV charging stations along a street, with covered and uncovered demand zones"
tags: ["Power Systems", "EV Charging Station", "Facility Location", "Mixed-Integer Linear Programming", "Distribution Network", "Optimization"]
---

A city wants to build ten fast-charging stations across town. The budget is limited, so stations can't go everywhere. Spread them too thin, and some neighborhoods end up with no coverage at all. Cluster them too tightly, and the local feeder might not have enough capacity. This is exactly the tension that city planners and utilities run into every day.

The core question has two parts. First, exactly where should the stations be built to cover the most driver demand? Second, how much capacity should each station have so it meets local demand without overloading the feeder that supplies it? These two decisions are usually made separately — but in practice, they're tightly coupled.

## Why This Isn't Just a Simple Siting Problem

In operations research, this is a well-known maximum-coverage facility location problem. The note on [siting ambulance stations](/en/notes/ambulance-location-mclp/) looks at exactly this same coverage logic for emergency response. There, though, the binding constraint is the number of ambulances and response time. Here, the binding constraint is the physical capacity of the electrical grid behind each station.

Every fast-charging station connects to a distribution feeder, and that feeder has a limited amount of remaining headroom for new load. If several high-power stations cluster on the same feeder, the feeder has to be upgraded — and that upgrade adds significant cost to the project. So a good siting model has to see this hidden cost too, not just the distance to the customer.

## Mathematical Formulation

Let $J$ be the set of candidate sites for building a station, and $I$ the set of demand zones. Each zone $i$ has a daily charging demand of $d_i$ kilowatt-hours. The binary variable $y_j$ indicates whether station $j$ is built, and the binary variable $x_{ij}$ indicates whether zone $i$ is covered by station $j$.

Every demand zone must be covered by exactly one station, within an allowed radius $R$:

$$
\sum_{j:\, dist_{ij}\le R} x_{ij} = 1 \qquad \forall i \in I
$$

A zone can only be assigned to a station that's actually built:

$$
x_{ij} \le y_j \qquad \forall i,j
$$

The installed capacity of each station is a continuous variable $q_j$. This capacity has to cover all of the demand assigned to that station:

$$
\sum_{i} d_i\, x_{ij} \le q_j \;\le\; Q_j^{max}\, y_j \qquad \forall j
$$

The key constraint in the model is the feeder capacity constraint. Each station $j$ connects to a specific feeder $f(j)$. The total installed capacity of all stations on a given feeder can't exceed that feeder's remaining headroom, unless an additional upgrade $u_s$ is made:

$$
\sum_{j:\, f(j)=s} q_j \;\le\; H_s + u_s \qquad \forall s \in S
$$

The objective function minimizes the total of the build cost, the capacity cost, and the feeder-upgrade cost:

$$
\min \; \sum_{j\in J} c_j\, y_j \;+\; c^{q}\sum_{j\in J} q_j \;+\; \sum_{s\in S} c^{u}\, u_s
$$

This model is a mixed-integer linear program with binary and continuous variables. For a mid-sized city, its size runs to a few hundred to a few thousand variables — well within reach of open-source solvers.

## Why This Matters

The growth of electric vehicles has made this decision more urgent than ever. A company like Tesla expands its own Supercharger network worldwide using exactly this siting logic: every new station has to cover demand along high-traffic routes while also having access to enough power. Pick the wrong location, and you get a long line at one station and unused capacity at another.

From the utility's side, every fast-charging station behaves like a small industrial consumer. If several stations are installed on an old feeder at the same time, the local transformer can become overloaded — distribution companies need to anticipate this new load in advance. A joint siting model is exactly what makes this coordination possible between the city, the station investor, and the utility.

![A substation with two charging stations within their coverage radius and one uncovered demand zone, along with a feeder-headroom indicator](./ev-charging-station-siting-milp-mid.webp)

## Research and Academic Potential

This problem has a fresh, relatively under-explored research space. One research direction is modeling the uncertainty of charging demand throughout the day, since the charging pattern at peak hours differs sharply from low-traffic hours.

Another direction combines this model with distribution-network expansion planning — deciding, at the same time, where to lay new feeders and where to build charging stations. A third direction adds a stationary battery storage unit to each station, which can hide the demand peak from the feeder's point of view. Each of these directions makes a good option for a thesis or paper.

## Implementation in Python

The good news is that this model doesn't need expensive software. The core model is a straightforward mixed-integer linear program. This class of problems can be written with [PuLP](https://coin-or.github.io/pulp/) or [Pyomo](https://www.pyomo.org/). Open-source solvers like [CBC](https://github.com/coin-or/Cbc) or [HiGHS](https://highs.dev/) solve it in a matter of seconds.

```python
import pulp

sites = ["A", "B", "C"]
zones = ["Z1", "Z2", "Z3", "Z4"]
demand = {"Z1": 120, "Z2": 90, "Z3": 150, "Z4": 80}
feeder_of = {"A": "F1", "B": "F1", "C": "F2"}
headroom = {"F1": 220, "F2": 200}
covers = {"Z1": ["A"], "Z2": ["A", "B"], "Z3": ["B", "C"], "Z4": ["C"]}
build_cost = {"A": 40000, "B": 35000, "C": 38000}
cap_cost, grid_cost, max_stations = 15, 60, 2

model = pulp.LpProblem("ev_siting", pulp.LpMinimize)
y = pulp.LpVariable.dicts("y", sites, cat="Binary")
x = pulp.LpVariable.dicts("x", [(i, j) for i in zones for j in covers[i]], cat="Binary")
q = pulp.LpVariable.dicts("q", sites, lowBound=0)
u = pulp.LpVariable.dicts("u", set(feeder_of.values()), lowBound=0)

model += (
    pulp.lpSum(build_cost[j] * y[j] for j in sites)
    + cap_cost * pulp.lpSum(q[j] for j in sites)
    + grid_cost * pulp.lpSum(u[s] for s in u)
)

for i in zones:
    model += pulp.lpSum(x[i, j] for j in covers[i]) == 1
    for j in covers[i]:
        model += x[i, j] <= y[j]

for j in sites:
    model += pulp.lpSum(demand[i] * x[i, j] for i in zones if j in covers[i]) <= q[j]
    model += q[j] <= 500 * y[j]

for s in u:
    model += pulp.lpSum(q[j] for j in sites if feeder_of[j] == s) <= headroom[s] + u[s]

model += pulp.lpSum(y[j] for j in sites) <= max_stations
model.solve(pulp.PULP_CBC_CMD(msg=False))

for j in sites:
    print(j, "build" if y[j].value() > 0.5 else "skip", q[j].value())
```

On this small example, the solver typically picks two sites on different feeders — spreading the load so it doesn't strain a single feeder. For a real network, all you need is to read the site and zone list from actual city data.

To compute real distances between each demand zone and each candidate site, the [NetworkX](https://networkx.org/) library is useful on top of the city's road network. For a closer look at feeder capacity and voltage drop, the [pandapower](https://www.pandapower.org/) library also provides distribution-network simulation. The <a href="/courses/advanced-power-system/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Advanced Power Systems Optimization</a> course covers exactly this kind of infrastructure-investment model with Python code.

The model's input data can be read from an Excel file or a CSV. That file should include the coordinates of the demand zones, the candidate sites, and the remaining headroom of each feeder. Once the model is solved, the output tells you exactly which site to build and at what capacity.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>Does this model only apply to large cities?</h3>
<p>No. Even a small industrial park or a small intercity road network benefits from this model. The model's size depends entirely on the number of candidate sites.</p>

<h3>Where should I start to learn this kind of power-grid infrastructure-investment modeling?</h3>
<p>The <a href="/courses/advanced-power-system/" style="color:#2563EB; font-weight:bold;">Advanced Power Systems Optimization</a> course teaches exactly these siting and grid-investment planning problems with Python code.</p>

<h3>Do we absolutely need real distribution-feeder data?</h3>
<p>The model's accuracy depends on the quality of the feeder capacity data. Without it, the model only optimizes demand coverage, not coordination with the electrical grid.</p>

<h3>What if we want to implement this model for our own city or company's network?</h3>
<p>Every city has its own traffic pattern and feeder capacity. To design a custom model fit to your actual data, you can raise the project details through <a href="/en/services/" style="color:#2563EB; font-weight:bold;">services</a>.</p>
