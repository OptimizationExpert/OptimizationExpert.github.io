---
title: "Vehicle Routing with Backhauls (VRPB) in CP-SAT"
description: "The vehicle routing problem with backhauls (VRPB): combining deliveries and pickups on one route to cut empty-truck kilometers, modeled with CP-SAT."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./vrp-with-backhauls_mini.webp"
minimalImageAlt: "Simple icon of a truck delivering to blue stores, then collecting from orange stores, on a single loop back to the depot"
image: "./vrp-with-backhauls.webp"
imageAlt: "A depot, a group of delivery (linehaul) stores, and a group of pickup (backhaul) stores, connected on a single route"
tags: ["OR-Tools", "CP-SAT", "Vehicle Routing", "Supply Chain", "Python", "Optimization"]
---

A delivery truck that drops off its last package and then drives all the way back to the depot completely empty is, in a very literal sense, burning fuel and driver time on wasted kilometers. In many real distribution networks, some of those same stops also have goods that need to be picked up and brought back — empty pallets, returns, recyclables. The **Vehicle Routing Problem with Backhauls (VRPB)** is built specifically to put those two needs on the same route, instead of running delivery and pickup as two separate trips.

## What's the Real Problem?

VRPB splits customers into two groups. **Linehaul** customers need something delivered from the depot. **Backhaul** customers have something that needs to be picked up and brought back to the depot. The obvious idea — just merge both groups into one route — runs into a real physical constraint: on most delivery trucks, the cargo loaded first sits at the back and can only be unloaded last. That means, on a classic VRPB, **all deliveries on a route must be completed before any pickup begins**. Reversing that order would require unloading and reloading the truck mid-route, which defeats the purpose.

This sequencing rule is what separates VRPB from simply treating pickups and deliveries as interchangeable stops. It's a direct consequence of how trucks are physically loaded, and it shapes the whole structure of a feasible route.

## Why This Matters

Any company running trucks in both directions — goods out, something else back — faces this exact trade-off. Walmart's logistics network is a well-known example: trucks that deliver to stores also pick up returned merchandise, recyclable packaging, or pallets that need to go back to the distribution center, on the same trip whenever the route allows it. The dairy and beverage industry runs into this constantly too — trucks deliver full product and bring back empty bottles, kegs, or crates for refilling. Every empty-mile segment avoided this way is pure savings, since the truck and driver were already going to be on the road regardless.

## Mathematical Formulation

Let $L$ be the set of linehaul (delivery) customers and $B$ the set of backhaul (pickup) customers, with node $0$ as the depot. The binary variable $x_{ij}$ equals one if a vehicle travels directly from $i$ to $j$. The objective minimizes total travel cost:

$$
\min \sum_{(i,j) \in A} c_{ij}\, x_{ij}
$$

Every customer, linehaul or backhaul, must have exactly one incoming and one outgoing arc:

$$
\sum_{j} x_{ij} = 1 \quad \forall i \in L \cup B, \qquad \sum_{i} x_{ij} = 1 \quad \forall j \in L \cup B
$$

Linehaul and backhaul demand are tracked against two separate capacity limits, since a vehicle's delivery load shrinks as it drops off goods while its pickup load grows as it collects them:

$$
\sum_{i \in L} d_i\, y_i \le Q_L, \qquad \sum_{i \in B} p_i\, z_i \le Q_B
$$

The constraint that actually defines VRPB is the sequencing rule: no arc may go directly from a backhaul customer to a linehaul customer on the same route, since that would mean picking up before every delivery is finished.

$$
x_{ij} = 0 \quad \forall i \in B,\ j \in L
$$

![The mandatory sequencing constraint: every delivery on a route finishes before any pickup begins](./vrp-with-backhauls-mid.webp)

## Implementation with a Sequencing Constraint in CP-SAT

In classic mixed-integer linear programming, a constraint like "no arc from any backhaul node to any linehaul node" is usually enforced with a big-M formulation — a large constant that effectively switches the constraint on or off depending on another binary variable. Big-M constraints work, but they're notoriously sensitive to how large $M$ is chosen, and a poorly scaled $M$ can slow down the solver considerably.

