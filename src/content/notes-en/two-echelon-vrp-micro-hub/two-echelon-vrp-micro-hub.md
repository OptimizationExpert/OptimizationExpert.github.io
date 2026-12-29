---
title: "Two-Echelon Vehicle Routing (2E-VRP) with Micro-Hubs"
description: "The two-echelon vehicle routing problem (2E-VRP): trucks feed urban micro-hubs, then small vehicles deliver from each hub to the final customer."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./two-echelon-vrp-micro-hub_mini.webp"
minimalImageAlt: "Simple icon of a depot, a dashed line to a micro-hub, and a cargo bike fanning out to customers"
image: "./two-echelon-vrp-micro-hub.webp"
imageAlt: "A central depot truck feeding an urban micro-hub, which then dispatches cargo bikes to nearby customers"
tags: ["Supply Chain", "Green Supply Chain", "Vehicle Routing", "OR-Tools", "CP-SAT", "Urban Logistics"]
---

More and more city centers now restrict or outright ban large delivery trucks from entering, for reasons of congestion, noise, and emissions. A heavy truck simply can't get all the way to a downtown storefront in these zones — but the delivery still has to happen somehow. The **Two-Echelon Vehicle Routing Problem (2E-VRP)** is the routing model built for exactly this situation: split the delivery into two stages, with a small urban transfer point — a **micro-hub** — in between.

## Why This Matters

Low Emission Zones in cities like Amsterdam, Paris, and London have made this problem increasingly urgent, not just academically interesting. Combined with the steady growth of e-commerce and same-day delivery expectations, logistics companies need a way to keep serving dense urban cores without putting large trucks on narrow city streets. DHL's use of urban micro-hubs paired with cargo bikes for last-mile delivery is a well-known real-world example of exactly this model in action — big trucks never enter the city center at all; they stop at a micro-hub on the edge, and small, low-emission vehicles take it from there.

![A two-tier delivery network: a large truck reaches an urban micro-hub, and cargo bikes fan out from the hub to nearby customers](./two-echelon-vrp-micro-hub.webp)

## What Is the Two-Echelon Routing Problem with Micro-Hubs?

The model splits delivery into two distinct echelons, or tiers. In **Echelon 1**, large trucks travel from the central depot to one or more micro-hubs scattered around the city's edge or within it. In **Echelon 2**, small vehicles — cargo bikes, light vans, sometimes even pedestrian couriers — travel from each micro-hub to the final customers assigned to it. The two echelons are optimized together, because where you choose to open micro-hubs and how you route Echelon 1 trucks between them directly shapes how efficiently Echelon 2 can reach customers.

This has a close relative in clustering-based routing more broadly — a closely related idea, covered in the note on the [Generalized Vehicle Routing Problem](/en/notes/generalized-vehicle-routing-problem/), is that grouping destinations and making a single representative decision per group (there, which node to visit; here, which micro-hub to open and assign customers to) can sharply cut the complexity of a routing problem compared to treating every point independently.

## Mathematical Formulation

Let $S$ be the set of candidate micro-hub locations and $C$ the set of customers. The binary variable $y_s$ equals one if micro-hub $s$ is opened, and $x_{cs}$ equals one if customer $c$ is assigned to micro-hub $s$. The objective combines three cost terms: the fixed cost of opening hubs, the Echelon-1 delivery cost from the depot to each open hub, and the Echelon-2 cost of serving each customer from its assigned hub:

$$
\min \; Z = \sum_{s \in S} f_s y_s + \sum_{s \in S} d_s y_s + \sum_{c \in C}\sum_{s \in S} h_{cs}\, x_{cs}
$$

Every customer must be assigned to exactly one micro-hub:

$$
\sum_{s \in S} x_{cs} = 1 \quad \forall c \in C
$$

A customer can only be assigned to a hub that is actually open:

$$
x_{cs} \le y_s \quad \forall c \in C,\, s \in S
$$

And each open hub's total assigned demand can't exceed its handling capacity:

$$
\sum_{c \in C} q_c\, x_{cs} \le Q_s\, y_s \quad \forall s \in S
$$

In a complete model, $d_s$ and $h_{cs}$ would themselves come from solving (or approximating) the actual Echelon-1 and Echelon-2 routing problems, since the true cost of serving a hub or a customer depends on the whole route it's part of, not just the straight-line distance to it.

