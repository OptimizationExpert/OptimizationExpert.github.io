---
title: "Generalized Vehicle Routing (GVRP): Visit One Point From Each Cluster"
description: "An introduction to the Generalized Vehicle Routing Problem (GVRP), where visiting just one point from each cluster is enough — with applications from logistics to vaccine distribution."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./generalized-vehicle-routing-problem_mini.webp"
minimalImageAlt: "Simple icon of several node clusters where only one node per cluster is selected and visited"
image: "./generalized-vehicle-routing-problem.webp"
imageAlt: "Conceptual diagram of a vehicle route that visits only one representative node from each cluster of nodes"
tags: ["Supply Chain", "Vehicle Routing", "GVRP", "Combinatorial Optimization", "OR-Tools"]
---

Suppose the nodes of a network aren't independent of each other, but arranged in groups. Call each group a cluster. The rule of the game is simple: it's enough to visit just one node from each cluster. The rest of that cluster's nodes can be ignored. This is the Generalized Vehicle Routing Problem, or GVRP. The definition is completely generic and isn't tied to any particular industry.

The key idea in GVRP is exactly this choice. In classic routing, every customer must be visited. In GVRP, customers within a cluster are treated as equivalent — reaching any one of them satisfies the whole cluster's demand. This simple assumption opens the door to a surprisingly wide range of applications.

## What Problems Can Be Modeled as GVRP?

The list of GVRP applications is remarkable, because wherever "choosing among several equivalent options" shows up, this model fits. In vaccine and medicine distribution, a health region is made up of several towns. Delivering to one town in that region covers the whole region. The <a href="/courses/health-opt/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Health Systems Optimization and Decision-Making with Python</a> course covers exactly this kind of regional distribution and coverage problem in the health sector.

In municipal waste collection, each city block has several collection points. Servicing just one of them usually covers the entire block. Parcel delivery works the same way: a customer may list several possible drop-off locations or lockers, and delivering to any one of them is enough. A company like Amazon, which uses Amazon Lockers across different cities, faces exactly this kind of routing flexibility. Other applications include choosing one school-bus stop out of several candidate locations. Even military planning for targeting one point within a target area falls into the same family of problems.

## Mathematical Formulation

Consider a directed graph $G=(N,A)$, where $N$ consists of a depot (node 0) and a set of customers. The customer set is partitioned into $m$ disjoint clusters $V_1, \dots, V_m$. Each cluster $V_k$ has a known demand $d_k$, which is satisfied by visiting any one of that cluster's nodes. The variable $x_{ij}$ equals one if arc $(i,j)$ is part of the chosen route. The variable $y_i$ equals one if node $i$ is selected and visited as its cluster's representative.

The objective is to minimize total travel cost.

$$
\min \; \sum_{(i,j) \in A} c_{ij}\, x_{ij}
$$

Exactly one node must be selected from each cluster.

$$
\sum_{i \in V_k} y_i = 1 \quad \forall k = 1, \dots, m
$$

Every selected node has exactly one incoming and one outgoing arc; an unselected node has none.

$$
\sum_{j:(i,j)\in A} x_{ij} = \sum_{j:(j,i)\in A} x_{ji} = y_i \quad \forall i \in N \setminus \{0\}
$$

A complete GVRP model also needs constraints that eliminate subtours disconnected from the depot, plus vehicle capacity constraints, exactly as in the classic capacitated vehicle routing problem. The two constraints above are GVRP's real distinguishing feature: they guarantee that exactly one representative is chosen from each cluster.

![Conceptual view of several node clusters, where only one node per cluster is selected on the vehicle's final route](./generalized-vehicle-routing-problem-mid.webp)

## Why This Matters

The real cost of routing is often hidden in details that the classic model ignores. When a customer is flexible and offers several equivalent points or delivery options, the situation is different. Forcing the model to visit all of those points imposes unnecessary extra cost. GVRP builds exactly this flexibility into the mathematical model, and the result is shorter, more realistic routes.

Another reason GVRP matters is its connection to other combinatorial optimization problems. The single-vehicle Generalized Traveling Salesman Problem (GTSP) is exactly the same idea. The school-bus routing problem can also be reframed within this same structure. Learning GVRP opens the door to the whole family of routing and location problems, and this family is covered in more depth in the <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Vehicle Routing with Python</a> course.

## Room for Academic/Research Work

GVRP is a relatively underexplored area of the routing literature, despite being over two decades old. One open research direction is defining new variants of the problem — for example, combining GVRP with multi-depot routing, time windows, or electric vehicles has received little attention so far. Another direction is designing more realistic objective functions: customer satisfaction can depend on which node within a cluster was selected, so simply covering the cluster isn't always enough.

A third direction is modeling uncertainty: each cluster's demand or each node's availability can change at the last minute. A systematic comparison of exact, heuristic, and metaheuristic methods for large-scale GVRP instances is also still an open area. This combination of graph theory, combinatorial optimization, and broad industrial applicability makes GVRP an attractive choice for a thesis or paper.

## Implementation in Python

The good news is that GVRP's cluster structure lines up exactly with a ready-made feature of Google's [OR-Tools](https://developers.google.com/optimization) library. Its routing module supports defining a "disjunction" between several nodes. With this feature, we tell the solver that at most one node from a group needs to be visited, not necessarily all of them. By setting a high penalty for skipping a cluster entirely, the solver is effectively forced to pick exactly one node from each cluster.

In practice, it's enough to hand the model the coordinates of all candidate nodes. Each cluster's nodes are grouped into a separate list. Then, for each cluster, a disjunction constraint is defined using the library's built-in function. This single constraint implements exactly the "one representative per cluster" selection we saw in the formulation above. The rest of the model — the distance cost function and the search strategy — is defined just like an ordinary routing problem. For real-world problems, this same structure extends easily by adding vehicle capacity, multiple vehicles, and time windows.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>What's the difference between GVRP and the Capacitated Vehicle Routing Problem (CVRP)?</h3>
<p>In CVRP, every customer is a separate, mandatory node. In GVRP, customers are grouped into clusters, and only one node from each cluster needs to be visited. This difference completely changes the solution space and the structure of optimal routes. The <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Vehicle Routing with Python</a> course teaches both versions from the ground up.</p>

<h3>Does GVRP only apply to transportation problems?</h3>
<p>No. As the applications section showed, GVRP is used in vaccine and medicine distribution, municipal waste collection, parcel delivery with multiple possible drop-off points, and even school-bus routing. Wherever a choice among several equivalent options comes up, this model fits.</p>

<h3>What should I do to implement a custom GVRP model for my own business?</h3>
<p>Every business has its own clustering structure and capacity constraints. To design and implement such a model precisely matched to your real situation, you can raise the project details through <a href="/en/services/" style="color:#2563EB; font-weight:bold;">services</a>.</p>
