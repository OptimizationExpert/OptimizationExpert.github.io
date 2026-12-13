---
title: "Container Stowage Planning: Cutting Overstowage"
description: "A mathematical model for container stowage planning that reduces extra moves (overstowage) at later ports, with an OR-Tools CP-SAT implementation."
pubDate: 2026-12-06
author: "dr-soroudi"
minimalImage: "./container-stowage-planning_mini.webp"
minimalImageAlt: "Minimal icon of containers stowed on a ship deck with one container trapped"
image: "./container-stowage-planning.webp"
imageAlt: "Container ship with colored container stacks, a trapped container under others, a quay crane and an overstowage label"
tags: ["Port Logistics", "Maritime Transport", "Supply Chain", "Integer Programming", "OR-Tools", "CP-SAT"]
---

Every container on a cargo ship has a specific destination. Some must be unloaded at the first port of call; others leave the ship several ports later. If a container bound for an earlier port is stowed under containers bound for later ports, there is a big problem: at that port, the ship has to move several extra containers to reach the one it needs. In maritime terms this is **overstowage**. This note looks at **container stowage planning** from scratch, builds its mathematical model and solves it in Python.

## Why Is This a Real Optimization Problem?

Imagine a container ship sailing from Asia to Europe. At the first port it unloads and loads cargo, then moves on to the second and third ports. Each container carries a destination label, and the arrangement of containers on board is decided before departure. That decision is the **stowage plan**.

The trouble starts because containers are stacked in vertical columns, each with several tiers. A quay crane can only take a container from the top of a stack. If a container for port 1 sits under a container for port 2, unloading it at port 1 means first lifting off the upper container, then removing the lower one, and finally putting the upper container back on board. Each of these extra moves costs both time and money.

## Why This Matters

The cost of these extra moves is not small. Each extra crane move takes a few minutes, and in busy ports those minutes turn into hours. The ship leaves port later, which increases fuel and berth costs. Large shipping lines are very sensitive to this. A company such as Maersk operates hundreds of large container ships on multi-port routes; for a carrier like that, cutting overstowage by a few percent adds up to millions of dollars a year. That is why stowage planning is one of the classic, widely used problems of maritime operations research.

![Good versus poor container stowage on a ship](./container-stowage-planning-mid.webp)

## Mathematical Formulation

To simplify, we model a ship as a set of stacks, each with several tiers. Each container has a destination and a weight, and each container must be placed in exactly one slot, one stack and one tier.

The main decision variable is:

$$
\begin{aligned}
&x_{c,s,k} \in \{0,1\}\\
&\text{equal to one if container } c \text{ is placed in stack } s \text{ at tier } k
\end{aligned}
$$

Each container must have exactly one slot:

$$

\sum_{s} \sum_{k} x_{c,s,k} = 1 \quad \forall c

$$

Each slot holds at most one container:

$$

\sum_{c} x_{c,s,k} \le 1 \quad \forall s, k

$$

The weight constraint pushes heavier containers to lower tiers:

$$

\sum_{c} w_c \, x_{c,s,k} \ge \sum_{c} w_c \, x_{c,s,k+1} \quad \forall s, k

$$

The objective minimizes total overstowage. If container $c$ is in a lower tier than container $c'$ and has an earlier destination, one unit of overstowage is counted:

$$

\min \sum_{s} \sum_{k < k'} \sum_{c, c'} x_{c,s,k}\, x_{c',s,k'}\, \mathbb{1}[d_c < d_{c'}]

$$

This is a nonlinear integer program. In practice it is linearized with auxiliary variables, as in [linearizing binary products](/en/notes/linearizing-binary-products/), or solved directly with a constraint programming solver such as CP-SAT.

## Research Potential

In the academic literature this problem is known as the Master Bay Planning Problem or container stowage planning, and maritime transport researchers have worked on its variants for years. Some papers add ship stability constraints, since the vessel must stay balanced in heel and trim. Others study uncertainty in the actual weight of containers. Combining stowage with quay crane scheduling is another active research direction. For operations research and industrial engineering students, the area offers good thesis and paper opportunities, and realistic port data is usually available through simulation or instances published in papers.

## Implementing It in Python

No expensive commercial software is needed; open-source Python tools handle this problem well. For a combinatorial problem like this, [OR-Tools](https://developers.google.com/optimization) with the CP-SAT solver is a natural choice, and it is very fast with binary variables and logical constraints. If you are new to the basics of modeling, the note on [the art of mathematical modeling](/en/notes/mathematical-modeling-art/) is a good starting point.

The skeleton of the model starts like this:

```python
from ortools.sat.python import cp_model

model = cp_model.CpModel()

num_containers = len(containers)
num_stacks = 6
num_tiers = 4

# x[c, s, k] = 1 if container c is placed at stack s, tier k
x = {}
for c in range(num_containers):
    for s in range(num_stacks):
        for k in range(num_tiers):
            x[c, s, k] = model.NewBoolVar(f"x_{c}_{s}_{k}")

# Each container gets exactly one slot
for c in range(num_containers):
    model.Add(sum(x[c, s, k] for s in range(num_stacks) for k in range(num_tiers)) == 1)

# Each slot holds at most one container
for s in range(num_stacks):
    for k in range(num_tiers):
        model.Add(sum(x[c, s, k] for c in range(num_containers)) <= 1)
```

The weight constraints, destination ordering and the overstowage objective are added the same way. For smaller problems or the linearized version, [PuLP](https://coin-or.github.io/pulp/) is also a simple, free option.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>How is stowage planning different from berth allocation?</h3>
<p>Berth allocation is about where and when a ship moors. Stowage planning is about the exact position of each container on board. The two are usually solved separately but depend on each other; see the <a href="/en/notes/berth-allocation-problem/">berth allocation problem</a>.</p>

<h3>Is this model useful for small ships too?</h3>
<p>Yes. Even feeder ships with a few hundred containers benefit from the same principle. The problem is smaller, but the mathematics is the same. To learn more about this family of problems, see the <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Vehicle Routing with Python</a> course (in Persian).</p>

<h3>What should I do to get a tailored model for my own port's data?</h3>
<p>Every port and shipping line has its own constraints. To design a model that fits your real data, you can use <a href="/en/services/" style="color:#2563EB; font-weight:bold;">expert consulting</a>.</p>
