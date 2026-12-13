---
title: "Search and Rescue Team Routing After an Earthquake"
description: "How the Team Orienteering Problem helps rescue commanders decide which team visits which collapse site, and when, during the golden hours."
pubDate: 2026-12-06
author: "dr-soroudi"
minimalImage: "./search-rescue-team-routing_mini.webp"
minimalImageAlt: "Minimal icon of a rescue team moving between damaged points on a map"
image: "./search-rescue-team-routing.webp"
imageAlt: "Concept map of a city after an earthquake with damaged buildings and search and rescue team routes between them"
tags: ["Humanitarian Logistics", "Disaster Management", "Search and Rescue", "Vehicle Routing", "OR-Tools"]
---

A devastating earthquake has struck a city. Several buildings have collapsed, and voices can still be heard from under the rubble. But rescue teams are limited, and each team has only a few hours. Here, time is more valuable than any other resource.

The incident commander must decide immediately: which team goes to which site, and in what order? The decision looks like a classic routing problem, with one fundamental difference. Each site has not only a travel cost but also a **reward**. Here, the reward is human life.

In operations research this is the **Team Orienteering Problem** (TOP). Its disaster-specific version is search and rescue team routing. The value of each site decays over time, which is exactly the "golden hours" idea in rescue operations.

## Why This Matters

In large earthquakes, most survivors are found in the first hours. After that window, the chance of survival under rubble drops quickly. Assigning teams to sites well therefore has a direct effect on the number of lives saved. A weak plan means teams lose time on poor routes.

Organizations such as FEMA's Urban Search and Rescue task forces face this challenge, and so does INSARAG, the international network coordinated by the United Nations. After the 2023 Turkey–Syria earthquake, INSARAG coordinated dozens of international teams. Coordinating that many teams without a clear decision framework is practically impossible.

The problem is a specialized member of the vehicle routing family. What sets it apart is a reward that decreases with time, not only the travel cost between points.

## Mathematical Formulation

Let $N$ be the set of damaged sites that are candidates for a visit. Node 0 is the operations base, the start and end of every team's route. $K$ is the set of rescue teams. Each site $i$ has a reward $p_i$, an estimate of the lives that can be saved, and an effective deadline $d_i$, the end of its golden window. Travel time between two points is $t_{ij}$, and each team's time budget, the length of its operational shift, is $T_{max}$.

The binary variable $x_{ijk}$ indicates that team $k$ travels directly from $i$ to $j$. The variable $y_i$ indicates whether site $i$ is visited at all, and $s_i$ records the arrival time at site $i$. The objective is to maximize the total reward collected:

$$
\max \sum_{i \in N} p_i\, y_i

$$

Each site enters at most one team's route, and only if it is visited:

$$

\sum_{k \in K}\sum_{j} x_{jik} = y_i \qquad \forall i \in N

$$

At each visited node the route must be continuous; inflow equals outflow:

$$

\sum_{j} x_{jik} = \sum_{j} x_{ijk} \qquad \forall i \in N,\ k \in K

$$

Time sequencing, which also prevents subtours, is enforced by:

$$

s_j \ge s_i + t_{ij} - M\,(1 - x_{ijk}) \qquad \forall i,j \in N,\ k \in K

$$

Each site's deadline and each team's shift limit must hold:

$$

s_i \le d_i + M\,(1-y_i), \qquad s_i \le T_{max} \qquad \forall i \in N

$$

Here $M$ is a large constant used only to switch constraints off when they do not apply. The formulation is a multi-vehicle Orienteering Problem. The key difference from standard routing is the objective: not minimizing cost, but maximizing a time-sensitive reward.

![Routes of two rescue teams across damaged sites with different rewards and deadlines, before and after optimizing the visit sequence](./search-rescue-team-routing-mid.webp)

## Research Potential

This area still offers fresh and relatively unexplored research space. One direction is a **continuous time-decaying reward**: instead of a hard deadline, a decreasing survival-probability function. A second is uncertainty in the number and exact location of trapped people, which calls for robust or stochastic optimization.

