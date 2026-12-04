---
title: "Bin Packing: Minimizing the Number of Trucks Needed"
description: "An introduction to the Bin Packing Problem in truck loading: mathematical formulation, how it differs from 3D container loading, and implementation with OR-Tools and CP-SAT in Python."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./bin-packing-truck-loading_mini.webp"
minimalImageAlt: "Minimal icon of several boxes being loaded onto a truck"
image: "./bin-packing-truck-loading.webp"
imageAlt: "Several trucks loading various boxes, with the goal of minimizing the number of trucks needed"
tags: ["Supply Chain", "Transportation", "Bin Packing", "OR-Tools", "CP-SAT", "Integer Programming"]
---

A distribution company's warehouse prepares several dozen packages for tomorrow's deliveries every night. The packages aren't all the same size and weight. Some are light and small, some are heavy and bulky. The loading supervisor has to decide how many trucks to fit these packages into. Every extra truck means more fuel cost, another driver, and more time. The question is simple: what's the minimum number of trucks needed to carry all the packages?

This is exactly what's called the Bin Packing Problem in operations research. A simplified version of it has been studied since the 1970s. Despite its apparent simplicity, this problem is computationally hard. For a large number of packages, finding the exact answer without the right tool becomes practically impossible. Fortunately, modern solvers like CP-SAT in [OR-Tools](https://developers.google.com/optimization) handle this problem well at industrial scale.

## What Is the Bin Packing Problem?

In the classic version, we have a number of items with known sizes. We also have a number of bins with equal capacity. The goal is to fit all the items into the fewest possible bins. No bin may exceed its capacity. In the truck-loading example, each package is an item and each truck is a bin. Truck capacity can be based on weight, volume, or both.

The important point is that, unlike the 3D container loading problem, this problem doesn't care about exact geometric arrangement. We assume that if the total size of the packages is less than the truck's capacity, physical fitting is also possible. This assumption is a good approximation for many real businesses. When packages are standard boxes or pallets, the main limit is usually total weight or volume, not the exact arrangement of each box.

## How It Differs From Similar Problems

This site has previously covered two closely related problems. The [cutting stock problem](/en/notes/cutting-stock-problem/) is one-dimensional and focuses on the length or width of raw material. The container loading problem is three-dimensional and also models the rotation and exact position of each box. Classic Bin Packing sits between these two. Its main focus is fast, scalable assignment of items to bins, without geometric complexity. For many day-to-day decisions in warehousing and distribution, this level of precision is sufficient and practical.

