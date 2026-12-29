---
title: "The Time-Dependent Vehicle Routing Problem (TDVRP) in Python"
description: "The Time-Dependent Vehicle Routing Problem (TDVRP): why solving routing gets much harder once travel cost depends on the time of departure."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./TDVRP-mini.webp"
minimalImageAlt: "Minimal optimization icon"
image: "./TDvrp.webp"
imageAlt: "The Time-Dependent Vehicle Routing Problem (TDVRP) in Python"
tags: ["OR-Tools", "Vehicle Routing", "Python", "Optimization"]
---

When a route planner computes the path between two points, it usually assumes the travel time between them is constant. In the real world, that assumption is often wrong. The route between two points in a city might take only ten minutes at two in the morning. The same route at eight in the morning, in heavy traffic, can take fifty minutes. The Time-Dependent Vehicle Routing Problem (TDVRP) brings exactly this reality into the mathematical model.

## What's the Real Problem?

In the classic Vehicle Routing Problem (VRP), the travel cost between any two nodes is a fixed number. It's as if a distance table is computed once and stays valid for the entire day. But when a company's delivery fleet moves at different times of day, this assumption ignores reality. The actual travel time between two points depends on the exact time of departure, not just the physical distance.

This dependency has several important consequences. First, you can no longer compute the shortest route once and for all; you need to know when that route will actually be traveled. Second, the order in which customers are visited directly affects the arrival time at subsequent customers. Third, one small decision early in the route — like leaving ten minutes later — can push the entire day's schedule into heavy traffic.

To model this dependency correctly, a simplifying but realistic assumption is typically used: the no-overtaking principle, or FIFO. This principle says that if a vehicle departs from the same point later than another vehicle, it shouldn't arrive at the destination earlier. Without this assumption, the mathematical model becomes unstable and meaningless. With this assumption in place, the model still captures the reality of urban traffic quite well.

## Why This Matters

Ignoring time dependency severely underestimates the true cost of operations. A company that plans its routes based only on kilometer distance ends up facing frequent delays and customer dissatisfaction in practice. A company like UPS, in its ORION routing system, grapples with exactly this challenge. Package distribution in busy cities simply can't be planned precisely without accounting for rush-hour traffic.

This isn't limited to urban transportation. Food distribution companies and online delivery services face the same challenge. Intercity transport fleets also see their travel time change throughout the day. When route planning ignores this reality, the estimated delivery time given to the customer is often wrong. This error raises operating cost and reduces customer satisfaction at the same time.

## Mathematical Formulation

To simplify, we divide the working day into several periods — for example, early morning, morning rush hour, midday, evening rush hour, and night. Within each period, we assume the travel speed between two points is roughly constant. We denote the travel time from node $i$ to node $j$, when departure begins at time $\tau$, as $t_{ij}(\tau)$. This value is a step function of $\tau$; it holds a constant value within each period and changes at the transition between periods.

Let $x_{ijk}$ be a binary variable equal to one if vehicle $k$ travels directly from $i$ to $j$. The variable $\tau_i^k$ represents the time vehicle $k$ begins service at node $i$. If $s_i$ is the service time at node $i$, the key model relationship is written as:

$$
\tau_j^k \ge \tau_i^k + s_i + t_{ij}(\tau_i^k) - M (1 - x_{ijk})
$$

This constraint says that when vehicle $k$ travels from $i$ to $j$, the arrival time at $j$ is no earlier than the departure time from $i$ plus the travel time that depends on the departure instant. The large number $M$ neutralizes the constraint when $x_{ijk}$ is zero — meaning those two nodes weren't visited consecutively.

Another constraint that must be respected is each customer's allowed time window:

$$
e_j \le \tau_j^k \le l_j \qquad \forall j, k
$$

Here, $e_j$ and $l_j$ are the earliest and latest allowed times to begin service at node $j$, respectively. The objective function is usually to minimize the total travel time across all vehicles, or to minimize the number of vehicles needed. Sometimes a weighted combination of both criteria is used.

![Step function of travel time between two points at different hours of the day](./TDvrp.webp)

## Why Is Solving This Model Hard?

The Vehicle Routing Problem, even in its simple form without time dependency, is NP-hard. Adding time dependency makes the search space even more complex. The reason is that the cost of each arc is no longer a fixed number; it depends on the time of traversal. And the traversal time is itself a result of earlier decisions along the route. This mutual dependency makes computing the exact cost of any candidate route slower.

Because of this, exact solvers are only practical for small instances. For real problems with dozens or hundreds of customers, metaheuristics and local search methods are the more practical option. One such method is Large Neighborhood Search. This method tears down part of the current route, then rebuilds that same part, accounting for the time-dependent cost. This destroy-and-rebuild cycle repeats many times to find a better solution.

