---
title: "Joint Pricing and Inventory Optimization: Why Together?"
description: "Why jointly optimizing price and order quantity beats deciding separately: the price-dependent newsvendor model, critical ratio, and an example."
pubDate: 2027-01-02
author: "dr-soroudi"
minimalImage: "./joint-pricing-inventory-optimization_mini.webp"
minimalImageAlt: "Minimal icon linking a price tag to an inventory box"
image: "./joint-pricing-inventory-optimization.webp"
imageAlt: "Comparing separate pricing and inventory decisions with a joint decision"
tags: ["Inventory Control", "Supply Chain", "Dynamic Pricing", "Revenue Management", "Pyomo"]
relatedCourses: ["vrp-python", "uncertainty-modeling"]
relatedNotes: ["newsvendor-safety-stock", "multi-echelon-inventory-optimization", "risk-pooling-safety-stock"]
---

Imagine you manage a seasonal apparel store. Two decisions sit in front of you. First, what price should each shirt carry? Second, how many units should you order? At most companies, two separate teams make these calls. Marketing sets the price. Supply chain then computes the order quantity, given that price. But the two decisions are deeply linked. A higher price lowers demand and reshapes the inventory you actually need. Inventory that is too low or too high also changes what the best price would have been. Deciding them apart usually leaves real profit on the table.

## Why This Matters

Joint pricing-inventory optimization is one of the most consequential retail decisions. Companies like Zara, in fast fashion, face exactly this challenge every season. Seasonal goods have a short shelf life. Whatever stays unsold loses almost all its value. The initial price and the initial order quantity both drive the season's profit directly. Deciding them in isolation carries a real, measurable cost in this kind of business.

This problem is not limited to apparel. Any industry with a short product life cycle, from consumer electronics to seasonal goods, faces the same coupling. Even in online retail, dynamic pricing and warehouse inventory management need to move together. When two separate teams own these decisions, profit leaks out. That is why this problem has drawn so much attention in operations research and revenue management.

## Framing the Problem

The simplest version of this problem is a generalized newsvendor model. In the classic newsvendor problem, only the order quantity is a decision. Price is assumed fixed in advance. In the joint version, price becomes a decision too. Demand now depends on the selling price, not a single fixed number. As price rises, average demand falls. Demand still carries genuine randomness on top of that trend.

The most common way to model this link is called additive price-dependent demand. Demand equals a linear function of price, plus a random term. This form stays simple, and it shows up constantly in the classic literature on this topic. The [Supply Chain Optimization and Routing with Python](/courses/vrp-python/) course covers inventory models built on this same approach.

## Mathematical Formulation

We model demand with the additive form below, where $p$ is the selling price and $\varepsilon$ is a zero-mean random term:

$$
D(p, \varepsilon) = a - b \cdot p + \varepsilon
$$

Here $a$ is base demand and $b$ is price sensitivity. Expected profit is a function of both price $p$ and order quantity $Q$. To simplify the expression, we define a helper variable called the stocking factor:

$$
z = Q - (a - b \cdot p)
$$

With this definition, expected profit takes the following form, where $c$ is the unit cost and $s$ is the salvage value of leftover stock:

$$
\mathbb{E}[\Pi(p, z)] = (p - c)\big(a - b p + z\big) - (p - s)\,\Lambda(z)
$$

Here $\Lambda(z)$ is the inventory loss function: the expected amount of leftover stock. The optimality condition for $z$ turns out to be the classic newsvendor critical ratio:

$$
F(z^*) = \frac{p - c}{p - s}
$$

Here $F$ is the cumulative distribution function of the random term $\varepsilon$. The right-hand side is called the critical ratio. It captures the trade-off between shortage cost and excess inventory cost. The key point is that this ratio itself depends on price $p$. That is exactly why price and order quantity cannot be solved fully apart from one another.

## A Numerical Example

Suppose base demand is $a=600$ units and price sensitivity is $b=5$. Unit production cost is $c=50$, and leftover stock has zero salvage value. The random demand term is uniformly distributed between minus 150 and plus 150 units. This level of uncertainty is realistic for seasonal apparel.

