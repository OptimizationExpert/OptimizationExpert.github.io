---
title: "Risk Pooling: Why One Central Warehouse Is Safer"
description: "Why pooling inventory into one central warehouse reduces the safety stock you need: the square-root law, the trade-off with transportation cost, and an optimization model for choosing the number of warehouses."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./risk-pooling-safety-stock_mini.webp"
minimalImageAlt: "Minimal icon of several warehouses pooling into one central warehouse"
image: "./risk-pooling-safety-stock.webp"
imageAlt: "Comparison of scattered regional warehouses versus one pooled central warehouse"
tags: ["Inventory Control", "Supply Chain", "Risk Pooling", "Uncertainty", "Pyomo"]
---

Imagine you're the supply chain manager of a large retailer. You have ten regional warehouses, one per city. Each warehouse has to hold safety stock, because each city's demand isn't known precisely in advance. Now the key question: if you merge all ten warehouses into one large central warehouse, what happens to your company's total safety stock? The answer isn't intuitive — and it's exactly the question behind a concept called **risk pooling**.

## Why This Matters

Risk pooling is one of the most powerful, and least expensive, supply-chain design decisions available. Without buying any new equipment, just by restructuring your warehouse network, you can sharply cut the safety stock you need. A company like Amazon faces exactly this trade-off: fewer, larger distribution centers need less inventory, but they push goods farther from the customer. The right call depends on each business's demand pattern, holding cost, and transportation cost.

This trade-off matters even more for industries with expensive or sensitive inventory. Industrial spare parts, specialty drugs, and high-risk seasonal goods are all cases where the cost of holding extra inventory is very high. In these cases, even a ten-percent cut in safety stock can mean real annual savings. That's why risk pooling is usually one of the first places supply chain consultants look.

## Why Does Risk Pooling Work?

Suppose each store's daily demand is independent of the others, with the same average. Let $\sigma$ denote each store's demand standard deviation. If we have $n$ independent stores, the standard deviation of total demand (summed across all stores) works out to:

$$
\sigma_{\text{total}} = \sqrt{n} \cdot \sigma

$$

This is the key insight. If each store keeps its own safety stock separately, total safety stock equals $n$ times a single store's safety stock. But if one central warehouse covers everyone's demand, it only needs $\sqrt{n}$ times as much, not $n$ times. This gap between $n$ and $\sqrt{n}$ is called the **square-root law**.

The safety stock needed to hit a target service level is given by the formula below, where $z$ is the service-level factor and $L$ is lead time:

$$

SS = z \cdot \sigma \cdot \sqrt{L}

$$

For the decentralized case with $n$ independent warehouses, total safety stock equals:

$$

SS_{\text{decentralized}} = n \cdot z \cdot \sigma \cdot \sqrt{L}

$$

For the centralized case with a single warehouse covering everyone's demand:

$$

SS_{\text{centralized}} = z \cdot \sigma \cdot \sqrt{n \cdot L}

$$

The ratio of these two is exactly $\sqrt{n}$. For ten stores, full pooling can cut safety stock by roughly a factor of three.

## When the Choice Isn't "One" or "All of Them"

In practice, the choice isn't only between "one central warehouse" and "one warehouse per store." You can split the network into $k$ regional warehouses, each covering a group of stores. When $k$ is small, pooling is stronger and safety stock lower, but distance to the customer and transportation cost rise. This is exactly where the problem turns into a real optimization problem, not a simple formula.

Total network cost can be written as a function of the number of warehouses $k$. The first term is safety-stock holding cost. The second is an approximate transportation cost, based on the continuous-approximation model from location theory. The third is the fixed cost of setting up each warehouse:

$$

C(k) = h \cdot z \cdot \sigma \sqrt{n \cdot k \cdot L} + \frac{T_0}{\sqrt{k}} + k \cdot f

$$

Here, $h$ is the holding cost per unit of inventory, $T_0$ is a transportation cost coefficient, and $f$ is the fixed cost per warehouse per period. The first term grows as $k$ increases, because pooling weakens. The second term shrinks as $k$ increases, because warehouses get closer to customers. This tension produces an optimal $k$ with the lowest total cost.