![Diagram assigning different boxes to trucks based on each truck's weight capacity](./bin-packing-truck-loading-mid.webp)

## Why This Matters

A company like DHL moves thousands of shipments between warehouses and customers every day. The decision of which truck each shipment is loaded onto directly affects how many trucks are needed. Cutting even one truck from a daily route creates significant savings at an annual scale. Industries like food distribution and retail face this same daily challenge.

A bad decision at this stage has two negative effects. Either extra trucks are rented or purchased, or existing trucks run half-empty. Both cases raise the shipping cost per package. When this decision is repeated every day for hundreds of packages, a fast optimization algorithm creates a real competitive advantage.

## Mathematical Formulation

Suppose we have $n$ packages, where package $i$ has weight $w_i$. The number of available trucks is at most $n$, since in the worst case each package needs its own truck. Each truck's weight capacity is $C$. The binary variable $y_k$ equals one if truck $k$ is used. The binary variable $x_{ik}$ equals one if package $i$ is placed in truck $k$.

$$
\min \; \sum_{k=1}^{n} y_k
$$

subject to:

$$
\sum_{k=1}^{n} x_{ik} = 1 \qquad \forall i=1,\dots,n
$$

$$
\sum_{i=1}^{n} w_i x_{ik} \le C \, y_k \qquad \forall k=1,\dots,n
$$

$$
x_{ik} \le y_k \qquad \forall i,k
$$

The first constraint says every package must be placed in exactly one truck. The second constraint enforces the weight capacity cap of each active truck. The third constraint ensures a package is only assigned to a truck that's actually in use. This model is a classic mixed-integer linear program. But because of the high symmetry among trucks, it's usually slow to solve with general-purpose solvers.

## A Two-Dimensional Extension: Weight and Volume Together

In practice, trucks usually have two kinds of limits: a weight cap and a volume cap. This case is called Vector Bin Packing. It's enough to add a volume constraint similar to the weight constraint, with volume capacity $V$ and each package's volume $v_i$:

$$
\sum_{i=1}^{n} v_i x_{ik} \le V \, y_k \qquad \forall k=1,\dots,n
$$

Sometimes packages have other restrictions too; for example, some packages can't go in the same truck because they carry incompatible chemicals. Adding such a constraint to the model isn't difficult. This flexibility is one of the reasons the MILP formulation is popular for this class of problem.

## Room for Academic and Research Work

Bin Packing is one of the most heavily studied problems in the operations research literature. One active research direction is the online version of the problem. In this case, packages arrive one at a time and decisions must be made without knowledge of future packages. Another direction is Vector Bin Packing with more than two dimensions — for example, weight, volume, and delivery time constraints all at once.

A third area combines Bin Packing with vehicle routing. In this combination, you must decide both which truck each package goes on and the route each truck takes. This combination gets close to the Capacitated Vehicle Routing Problem and offers a rich area for a thesis or paper.

## Implementation in Python

The good news is that solving this problem doesn't require an expensive commercial solver. The [CP-SAT](https://developers.google.com/optimization/cp/cp_solver) solver in [OR-Tools](https://developers.google.com/optimization) is purpose-built for this kind of combinatorial problem. Installing it is just a `pip install ortools` command, with no separate license needed.

The input data for this problem is usually a simple Excel or CSV file, containing each package's ID and weight. This data can be read directly with pandas and converted into a Python dictionary or list. The initial skeleton of the model in CP-SAT starts like this:

```python
from ortools.sat.python import cp_model

weights = [120, 85, 60, 95, 110, 40, 75]  # weight of each package (kg)
truck_capacity = 200
n_items = len(weights)
n_trucks = n_items  # simple upper bound: one truck per package

model = cp_model.CpModel()
x = {}
for i in range(n_items):
    for k in range(n_trucks):
        x[i, k] = model.NewBoolVar(f"x_{i}_{k}")
y = [model.NewBoolVar(f"y_{k}") for k in range(n_trucks)]

# the remaining constraints (item assignment and truck capacity) and the objective
# function are defined the same way.
```

One important practical point is breaking symmetry among the trucks. Since the trucks are identical in capacity, without an extra constraint, the solver explores an enormous and repetitive search space. Adding a simple constraint like "truck $k$ can only be active if truck $k-1$ is also active" helps a lot. This single constraint dramatically cuts the solve time. After solving the model, you can use [NetworkX](https://networkx.org/) to draw a diagram of the package-to-truck assignments. This diagram makes it easier for the operations team to review the solution.

If you need [help with an optimization project](/en/services/) of your own, or want to [learn mathematical modeling](/en/notes/mathematical-modeling-art/) from the ground up, those are good places to start.

## Frequently Asked Questions

<h3>Is Bin Packing the same as the Knapsack problem?</h3>
<p>No, these two problems are related but different. In Knapsack, there's a single bin and items are selected by value; in Bin Packing, there are many identical bins and the goal is to minimize how many of them are used.</p>

<h3>For a few hundred packages, how fast does CP-SAT give an answer?</h3>
<p>With symmetry breaking and a properly defined upper bound on truck count, CP-SAT usually reaches a near-optimal solution within a few seconds to a few minutes.</p>

<h3>Where should I start to learn this kind of supply chain problem?</h3>
<p>The Persian-language course on <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">supply chain routing and optimization with Python</a> gives a solid foundation for modeling this class of problem. To implement this model on your own company's real data, you can get in touch through the <a href="/en/services/" style="color:#2563EB; font-weight:bold;">services page</a>.</p>
