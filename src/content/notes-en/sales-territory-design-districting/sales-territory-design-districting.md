---
title: "Sales Territory Design: Balancing Districts"
description: "The districting problem in sales and distribution: how to assign geographic units to teams with a balanced workload and minimal dispersion, using CP-SAT."
pubDate: 2026-12-06
author: "dr-soroudi"
minimalImage: "./sales-territory-design-districting_mini.webp"
minimalImageAlt: "Minimal map divided into four colored districts with a center in each"
image: "./sales-territory-design-districting.webp"
imageAlt: "Map divided into four colored sales territories with customer points and each district's center"
tags: ["Supply Chain", "Districting", "Territory Design", "OR-Tools", "CP-SAT"]
---

Picture a distribution company with a hundred sales representatives, each visiting a number of stores every day. If territory boundaries are drawn badly, one rep drives a hundred kilometers a day while a colleague in the next district drives only ten. Neither situation is good. This is exactly what the optimization literature calls the **districting problem**.

## What Is the Real Problem?

Suppose we have a set of basic units: postal codes, stores or customers in a city. We need to split them into several territories, each assigned to one rep, one depot or one vehicle. Three conditions must hold at the same time. First, each territory should be compact and contiguous, not scattered across the city. Second, the territories' workloads should be roughly equal. Third, travel within each territory should be minimized.

The problem resembles facility location with one important difference. In the [facility location problem](/en/notes/facility-location-problem/), the goal is usually just to minimize distance. In districting, a workload balance constraint must also hold, and that extra constraint makes the problem much harder computationally.

Its applications go beyond sales. Delivery companies design parcel delivery zones the same way. Field service companies set each technician's coverage area with the same logic. Even drawing electoral districts is another version of the same mathematical problem.

## Why This Matters

UPS has worked on this challenge for years. Its well-known ORION system uses optimization to design daily delivery routes and areas. The goal is simple: cut kilometers driven without making any driver's workload unfairly heavy.

When districting is done poorly, costs creep up. A driver with an oversized area returns late and earns overtime. A rep with a small territory has idle capacity. Customers near the border between two districts are sometimes not covered at all. The problem is a practical, tangible example of resource allocation optimization.

Districting cannot be solved once and for all. As customers grow in one neighborhood and shrink in another, the balance breaks. Companies usually re-run the model every few months to adjust the boundaries.

![Comparing unbalanced and balanced districting](./sales-territory-design-districting-mid.webp)

## Mathematical Formulation

First we define the problem's components precisely. The set $I$ contains all basic units, for example postal codes. The set $J \subseteq I$ contains potential territory centers. The parameter $d_{ij}$ is the distance from unit $i$ to center $j$, and $w_i$ is the workload of unit $i$, for example its monthly orders. $p$ is the number of territories required and $\alpha$ the allowed percentage deviation from balance. $W = \sum_i w_i$ is the total workload.

We define two families of decision variables:

$$
x_{ij} \in \{0,1\} \quad \text{(unit } i \text{ is assigned to center } j\text{)}

$$

$$
\begin{aligned}
&y_j \in \{0,1\}\\
&\text{(point } j \text{ is activated as a territory center)}
\end{aligned}
$$

The objective minimizes total weighted distance:

$$

\min \sum_{i \in I} \sum_{j \in J} w_i \, d_{ij} \, x_{ij}

$$

The main constraints are:

$$

\sum_{j \in J} x_{ij} = 1 \qquad \forall i \in I

$$

$$

\sum_{j \in J} y_j = p

$$

$$

x_{ij} \le y_j \qquad \forall i \in I, j \in J

$$

$$

(1-\alpha)\frac{W}{p}\, y_j \le \sum_{i \in I} w_i x_{ij} \le (1+\alpha)\frac{W}{p}\, y_j \qquad \forall j \in J

$$

The first constraint ensures each unit belongs to exactly one territory. The second fixes the number of territories. The third only allows assignment to active centers. The fourth is the workload balance constraint that makes this problem special.

An important point: these four constraints alone do not guarantee that a territory is geographically contiguous. A territory might consist of several separate, distant pieces. Guaranteeing contiguity exactly requires additional network-flow constraints or a two-stage approach, explained below.

## Research Potential

Districting is one of the oldest problems in operations research, yet it still offers plenty of research opportunities. The contiguity constraint is an active research area in itself. Common methods add flow variables between neighboring units or use a minimum spanning tree for each territory; these models are more accurate but much heavier than the base model.

Another direction is multi-objective districting. Sometimes, besides workload balance, a territory's shape must also be compact and visually acceptable. Modeling shape compactness and workload balance together with mathematical measures is still not fully solved.

A third dimension is dynamic, multi-period districting. When demand changes over the year, frequently redrawing boundaries is costly and bad for sales team morale. Research that keeps old boundaries as much as possible and only makes necessary changes is an attractive thesis topic. Combining the problem with demand uncertainty is another open direction.

## Implementing It in Python

No expensive commercial software is needed; the model above can be solved entirely with open-source Python tools. For small and medium instances, Google's [OR-Tools](https://developers.google.com/optimization) with its CP-SAT solver is a very good option. For larger instances, [Pyomo](https://www.pyomo.org/) with the [HiGHS](https://highs.dev/) solver also works well.

An important practical point: contiguity is usually not built into the model exactly. In practice, the assignment and balance model above is solved first, and then a local search algorithm moves border units so that each territory becomes a single compact piece. This combination of an exact model and local improvement is much faster in practice than modeling contiguity fully.

The model skeleton in CP-SAT looks like this:

```python
from ortools.sat.python import cp_model

model = cp_model.CpModel()
n_units = len(units)
n_centers = len(candidate_centers)

# x[i, j] = 1 if unit i is assigned to center j
x = {}
for i in range(n_units):
    for j in range(n_centers):
        x[i, j] = model.NewBoolVar(f"x_{i}_{j}")

# y[j] = 1 if center j is activated
y = [model.NewBoolVar(f"y_{j}") for j in range(n_centers)]

# Each unit is assigned to exactly one center
for i in range(n_units):
    model.Add(sum(x[i, j] for j in range(n_centers)) == 1)

# Workload balance constraints and the objective are added the same way
```

After solving the base model, review the output with a simple function: plot each territory on a map, and if a territory is fragmented, run the local improvement step.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>Can this model handle large cities with thousands of postal codes?</h3>
<p>For very large problems, solving the MILP exactly becomes slow. Postal codes are then usually clustered into larger units first, and the model is run on those aggregated units. The <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Vehicle Routing with Python</a> course (in Persian) also covers these scaling techniques.</p>

<h3>Why not put the contiguity constraint directly into the model?</h3>
<p>Mathematically it is possible, but the number of required variables grows sharply. That is why practice combines the assignment model with a local improvement algorithm, which is faster and good enough in practice.</p>

<h3>What should I do to implement this model exactly around my company's data?</h3>
<p>Every company has its own constraints: working hours, administrative boundaries or customer preferences. To fit the model to those real conditions, <a href="/en/services/" style="color:#2563EB; font-weight:bold;">expert consulting</a> is the best route.</p>