## Room for Academic and Research Work

2E-VRP is a genuinely active research area, with several open directions. Modeling **demand uncertainty**, where customer order volumes at each micro-hub aren't known precisely at planning time, is one. **Time synchronization** between the two echelons — making sure Echelon-1 trucks arrive at a micro-hub early enough for Echelon-2 vehicles to complete their deliveries on schedule — is a coordination problem of its own. A **multi-objective** version, minimizing cost and carbon emissions simultaneously via an $\varepsilon$-constraint approach, speaks directly to why cities impose these restrictions in the first place. **Dynamic hub selection**, where which hubs are active changes by time of day based on traffic and demand patterns, is a more applied direction with real operational value.

## Implementation in Python

Modeling 2E-VRP combines a facility-location-style decision (which hubs to open, which customers go where) with a routing decision within each echelon. Google's [OR-Tools](https://developers.google.com/optimization) library's [CP-SAT](https://developers.google.com/optimization/cp/cp_solver) solver is a solid fit for the hub-opening and assignment layer, and pairing it with [NetworkX](https://networkx.org/) makes it easy to visualize the resulting two-tier network once solved. A good starting point — building directly on the [circuit-based TSP formulation](/en/notes/tsp-add-circuit/) for each echelon's routing — is to model the hub-opening and assignment decisions first:

```python
from ortools.sat.python import cp_model

model = cp_model.CpModel()

# y_s: should micro-hub s be opened?
open_hub = {s: model.NewBoolVar(f"open_{s}") for s in hubs}

# x_cs: is customer c assigned to micro-hub s?
assign = {
    (c, s): model.NewBoolVar(f"assign_{c}_{s}")
    for c in customers for s in hubs
}

# every customer gets exactly one micro-hub
for c in customers:
    model.Add(sum(assign[c, s] for s in hubs) == 1)
```

From here, the capacity constraints, the link between `assign` and `open_hub`, and the three-part cost objective are added the same way. Once the hub-opening and assignment layer is solved, each open hub's assigned customers become the input to a small, independent Echelon-2 routing problem — exactly the kind of circuit-based model covered in the note on [adding a circuit constraint for TSP](/en/notes/tsp-add-circuit/).

If you'd like a structured introduction to building optimization models like this one, the Persian-language course on <a href="/courses/optimization-modeling/" hreflang="fa" style="color:#2563EB; font-weight:bold;">mathematical modeling</a> is a solid starting point. For help applying this model to your own distribution network, the <a href="/en/services/" style="color:#2563EB; font-weight:bold;">services page</a> is a good place to start.

If the trucks themselves leave from several distribution centers, the first echelon turns into a [multi-depot vehicle routing problem (MDVRP)](/en/notes/multi-depot-vehicle-routing-problem/).

## Frequently Asked Questions

<h3>Why not just use smaller trucks everywhere instead of building micro-hubs?</h3>
<p>Smaller vehicles cost more per unit delivered over long distances and can't carry enough volume to serve an entire city economically from a single central depot. Micro-hubs let you use large, efficient trucks for the long Echelon-1 haul and only switch to small, low-emission vehicles for the short final leg inside restricted zones — combining the cost efficiency of big trucks with the access that small vehicles provide.</p>

<h3>How is this different from the Multi-Depot Vehicle Routing Problem?</h3>
<p>In the multi-depot problem, every depot is a full-scale facility that vehicles both start and end their routes at, and all vehicles are typically the same type. In 2E-VRP, micro-hubs are transfer points, not full depots — Echelon-1 vehicles pass through them without finishing their route there, and Echelon-2 vehicles are often a completely different vehicle type suited to narrow urban streets, such as cargo bikes.</p>

<h3>Where should I start if I want to implement this model for my own city operations?</h3>
<p>The Persian-language course on <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">vehicle routing with Python</a> covers the routing side of this model in depth, and the course on <a href="/courses/optimization-modeling/" hreflang="fa" style="color:#2563EB; font-weight:bold;">mathematical modeling</a> is a good foundation if you're starting from scratch. For a model built around your own hub candidates and fleet, you can reach out through the <a href="/en/services/" style="color:#2563EB; font-weight:bold;">services page</a>.</p>
