---
title: "Traveling Salesman: Modeling TSP with add_circuit in CP-SAT"
description: "Modeling the traveling salesman problem (TSP) with the add_circuit constraint in CP-SAT; no manual subtour elimination needed, with the full math formulation and Python code in OR-Tools."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./tsp-add-circuit_mini.webp"
minimalImageAlt: "Minimal icon of a circular route between several delivery points"
image: "./tsp-add-circuit.webp"
imageAlt: "A map of several delivery points connected by a single closed circular route"
tags: ["Optimization", "CP-SAT", "OR-Tools", "Python", "Vehicle Routing", "Constraint Programming"]
---

A delivery driver has to start at the depot, visit several customers, and return to the depot. The order of the visits matters, because each order produces a different total distance. This is exactly the classic traveling salesman problem, or TSP. In this note, we look at one of CP-SAT's most elegant tools for solving it: the `add_circuit` constraint.

## What Is the Traveling Salesman Problem?

In TSP, we have a set of points and the distance between every pair is known. The goal is to find a circular route that passes through every point exactly once. This route must start at one point and return to that same point. Among all possible routes, we need to find the shortest one.

The simplicity of the problem statement is deceptive. For 5 points, there are only a few dozen possible routes, and solving it by hand is easy. But for 20 points, the number of possible routes exceeds several billion billion. TSP is one of the most famous NP-hard problems in computer science and operations research.

## Why add_circuit? The Problem with Traditional Methods

The hardest part of modeling TSP is preventing subtours. Simply saying "every point has exactly one incoming edge and one outgoing edge" isn't enough. The solver might produce several small, disconnected loops. These loops all satisfy the degree constraint, but they aren't a single route.

In classic MILP models, this problem is usually solved with Miller-Tucker-Zemlin (MTZ) constraints, or by eliminating subtours one at a time. Both methods work, but each has a cost. MTZ constraints produce weak lower bounds and slow the solver down. Iterative subtour elimination needs a repeat loop: you solve the model, find the subtours, add a new constraint, then solve the model again.

The `add_circuit` constraint in CP-SAT eliminates this hassle entirely. It directly guarantees that the active edges form a single circuit over all the nodes, not several separate loops. The subtour-elimination logic is implemented inside the solver itself, very efficiently — you no longer have to write it yourself.

## Why This Matters

TSP isn't just a mathematical puzzle; it's the backbone of many industrial routing problems. A company like UPS plans millions of package-delivery routes every year, and the core of every single route is exactly one instance of TSP. Even larger problems like [vehicle routing](/courses/vrp-python/) with several vehicles are, in practice, built from a combination of several TSP subproblems.

Beyond transportation, TSP shows up in printed-circuit-board design, DNA sequencing, and even robotic-arm motion planning. Wherever the order of visiting several points affects total cost, some form of TSP is hiding in the background. This same breadth of application has made it one of the most studied problems in combinatorial optimization.

![Comparison of invalid subtours against one valid single circuit in TSP modeling](./tsp-add-circuit-mid.webp)

## Mathematical Formulation of TSP

For $n$ nodes, we define a binary decision variable $x_{ij}$. If the route goes directly from node $i$ to node $j$, this variable equals one.

The objective function minimizes the sum of distances:

$$
\min \; \sum_{i=1}^{n} \sum_{j \ne i} d_{ij} \, x_{ij}
$$

Every node must have exactly one outgoing edge and one incoming edge:

$$
\sum_{j \ne i} x_{ij} = 1 \quad \forall i, \qquad \sum_{i \ne j} x_{ij} = 1 \quad \forall j
$$

These two constraints alone aren't enough, since they allow several separate subtours to form. The classic formulation adds a third constraint to eliminate subtours, which is usually the most complicated part of the model. It is exactly this third constraint that `add_circuit` handles internally and optimally.

## Modeling with add_circuit in CP-SAT

This constraint's input is a list of arcs. Each arc is a triple `(tail, head, literal)`: the source node, the destination node, and a boolean variable. This variable indicates whether the arc is present in the final route.

An interesting feature of `add_circuit` is its support for self-loops. The arc `(i, i, lit)` means that if `lit` is true, node $i$ is not present in the circuit at all. This feature makes modeling problems with optional visits, like the prize-collecting TSP, very simple. Without this arc, every node would have to be visited.

