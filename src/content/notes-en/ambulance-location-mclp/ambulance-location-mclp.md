---
title: "Siting Ambulance Stations with Python"
description: "An introduction to the Maximum Covering Location Problem (MCLP) for siting ambulances and emergency stations, and solving it with open-source Python tools."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./ambulance-location-mclp-mini.webp"
minimalImageAlt: "A simple icon of an ambulance and its coverage circle on a map"
image: "./ambulance-location-mclp.webp"
imageAlt: "Conceptual map of demand zones, candidate ambulance stations, and response-time coverage circles"
tags: ["Healthcare Optimization", "Facility Location", "Crisis Management", "Mixed-Integer Linear Programming", "OR-Tools"]
---

Imagine you're the operations manager of a city's emergency services, and you have to decide where in the city to site ambulance stations. Your budget only allows for a limited number of stations, but the city has dozens of neighborhoods, each generating emergency calls at a different rate. If you site the stations poorly, an ambulance might fail to reach a high-demand neighborhood within the standard time window (say, 8 minutes), and that delay can be fatal. This is exactly the problem operations research calls the Maximum Covering Location Problem (MCLP): with a limited number of facilities, how do we cover the largest possible population or demand within an acceptable response-time radius?

What distinguishes MCLP from the classic [facility location problem](/en/notes/facility-location-problem/) is that there, the goal was minimizing the sum of construction and shipping costs, but here, shipping cost isn't in the objective function at all. Instead, a hard time or distance threshold is defined ("covered" or "not covered"), and the goal is to keep the largest possible demand inside that threshold using limited resources. This conceptual difference makes the mathematical model and its applications quite different from ordinary facility location, even though both belong to the broader family of location problems.

## Mathematical Formulation

Suppose we have a set of demand zones (say, neighborhoods or city blocks) indexed by $I$, each with a demand weight $w_i$ (for example, the average number of emergency calls per month), and a set of candidate locations for ambulance stations indexed by $J$. For each demand zone $i$, we define the set $N_i$ containing all candidate locations whose distance or travel time to $i$ is less than the standard response threshold $r$. The binary variable $x_j$ indicates whether station $j$ is opened, and the binary variable $y_i$ indicates whether zone $i$ is covered. With the constraint that we can only open $p$ stations, the model is written as follows:

$$
\max \; \sum_{i \in I} w_i y_i
$$

Subject to:

$$
\sum_{j \in N_i} x_j \geq y_i \quad \forall i \in I
$$

$$
\sum_{j \in J} x_j = p
$$

$$
x_j, y_i \in \{0, 1\}
$$

The first constraint says zone $i$ can only be considered covered ($y_i=1$) if at least one station within its response radius is opened; the second constraint enforces the budget ceiling, or the allowed number of stations. Because the objective function moves in the direction of maximizing $y_i$ and each $y_i$'s coefficient is positive, the solver automatically pushes these variables toward one as far as the constraints allow, without needing to explicitly declare them binary (in practice, $y_i$ can even be left continuous between zero and one, and the same integer solution is obtained).

## Why This Matters

In many countries, national emergency standards set a specific response-time target (for example, reaching 90% of critical calls in under 8 minutes), and municipalities or emergency organizations are required to show that their station layout meets that standard. The MCLP model translates exactly this question into mathematical language, letting managers demonstrate, before any costly decision (like buying land or hiring staff), which station layout covers the largest population within the standard time.

This same framework extends well beyond ambulances: siting fire stations, siting relief bases after an earthquake or flood, deploying relief drones, and even deciding where to place surveillance cameras or emergency charging points are all variations of this same maximal-coverage problem. As a result, investing in a solid understanding of this model pays off well for anyone working in healthcare, urban safety, or crisis management.

Another important point is that the simple MCLP model assumes an ambulance is always available whenever it's within the coverage zone, but in reality ambulances might be busy serving another call. This limitation has led to more advanced versions of the model being used in practice, which we touch on below.

On the other side, ambulance station location directly affects their service cost and time, as shown in the figure below:

![Optimal ambulance routing using Python](./vrp-ambulance.webp)

Once station locations are determined, the next decision is in what order and at what time each ambulance should serve calls — this is exactly what's examined in detail in the note on [the time-dependent vehicle routing problem](/en/notes/time-dependent-vrp/) and the <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">routing and scheduling with Python</a> course.

## Research and Academic Potential

