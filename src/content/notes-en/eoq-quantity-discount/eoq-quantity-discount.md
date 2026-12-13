---
title: "EOQ with Quantity Discounts: How Much Should You Order?"
description: "When a supplier offers a discount for larger orders, the simple EOQ formula isn't enough anymore. We look at the quantity discount model and its implementation in Python with Pyomo."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./eoq-quantity-discount_mini.webp"
minimalImageAlt: "Simple icon of a stepped price chart next to a price tag"
image: "./eoq-quantity-discount.webp"
imageAlt: "Conceptual diagram of discounted price tiers by order quantity and the optimal order point"
tags: ["Inventory Control", "Supply Chain", "Optimization", "Pyomo", "Nonlinear Programming"]
---

Suppose you're the buyer for a retail chain. A supplier makes an attractive offer: order three hundred units instead of one hundred, and the unit price drops by ten percent. Tempting — but a bigger order means a bigger warehouse, more capital tied up, and heavier holding costs. This exact tension is what this note is about: the Economic Order Quantity (EOQ) model when the unit price depends on order size.

## What's the Real Problem?

In the simple, classic EOQ case, the unit price of an item is assumed fixed. The only thing to optimize is the balance between ordering cost and inventory holding cost. But in the real world, suppliers often offer a stepped price schedule. For example: up to 100 units, the unit price is \$10. From 101 to 400 units, the price drops to \$9. Above 400 units, the price becomes \$8.

This price change makes the problem harder. Ordering more reduces total purchase cost, but that same larger order increases inventory holding cost, because average warehouse inventory rises. The optimal point is where the sum of three costs — purchasing, ordering, and holding — is minimized. This is exactly what's known as the **Quantity Discount** model.

## Model Components: Two Types of Quantity Discounts

There are two common types of quantity discounts. In an **All-Units Discount**, once the order quantity reaches a threshold, the discounted price applies to all units in that order. In an **Incremental Discount**, only the units above the threshold are priced at the new rate — earlier units keep the previous price. This difference shows up directly in the total-cost formula and changes the optimal result.

For the all-units discount case, the total annual cost function for each price tier is written as:

$$
TC(Q) = \frac{D}{Q} \cdot S + \frac{Q}{2} \cdot h \cdot P_i + D \cdot P_i

$$

Here, $D$ is annual demand and $S$ is the fixed cost per order. $h$ is the holding-cost rate as a fraction of price, and $P_i$ is the unit price at tier $i$. The first term is the ordering cost, the second is the holding cost, and the third is the annual purchase cost of the item.

## The Classic Algorithm for Solving It

The good news is this problem can be solved without complex numerical optimization. The classic algorithm has three steps. Step one: for the cheapest price tier, compute the classic EOQ using the standard formula. If this value falls within that tier's valid range, it's the definitive optimal answer. If not, move to step two.

Step two: for every tier where the computed EOQ doesn't fall within its range, take that tier's nearest boundary as a candidate solution. Step three: compute total cost for every candidate collected so far, and pick the lowest one. This simple algorithm is guaranteed optimal for the all-units discount case. But once other constraints — like warehouse capacity or purchasing budget — are added, an explicit optimization model becomes necessary.

## Why This Matters

The "how much should we order" decision is one of the most frequent decisions any commercial business makes. The entire warehouse-club retail industry is built around exactly this idea. A company like Costco has built its business model on bulk buying, passing part of its suppliers' quantity discounts on to customers. The decision of how much to order, and from which supplier, directly affects these companies' profit margins.

The same logic governs industrial supply chains. A factory that buys raw materials in bulk has to balance price discounts against working-capital cost. This model is a more deterministic cousin of the inventory-under-uncertainty problem — the difference is that here, demand is assumed known, and the focus is on the supplier's pricing structure.

## Room for Academic/Research Work

The quantity discount model is a good starting point for several research directions. One is generalizing the model to multiple items sharing a common warehouse-capacity or total purchasing-budget constraint — this case no longer has a closed-form solution and must be solved as an integer nonlinear program. Another direction is combining quantity discounts with demand or supplier lead-time uncertainty.

A third, more interesting direction is the multi-supplier quantity discount problem: each supplier has its own price-tier schedule, and both the supplier and the order quantity for each item must be determined simultaneously. This is exactly where the simple EOQ model turns into a genuine mixed-integer program, with dozens of decision variables and constraints to consider at once.

![Chart of discounted price tiers and the optimal order point](./eoq-quantity-discount-mid.webp)

## Implementation in Python

The good news is that solving these models — even the more complex multi-item, multi-supplier versions — doesn't require expensive commercial software. The open-source [Pyomo](https://www.pyomo.org/) library can model the problem, and a free solver like [HiGHS](https://highs.dev/) or [CBC](https://github.com/coin-or/Cbc) can solve it. For the simple single-item version, even a plain Python function with no solver at all is enough. But once a constraint is added, explicit modeling becomes necessary.

In the Pyomo model, the main decision variable is the order quantity $Q$, and auxiliary binary variables select the price tier. Each price tier has a binary variable indicating whether the order falls in that tier's range. Exactly one of these binary variables must equal one.

```python
from pyomo.environ import *

model = ConcreteModel()

# Base parameters
model.D = Param(initialize=4000)   # annual demand
model.S = Param(initialize=50)     # cost per order
model.h = Param(initialize=0.2)    # holding cost rate

# Decision variable: order quantity
model.Q = Var(domain=NonNegativeReals)

# Binary variables for selecting the price tier (three tiers)
model.y = Var([1, 2, 3], domain=Binary)

# Constraint: exactly one price tier must be selected
model.one_tier = Constraint(
    expr=sum(model.y[i] for i in [1, 2, 3]) == 1
)

# The remaining tier-range constraints and total-cost objective
# are defined the same way
```

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>Does this model only work for a single item?</h3>
<p>The basic version, yes — it considers only one item. But by adding a warehouse-capacity or shared-budget constraint, it can be generalized to several items at once.</p>

<h3>When should we switch to an explicit optimization model instead of the classic algorithm?</h3>
<p>When you have just one item and one supplier, the classic three-step algorithm is sufficient and exact. But with multiple items, multiple suppliers, or budget and warehouse constraints, an integer programming model becomes necessary — to learn this path from the ground up, see the <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Supply Chain Optimization with Python</a> course.</p>

<h3>What should I do to implement this model on my own company's real data?</h3>
<p>If you have your company's real price-tier and demand data, it's best to build the model matched to your business's specific constraints. You can request <a href="/en/services/" style="color:#2563EB; font-weight:bold;">services</a> for this.</p>