If two teams decide separately, they pick the classic price that ignores inventory risk entirely. That price comes out to 85 per unit. At this price, the optimal order quantity is about 149 units, and expected profit lands near 3,037. But if price and order quantity are optimized together, the picture changes.

Under joint optimization, the optimal price drops to about 79. The optimal order quantity rises to about 165 units. Expected profit climbs to roughly 3,192. That is nearly five percent more profit, with no change at all to production cost or market demand. The only difference was coordinating two decisions instead of splitting them.

![Comparing profit under separate versus joint pricing-inventory decisions](./joint-pricing-inventory-optimization-mid.webp)

That five percent comes from one modest shift in price. A lower price pulls in more demand. More demand reduces the risk of running short. Lower shortage risk, in turn, lets the order quantity grow as well. This whole chain of effects only shows up when both decisions are solved together.

## Academic and Research Potential

Joint pricing-inventory optimization remains one of the most active areas in revenue management research. One direction generalizes demand to a multiplicative form instead of additive. Optimal price and inventory behavior can look quite different under that assumption. A second direction extends the model to multiple periods and dynamic pricing across a selling season, such as progressive end-of-season markdowns.

A third, fast-growing direction combines this model with machine learning. Instead of assuming a fixed demand-function shape, the demand function is estimated directly from real sales data. This approach is called predict-then-optimize. The safety-stock idea in the [risk pooling note](/notes/risk-pooling-safety-stock/) touches the same underlying uncertainty-driven logic. A fourth direction adds competition between two or more retailers setting price and inventory simultaneously.

## Implementation in Python

This is a continuous, nonlinear optimization problem, not a classic integer-programming one. For this kind of problem, [Pyomo](https://www.pyomo.org/) paired with a free nonlinear solver like [IPOPT](https://coin-or.github.io/Ipopt/) is an open-source option. The objective includes a quadratic term in the inventory variable. That term makes the model nonlinear but smooth, so continuous nonlinear solvers handle it comfortably.

```python
from pyomo.environ import (
    ConcreteModel, Var, Objective, Reals, NonNegativeReals, maximize
)

model = ConcreteModel()

# Parameters: base demand, price sensitivity, unit cost, salvage value
a, b, c, s, A = 600, 5, 50, 0, 150

# Decision variables: selling price and the stocking factor z = Q - mean demand
model.p = Var(domain=NonNegativeReals, bounds=(c, a / b))
model.z = Var(domain=Reals, bounds=(-A, A))

# The rest of the objective (expected profit, per the formula above)
# and the remaining bounds are defined the same way.
```

Once solved, the optimal order quantity follows from $Q^* = a - bp^* + z^*$. This simple model can be extended to several products at once, or to multiplicative instead of additive demand.

## Conclusion

Selling price and order quantity are two sides of one coin. Deciding them apart throws away profit that was there for the taking. Joint optimization is achievable with a fairly simple mathematical model. Even a few percentage points of profit gain become a meaningful number across hundreds of products.

## Frequently Asked Questions

<h3>Why can't price and inventory be optimized fully separately?</h3>
<p>Because the newsvendor critical ratio, which sets the optimal order quantity, is itself a function of price. Changing price reshapes both demand and the risk of running short or holding excess stock.</p>

<h3>How realistic is the linear additive demand model?</h3>
<p>Over a limited price range, for products without close substitutes, it is a reasonable approximation. Over wide price ranges, or for products with close competitors, more nonlinear demand forms tend to fit better.</p>

<h3>Is this topic covered in one of the site's courses?</h3>
<p>Yes. The <a href="/courses/vrp-python/" style="color:#2563EB; font-weight:bold;">Supply Chain Optimization and Routing with Python</a> course covers inventory models with price-dependent demand through practical examples.</p>

<h3>How can I apply this model to my own company's products?</h3>
<p>Every business has its own demand function and cost structure. For accurate parameter estimation from real data and a working implementation, getting specialized <a href="/consultation/" style="color:#2563EB; font-weight:bold;">consultation</a> is the more reliable path.</p>

<!-- Paired with the Persian version: potential/joint-pricing-inventory-optimization/joint-pricing-inventory-optimization.md (same slug). This English file is a courtesy translation, not part of the site's publishing schema. -->