## A Simple Numerical Example

Suppose a company has 100 stores. Each store's daily demand has a standard deviation of 50 units, and lead time is one day. A 95% service level corresponds to $z=1.65$. Holding cost per unit of inventory per day is assumed at 200 (in local currency). The fixed cost per warehouse per day is 500,000, and the transportation cost coefficient $T_0$ is assumed at 20,000,000.

Plugging these into the formula above and trying values of $k$ from 1 to 100, total cost first decreases, then increases. In this hypothetical example, the minimum typically lands at a handful of regional warehouses — neither one warehouse nor a hundred separate ones. The exact number depends on the ratio of transportation cost to inventory holding cost.

![Comparison of safety stock before and after pooling](./risk-pooling-safety-stock-mid.webp)

It's worth noting that correlation between stores' demand changes the result significantly. If two stores' demand is perfectly correlated, pooling offers no benefit at all. Stores with similar consumption patterns usually correlate more than stores far apart. Because of this, pooling in practice is usually more beneficial than the fully independent theoretical case, but never less beneficial than the fully correlated case.

## Room for Academic and Research Work

Risk pooling has been one of the most active operations research areas of the last two decades. One research direction adds non-zero correlation between stores' demand. In that case, the simple square-root formula is no longer exact, and a covariance matrix is needed instead. A second direction combines risk pooling with facility location — instead of assuming store groupings are fixed, each warehouse's location and store assignment is optimized simultaneously.

A third, less-explored direction is **partial pooling**: instead of fully pooling inventory, only part of it (say, safety stock for slow-moving items) is centralized, while the rest stays decentralized. These hybrid models are well suited for a master's or doctoral thesis — they have both a clear mathematical foundation and real-world data, like store-level sales and transportation cost, that's usually accessible to researchers.

## Implementation in Python

Unlike many of the problems on this site, this one isn't a classic constraint-programming or integer problem — it's a continuous, nonlinear optimization problem. For problems like this, [Pyomo](https://www.pyomo.org/) paired with a nonlinear solver like [IPOPT](https://coin-or.github.io/Ipopt/) is a free, open-source option. In practice, $k$ has to be an integer. The usual approach is to first treat $k$ as continuous and find the optimal solution with IPOPT, then plug a few nearby integers into the cost formula and pick the best one.

```python
from pyomo.environ import (
    ConcreteModel, Var, Objective, Constraint, NonNegativeReals, minimize
)

model = ConcreteModel()

# problem parameters
n, sigma, L = 100, 50, 1
z, h, f, T0 = 1.65, 200, 500_000, 20_000_000

# decision variable: number of warehouses (continuous at this stage)
model.k = Var(domain=NonNegativeReals, bounds=(1, n))

# the rest of the objective (inventory + transportation + fixed cost)
# and the lower-bound constraint on k are defined the same way.
```

For the integer-rounding step, you can compute the function $C(k)$ directly in [NumPy](https://numpy.org/). Try a few integer values of $k$ around the continuous solution and keep the minimum. This combination of a free nonlinear solver and a local integer search needs no expensive commercial software, and is entirely sufficient for most mid-size companies.

## Frequently Asked Questions

<h3>Is pooling always the best decision?</h3>
<p>No. When transportation cost is very high or lead time is critical (say, for an emergency drug), keeping inventory close to the customer can be cheaper or more necessary overall, even with higher safety stock.</p>

<h3>Under what assumption is the square-root law exact?</h3>
<p>This law is most accurate under full independence of demand across locations. In the real world, demand is usually somewhat correlated, so the actual benefit of pooling is a bit smaller than the simple formula predicts.</p>

<h3>How can I apply this model to my company's actual distribution network?</h3>
<p>Every real distribution network has its own constraints and data; for an accurate implementation on your company's data, a dedicated <a href="/en/services/" style="color:#2563EB; font-weight:bold;">consulting session</a> is a more reliable path than running the generic formula. A Persian-language course on <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">supply chain and transportation optimization with Python</a> also covers these models in more detail.</p>

If you need [help with an optimization project](/en/services/) of your own, that's a good place to start.
