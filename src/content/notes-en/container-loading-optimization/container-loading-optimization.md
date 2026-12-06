---
title: "Container Loading: When Packing Boxes Is Optimization"
description: "The Container Loading Problem and its mathematical model for packing boxes and pallets efficiently, solved with open-source Python tools such as CP-SAT."
pubDate: 2026-12-06
author: "dr-soroudi"
minimalImage: "./container-loading-optimization-mini.webp"
minimalImageAlt: "Minimal view of boxes packed inside a container"
image: "./container-loading-optimization.webp"
imageAlt: "A shipping container packed with boxes of different sizes, with a port crane in the background"
tags: ["Supply Chain", "Transportation", "Container Loading", "Integer Programming", "OR-Tools", "Logistics"]
---

Every time a warehouse prepares goods for export, a simple question comes up: how should these boxes and pallets be arranged inside the container? The goal is to leave as little empty space as possible and use as few containers as possible.

Left to a warehouse worker's experience or basic software, the result is usually poor: ten to thirty percent of the container's space goes unused. That empty space translates directly into higher shipping costs, which for a large company can reach millions of dollars a year. In the optimization literature this is the **Container Loading Problem** (CLP), one of the most practical members of the bin packing family.

Contrary to first impressions, CLP is not just a simple geometric puzzle. Boxes usually have uneven dimensions and different weights. Some cannot be rotated in every direction because they are labeled "this side up". Some cannot be placed under heavier boxes. Weight must also be distributed so the container's center of gravity does not shift in transit. The problem therefore has two parts at once: three-dimensional geometry and combinatorial assignment. We must decide which box goes in which container, and exactly where and with what rotation it is placed.

## Mathematical Formulation

Suppose there are $n$ boxes with dimensions $(l_i, w_i, h_i)$ and weight $m_i$, to be packed into containers with fixed dimensions $(L, W, H)$ and weight capacity $M$. The binary variable $a_{ik}$ equals one if box $i$ goes into container $k$. The continuous variables $x_i, y_i, z_i$ give the position of the corner of box $i$ in its container's coordinate system. The usual objective is to minimize the number of containers used:

$$
\min K = \sum_{k=1}^{n} u_k, \qquad u_k \in \{0,1\}
$$

$$
\sum_{k=1}^{n} a_{ik} = 1 \quad \forall i, \qquad a_{ik} \le u_k \quad \forall i,k
$$

For two boxes $i$ and $j$ in the same container not to overlap physically, at least one of six separation conditions along the three axes must hold: box $i$ is entirely to the left of, right of, in front of, behind, below or above box $j$. This is controlled with six binary variables $b^1_{ij}, \dots, b^6_{ij}$. For the $x$ axis:

$$
x_i + l_i \le x_j + M_{big}\,(1 - b^1_{ij}), \qquad
x_j + l_j \le x_i + M_{big}\,(1 - b^2_{ij})
$$

$$
b^1_{ij} + b^2_{ij} + b^3_{ij} + b^4_{ij} + b^5_{ij} + b^6_{ij} \ge a_{ik} + a_{jk} - 1 \quad \forall i \ne j, k
$$

The boundary and weight constraints are:

$$
0 \le x_i \le L - l_i, \quad 0 \le y_i \le W - w_i, \quad 0 \le z_i \le H - h_i, \qquad
\sum_i m_i\, a_{ik} \le M \quad \forall k
$$

In practice, most implementations discretize the container space into a grid instead of using continuous positions, and then use the three-dimensional no-overlap constraints of constraint programming solvers. This approach solves faster and makes it easier to add real-world constraints such as weight distribution or a loading order that makes unloading easier.

## Why This Matters

Container loading optimization directly affects three major supply chain costs: the number of containers rented, fuel cost and carbon footprint. A company such as IKEA moves millions of flat-packed products every year between factories, warehouses and stores around the world. IKEA has long designed its product packaging together with efficient loading in trucks and containers, and that attention to loading is one reason its transport costs have stayed competitive.

At a larger scale, container shipping lines face a related version of the problem: deciding which container sits in which part of the ship to keep the vessel stable. With container freight rates rising in recent years and growing pressure to cut carbon emissions, even a few percent of improvement in loading efficiency matters. For a mid-sized exporter, that can mean hundreds of thousands of dollars of savings a year, a figure that is hard to reach with manual methods.

## Research Potential

Container loading is one of the oldest research branches of combinatorial optimization, and it is still very active. Its richer versions leave plenty of room for work. One example is multi-container loading with order priorities. Another considers the unloading sequence on multi-stop routes. Dynamic stability of the load against transport vibrations, not just static stability, is also an important topic. Combining CLP with vehicle routing is another, known in the literature as 3L-CVRP (three-dimensional loading CVRP); the note on [bin packing for truck loading](/en/notes/bin-packing-truck-loading/) covers a simpler relative.

Reinforcement learning is a growing research direction too, used to learn fast packing policies instead of solving an exact MILP that becomes slow with many boxes. The problem is NP-hard and industrial versions usually carry company-specific constraints, which makes it a good opportunity for a thesis or paper with both a strong theoretical basis and direct testing on real warehouse or carrier data.

![Simple view of boxes arranged in a shipping container](./container-loading-optimization-mid.webp)

## Implementing It in Python

Solving CLP does not require expensive specialized logistics software. The discretized version can be modeled well with [OR-Tools](https://developers.google.com/optimization), in particular its CP-SAT module. The solver natively supports multi-dimensional no-overlap constraints (NoOverlap2D, and the same idea extended to three dimensions), so each box can be defined as an interval variable on each of the three axes. Modeling CLP in CP-SAT feels a lot like sequencing and scheduling problems; the note on [job shop scheduling with CP-SAT](/en/notes/job-shop-scheduling-cp-sat/) shows the same style of modeling.

For larger problems with several hundred boxes, a hybrid approach works better. First an initial heuristic runs, such as layer-by-layer packing by volume, then a local optimization step improves the result. This combination usually gives better practical results than solving the full model. Input data can be read from an Excel or CSV file with columns for each box's length, width, height, weight and rotation limits. The model's output is the exact coordinates and rotation of each box in each container, which can be handed straight to the warehouse team as packing instructions.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>Is this model only for shipping containers?</h3>
<p>No. The same logic applies to loading trucks, rail wagons or even warehouse shelves. In each case only the dimensions of the loading space change, along with some specific constraints such as truck axle weight limits.</p>

<h3>Where should I start learning to model packing and routing problems like this?</h3>
<p>The <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Vehicle Routing with Python</a> course (in Persian) is a good foundation for CP-SAT and for modeling combinatorial spatial constraints like these.</p>

<h3>What should I do to implement this model for my own warehouse or export fleet?</h3>
<p>Share your item dimensions and real constraints through <a href="/en/services/" style="color:#2563EB; font-weight:bold;">expert consulting</a>, and a loading model can be designed around your needs.</p>
