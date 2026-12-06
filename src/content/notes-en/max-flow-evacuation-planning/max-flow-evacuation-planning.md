---
title: "Max Flow for Evacuation Planning: A Network Model"
description: "How the maximum flow problem models road capacity in emergency evacuation, from the mathematical formulation to an implementation with OR-Tools in Python."
pubDate: 2026-12-06
author: "dr-soroudi"
minimalImage: "./max-flow-evacuation-planning_mini.webp"
minimalImageAlt: "Minimal flow network with two sources, a junction and a destination"
image: "./max-flow-evacuation-planning.webp"
imageAlt: "Maximum flow model for evacuating two neighborhoods to an emergency shelter"
tags: ["Humanitarian Logistics", "Disaster Management", "OR-Tools", "Network Optimization", "Python"]
---

When an earthquake or flood threatens a city, the first question for emergency managers isn't "how many people need to leave?" The real question is different: how many people per minute can the existing roads actually move out of the danger zone? That is exactly the question the **maximum flow** (max flow) problem answers.

## Why This Matters

Road capacity during a crisis is not unlimited. Every street, bridge and intersection has a throughput ceiling. Ignore those ceilings and an evacuation plan looks fine on paper but fails badly in practice. The max flow model takes these capacities as input, and its output is the largest number of people who can reach safety per unit of time.

Organizations such as the American Red Cross face exactly this challenge when planning evacuations from flood- or hurricane-prone areas. They need to know where the network's real bottleneck is before the crisis, not after traffic has already locked up on that route. That foresight is the difference between an orderly evacuation and a second crisis inside the first one.

The same model applies well beyond evacuating people. It is used for regional water distribution, emergency power transfer and routing data through telecommunication networks. Anywhere the capacity of a pipe or route is the limiting factor, max flow is the natural tool.

## Research Potential

Max flow is one of the most fundamental problems in graph theory, yet its realistic versions still leave plenty of room for research. **Dynamic max flow** is one example: travel time on each arc is not fixed but depends on congestion. It is one of the most active research areas in evacuation planning.

Another is **earliest arrival flow**. Here the goal is not only to maximize total flow, but to have the largest possible number of people at the destination at every moment in time. It is mathematically harder than the basic problem and has been the subject of many theses. Combining these models with uncertain road capacity, for example a building collapsing onto a route, is another open area for new research.

## Mathematical Formulation

The network is a directed graph. Each arc $(i,j)$ has a capacity $u_{ij}$, the number of units of flow, such as people per minute, that can pass through it. The decision variable $f_{ij}$ is the actual flow on that arc.

The objective is to maximize the total flow leaving the source $s$:

$$
\max \; \sum_{j:(s,j) \in E} f_{sj}
$$

There are two families of constraints. First, the **capacity constraint**: the flow on each arc cannot exceed its capacity.

$$
0 \le f_{ij} \le u_{ij} \qquad \forall (i,j) \in E
$$

Second, **flow conservation**: at every intermediate node (neither source nor destination), inflow equals outflow. Flow is never created or lost at a node.

$$
\sum_{i:(i,j) \in E} f_{ij} = \sum_{k:(j,k) \in E} f_{jk} \qquad \forall j \ne s,t
$$

When several neighborhoods must be evacuated at once, we add a virtual **super-source** connected to each real neighborhood by arcs of unlimited capacity. This simple trick turns the multi-source problem into a standard single-source one.

## A Complete Example: From Network to Optimal Answer

Consider two residential neighborhoods that must be evacuated to one emergency shelter. Neighborhood 1 reaches a first junction by a road with capacity 40 people per minute. Neighborhood 2 reaches a second junction with capacity 35. A side road with capacity 20 connects the two junctions. Finally, junction 1 reaches the shelter with capacity 25, and junction 2 with capacity 50.

![Maximum flow network for emergency evacuation with two sources and one destination](./max-flow-evacuation-planning.webp)

If we only consider the direct routes, route 1 carries $\min(40,25)=25$ and route 2 carries $\min(35,50)=35$, a total of only 60 people per minute. But neighborhood 1 still has 15 people per minute of unused capacity (40 minus 25), and that surplus can take the side road. Junction 2 has 15 units of spare capacity up to its limit of 50.

Adding this one side route raises total flow to **75 people per minute**. By the **max-flow min-cut theorem**, this must equal the capacity of the smallest cut separating source from destination. And it does: the two roads entering the shelter have a combined capacity of 25 plus 50, which is 75. Those two roads are the true bottleneck of the whole network.

The example shows why routes should never be analyzed one at a time. A max flow solver considers all possible paths simultaneously and finds any side route that increases total flow, exactly what a manual analysis easily misses.

![Minimum cut equals maximum flow in a sample network](./max-flow-evacuation-planning-mid.webp)

## Implementing It in Python

An important point about this problem is that it needs no expensive commercial solver. Google's open-source [OR-Tools](https://developers.google.com/optimization) includes a very fast max flow implementation in its graph module, separate from CP-SAT. For smaller networks or quick exploratory analysis, [NetworkX](https://networkx.org/) is a simple alternative.

```python
from ortools.graph.python import max_flow

smf = max_flow.SimpleMaxFlow()

# Nodes: 0 = virtual source, 1 = junction 1, 2 = junction 2, 3 = shelter
smf.add_arc_with_capacity(0, 1, 40)
smf.add_arc_with_capacity(0, 2, 35)
smf.add_arc_with_capacity(1, 2, 20)
# The junction-to-shelter arcs and the call to smf.solve follow the same pattern
```

After calling `smf.solve(0, 3)`, the solver returns two things: the maximum total flow, and the exact flow on every arc. The second is what turns the result into an operational plan, telling each population group exactly which route to take.

The same model also handles sensitivity analysis. What happens if a road is destroyed in an earthquake? Set that arc's capacity to zero and solve again. That speed of response is exactly what matters during a real crisis. The note [Network interdiction: which link is truly critical?](/en/notes/network-interdiction-problem/) looks at a closely related question.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>How is max flow different from vehicle routing (VRP)?</h3>
<p>In VRP, the task is to find the best routes for a few vehicles with limited capacity. In max flow, people or goods are assumed to move continuously and in parallel along many routes at once. The <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Vehicle Routing with Python</a> course (in Persian) teaches both perspectives side by side.</p>

<h3>Is this model only useful for evacuating people?</h3>
<p>No. The same formulation is used for water distribution, emergency power transfer, data routing in networks and even scheduling capacity-limited production lines. Wherever arcs have limited capacity, the model stays the same.</p>

<h3>How can I apply this model to real data for my own city?</h3>
<p>If you have real road and capacity data, the model can be tailored precisely to your needs. For that, <a href="/en/services/" style="color:#2563EB; font-weight:bold;">expert consulting</a> is usually a faster route than trial and error on your own.</p>

## Summary

Max flow turns the physical capacity of roads into a dependable number for crisis planning. Each arc has a capacity, flow is conserved at intermediate nodes, and the optimal value always equals the capacity of the smallest cut separating source from destination. The two-neighborhood example showed that ignoring side routes can badly underestimate a network's real capacity.