Google's [CP-SAT](https://developers.google.com/optimization/cp/cp_solver) solver, part of the open-source [OR-Tools](https://developers.google.com/optimization) library, offers a cleaner alternative for exactly this kind of logical constraint: a **phase variable** per node, together with `OnlyEnforceIf`. Give every node an integer phase variable — 0 for the depot, 1 for a delivery stop, 2 for a pickup stop — and then directly enforce that phase is non-decreasing along any arc the model actually uses:

```python
model.Add(phase[i] <= phase[j]).OnlyEnforceIf(arc_literal)
```

This single line says exactly what the sequencing rule means in plain language: if the route uses the arc from $i$ to $j$, then $j$'s phase can't be smaller than $i$'s. No large constant, no scaling concerns — the constraint is only active on arcs the solver actually selects, and CP-SAT's propagation handles the rest directly.

## Room for Academic and Research Work

VRPB combined with **time windows** — where linehaul and backhaul customers each have their own allowed visiting interval on top of the sequencing rule — is a natural and well-studied extension. A **soft** version of the sequencing constraint, which allows a pickup before all deliveries are done but applies a cost penalty for doing so, better reflects fleets where partial reloading is possible, at some operational cost. VRPB with a **heterogeneous or electric fleet**, where vehicle capacity and range vary by vehicle, is an increasingly relevant direction as fleets electrify. A systematic benchmark of CP-SAT's phase-variable formulation against classic MILP big-M formulations, across a range of instance sizes, is also a solid, concrete topic for a thesis or paper.

## Implementation in Python

Putting the model together in CP-SAT starts with declaring the arc variables and the phase variable for every node:

```python
from ortools.sat.python import cp_model

model = cp_model.CpModel()
num_nodes = len(customers) + 1  # + the depot

# arc variable: does the truck travel from i to j?
arc = {}
for i in range(num_nodes):
    for j in range(num_nodes):
        if i != j:
            arc[i, j] = model.NewBoolVar(f"arc_{i}_{j}")

# phase variable per node: 0 for the depot, 1 delivery, 2 pickup
phase = [model.NewIntVar(0, 2, f"phase_{i}") for i in range(num_nodes)]

# the sequencing, capacity, and objective constraints are added the same way from here
```

From here, the sequencing constraint shown above, the two separate capacity limits for linehaul and backhaul load, and the travel-cost objective are all added to this same model. Once solved, the resulting route is guaranteed to finish every delivery before starting any pickup, with no empty backtracking between the two phases.

If you'd like a structured walkthrough of building routing models like this one, the Persian-language course on <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">vehicle routing with Python</a> covers it in depth. The note on [the time-dependent vehicle routing problem](/en/notes/time-dependent-vrp/) looks at another real-world complication — travel time that depends on time of day — that can be combined with the backhaul structure covered here.

Backhauls combine naturally with several starting warehouses; that extension is the [multi-depot vehicle routing problem (MDVRP)](/en/notes/multi-depot-vehicle-routing-problem/).

## Frequently Asked Questions

<h3>Why can't a truck just pick up and deliver in any order?</h3>
<p>On most delivery trucks, cargo is loaded in a specific order and can only be unloaded in the reverse order — the last pallet loaded is the first one unloaded. Mixing pickups and deliveries freely would require unloading and reloading mid-route to reach goods buried under other cargo, which defeats the purpose of combining the two trip types in the first place. VRPB's sequencing constraint — finish all deliveries before starting any pickup — reflects this physical reality directly.</p>

<h3>Why use CP-SAT's phase variables instead of a standard MILP big-M constraint?</h3>
<p>A big-M constraint needs a sufficiently large constant to work correctly, and choosing that constant poorly — too small and the model is wrong, too large and the solver slows down — is a common source of trouble in MILP formulations. CP-SAT's `OnlyEnforceIf` mechanism expresses the same logical rule directly, without needing a numeric constant at all, which tends to make the model both easier to get right and faster to solve.</p>

<h3>Where can I learn to build this kind of routing model from scratch?</h3>
<p>The Persian-language course on <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">vehicle routing with Python</a> builds up models like this one step by step, starting from the basics. If you'd like this model implemented against your own fleet and route data, you can get in touch through the <a href="/en/services/" style="color:#2563EB; font-weight:bold;">services page</a>.</p>