Coverage location is one of the most active subfields of operations research applied to healthcare. The base MCLP model makes a simple assumption (if an ambulance is within range, it's always available), but more advanced versions like the Maximum Expected Covering Location Problem (MEXCLP) also account for the probability that each ambulance is busy, optimizing "reliable" coverage; these typically lead to nonlinear integer programming or stochastic programming models that still leave plenty of room for research work.

Another research direction is dynamic ambulance location and relocation throughout the day, where ambulances must be repositioned to match changing call patterns at different hours; this problem is often combined with reinforcement learning or multi-stage optimization.
For students interested in stochastic modeling, uncertainty, or combining optimization with simulation, this field is a rich and thoroughly current option for a thesis or paper, especially since real emergency-center data in many countries (including Iran) hasn't yet been well analyzed from this angle.

## Implementing It in Python

The good news is that solving the MCLP, even at city scale with hundreds of demand zones and dozens of candidate locations, doesn't require expensive commercial software. Google's [OR-Tools](https://developers.google.com/optimization) library (particularly its CP-SAT module) and the [PuLP](https://coin-or.github.io/pulp/) library paired with the free [CBC](https://github.com/coin-or/Cbc) or [HiGHS](https://highs.dev/) solver handle these binary models with ease. To compute real distance or travel time between zones and candidate locations (rather than straight-line map distance), the [NetworkX](https://networkx.org/) library on the city's street-network graph is a good tool.

To make this concrete, let's build a small example: a municipality wants to open only two of four candidate ambulance-station locations (Center, North, South, East) to maximize coverage of five demand zones with different weights. The table below shows each zone's demand weight and the candidate locations within its response radius:

| demand_zone | weight | candidates_in_range |
|---|---|---|
| Zone1 | 120 | Center, North |
| Zone2 | 80 | North, East |
| Zone3 | 150 | Center, South |
| Zone4 | 60 | South |
| Zone5 | 90 | East |

The code below models and solves this problem with [PuLP](https://coin-or.github.io/pulp/) to determine which two stations should be opened to cover the most demand:

```python
import pulp

demand = {"Zone1": 120, "Zone2": 80, "Zone3": 150, "Zone4": 60, "Zone5": 90}
coverage = {
    "Zone1": ["Center", "North"],
    "Zone2": ["North", "East"],
    "Zone3": ["Center", "South"],
    "Zone4": ["South"],
    "Zone5": ["East"],
}
candidates = ["Center", "North", "South", "East"]
p = 2  # number of allowed stations

model = pulp.LpProblem("Ambulance_MCLP", pulp.LpMaximize)

x = {j: pulp.LpVariable(f"open_{j}", cat="Binary") for j in candidates}
y = {i: pulp.LpVariable(f"covered_{i}", cat="Binary") for i in demand}

# Objective: maximize covered demand
model += pulp.lpSum(demand[i] * y[i] for i in demand)

# A zone is covered only if at least one station in its range is open
for i in demand:
    model += y[i] <= pulp.lpSum(x[j] for j in coverage[i])

# Cap on the number of allowed stations
model += pulp.lpSum(x[j] for j in candidates) == p

model.solve(pulp.PULP_CBC_CMD(msg=False))

for j in candidates:
    if x[j].value() == 1:
        print(f"Station {j} is opened.")
```

Running this code, the [CBC](https://github.com/coin-or/Cbc) solver finds the best pair of stations in a fraction of a second — exactly the kind of decision that, in the real world, can mean saving several minutes off ambulance arrival time, and with it, saving lives.

This note examines station siting in its static form. For two more advanced versions of this same problem, see [ambulance dispatch with probabilistic coverage models](/en/notes/ambulance-dispatch-location-optimization/) and [dynamic ambulance relocation](/en/notes/ambulance-relocation-problem/).

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>What's the difference between coverage location (MCLP) and ordinary facility location?</h3>
<p>In ordinary facility location, the goal is minimizing the sum of the fixed cost of opening facilities and the shipping cost. In MCLP, shipping cost isn't in the objective function at all; instead, a hard time or distance threshold is defined, and the goal is to maximize the population covered within that threshold.</p>

<h3>Is this model only useful for ambulances?</h3>
<p>No. This same framework applies to siting fire stations, relief bases after natural disasters, relief drones, and any scenario where "response time" matters more than "shipping cost."</p>

<h3>Where should I start to learn how to model this kind of problem with Python?</h3>
<p>If you get familiar with the basics of mixed-integer linear programming and modeling location and routing problems in Python, modeling coverage problems like MCLP will be quite straightforward. The <a href="/courses/health-opt/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Optimization and Decision-Making for Health Systems with Python</a> course provides a solid foundation for working with this kind of network and location problem. If you need guidance implementing this model on your own city's or organization's real data, you can reach out through the <a href="/en/services/" style="color:#2563EB; font-weight:bold;">consulting</a> page.</p>
