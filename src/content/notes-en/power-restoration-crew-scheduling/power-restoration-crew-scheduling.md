---
title: "Power Grid Restoration After a Disaster: Routing and Scheduling Repair Crews"
description: "Combining routing and repair scheduling to dispatch a limited number of repair crews after a storm or earthquake, with critical facilities restored first."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./power-restoration-crew-scheduling_mini.webp"
minimalImageAlt: "Minimal icon of a utility repair truck heading toward a damaged power pole on a white background"
image: "./power-restoration-crew-scheduling.webp"
imageAlt: "Conceptual map of power grid restoration after a disaster, with a command center, two repair crews en route, damaged power poles, and a hospital marked as top priority"
tags: ["Power Restoration", "Disaster Management", "Crew Scheduling", "Vehicle Routing", "Combinatorial Optimization", "OR-Tools"]
---

A powerful storm has swept through the city. Dozens of power poles are down, and hundreds of thousands of customers are without electricity. The utility's repair crews need to spring into action as fast as possible — but resources are limited: the number of repair crews is fixed, and the number of damage sites is large. Which crew should go where, first? This simple question hides a genuinely hard combinatorial optimization problem.

This problem is called post-disaster restoration routing and scheduling. Every damaged site needs a specific repair time. Moving between sites costs both time and money. Some facilities — a hospital, a water treatment plant — carry a far higher priority than others. In radial distribution networks, repairing one point is sometimes a prerequisite for the next point coming back online. This mix of routing, scheduling, and precedence makes the problem harder than a plain vehicle routing problem (VRP).

## Mathematical Formulation

Let $N$ denote the set of damaged sites and $K$ the set of repair crews. Each site $i$ has a priority weight $w_i$ and a repair time $p_i$. The travel time between two sites $i$ and $j$ is $\tau_{ij}$. The variable $C_i$ is the completion time of the repair at site $i$. The objective is to minimize the weighted sum of completion times — that is, to give priority to critical facilities.

$$
\min \sum_{i \in N} w_i C_i
$$

Every site must be assigned to exactly one repair crew:

$$
\sum_{k \in K} x_{ik} = 1 \quad \forall i \in N
$$

If crew $k$ goes directly from site $i$ to site $j$, the following constraint enforces the time sequencing:

$$
C_j \ge C_i + \tau_{ij} + p_j - M(1-y_{ijk})
$$

Here $y_{ijk}$ is a binary variable indicating that crew $k$ went directly from $i$ to $j$. The value $M$ is a sufficiently large number, so the constraint is only active when $y_{ijk}=1$. When the network is radial, another constraint is needed as well: the completion time of the upstream point must come before the start time of the downstream point.

This precedence constraint is exactly the special feature of power distribution networks. Without it, the model might propose a sequence that is physically impossible.

## Why This Matters

Fast power restoration after a disaster has a direct impact on human life. Hospitals need power for life-critical equipment. Water treatment plants stop working without electricity. The faster power comes back, the lower the loss of life and economic damage. A company like Florida Power & Light, in the United States, grapples with this every tropical-storm season. Such a company has to coordinate thousands of repair crews within a few days, across an entire state.

Sometimes, before a repair crew can even reach a site, the road itself is blocked. In that case, [blocked roads need to be cleared of debris first](/en/notes/debris-clearance-arc-routing/) (in Persian). These two problems — debris clearance and power restoration — are often executed simultaneously and in coordination. Poor coordination between teams can delay power restoration by days. On the other hand, misallocating crews to the wrong priorities carries a real human cost.

## Research and Academic Potential

This area combines several classic branches of operations research. The literature sometimes calls it the "multiple traveling repairman problem," or k-TRP. The disaster-restoration version adds precedence and priority constraints on top. This combination hasn't matured to the same degree as the classic VRP. There's good room left here for a paper or a thesis.

One research direction is modeling uncertainty in repair times and damage extent. The actual damage is often unknown until a crew arrives on site. A second direction is coordinating several specialized crew types — say, an electrical crew and a tree-trimming crew. A third direction is machine learning to predict the location and severity of damage before crews are even dispatched. A fourth direction is dynamic models that revise the plan as new damage reports arrive.

![Priority-ordered sequence for repairing power feeders after a disaster, from the hospital feeder to the residential area](./power-restoration-crew-scheduling-mid.webp)

## Implementation in Python

The good news is that this model can be solved entirely with open-source tools. There's no need for expensive commercial software. Google OR-Tools' [CP-SAT](https://developers.google.com/optimization/cp/cp_solver) module is a great fit for this type of combinatorial problem. The [NetworkX](https://networkx.org/) library is also useful for modeling the radial network structure and the precedence constraints. The location data for damaged sites and each one's repair time can be read from a simple CSV file. That file should include columns for the site ID, priority, and estimated repair time.

```python
from ortools.sat.python import cp_model

# Sample data: five damaged sites and two repair crews
sites = ["hospital", "neighborhood_center", "zone_1", "zone_2", "substation"]
priority = {"hospital": 10, "neighborhood_center": 5, "zone_1": 2, "zone_2": 2, "substation": 4}
repair_time = {"hospital": 90, "neighborhood_center": 60, "zone_1": 45, "zone_2": 45, "substation": 70}
crews = ["crew_1", "crew_2"]
horizon = 600

model = cp_model.CpModel()
start, end, interval, presence = {}, {}, {}, {}

for s in sites:
    for k in crews:
        presence[s, k] = model.NewBoolVar(f"x_{s}_{k}")
        start[s, k] = model.NewIntVar(0, horizon, f"start_{s}_{k}")
        end[s, k] = model.NewIntVar(0, horizon, f"end_{s}_{k}")
        interval[s, k] = model.NewOptionalIntervalVar(
            start[s, k], repair_time[s], end[s, k], presence[s, k], f"iv_{s}_{k}")
    model.AddExactlyOne(presence[s, k] for k in crews)

for k in crews:
    model.AddNoOverlap([interval[s, k] for s in sites])

completion = {}
for s in sites:
    completion[s] = model.NewIntVar(0, horizon, f"C_{s}")
    for k in crews:
        model.Add(completion[s] == end[s, k]).OnlyEnforceIf(presence[s, k])

model.Minimize(sum(priority[s] * completion[s] for s in sites))

solver = cp_model.CpSolver()
solver.Solve(model)
```

This base model schedules crews so that repairing critical facilities — such as the hospital feeder — gets higher priority. To add realistic travel time between sites, you can use CP-SAT's circuit constraint. The radial-network precedence constraint can also be added with a simple restriction: `start[j] >= end[i]`.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>Why can't every crew simply be sent to the nearest damaged site?</h3>
<p>Proximity isn't always the right criterion. If the nearest site is a low-priority area and the hospital is a bit farther, priority should stay with the hospital. A weighted scheduling model makes exactly this kind of trade-off quantitatively.</p>

<h3>Do I need a strong background in optimization to learn this kind of modeling?</h3>
<p>Basic familiarity with Python programming is enough. The <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Vehicle Routing and Optimization with Python</a> course teaches exactly this type of combined routing and scheduling problem, step by step.</p>

<h3>What if our utility has a different network structure and number of crews?</h3>
<p>The model adapts fully to the real structure of any distribution network. For a custom implementation tailored to your organization's data and constraints, we can go through the details via <a href="/en/services/" style="color:#2563EB; font-weight:bold;">services</a>.</p>
