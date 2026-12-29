---
title: "Sequence-Dependent Setup Times in CP-SAT"
description: "Modeling sequence-dependent setup times with CP-SAT's add_circuit, framed as an asymmetric TSP, with a full worked numeric example."
pubDate: 2026-12-10
author: "dr-soroudi"
minimalImage: "./cp-sat-sequence-dependent-setup-times_mini.webp"
minimalImageAlt: "Minimal icon of two paint drums with a setup-time clock symbol between them"
image: "./cp-sat-sequence-dependent-setup-times.webp"
imageAlt: "Three jobs on a production line with sequence-dependent setup time between each pair"
tags: ["CP-SAT", "OR-Tools", "scheduling", "Constraint Programming", "optimization"]
relatedCourses: ["vrp-python"]
relatedNotes: ["cpsat-scheduling-guide", "cp-sat-conflicting-constraints", "large-neighborhood-search-guide"]
hubCluster: scheduling
---

Picture a factory running several different products on a single line, one after another. Between any two products, the machine has to be cleaned or adjusted. That adjustment costs time and money. The key detail is that this time depends on the order of jobs. Switching from white paint to red takes a different time than red to white. This is exactly the sequence-dependent setup time problem. This note shows how to model and solve it with the CP-SAT solver.

## Why This Matters

In many industries, setup cost is the real difference in profitability. A company like Renault, on its paint and assembly line, faces exactly this challenge. A poor color sequence can add hours of extra cleaning time to the line. That is why the car sequencing problem is one of the best-known problems in this corner of the optimization literature.

What sets this problem apart from plain scheduling is that cost depends on order. If setup cost were fixed and sequence-independent, the problem would be far simpler. In practice, though, the cost of switching from job i to job j differs from switching from j to i. That asymmetry turns this into a genuine sequencing problem.

## Problem Framework

Suppose $n$ jobs must run on one machine. Each job $i$ has a fixed processing time $p_i$. Between any two consecutive jobs $i$ and $j$, there is a setup cost $s_{ij}$. This cost is usually asymmetric, meaning $s_{ij}$ does not equal $s_{ji}$.

The goal is to find the job order that minimizes total setup time. Total processing time is fixed regardless of order. So minimizing makespan is exactly equivalent to minimizing the sum of setup costs along the chosen sequence.

Here is the interesting part: this has exactly the structure of the asymmetric traveling salesman problem, or asymmetric TSP. Each job is a city, and the setup cost is the distance between two cities. This resemblance lets us borrow the rich toolkit built for TSP to solve this problem.

## Mathematical Formulation

By adding one virtual node called start ($0$), we turn the problem into a Hamiltonian circuit. The decision variable $x_{ij}$ equals one if job $j$ runs immediately after job $i$.

$$
\min \sum_{i=0}^{n} \sum_{j=0,\, j\neq i}^{n} s_{ij}\, x_{ij}
$$

Subject to:

$$
\begin{aligned}
\sum_{j \neq i} x_{ij} &= 1 \quad \forall i,\\
\sum_{i \neq j} x_{ij} &= 1 \quad \forall j
\end{aligned}
$$

These two constraints guarantee every node has exactly one successor and one predecessor. But they are not enough on their own. The solution could split into several disconnected subtours instead of one single path. To rule that out, a subtour elimination constraint is needed:

$$
u_i - u_j + n\, x_{ij} \le n-1 \qquad \forall i,j \in \{1,\dots,n\},\ i \neq j
$$

Here $u_i$ is an auxiliary rank variable. This is the classic MTZ formulation, usually written with a Big-M. CP-SAT's real strength is that it needs none of this algebra at all. The global `add_circuit` constraint, with no Big-M anywhere, guarantees the output is a single circuit with no subtours on its own.

## A Worked Numeric Example

Consider three jobs A, B and C with processing times 4, 3 and 5. The setup cost matrix is asymmetric, given below:

