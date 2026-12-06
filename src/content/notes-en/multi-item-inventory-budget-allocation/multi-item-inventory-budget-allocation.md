---
title: "Multi-Item Inventory Budget Allocation"
description: "Allocating a limited inventory budget across many items: the NLP model, the Lagrangian approach and a practical Pyomo and IPOPT implementation."
pubDate: 2026-12-06
author: "dr-soroudi"
minimalImage: "./multi-item-inventory-budget-allocation_mini.webp"
minimalImageAlt: "Minimal icon of an inventory budget split across several items"
image: "./multi-item-inventory-budget-allocation.webp"
imageAlt: "A limited budget being allocated across several items on a warehouse shelf"
tags: ["Supply Chain", "Inventory Control", "Pyomo", "EOQ", "Nonlinear Programming"]
---

Suppose you are the purchasing manager of a retail chain. You stock thousands of items, and your cash budget for ordering is limited. Now you have to decide how much of each item to order.

If you compute the economic order quantity for each item on its own, ignoring the others, you will probably exceed your total budget. That is exactly where **multi-item inventory budget allocation** comes in. This note presents the problem's mathematical model, its solution and its Python implementation.

## Why Does Inventory Budget Allocation Matter?

The classic economic order quantity (EOQ) model assumes each item can be optimized separately. In the real world that assumption is often wrong: the company's cash budget is limited and shared by all items.

A company such as IKEA has thousands of items in its catalog. It cannot stock all of them without limits; it has to decide which items get a larger share of working capital.

The same challenge appears in pharmaceutical distribution. A distributor has to choose among thousands of drugs with a fixed budget. Fast-moving or higher-margin items usually deserve a larger share. That is exactly the decision this mathematical model helps make.

Ignoring the budget constraint has two consequences. Either the company exceeds its real budget, or it is forced to cut orders for every item uniformly and without logic. Neither is optimal. The note on [EOQ with quantity discounts](/en/notes/eoq-quantity-discount/) covers the single-item model this one builds on.

## The Multi-Item Inventory Budget Model

Suppose there are $n$ different items. For item $i$, four parameters are known: annual demand $D_i$, ordering cost $S_i$, holding cost $h_i$ and unit price $c_i$. The total budget for capital tied up in cycle stock is $B$.

The decision variable is each item's order quantity, $Q_i$ for $i=1,\dots,n$.

The objective minimizes the total annual ordering and holding cost:

$$
\min \; Z = \sum_{i=1}^{n} \left( \frac{D_i}{Q_i} S_i + \frac{h_i Q_i}{2} \right)
$$

The main constraint caps the average capital tied up in inventory:

$$
\sum_{i=1}^{n} \frac{c_i Q_i}{2} \le B
$$

$$
Q_i > 0 \qquad \forall i
$$

The model is an NLP because the objective contains the nonlinear term $D_i/Q_i$. Without the budget constraint, each item's optimal solution is the familiar EOQ formula: $Q_i^{*}=\sqrt{2D_iS_i/h_i}$.

When the budget constraint is active, the solution must be adjusted with a Lagrange multiplier $\lambda$. The optimal solution becomes:

$$
Q_i^{*} = \sqrt{\frac{2 D_i S_i}{h_i + \lambda c_i}}
$$

$\lambda$ is chosen so that the budget constraint holds exactly with equality. The larger $\lambda$, the smaller each item's order quantity. In other words, more expensive items (larger $c_i$) get a smaller share of the budget than cheaper ones.

For intuition, suppose $\lambda=0$. Then each item gets exactly its ordinary EOQ, but the total capital needed for all items usually exceeds the budget $B$. As $\lambda$ increases gradually, every item's order quantity shrinks a little, until total capital exactly equals $B$. An item with a higher unit price absorbs a larger share of this reduction than a cheap item with the same demand, for a simple reason: more capital is locked in each unit of it.

