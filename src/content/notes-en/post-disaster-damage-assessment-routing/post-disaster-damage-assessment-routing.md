---
title: "Post-Disaster Damage Assessment: Routing Field Teams"
description: "Routing damage assessment teams after an earthquake or flood within a short golden window, as a prize-collecting routing model with OR-Tools."
pubDate: 2026-12-06
author: "dr-soroudi"
minimalImage: "./post-disaster-damage-assessment-routing_mini.webp"
minimalImageAlt: "Minimal icon of a relief base and two assessed sites along a route"
image: "./post-disaster-damage-assessment-routing.webp"
imageAlt: "Concept map of damage assessment team routes from a relief base to damaged sites with color-coded priorities"
tags: ["Humanitarian Logistics", "Disaster Management", "Damage Assessment", "Vehicle Routing", "OR-Tools"]
---

A few hours after a major earthquake, nobody knows exactly which neighborhood has suffered the most damage. Relief without that information is guesswork. So before aid is distributed at scale, small field assessment teams are sent to different locations. Each team has to move fast, record the situation and get to the next site. This note builds a mathematical model for that decision: which sites, in what order, by which team?

The key point is that there is usually not enough time to visit every damaged location. Teams are limited, roads are congested or damaged, and there is a "golden window" of a few hours or days to collect initial information. So the real question is not "what is the shortest route that visits every point?" It is: with a limited time budget, which subset of sites should we select and route to gain the most information value?

## What Is the Real Problem?

This is a special case of the **Team Orienteering Problem**, a routing problem with prizes. In classic routing, the goal is to serve every destination. Here it is the opposite. Each damaged site has a value, usually set by its resident population, estimated damage severity or proximity to critical infrastructure. Each assessment team has a fixed time limit, for example one work shift within the golden window. The model selects a subset of sites and a visit sequence that maximizes total collected value without exceeding any team's time limit.

The model can be compared with [search and rescue team routing](/en/notes/search-rescue-team-routing/). That model targets finding survivors; this one targets collecting information for later relief decisions. Both use a similar resource-limited routing structure, but their value functions and time constraints differ.

## Why This Matters

Major relief decisions are usually based on these initial assessments. If an assessment team reaches a heavily damaged area late, aid allocation is late too, and probably wrong. Organizations such as the International Committee of the Red Cross (ICRC) face exactly this challenge in the first hours of a crisis: a few small teams, hundreds of reported locations and very little time. Who goes where is usually decided manually, based on experience rather than mathematical optimization.

A simple optimization model, even with approximate data, can make that decision faster and easier to defend. Instead of a long coordination meeting to divide up areas, a small model proposes several routing scenarios in seconds. In the first hours of a crisis, that speed can make a real difference.

## Mathematical Formulation

Consider a set of damaged sites and one relief base. The decision variable $x_{ij}$ equals one if a team travels directly from site $i$ to site $j$. The variable $y_i$ equals one if site $i$ is visited at all. Each site has a value $v_i$. The objective maximizes the total value of visited sites:

$$
\max \sum_{i} v_i \, y_i
$$

Let $t_{ij}$ be the travel time between two sites and $s_i$ the assessment time at each site. The most important constraint is each team's time limit: total travel plus assessment time along a team's route must not exceed the time budget $L$:

$$
\sum_{i,j} t_{ij}\, x_{ij} + \sum_{i} s_i\, y_i \le L
$$

Flow constraints make sure each route starts and ends at the base and that each site is entered and left at most once. A subtour elimination constraint, as in classic TSP models, is also needed so the route does not split into separate loops away from the base. When several teams work at the same time, the structure is repeated for each team, with the extra condition that each site is visited by at most one team.

## Research Potential

The problem has rich research potential because it combines routing, uncertainty and multi-objective decision making. A common direction adds uncertainty to travel times, since damaged roads can make actual travel times unknown in advance. Another is a multi-objective model: instead of one value function, fair geographic coverage and information value can be optimized together with the [epsilon-constraint method](/en/notes/epsilon-constraint-bi-objective/). Dynamic re-optimization is also interesting: as new field reports arrive, the model must be re-solved within minutes, not from scratch.

A less explored angle is the uncertain quality of the initial information. Each site's estimated value often comes from social media reports or public calls and is not reliable. A model that routes teams and updates each site's value with new information at the same time would make an attractive combined learning-and-optimization thesis topic.

![Time budget of each damage assessment team and the golden window limit](./post-disaster-damage-assessment-routing-mid.webp)

## Implementing It in Python

This model needs no expensive commercial solver. Google's [OR-Tools](https://developers.google.com/optimization) offers both a dedicated routing module and the general CP-SAT solver, and both suit this kind of problem. For smaller instances or for exploring the network structure, [NetworkX](https://networkx.org/) is a good tool for representing the graph of sites and distances. None of these tools needs a commercial license.

Implementation usually starts by defining the graph of sites, the travel-time matrix and each site's value. The model is then built with CP-SAT Boolean variables:

```python
from ortools.sat.python import cp_model

model = cp_model.CpModel()
n = len(sites)  # Includes the relief base as node 0

# x[i, j] = 1 if the route goes directly from site i to site j
x = {}
for i in range(n):
    for j in range(n):
        if i != j:
            x[i, j] = model.NewBoolVar(f"x_{i}_{j}")

# y[i] = 1 if site i is visited at all
y = [model.NewBoolVar(f"y_{i}") for i in range(n)]

# Time budget: total travel plus assessment time must not exceed L
model.Add(
    sum(travel_time[i][j] * x[i, j] for i in range(n) for j in range(n) if i != j)
    + sum(assess_time[i] * y[i] for i in range(n)) <= time_budget
)
```

Flow constraints, subtour elimination and the value-maximizing objective are added the same way.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>Why not simply compute the shortest route through all sites?</h3>
<p>Because in a crisis there is usually not enough time to visit every site. A shortest-route model assumes every destination must be visited; this model assumes we must choose which destinations are worth visiting.</p>

<h3>How is this model different from ordinary vehicle routing?</h3>
<p>In classic routing, every customer must be served. In this model, skipping a site is allowed; it only has an opportunity cost, since that site's value is lost. To learn the foundations of routing and its variants, the <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Vehicle Routing with Python</a> course (in Persian) is a good starting point.</p>

<h3>Can this model be customized for my own organization or region?</h3>
<p>Yes. The number of teams, how each site's value is computed and the real road constraints can all be adjusted. If you have a specific project or problem in disaster logistics, we can review the details through <a href="/en/services/" style="color:#2563EB; font-weight:bold;">expert consulting</a>.</p>