Another thing to consider is the discontinuity of the function $t_{ij}(\tau)$ at period boundaries. If a vehicle departs from a node right at the boundary between two periods, it must be determined which speed applies. The usual convention is that the speed at the exact moment of departure is what's used, not the speed at the moment of arrival.

## Room for Academic and Research Work

TDVRP is one of the active research subfields in routing. One open direction combines time dependency with uncertainty — meaning travel time within each period is a probability distribution rather than a fixed number. A second direction combines this model with pollution-routing, to simultaneously minimize both time and carbon emissions. A third direction is learning the function $t_{ij}(\tau)$ itself from real traffic data, instead of assuming a simple step function, linking mathematical modeling with machine learning.

A fourth area is comparing the performance of different metaheuristics on standard TDVRP benchmark instances. Many of these instances have been published in the reference literature in this field, providing a solid basis for comparing a new algorithm against existing results. A fifth area combines TDVRP with electric vehicles. In this case, both travel time and battery consumption depend on the time of departure. These areas are all good options for a thesis or paper in operations research.

## Implementation in Python

The good news is that implementing this model doesn't require expensive software. Google's open-source [OR-Tools](https://developers.google.com/optimization) library has a dedicated routing module built exactly for this type of problem. Instead of a fixed distance matrix, you can define a callback function. This function computes travel time based on the vehicle's current time along the route.

The general idea is that a Time Dimension is added to the model. This dimension tracks the cumulative arrival time of each vehicle at each node. Then the arc cost function, instead of using a fixed number, uses this cumulative time value. This value is used to pick the appropriate traffic period and its corresponding speed. For working with input data like customer coordinates and time windows, the pandas library is a convenient choice — it can read this data straight from a simple Excel table.

The initial skeleton of this model in OR-Tools starts like this:

```python
from ortools.constraint_solver import routing_enums_pb2
from ortools.constraint_solver import pywrapcp

def time_dependent_transit(from_index, to_index):
    from_node = manager.IndexToNode(from_index)
    to_node = manager.IndexToNode(to_index)
    current_time = routing.GetDimensionOrDie("Time").CumulVar(from_index)
    period = time_period(current_time)  # pick the traffic period based on the current time
    return travel_time_matrix[period][from_node][to_node]

manager = pywrapcp.RoutingIndexManager(num_locations, num_vehicles, depot)
routing = pywrapcp.RoutingModel(manager)
```

The rest of the time dimension definition, time-window constraints, and objective function are added to this same model the same way.

After solving the model, you can use [NetworkX](https://networkx.org/) to draw each vehicle's final route on a city map. The estimated arrival time at each customer can also be written alongside that same map. This visualization makes it much easier for the operations team to evaluate solution quality. Comparing the TDVRP solution with a plain VRP solution on the same data also shows just how much ignoring traffic underestimates the true cost.

If you need [help with an optimization project](/en/services/) of your own, the services page is a good place to start.

When vehicles start from several warehouses rather than one, the problem becomes the [multi-depot vehicle routing problem (MDVRP)](/en/notes/multi-depot-vehicle-routing-problem/), where customer-to-depot assignment and routing are decided together.

## Frequently Asked Questions

<h3>What's the difference between TDVRP and the regular Vehicle Routing Problem (VRP)?</h3>
<p>In regular VRP, the travel time between any two points is a fixed number. In TDVRP, this time depends on the exact time of departure and changes according to the FIFO principle.</p>

<h3>Does OR-Tools support time dependency by default?</h3>
<p>Not directly. But you can define a custom callback function for arc cost; by adding a time dimension, this dependency is added to the model.</p>

<h3>Where should I start to learn how to build this kind of routing model?</h3>
<p>The Persian-language course on <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">supply chain routing and optimization with Python</a> covers exactly this kind of problem step by step. To implement this model on your own fleet's real data, you can also get in touch through the <a href="/en/services/" style="color:#2563EB; font-weight:bold;">services page</a>.</p>

## Summary

The time-dependent vehicle routing problem is a realistic step beyond classic VRP. In this note, we saw why assuming constant travel time is wrong in the real world. We saw how the FIFO principle keeps the mathematical model stable, and why this dependency makes solving the problem exactly harder. We saw how adding a time dimension to the OR-Tools model implements this reality without needing any expensive tools.

If you'd like to review the fundamentals of mathematical modeling before tackling these more complex problems, the note on [mathematical modeling and why it matters](/en/notes/mathematical-modeling-art/) is a good place to start. To run this code without installing anything on your own machine, the guide on [Google Colab](/en/notes/google-colab/) is also useful.
