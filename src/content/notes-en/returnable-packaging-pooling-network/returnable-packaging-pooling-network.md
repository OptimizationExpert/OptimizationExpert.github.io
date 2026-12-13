---
title: "Returnable Packaging Pooling Network Design"
description: "A mathematical model for designing a returnable packaging (pallet and crate) pooling network: washing returns versus buying new, implemented in Python."
pubDate: 2026-12-06
author: "dr-soroudi"
minimalImage: "./returnable-packaging-pooling-network_mini.webp"
minimalImageAlt: "Minimal icon of a wooden pallet inside a cycle of outbound and return arrows"
image: "./returnable-packaging-pooling-network.webp"
imageAlt: "Network of customer warehouses and a pallet service center with flows of full and empty pallets"
tags: ["Supply Chain", "Green Supply Chain", "Returnable Packaging", "Circular Economy", "OR-Tools"]
---

Consider a company such as CHEP. This Australian-founded company rents out millions of blue wooden pallets around the world. A food manufacturer sends a full pallet to a store; the store unloads it and is left holding an empty pallet. That pallet must either go back into the cycle or be thrown away. This simple decision, multiplied across thousands of stores and hundreds of manufacturers, becomes a network optimization problem.

Returnable packaging is not only pallets. Plastic produce crates, metal beer kegs and automotive parts containers tell the same story. Each is expensive to make, so none is meant for single use. The company has to decide where to collect empty packaging, where to clean and inspect it, and when to buy a new unit instead of washing an old one. That is exactly where mathematical modeling comes in.

## Why This Is a Network Optimization Problem

Suppose several customer sites need a set number of full packaging units each week and, in roughly the same proportion, generate empty ones. Between them, a number of **service centers** must be built for washing, repairing and inspecting returned packaging. The first question: where should these centers be? The second: how much empty packaging should each customer send to each service center?

The third, and perhaps most important, question: a percentage of packaging is always lost or damaged in the market. Should it be replaced by buying new units, or is it better to increase washing capacity? This balance between buying new and recirculating determines the company's total cost, and without a mathematical model it is usually decided by guesswork.

## Mathematical Formulation

Let $i \in I$ be the customers and $j \in J$ the candidate service center locations. Each customer $i$ needs a fixed demand $d_i$ of full packaging per period and returns empty packaging at rate $r_i$. The binary variable $y_j$ equals one if service center $j$ is built. The variable $f_{ij}$ is the volume of empty packaging sent from customer $i$ to center $j$, and $g_{ji}$ the volume of cleaned packaging returned from center $j$ to customer $i$. The continuous variable $b_j$ is the number of new units bought at center $j$ and put into circulation.

The objective minimizes the sum of four costs: the fixed cost of opening service centers, outbound and return transport, washing and inspection per unit, and buying new packaging:

$$
\begin{aligned}
&\min \sum_{j \in J} c_j y_j + \sum_{i \in I}\sum_{j \in J} (t_{ij} f_{ij} + t_{ji} g_{ji})\\
&+\,\sum_{j \in J} w_j \Big(\sum_{i \in I} f_{ij}\Big) + p \sum_{j \in J} b_j

\end{aligned}
$$

The most important constraint is flow balance at each service center: what comes in, plus any new units bought there, must equal what goes out, because packaging neither piles up nor disappears at the center:

$$

\sum_{i \in I} f_{ij} + b_j = \sum_{i \in I} g_{ji} \quad \forall j \in J

$$

The second constraint guarantees that each customer's demand is fully met: the clean packaging arriving at customer $i$ from all centers must equal that customer's demand:

$$

\sum_{j \in J} g_{ji} = d_i \quad \forall i \in I

$$

The third models the real return ceiling: the empty packaging a customer sends to all centers cannot exceed its actual return rate, since some packaging is always lost in the market:

$$

\sum_{j \in J} f_{ij} \le r_i \quad \forall i \in I

$$

The last constraint says that flow can only pass through open centers:

$$

f_{ij} \le M \, y_j \quad \forall i \in I, j \in J

$$

## Why This Matters

CHEP has more than 300 million pallets worldwide. If just one percent of them were lost instead of returned, replacement costs would quickly reach millions of dollars. The dairy and brewing industries repeat the same story with crates and kegs. A poorly designed washing network is therefore not a minor operating cost but a major financial risk.

The problem is also tied directly to the circular economy. Every time a pallet or crate is recirculated instead of producing a new one, less wood and plastic is used and less waste is generated. Companies that design this network well pay less and leave a smaller environmental footprint, so the problem is both a financial and a sustainability problem; the note on [closed-loop supply chain design](/en/notes/closed-loop-supply-chain/) looks at the same logic for products.

![Returnable packaging pooling network with a service center between outbound and return flows](./returnable-packaging-pooling-network-mid.webp)

## Research Potential

The problem is also a good field for academic research. Its deterministic version is a network design problem with flow balance, but the real version is almost always uncertain: packaging return rates differ from week to week and are not known exactly in advance. That connects directly to two-stage stochastic programming and robust optimization, two very active areas in the supply chain literature.

A second angle adds time and limited washing capacity per period, turning the problem into a multi-period circular inventory model. A third combines the model with pricing packaging rentals, similar to CHEP's real business model. Each of these extensions could be an independent paper or thesis topic.

## Implementing It in Python

No expensive commercial software is needed. The model above is a simple mixed-integer linear program that open-source Python tools handle well. Here we use Google's [OR-Tools](https://developers.google.com/optimization), the same library used in the note on [empty container repositioning](/en/notes/empty-container-repositioning/); its `linear_solver` module with the open-source [CBC](https://github.com/coin-or/Cbc) solver is entirely sufficient at this scale.

For larger multi-period problems, the same structure can be rewritten in [Pyomo](https://www.pyomo.org/) and connected to other solvers such as [HiGHS](https://highs.dev/). Input data such as demand, return rates and transport costs is usually read from a simple Excel or CSV file; the real complexity lies in modeling the constraints correctly, not in the input format.

```python
from ortools.linear_solver import pywraplp

solver = pywraplp.Solver.CreateSolver("CBC")

# y_j: build service center j?
y = {j: solver.BoolVar(f"y_{j}") for j in service_centers}

# f_ij: empty packaging sent from customer i to center j
f = {(i, j): solver.NumVar(0, solver.infinity(), f"f_{i}_{j}")
     for i in customers for j in service_centers}

# Real return ceiling of each customer
for i in customers:
    solver.Add(sum(f[i, j] for j in service_centers) <= return_rate[i])

# Flow balance, demand fulfillment and the objective are added the same way
```

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>Is this model only for pallets?</h3>
<p>No. Any expensive returnable packaging, from produce crates to beer kegs and parts containers, has the same mathematical structure. Only the cost parameters and return rates change.</p>

<h3>Why not go straight to stochastic programming instead of a deterministic model?</h3>
<p>A deterministic model is simpler to start with and gives a clear view of the problem's structure. When return rates are genuinely uncertain, the same model can be extended to a two-stage stochastic model, a topic also covered in the <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Vehicle Routing with Python</a> course (in Persian).</p>

<h3>If I have my company's real data, how do I implement this model?</h3>
<p>If your real pooling network has several levels, several packaging types or complex capacity limits, the model is best tuned to your own data. You can get in touch through <a href="/en/services/" style="color:#2563EB; font-weight:bold;">expert consulting</a>.</p>
