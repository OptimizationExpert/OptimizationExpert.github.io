---
title: "The Multi-Depot Vehicle Routing Problem (MDVRP): Which Warehouse Should Ship It?"
description: "An introduction to the Multi-Depot Vehicle Routing Problem (MDVRP) — deciding which depot serves which customer, and how to route vehicles from several warehouses at once — solved with Google OR-Tools."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./multi-depot-vehicle-routing-problem_mini.webp"
minimalImageAlt: "Simple icon of three warehouses, each with a truck running its own circular delivery route"
image: "./multi-depot-vehicle-routing-problem.webp"
imageAlt: "Three depots, each shown in a different color, serving its own cluster of nearby customers"
tags: ["Supply Chain", "Vehicle Routing", "OR-Tools", "Python", "Optimization"]
---

In the classic Vehicle Routing Problem, every vehicle starts and ends its day at a single, shared depot. Real distribution networks are rarely that simple. A retail chain or a beverage company usually operates several regional warehouses at once, and a vehicle that starts its route from one of them doesn't need to return to any of the others. The **Multi-Depot Vehicle Routing Problem (MDVRP)** builds exactly this reality into the model: multiple depots, each with its own fleet, serving a shared pool of customers.

## What's the Real Problem?

MDVRP adds one genuinely new decision on top of ordinary routing: **which depot should serve which customer?** In the single-depot problem, that question doesn't exist — every vehicle obviously starts from the one depot there is. The moment a second or third depot enters the picture, the model has to decide the customer-to-depot assignment and the routes within each depot's cluster at the same time.

This coupling is what makes MDVRP harder than it looks. A customer sitting near the boundary between two depots' territories could be served by either one at similar cost — and the right choice for that customer depends on which other customers end up assigned to each depot, not just on raw distance. If your depots were instead chosen to begin with, that original decision is its own optimization problem, covered in the note on the [Facility Location Problem](/en/notes/facility-location-problem/); MDVRP usually assumes the depots already exist and focuses on how to use them well.

## Why This Matters

Any company with more than one distribution point runs into this problem, whether it realizes it or not. Coca-Cola's bottling and distribution network is a textbook example: regional bottling plants each carry their own delivery fleet, and a retail outlet sitting between two plants' territories could, in principle, be served by either one. Deciding that assignment well — rather than by habit or by a fixed, hand-drawn territory map — is exactly where MDVRP earns its keep, often cutting total fleet distance by a meaningful margin compared to treating each depot's territory as fixed in advance.

## Mathematical Formulation

Let $K$ be the set of depots and $J$ the set of customers. The binary variable $y_{jk}$ equals one if customer $j$ is assigned to depot $k$. Every customer must be assigned to exactly one depot:

$$
\sum_{k \in K} y_{jk} = 1 \quad \forall j \in J
$$

Once that assignment is fixed, each depot's vehicles must form routes among its own assigned customers — exactly like an ordinary capacitated VRP, but solved separately (or jointly) for each depot's cluster. If $x_{ijv}$ is the binary arc variable for vehicle $v$, every vehicle's route must start and end at its own depot, not at any other one. Each depot's total assigned demand also can't exceed what that depot's fleet can carry:

$$
\sum_{j \in J} d_j \, y_{jk} \le C_k \quad \forall k \in K
$$

where $d_j$ is customer $j$'s demand and $C_k$ is depot $k$'s total vehicle capacity. The objective minimizes total travel cost across every depot's routes combined. What distinguishes MDVRP from simply solving $|K|$ independent single-depot problems is that the assignment variables $y_{jk}$ and the routing variables $x_{ijv}$ are optimized together — a customer isn't locked into "the nearest depot" before routing even starts.