A third direction is team heterogeneity. Some teams have search dogs, others heavy concrete-cutting equipment, and matching team type to damage type adds a decision dimension of its own. The trade-off between maximizing lives saved and minimizing total team hours is also a classic bi-objective problem; the [epsilon-constraint method](/en/notes/epsilon-constraint-bi-objective/) is a good tool for exploring it.

A fourth direction combines damage-assessment drones with ground teams. A drone can estimate each site's reward more accurately before a team is dispatched, which creates an interesting two-stage problem for a thesis or journal paper. The note on [post-disaster damage assessment routing](/en/notes/post-disaster-damage-assessment-routing/) looks at that first stage.

## Implementing It in Python

The good news is that this model needs no expensive software. Google's open-source [OR-Tools](https://developers.google.com/optimization) has a tool built for exactly this class of problems. Its routing module lets you declare optional nodes with a penalty for skipping them, which is precisely equivalent to the reward collected in our model.

Input data can come from a CSV file containing travel times between points, the estimated number of trapped people at each site and each site's effective deadline. pandas makes reading and cleaning that table simple. For larger instances with dozens of sites, [CP-SAT](https://developers.google.com/optimization/cp) in the same OR-Tools package is also a good option.

The code below solves a small scenario with two teams and four damaged sites:

```python
from ortools.constraint_solver import routing_enums_pb2
from ortools.constraint_solver import pywrapcp

# Node 0 is the operations base; the other nodes are damaged sites
travel_time = [
    [0, 12, 18, 25, 30],
    [12, 0, 10, 22, 28],
    [18, 10, 0, 15, 20],
    [25, 22, 15, 0, 14],
    [30, 28, 20, 14, 0],
]
reward = [0, 90, 70, 60, 40]          # Reward per site: estimated lives that can be saved
deadline = [500, 90, 150, 200, 240]   # End of each site's golden window, in minutes
num_teams = 2
shift_budget = 240                    # Time budget per team, in minutes

manager = pywrapcp.RoutingIndexManager(len(travel_time), num_teams, 0)
routing = pywrapcp.RoutingModel(manager)

def time_callback(from_index, to_index):
    i = manager.IndexToNode(from_index)
    j = manager.IndexToNode(to_index)
    return travel_time[i][j]

transit_idx = routing.RegisterTransitCallback(time_callback)
routing.SetArcCostEvaluatorOfAllVehicles(transit_idx)
routing.AddDimension(transit_idx, 0, shift_budget, True, "Time")
time_dim = routing.GetDimensionOrDie("Time")

for node in range(1, len(travel_time)):
    index = manager.NodeToIndex(node)
    time_dim.CumulVar(index).SetMax(deadline[node])
    routing.AddDisjunction([index], reward[node] * 1000)

params = pywrapcp.DefaultRoutingSearchParameters()
params.first_solution_strategy = (
    routing_enums_pb2.FirstSolutionStrategy.PATH_CHEAPEST_ARC
)
solution = routing.SolveWithParameters(params)

for v in range(num_teams):
    index = routing.Start(v)
    route = []
    while not routing.IsEnd(index):
        route.append(manager.IndexToNode(index))
        index = solution.Value(routing.NextVar(index))
    print(f"Team {v + 1}: {route}")
```

The large penalty on each node pushes the OR-Tools solver to include it in a route whenever possible. If a site's deadline is too early, no team may reach it in time, and the model deliberately skips that node. That is exactly the decision a real commander makes when time runs short.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>How is this model different from relief logistics or evacuation models?</h3>
<p>In relief logistics, goods move from a warehouse toward people. In this problem, a human team moves and must choose which sites to visit at all. Each site's reward also decays over time instead of staying fixed.</p>

<h3>Where should I start learning routing models with rewards?</h3>
<p>The <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Vehicle Routing with Python</a> course (in Persian) builds the foundation for working with OR-Tools and modeling routing problems.</p>

<h3>Can this model be implemented for a real rescue organization with real data?</h3>
<p>Yes. The number of teams, real travel times and reward estimates for each site replace the sample data. Through <a href="/en/services/" style="color:#2563EB; font-weight:bold;">expert consulting</a> you can discuss your project details and the data you have available.</p>