$$
\begin{aligned}
s_{AB}&=3, & s_{AC}&=6, & s_{BA}&=4,\\
s_{BC}&=2, & s_{CA}&=5, & s_{CB}&=3
\end{aligned}
$$

With only three jobs, all six possible sequences can be checked by hand. For A→B→C, the total setup equals $s_{AB}+s_{BC}=3+2=5$. For A→C→B it equals $s_{AC}+s_{CB}=6+3=9$.

The rest follow the same way: B→A→C equals 10, B→C→A equals 7, C→A→B equals 8, and C→B→A equals 7. Among all of these, A→B→C with total setup 5 wins. Total run time equals processing time plus this cost, so $4+3+5+5=17$ units.

![Modeling the optimal sequence as a circuit with setup costs](./cp-sat-sequence-dependent-setup-times-mid.webp)

## Research and Academic Potential

Sequence-dependent setup time scheduling is one of the most widely applied branches of scheduling research. One important direction extends this model to parallel machines. There, each job must both be assigned to a machine and placed in the right order.

Another direction is family-based setup. Here, cost is only incurred when switching between two different product families, not between every pair of jobs. This structure shrinks the problem size sharply, and it matches real industries such as pharmaceutical packaging or printing much more closely.

A third direction combines sequence-dependent setups with hard delivery deadlines. That combination pushes the problem toward a multi-objective scheduling model, which offers strong potential for a master's or doctoral thesis.

## Python Implementation

The good news is that this problem can be modeled for free, with no commercial solver at all. [OR-Tools](https://developers.google.com/optimization) and the `add_circuit` constraint in CP-SAT do exactly that. This is the same technique introduced in the [complete CP-SAT guide](/en/notes/cpsat-scheduling-guide/). The focus here is on the mathematical structure itself.

```python
from ortools.sat.python import cp_model

model = cp_model.CpModel()

durations = [4, 3, 5]
setup = [
    [0, 3, 6],
    [4, 0, 2],
    [5, 3, 0],
]
n = len(durations)

arcs = []
for i in range(n):
    arcs.append((n, i, model.new_bool_var(f'start_{i}')))
    arcs.append((i, n, model.new_bool_var(f'end_{i}')))
    for j in range(n):
        if i != j:
            lit = model.new_bool_var(f'x_{i}_{j}')
            arcs.append((i, j, lit))
# The add_circuit constraint and the objective are defined the same way
```

The key detail is the virtual node numbered `n`. It plays the role of the circuit's start and end, without being a real job.

## Summary

Sequence-dependent setup time is one of the most realistic and frequent problems in industrial scheduling. Seeing it as a traveling salesman problem makes solving it far simpler. The `add_circuit` constraint in CP-SAT models this formulation directly, with no Big-M and no manual rank variables.

## Frequently Asked Questions

<h3>Why does this problem resemble the traveling salesman problem (TSP)?</h3>
<p>Because both problems look for the lowest-cost path connecting a set of nodes. In sequence-dependent setup scheduling, the nodes are jobs, and the edge cost is the setup time.</p>

<h3>Can this model be extended to parallel machines?</h3>
<p>Yes. In that case you also need a job-to-machine assignment variable, and the add_circuit constraint must be written separately for each machine.</p>

<h3>Where should I start to go deeper on CP-SAT scheduling?</h3>
<p>The course <a href="/courses/production-planning-scheduling/" style="color:#2563EB; font-weight:bold;">Production Planning and Scheduling with Python</a> applies these same CP-SAT techniques to real industrial problems.</p>

<h3>What if my setup matrix is very large and irregular?</h3>
<p>In that case your problem's structure needs a closer, dedicated look. For a detailed review of your data and an implementation tailored to your production line, you can book a <a href="/consultation/" style="color:#2563EB; font-weight:bold;">consultation</a>.</p>

<!-- Paired with the Persian version: potential/cp-sat-sequence-dependent-setup-times/cp-sat-sequence-dependent-setup-times.md. This English file is a courtesy translation, not part of the site's publishing schema. -->
