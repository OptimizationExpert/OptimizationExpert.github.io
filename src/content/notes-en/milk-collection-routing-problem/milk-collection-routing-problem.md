---
title: "Milk Collection Routing: When Freshness Beats Distance"
description: "How pickup vehicle routing with a raw-milk freshness limit helps dairy farms and processors cut costs and waste, implemented with OR-Tools routing."
pubDate: 2026-12-06
author: "dr-soroudi"
minimalImage: "./milk-collection-routing-problem_mini.webp"
minimalImageAlt: "Minimal icon of a milk tanker driving from a dairy farm toward a pasteurization plant"
image: "./milk-collection-routing-problem.webp"
imageAlt: "A milk tanker on a loop route through several dairy farms, returning to a central pasteurization plant"
tags: ["Supply Chain", "Vehicle Routing", "Dairy Industry", "Transport Logistics", "OR-Tools"]
---

Early every morning, before sunrise, a steel tanker drives along rural roads. It visits dairy farms, not to deliver but to collect. At each farm the driver pumps freshly drawn milk into the tanker's cooled tank. The load never shrinks along the route; it keeps growing. That simple difference sets this problem apart from most classic routing problems.

Raw milk is perishable. From milking to the pasteurization line, the clock is ticking. If that window grows too long, the bacterial load rises and quality drops. The tanker's route therefore must not only be short, it must also finish within a set time limit. In the literature this family is known as the **Milk Collection Vehicle Routing Problem**.

The problem has extra layers of complexity. Some farms produce organic milk that must not mix with conventional milk, which is exactly why multi-compartment tankers exist. Some farms are only collected every other day, which brings the problem close to the periodic vehicle routing problem.

## Why This Matters in the Real World

This is not just an academic exercise. Cooperatives such as Fonterra in New Zealand collect raw milk from thousands of member farms every day. Even a few kilometers saved per route add up to significant fuel savings across the whole fleet. Arriving late at the plant can also make an entire load of milk unusable, a loss that hits farmers' and the cooperative's revenue directly.

Shorter distances also have an environmental benefit: less fuel means less carbon in a high-traffic industry.

![Milk freshness window from pickup at the first farm to delivery at the plant](./milk-collection-routing-problem-mid.webp)

## Mathematical Formulation

Let $F$ be the set of farms and node $0$ the pasteurization plant. Farm $i$ produces milk volume $q_i$. The tanker has capacity $Q$ and must collect from each farm exactly once. The binary variable $x_{ij}$ equals one if the tanker travels directly from $i$ to $j$.

$$
\min \sum_{i} \sum_{j} c_{ij}\, x_{ij}

$$

This objective minimizes total distance traveled. The next constraint ensures each farm has exactly one outgoing arc (and, symmetrically, one incoming arc).

$$

\sum_{j} x_{ij} = 1 \qquad \forall i \in F

$$

Unlike ordinary delivery problems, the tanker's load increases along the route. The variable $u_i$ is the tanker's load right after leaving farm $i$.

$$

u_j \ge u_i + q_j - Q\,(1-x_{ij}) \qquad \forall i,j \in F

$$

This constraint both eliminates subtours and respects the capacity limit $Q$. The freshness limit is added to the same model: the time elapsed from the first farm to arrival at the plant must not exceed a limit $L$, in practice usually between two and four hours.

## Research Potential

The area still has many open research directions. Combining periodic routing with the freshness limit is one of the most attractive. Modeling multi-compartment tankers for organic and conventional milk has been studied less. Uncertainty in each farm's daily output, driven by season and weather, adds another dimension.

Field studies on dairy cooperatives in Ireland and New Zealand have produced good real data for validating models. The problem's links to the [generalized vehicle routing problem](/en/notes/generalized-vehicle-routing-problem/) and [time-dependent routing](/en/notes/time-dependent-vrp/) widen the research space further, making it a good topic for a master's thesis or journal paper.

## Implementing It in Python

Solving this model needs no expensive software. Google's open-source [OR-Tools](https://developers.google.com/optimization) has a dedicated routing module for pickup and delivery problems that supports tanker capacity and the freshness time limit together. For more precise constraint programming models, the library's CP-SAT module is also a good option.

```python
from ortools.constraint_solver import pywrapcp

# Milk volume per farm in liters; node 0 is the pasteurization plant
milk_volume = [0, 180, 220, 150, 90]
tanker_capacity = 600
max_route_minutes = 180  # Allowed limit to keep the milk fresh

manager = pywrapcp.RoutingIndexManager(len(milk_volume), 1, 0)
routing = pywrapcp.RoutingModel(manager)

def distance_callback(from_index, to_index):
    i, j = manager.IndexToNode(from_index), manager.IndexToNode(to_index)
    return distance_matrix[i][j]

transit_index = routing.RegisterTransitCallback(distance_callback)
routing.SetArcCostEvaluatorOfAllVehicles(transit_index)

def demand_callback(from_index):
    return milk_volume[manager.IndexToNode(from_index)]

demand_index = routing.RegisterUnaryTransitCallback(demand_callback)
routing.AddDimensionWithVehicleCapacity(demand_index, 0, [tanker_capacity], True, "Capacity")
routing.AddDimension(transit_index, 0, max_route_minutes, True, "Freshness")

search_params = pywrapcp.DefaultRoutingSearchParameters()
solution = routing.SolveWithParameters(search_params)
```

After solving, the exact farm visit order and the tanker's full route are known. Each farm's data, including coordinates and daily output, can be read from an Excel or CSV file. For smaller networks, open-source solvers such as [CBC](https://github.com/coin-or/Cbc) or [HiGHS](https://highs.dev/) can also solve the exact MILP model, and [NetworkX](https://networkx.org/) is useful for analyzing and drawing the road network between farms.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

When collection trucks are based at several plants instead of one, the model becomes a [multiple depot vehicle routing problem](/en/notes/multi-depot-vehicle-routing-problem/).

## Frequently Asked Questions

<h3>Is this model only for large dairy cooperatives?</h3>
<p>No. Even a small plant with a few dozen farms benefits from optimizing its collection routes. Shorter distances and better respect for the freshness window are valuable at any scale.</p>

<h3>Which course is good for learning these problems in more depth?</h3>
<p>The <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Vehicle Routing with Python</a> course (in Persian) teaches routing problems with capacity and time limits like the one in this note.</p>

<h3>Can this model be designed specifically for a particular plant or cooperative?</h3>
<p>Yes. To tune the model to your real farm and fleet data, you can use <a href="/en/services/" style="color:#2563EB; font-weight:bold;">expert consulting</a>.</p>
