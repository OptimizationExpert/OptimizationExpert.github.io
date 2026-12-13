---
title: "Truck-Drone Routing for Faster Disaster Relief"
description: "The truck-drone routing problem (FSTSP): how pairing a relief truck with a drone delivers aid to cut-off areas after a disaster faster and at lower cost."
pubDate: 2026-12-06
author: "dr-soroudi"
minimalImage: "./truck-drone-relief-delivery_mini.webp"
minimalImageAlt: "Minimal icon of a relief truck and a drone with a dotted flight path"
image: "./truck-drone-relief-delivery.webp"
imageAlt: "A relief truck on the road and a drone delivering an aid package to a disaster area"
tags: ["Humanitarian Logistics", "Disaster Management", "Vehicle Routing", "Drones", "OR-Tools"]
---

After a major earthquake, many rural roads are impassable. Bridges have collapsed and landslides cover the road. The relief truck can only go so far; beyond that point, only a drone can get through. That is where an interesting optimization problem appears. How do we coordinate the truck and the drone so that operations are fast and no village is left without help?

## What Is the Real Problem?

In the literature this is known as truck-drone routing. Its basic version is the **Flying Sidekick Traveling Salesman Problem** (FSTSP). The idea is simple. The truck follows its main route. At some point, the drone is launched from the truck, visits a hard-to-reach relief point and then rejoins the truck at another point. Meanwhile the truck is not idle; it keeps moving along its own route.

The key is timing. The drone must reach the rendezvous node exactly when the truck is there. If it arrives early, it has to hover and wait; if it arrives late, the truck has to wait. Both waste relief time. The optimization problem solves exactly this coordination: which points are served by drone and which by truck, and where the launch and rendezvous nodes should be.

The drone's main limits are also clear. Its battery is limited and so is the weight of the aid package it can carry. It cannot fly very long distances without recharging, so only points close to the truck's route are candidates for air delivery.

## Why This Matters

The medical drone logistics industry, where companies such as Zipline operate, faces exactly this challenge. Zipline delivers blood and emergency medicine to remote clinics in Rwanda and Ghana. The UN World Food Programme (WFP) has also set up experimental drone corridors for humanitarian logistics in Malawi. In both cases the central challenge is the same: how to combine a limited ground fleet with short-range drones to cover more with the same resources.

Without optimization, decisions are made by hand. A coordinator has to guess which village is served by truck and which by drone. In a crisis, with dozens of affected villages and limited golden hours, that guesswork costs lives. A good mathematical model finds the best allocation in seconds, and that speed is vital in post-disaster relief.

The idea is not limited to natural disasters. In commercial logistics, combining trucks and drones can sharply reduce last-mile delivery cost. In a crisis, however, cost is no longer the main criterion; how fast help arrives comes first.

## Mathematical Formulation

To simplify, we split the nodes into two groups. The first group can also be reached directly by truck. The second can only be reached by drone, because their roads are cut.

Let $N$ be the set of nodes, with node 0 as the truck depot, and let $C$ be the set of relief points. The variable $x_{ij}$ equals one if the truck travels directly from node $i$ to node $j$. The variable $y_i$ equals one if point $i$ is served by drone. The variable $z_{ikj}$ equals one if the drone is launched at node $i$, visits point $k$ and rejoins the truck at node $j$.

Each relief point must be served exactly once:

$$
\sum_{j} x_{ij} + y_i = 1 \quad \forall i \in C

$$

The drone's round trip must not exceed its battery endurance:

$$

\tau_k \le E \quad \forall k \text{ with } y_k = 1

$$

Most importantly, the timing constraint: the drone must complete its sortie within the interval in which the truck travels between the launch and rendezvous nodes:

$$

\tau_k \le T_j - T_i \quad \text{for every } z_{ikj}=1

$$

The objective is usually to minimize the total duration of the relief operation, the time the last node on the route is reached. More advanced versions can also add fairness of village coverage to the objective.

![Truck and drone coordination: launch node, drone sortie and rendezvous node](./truck-drone-relief-delivery-mid.webp)

## Implementing It in Python

This problem needs no expensive commercial software. Open-source Python tools, especially Google's [OR-Tools](https://developers.google.com/optimization), suit this kind of combinatorial problem. Choosing launch and rendezvous nodes and assigning points to the truck or the drone can be modeled with the CP-SAT solver. To compute distances and travel times on the road network, [NetworkX](https://networkx.org/) is very handy.

For small and medium instances, a few dozen relief points, CP-SAT can find a proven optimal solution in reasonable time. For larger instances, combining an initial truck route with large neighborhood search is more practical; the [large neighborhood search guide](/en/notes/large-neighborhood-search-guide/) explains the technique in detail.

The skeleton of the CP-SAT model starts like this:

```python
from ortools.sat.python import cp_model

model = cp_model.CpModel()
n = len(relief_points)

# Is point i served by the drone?
served_by_drone = [model.NewBoolVar(f"drone_{i}") for i in range(n)]

# Does the truck travel arc (i, j) directly?
truck_arc = {}
for i in range(n + 1):
    for j in range(n + 1):
        if i != j:
            truck_arc[i, j] = model.NewBoolVar(f"arc_{i}_{j}")

# Each point is served exactly once (by truck or by drone)
# Timing constraints and the objective are added the same way
```

This is only the starting point. Timing coordination, the drone's battery limit and the final objective must be added on top of this skeleton.

## Research Potential

FSTSP and its sibling TSP-D have been among the most frequent topics in operations research over the last decade. For post-disaster relief, there is still a lot of open research space.

The multi-drone version, where each truck carries several drones at once, is not fully solved yet. A version with no-fly zones is also interesting; in war or crisis zones, parts of the airspace are closed to drones. Modeling flight time as stochastic, due to wind and weather, is another realistic research direction.

Combining the problem with fairness in aid distribution is another attractive area. Sometimes the shortest total time comes at the cost of ignoring a remote village. A bi-objective function that weighs total time and coverage fairness together has high research potential for a master's or PhD thesis in industrial engineering.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>Is this model only for natural disasters?</h3>
<p>No. The same model applies to commercial last-mile logistics. The main difference is the objective: in relief, speed and fair coverage come first; in commercial logistics, total cost usually does.</p>

<h3>Why not use a full MILP instead of CP-SAT?</h3>
<p>Both approaches are possible. But the logical (if-then) timing constraints are easier to express in CP-SAT with <code>only_enforce_if</code>, as explained in <a href="/en/notes/cpsat-only-enforce-if-vs-big-m/">OnlyEnforceIf vs Big-M</a>. For combinatorial problems like this one, CP-SAT often reaches a solution faster. The <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Vehicle Routing with Python</a> course (in Persian) covers this kind of routing model in depth.</p>

<h3>I need help implementing this model on my organization's real data. Where do I start?</h3>
<p>The best first step is to define the drone's limits (range, payload, battery) and the structure of your region's road network precisely. To implement the model for your organization's real data and constraints, you can get in touch through <a href="/en/services/" style="color:#2563EB; font-weight:bold;">expert consulting</a>.</p>