![The total budget is split across several items in different proportions](./multi-item-inventory-budget-allocation-mid.webp)

## Research Potential

This base model is a good starting point for broader research. Several common extensions are:

**Adding a service-level constraint.** Instead of deterministic demand, demand can be random, and a minimum service level (such as the probability of no stockout) added to the model, as in [risk pooling and safety stock](/en/notes/risk-pooling-safety-stock/).

**Making the model multi-period.** This note looked at a single-period, static model. A dynamic version optimizes budget allocation over several consecutive periods and allows budget to shift between them.

**Adding other constraints at once.** Warehouse space, supplier capacity or minimum order quantities can be added alongside the budget constraint, turning the model into a more realistic multi-constraint problem.

**A robust approach.** When parameters such as demand or cost are uncertain, robust or stochastic optimization gives solutions that hold up better against forecast errors.

Each of these directions could be the topic of an independent thesis or paper, especially when combined with real data from a specific industry such as pharmaceuticals, retail or spare parts.

## Implementing It in Python

This model needs no expensive software; open-source Python tools can solve it completely.

[Pyomo](http://www.pyomo.org/) is an algebraic modeling language in Python. Because the model is nonlinear, it needs an NLP solver; [IPOPT](https://coin-or.github.io/Ipopt/) is a free, open-source solver for this kind of problem and works directly with Pyomo.

If you want to solve a simplified, linear version of the model, for example by discretizing $Q_i$, the free solvers [HiGHS](https://highs.dev/) or [CBC](https://github.com/coin-or/Cbc) are also good options.

The code below shows the model skeleton:

```python
from pyomo.environ import *

items = ["A", "B", "C", "D"]
D = {"A": 1000, "B": 2000, "C": 500, "D": 1500}      # Annual demand
S = {"A": 50000, "B": 70000, "C": 30000, "D": 60000}  # Cost per order
h = {"A": 2000, "B": 3500, "C": 1200, "D": 2800}       # Annual holding cost per unit
c = {"A": 40000, "B": 60000, "C": 25000, "D": 50000}   # Unit purchase price
budget = 5_000_000  # Cap on capital tied up in inventory

model = ConcreteModel()
model.Q = Var(items, within=PositiveReals)

def total_cost(m):
    return sum(D[i] / m.Q[i] * S[i] + h[i] * m.Q[i] / 2 for i in items)

model.cost = Objective(rule=total_cost, sense=minimize)
```

The budget constraint and solver settings are added the same way. For a closer look at installing and choosing the right solver in Pyomo, see the note on [Pyomo solvers](/en/notes/pyomo-solvers/).

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>Why not just compute the simple EOQ formula for each item separately?</h3>
<p>The simple EOQ formula ignores the budget shared across items. If you optimize each item separately, the total capital required may exceed the company's real budget.</p>

<h3>Is this model only for retail?</h3>
<p>No. The same model applies to pharmaceutical distribution, spare parts and any business with several items and a limited cash budget. Only the input parameters change.</p>

<h3>How do I find the Lagrange multiplier $\lambda$?</h3>
<p>Usually with a simple bisection search on $\lambda$ until the budget constraint holds exactly. In practice, solving the NLP model directly with IPOPT removes the need for this manual search.</p>

<h3>Where should I start learning this kind of supply chain modeling?</h3>
<p>The <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Vehicle Routing with Python</a> course (in Persian) is designed for learning inventory and supply network problems like this one.</p>

<h3>What should I do to implement this model on my company's real data?</h3>
<p>If you have real item and budget data, the model is best customized to your business's specific constraints. You can get help through <a href="/en/services/" style="color:#2563EB; font-weight:bold;">expert consulting</a>.</p>

## Summary

Multi-item inventory budget allocation is a classic yet very practical inventory control problem. This note showed why optimizing each item separately is not enough, wrote the full NLP model with the budget constraint, derived a closed-form solution with the Lagrangian method and outlined its implementation in Pyomo.