For the classic TSP, where every point must be visited, the job is simple. You just need to build one arc with one boolean variable for every pair of nodes $i \ne j$. Then you hand this same list to `add_circuit`. The solver itself guarantees the output is a single circuit with no subtours.

## A Practical Example: One Courier's Route Across Five Customers

Suppose a courier has to start at the depot (node 0) and visit four other customers. The distance matrix between every pair of points is already computed. The goal is to find the order that minimizes the total distance traveled.

To model this, we build one boolean variable and one arc for every pair of nodes. Then we hand all these arcs to `add_circuit` and define the objective function as the weighted sum of distances over the active arcs. After solving, we just need to follow the active arcs to get the final route order.

## Practical Notes and Generalizations

The distance matrix doesn't need to be symmetric. `add_circuit` works perfectly well with asymmetric TSP (ATSP). In this case, the round-trip distance between two points isn't the same, for example because of one-way streets. You just need to define the weight of arc $(i,j)$ and arc $(j,i)$ separately and differently.

If you want to add time windows to the problem too, you can combine `add_circuit` with interval variables — exactly the same pattern seen in sequence-dependent setup in the [complete CP-SAT guide](/en/notes/cpsat-scheduling-guide/). For larger scales where exact solving becomes slow, combining `add_circuit` with [large neighborhood search](/en/notes/large-neighborhood-search-guide/) helps. This combination can find good solutions in a reasonable amount of time.

## Room for Academic/Research Work

TSP with add_circuit is a good starting point for broader research. One research direction is comparing `add_circuit`'s performance in CP-SAT against classic MILP formulations (like MTZ or Dantzig-Fulkerson-Johnson) on standard TSPLIB instances.

Another direction is generalizing to more industrial versions: TSP with time windows, asymmetric TSP with a heterogeneous fleet, or the prize-collecting TSP. In this last version, visiting every point isn't mandatory. Comparing `add_circuit`'s convergence speed at different scales is also an interesting topic. The effect of the order in which arcs are added on solve time still has room for research work too.

## Implementation in Python

The important point is that TSP can be solved entirely with free, open-source Python tools. There's no need for expensive commercial software. Google's [OR-Tools](https://developers.google.com/optimization), with its CP-SAT solver, provides exactly this capability for free.

The initial model skeleton is built like this:

```python
from ortools.sat.python import cp_model

n = len(distance_matrix)
model = cp_model.CpModel()

# one boolean variable and one arc for every pair of nodes
arcs = []
literals = {}
for i in range(n):
    for j in range(n):
        if i == j:
            continue
        lit = model.new_bool_var(f'x_{i}_{j}')
        literals[(i, j)] = lit
        arcs.append((i, j, lit))

model.add_circuit(arcs)
```

The rest of the objective function (the weighted sum of distances over the `literals` variables) and extracting the final route order from the solver's answer are defined the same way.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>What's the difference between add_circuit and the Routing module in OR-Tools?</h3>
<p>The Routing module (the `constraint_solver` package) is a ready-made, high-level framework for VRP and TSP with extensive capabilities. `add_circuit` in CP-SAT is a lower-level, more flexible constraint that you can combine with other CP-SAT constraints like interval variables.</p>

<h3>Is add_circuit also useful for multi-vehicle routing?</h3>
<p>Yes, with a generalization called `add_multiple_circuit`, which models several separate circuits at once. This topic is covered with full industrial examples in the course <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Vehicle Routing with Python</a>.</p>

<h3>What should I do for a custom implementation of this model on my company's real data?</h3>
<p>If you have real routing data and want a custom model built for you, you can raise the project details through <a href="/en/services/" style="color:#2563EB; font-weight:bold;">services</a>.</p>

## Summary

The traveling salesman problem, despite its simple statement, is one of the hardest and most widely used problems in combinatorial optimization. The `add_circuit` constraint in CP-SAT solves the hardest part of modeling it — subtour elimination — internally and efficiently. That means a cleaner model, shorter code, and better solve times. You no longer have to implement the complex MTZ logic or iterative subtour elimination yourself.
