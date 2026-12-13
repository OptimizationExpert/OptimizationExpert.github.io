---
title: "Post-Disaster Debris Clearance as an Arc Routing Problem"
description: "Why clearing debris-blocked roads after an earthquake or flood is an arc routing problem, not point-to-point routing, and how to optimize it."
pubDate: 2026-12-06
author: "dr-soroudi"
minimalImage: "./debris-clearance-arc-routing_mini.webp"
minimalImageAlt: "Minimal road network map with debris-blocked streets and a clearance truck"
image: "./debris-clearance-arc-routing.webp"
imageAlt: "Debris clearance truck moving along damaged streets after an earthquake, with blocked roads marked"
tags: ["Humanitarian Logistics", "Disaster Management", "Arc Routing", "Vehicle Routing", "OR-Tools"]
---

After a major earthquake or flood, a city's problem is not only broken bridges. Large parts of its streets are buried under rubble, fallen trees and building debris. That debris must be removed before relief trucks can even get through. So the question is: in what order should loaders and excavators clear the streets? It sounds simple, but mathematically it differs from most routing problems we know.

In ordinary routing, such as delivering aid to camps, the "customer" is a point that has to be visited. In debris clearance, the customer is the street itself, not a point on it. The full length of a street has to be traversed and cleared. That difference moves the problem from **node routing** to **arc routing**, a less familiar but very practical branch of transportation optimization.

## Why the Difference Matters

Suppose a municipality or relief agency tries to solve the problem with an ordinary routing model. It would have to turn each street into a symbolic point and then guess the distances. That loses accuracy and ignores key information such as the real length of each street. An arc routing model, by contrast, works directly on the edges of the graph, so the final answer is both more accurate and more realistic.

The same structure shows up well outside disasters. Companies such as Veolia in municipal waste collection, or cities responsible for snow plowing, face exactly this structure. In normal operations the goal is minimizing fuel cost. In a crisis, the goal becomes minimizing the time until critical routes reopen. When an ambulance or a water truck needs to reach a neighborhood, every minute of clearance delay matters directly.

Operationally, this is a problem of allocating scarce resources intelligently. Disaster management agencies and local relief bodies usually have only a few heavy machines. They must divide those machines across dozens of blocked streets so the most important routes open first. A poor allocation can create hours of unnecessary delay in getting help through.

![Concept map of a blocked street network and debris clearance trucks](./debris-clearance-arc-routing-mid.webp)

## Mathematical Formulation

The street network is a graph $G=(V,E)$ whose vertices are intersections and whose edges are streets. A subset of edges $R \subseteq E$ is blocked after the disaster and must be cleared. Each blocked edge $e \in R$ has a clearance load $q_e$ proportional to its debris volume. Each machine has a work capacity $Q$, for example its maximum daily working hours. The goal is a route for every machine so that all blocked edges are cleared at minimum total cost.

In the optimization literature this is the **Capacitated Arc Routing Problem** (CARP). A simplified formulation is:

$$
\min \sum_{k \in K} \sum_{e \in E} c_e \, x_e^k

$$

$$

\sum_{k \in K} z_e^k = 1 \quad \forall e \in R

$$

$$

\sum_{e \in R} q_e \, z_e^k \leq Q \quad \forall k \in K

$$

$$

x_e^k \geq z_e^k \quad \forall e \in R,\ \forall k \in K

$$

Here $z_e^k$ is binary and indicates whether machine $k$ is responsible for clearing edge $e$. The variable $x_e^k$ indicates whether machine $k$ traverses edge $e$ at all, either to clear it or just to pass through. Passing without servicing is called **deadheading**. The first constraint makes sure each blocked street is cleared exactly once, and the second respects each machine's capacity. In practice, route connectivity and subtour elimination constraints are also needed so each route is a genuine continuous tour from the depot.

## Research Potential

Unlike classic node routing such as the VRP, arc routing has not been explored nearly as much, and that gap is a good research opportunity in disaster management. One direction combines arc routing with uncertainty in each street's clearance time, because the real amount of debris is unknown until a machine arrives.

A second direction integrates arc routing for clearance with node routing for aid distribution. The two are coupled in practice, since a relief truck can only move once the street is open. A third direction designs fast heuristics for situations where damage data is still incomplete. In the first hours after a disaster, decision makers do not have time to run exact but slow models.

## Implementing It in Python

Like the other problems in this area, arc routing can be solved entirely with open-source Python tools; expensive commercial solvers are not required. The city graph and blocked edges can be built and managed with [NetworkX](https://networkx.org/). The assignment and capacity model is formulated and solved with [OR-Tools](https://developers.google.com/optimization), in particular its CP-SAT module.

The usual workflow is: first compute shortest paths between blocked edges with NetworkX, then model the assignment of edges to machines and the capacity limits with CP-SAT. For smaller instances, MILP solvers such as CBC or HiGHS also work. Input data can come from a simple Excel or CSV file with columns such as the blocked street ID, its length and its estimated debris volume.

For problems with a few dozen blocked streets, these open-source solvers usually respond within seconds to minutes. That speed is exactly what is needed in the critical first hours after a disaster. The related note on [debris management networks](/en/notes/disaster-debris-management-network/) looks at the next question: where the collected debris should go.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>Is arc routing only for natural disasters?</h3>
<p>No. The same structure appears in municipal waste collection, snow plowing and inspection of pipelines or power lines. Wherever the edge of the graph itself (a street, a pipe, a cable) needs service rather than a specific point, arc routing applies.</p>

<h3>How is this model different from road network restoration?</h3>
<p>In network restoration, the goal is to schedule repairs of damaged edges to restore connectivity. In debris clearance, the goal is to make streets passable, not necessarily to fully repair them. The two problems can complement each other, but their mathematical structure is different.</p>

<h3>Where should I start learning this kind of modeling in practice?</h3>
<p>The <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Vehicle Routing with Python</a> course (in Persian) teaches similar routing and assignment models with OR-Tools and CP-SAT, a good foundation for more specialized models such as arc routing.</p>

<h3>What should I do to implement this model for my own city or organization?</h3>
<p>Every city's data is different: the number of machines, the street map and local priorities all vary. To tune the model to your specific conditions, <a href="/en/services/" style="color:#2563EB; font-weight:bold;">expert consulting</a> is the fastest route.</p>
