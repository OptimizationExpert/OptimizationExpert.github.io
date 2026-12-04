---
title: "Vendor-Managed Inventory (VMI) in Supply Chains"
description: "An introduction to Vendor-Managed Inventory (VMI): why control of customer stock shifts to the supplier, its MILP formulation, and a Python implementation with PuLP."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./vendor-managed-inventory_mini.webp"
minimalImageAlt: "Simple icon of automatic shipment from a supplier to a customer's warehouse under VMI"
image: "./vendor-managed-inventory-en.webp"
imageAlt: "Conceptual diagram of a vendor-managed inventory model between a supplier and several customers"
tags: ["Supply Chain", "Inventory Control", "Supply Chain Management", "VMI", "Mixed-Integer Programming", "PuLP"]
---

In most supply chains, it's the customer who decides when to place an order. But in the **Vendor-Managed Inventory (VMI)** model, that rule flips. The supplier gets direct access to the customer's sales and inventory data, and decides on its own when to replenish the customer's stock. That simple shift in who owns the decision can meaningfully cut total supply chain cost. In this note, we build the mathematical model for VMI and solve it with open-source Python tools.

## What Exactly Is Vendor-Managed Inventory?

In traditional inventory management, each customer (say, a retail chain) tracks its own stock level. When inventory hits a reorder point, it sends a new order to the supplier. That means the supplier has no visibility into the customer's actual warehouse state — it only reacts to orders that arrive, not to the real demand behind them.

In the VMI model, this relationship reverses. The customer shares daily sales data and current inventory levels with the supplier. Seeing the full demand picture across all its customers, the supplier decides when and how much to ship to each one. This usually happens under a contract with agreed minimum and maximum stock levels. The result: the customer doesn't run short, and the supplier doesn't pile up excess inventory at the customer's site either.

## Why Does VMI Reduce Total Supply Chain Cost?

VMI's biggest advantage is dampening the **bullwhip effect**. When each customer orders independently, small demand fluctuations get amplified at each level of the supply chain. But when a single supplier sees all customers' demand at once, it can coordinate shipments. That coordination largely cancels out the artificial volatility caused by scattered, independent ordering.

Beyond that, the supplier can combine shipments to several nearby customers into a single truck route. The result is savings on transportation cost, right alongside savings on inventory holding cost. But this coordination requires a precise optimization model — the supplier needs to know exactly when and how much to ship to each customer. Otherwise, total system cost can end up higher than without VMI at all.

## Modeling VMI as a Mixed-Integer Program

Suppose the supplier must decide over a multi-period planning horizon how much to ship to each customer in each period. The goal is to minimize total inventory holding cost plus the fixed cost of each shipment, while keeping every customer's inventory between its contracted minimum and maximum at all times.

The main decision variables are the quantity shipped to each customer each period, plus a binary variable indicating whether a shipment to that customer happens at all in that period. An inventory-balance constraint updates each customer's stock level period by period.

$$
\min \sum_{i} \sum_{t} \left( h_i \cdot I_{i,t} + K_i \cdot y_{i,t} \right)
$$

$$
I_{i,t} = I_{i,t-1} + q_{i,t} - d_{i,t} \quad \forall i, t
$$

$$
S^{\min}_i \le I_{i,t} \le S^{\max}_i \quad \forall i, t
$$

$$
q_{i,t} \le M \cdot y_{i,t} \quad \forall i, t
$$

Here, $I_{i,t}$ is customer $i$'s inventory at the end of period $t$. $q_{i,t}$ is the quantity shipped that period, and $d_{i,t}$ is that period's forecasted demand. Parameter $h_i$ is the holding cost per unit, and $K_i$ is the fixed cost per shipment. The third constraint ensures inventory always stays within the contracted band $S^{\min}_i$ to $S^{\max}_i$. The fourth constraint ties the binary variable $y_{i,t}$ to the shipment decision — if no shipment happens, $q_{i,t}$ is forced to zero too.

## Why This Matters in Real Industry

VMI is one of the most successful supply-chain management innovations of recent decades. A company like Procter & Gamble set up a VMI system with Walmart back in the early 1990s. Under this model, P&G sees Walmart's store-level sales data directly, and decides itself when to restock shelves, without waiting for a formal order from Walmart.

The result of this collaboration was a sharp drop in shelf stockouts. At the same time, excess inventory sitting in Walmart's warehouses also decreased. Today, industries like grocery retail, auto parts, and pharmaceuticals use similar VMI models. Across all of them, coordinating orders from many scattered customers carries real economic value.

![Flow of data and goods in a VMI model between a supplier and several customers](./vendor-managed-inventory-mid-en.webp)

## Room for Academic and Research Work

The base VMI model above is a good starting point for research, not an ending point. You can treat each customer's demand as a random variable instead of a fixed quantity. The model then becomes a stochastic programming or robust optimization problem — similar to what we saw in the note on [two-stage supply chain design under demand uncertainty](/en/notes/stochastic-supply-chain-design/).

Another research direction combines the VMI decision with delivery-fleet routing. In that case, you simultaneously decide when to restock each customer and in what order trucks travel their routes. This combination is close to the classic **Inventory Routing Problem** in the research literature. A third research path is designing a profit-sharing mechanism between supplier and customer, where game theory also enters the model.

## Implementation in Python: PuLP for the VMI Model

The good news is that this MILP model doesn't need an expensive commercial solver. The [PuLP](https://coin-or.github.io/pulp/) library in Python works by default with the open-source [CBC](https://github.com/coin-or/Cbc) solver. For VMI problems with a few dozen customers and periods, this solver is entirely sufficient. If the problem scales up, you can just as easily connect the [HiGHS](https://highs.dev/) solver to the same PuLP code.

The code structure starts by defining the set of customers and periods. Then we build the decision variables and objective function. The third and fourth constraints from the formulation above are added the same way.

```python
from pulp import LpProblem, LpMinimize, LpVariable, LpBinary, lpSum

customers = ["A", "B", "C"]
periods = range(1, 13)
M = 10_000  # big-M upper bound for the binary variable

model = LpProblem("VMI_Replenishment", LpMinimize)

q = LpVariable.dicts("ship", (customers, periods), lowBound=0)
y = LpVariable.dicts("send", (customers, periods), cat=LpBinary)
I = LpVariable.dicts("inv", (customers, periods), lowBound=0)

# the remaining inventory-balance, contract bounds, and objective are defined the same way.
```

## Frequently Asked Questions

<h3>Does VMI only apply to large companies like Walmart?</h3>
<p>No. Even a small factory with a handful of steady customers can benefit from a simple version of VMI. The key ingredient is sharing sales data, not company size.</p>

<h3>How is VMI different from the classic inventory-routing problem?</h3>
<p>Inventory routing also brings truck-route decisions into the model. VMI, at its core, only decides the timing and quantity of shipments to each customer.</p>

<h3>If I want to build a custom VMI model for my own business, where do I start?</h3>
<p>The best starting point is a Persian-language course on <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">supply chain and transportation optimization with Python</a>. If your problem has its own specific data, you can reach a custom model faster through a <a href="/en/services/" style="color:#2563EB; font-weight:bold;">consulting session</a>.</p>

If you need [help with an optimization project](/en/services/) of your own, that's a good place to start.