![A customer sitting between two depots, equidistant from both, where the assignment decision isn't obvious](./multi-depot-vehicle-routing-problem-mid.webp)

## Why Is Solving This Model Hard?

MDVRP is NP-hard, just like the single-depot VRP it generalizes — and the depot-assignment decision only adds to that difficulty. A common shortcut is to solve the problem in two separate stages: first assign every customer to its nearest depot by distance, then solve an independent routing problem for each depot's cluster. This is fast, but it's also provably suboptimal: studies comparing this two-stage approach against solving assignment and routing jointly typically find the joint approach produces routes 10–20% shorter, because it can "trade" a customer between two depots' clusters when that trade shortens both depots' routes overall, something the two-stage shortcut can never do once the assignment is locked in.

## Room for Academic and Research Work

MDVRP remains an active area of routing research, and several directions are still wide open. Adding **time windows** on top of the multi-depot structure, so each customer must be visited within an allowed interval, is one natural extension. A **dynamic or online** version, where new orders arrive throughout the day and must be slotted into an existing multi-depot plan, is closer to how real dispatch systems actually operate. **Stochastic demand**, where each customer's order size is only known as a probability distribution at planning time, is another direction with real practical weight. Benchmarking metaheuristics — genetic algorithms, tabu search, large neighborhood search — against each other on standard MDVRP test instances is also a solid, well-scoped topic for a thesis or paper.

## Implementation in Python

Google's open-source [OR-Tools](https://developers.google.com/optimization) library supports multi-depot routing directly, without needing to hand-roll the two-stage shortcut described above. Its routing module lets you specify a separate start and end node for every vehicle, rather than forcing all vehicles to share one depot node. If vehicle $i$ belongs to depot $k$, you simply set that vehicle's start (and end) index to depot $k$'s node:

```python
from ortools.constraint_solver import routing_enums_pb2
from ortools.constraint_solver import pywrapcp

# starts and ends give, for every vehicle, the node index of its own depot
starts = [0, 0, 1, 1, 2, 2]  # two vehicles assigned to each of three depots
ends = starts.copy()

manager = pywrapcp.RoutingIndexManager(num_locations, len(starts), starts, ends)
routing = pywrapcp.RoutingModel(manager)
```

With `starts` and `ends` defined this way, OR-Tools' solver handles the depot assignment and the routing jointly, inside the same search — it can freely move a customer from one depot's route to another's whenever that improves the total solution, exactly the flexibility the two-stage shortcut gives up. The rest of the model — the distance callback, capacity dimension, and search parameters — is defined the same way as in a single-depot problem.

If you'd like a structured walkthrough of building and solving routing models like this one in Python, the Persian-language course on <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">vehicle routing with Python</a> covers it step by step. For help applying this model to your own distribution network, the <a href="/en/services/" style="color:#2563EB; font-weight:bold;">services page</a> is a good place to start.

## Frequently Asked Questions

<h3>How is MDVRP different from just solving several single-depot problems?</h3>
<p>Solving each depot's cluster separately requires deciding the customer-to-depot assignment first, usually by nearest distance, and that decision is then frozen before routing even begins. MDVRP optimizes the assignment and the routing together, so a customer can be assigned to a depot that isn't the geometrically nearest one, if doing so shortens the total route length across all depots combined.</p>

<h3>Does adding more depots always reduce total travel distance?</h3>
<p>Generally yes, since more depots usually sit closer to customers on average — but each additional depot also brings its own fixed opening and operating cost. Deciding how many depots to actually build, and where, is a separate decision covered by the <a href="/en/notes/facility-location-problem/">Facility Location Problem</a>; MDVRP takes that decision as already made and focuses on using the existing depots as efficiently as possible.</p>

<h3>Where should I start if I want to implement this model on my own company's data?</h3>
<p>The Persian-language course on <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">vehicle routing with Python</a> builds up exactly this kind of model from the ground up. For a custom implementation matched to your own depots and fleet, you can reach out through the <a href="/en/services/" style="color:#2563EB; font-weight:bold;">services page</a>.</p>

## Summary

The Multi-Depot Vehicle Routing Problem extends classic routing to the much more realistic case of a distribution network with several warehouses at once. The hard part isn't routing within one depot's cluster — it's deciding, jointly with the routing itself, which depot should serve which customer. We saw why solving that assignment separately from routing leaves real savings on the table, and how OR-Tools' support for per-vehicle start and end nodes lets you solve both decisions together without extra modeling overhead.

If you'd like a refresher on how to turn a real business problem into a precise mathematical model before tackling MDVRP, the note on [the art of mathematical modeling](/en/notes/mathematical-modeling-art/) is a good place to start. To run the code above without installing anything locally, the guide on [Google Colab](/en/notes/google-colab/) is also useful.
