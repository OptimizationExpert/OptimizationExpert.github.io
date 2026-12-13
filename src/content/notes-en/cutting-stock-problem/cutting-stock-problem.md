---
title: "The Cutting Stock Problem: When Every Centimeter of Waste Costs Money"
description: "An introduction to the Cutting Stock Problem in the paper and steel industries; from mathematical formulation to a Python implementation for reducing raw-material waste."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./cutting-stock-problem_mini.webp"
minimalImageAlt: "Minimal icon of a paper roll cut into several narrower strips with a small scrap piece beside it"
image: "./cutting-stock-problem.webp"
imageAlt: "A main paper roll cut into customer-ordered widths using different patterns, leaving a small amount of waste"
tags: ["Cutting Stock", "Inventory Control", "Supply Chain", "Production Planning", "PuLP"]
---

At a paper mill, master rolls are produced at one fixed, large width. But customers order rolls in smaller, varied widths. One print shop wants a ninety-centimeter roll. Another print shop orders a fifty-centimeter roll. The mill has to cut every master roll down to these smaller widths. The question sounds simple, but the answer determines millions of dollars in savings or waste.

This problem has a formal name: the Cutting Stock Problem. It's been a subject of operations research since the 1960s. Mathematicians like Gilmore and Gomory were the first to formulate it precisely. Today, this same problem repeats every day in the paper, steel, glass, and textile industries. The smarter the cutting pattern, the less waste and the more profit.

## Why This Matters in the Real World

This problem isn't just a math exercise; it directly affects a mill's profitability. A company like International Paper, one of the largest paper producers in the world, cuts thousands of rolls every day. Even a few percentage points of waste reduction, at industrial scale, means tons of raw material saved. That saving directly lowers the finished product's cost.

Reducing raw material waste also has an environmental impact; producing a ton of paper or steel consumes significant energy and water. That's why this topic is also tied to the green supply chain perspective. The Persian-language course on <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">supply chain and transportation optimization with Python</a> covers exactly this kind of allocation and production-planning problem.

![Comparison of the number of master rolls consumed before and after optimizing the cutting pattern](./cutting-stock-problem-mid.webp)

## Mathematical Formulation

Suppose the master roll's width is $W$. Customers want $m$ different custom widths $w_1, \ldots, w_m$. Let $d_i$ denote the demand for width $i$. The main challenge isn't choosing the widths, but finding the cutting patterns. Each cutting pattern $p$ is a combination of custom widths that fits within width $W$.

The variable $a_{ip}$ indicates how many pieces of width $i$ pattern $p$ produces. These patterns must respect the roll's capacity constraint:

$$
\sum_{i=1}^{m} w_i\, a_{ip} \le W \qquad \forall p \in P

$$

The decision variable $x_p$ is the number of rolls cut with pattern $p$. The model's objective is to minimize the total number of master rolls used:

$$

\min \sum_{p \in P} x_p

$$

Every order must also be fully met:

$$

\sum_{p \in P} a_{ip}\, x_p \ge d_i \qquad \forall i = 1,\ldots,m

$$

The variables $x_p$ must be non-negative integers. This is the standard version of the one-dimensional cutting stock problem. In the scientific literature, it's also called the set-covering model.

The practical challenge with this model is the sheer number of patterns. Even with just a handful of custom widths, thousands of possible patterns can exist. Listing all of them in advance is practically impossible. That's why researchers invented a method called column generation. This method builds useful patterns only as needed, while solving the problem.

## Room for Academic and Research Work

This area is one of the richest fields in classical operations research. The Gilmore-Gomory column generation method is still the foundation for many new papers. The first research direction is extending the model to two-dimensional cutting — for example, cutting glass or metal sheets. The second direction is accounting for uncertainty in customer demand. The third direction is multi-objective modeling — simultaneously minimizing waste and blade-change cost. The [epsilon-constraint](/en/notes/epsilon-constraint-bi-objective/) approach is a good tool for exactly this kind of trade-off.

Combining this problem with production and inventory planning also opens up a fresh research area. For example, deciding simultaneously about the cutting pattern and the production schedule. This area has good potential for a master's thesis or a research paper.

## Implementation in Python

The good news is that solving this model doesn't require expensive software. For small and medium problems, you can build a handful of cutting patterns in advance. Then an integer programming model is solved with the [PuLP](https://coin-or.github.io/pulp/) library. Open-source solvers like [CBC](https://github.com/coin-or/Cbc) or [HiGHS](https://highs.dev/) are perfectly sufficient for this model. For larger problems with hundreds of custom widths, a full column-generation implementation is needed. In that case, the [Pyomo](http://www.pyomo.org/) library also offers more flexibility for defining the knapsack subproblem.

The code below solves a simplified version of the problem with a few predetermined patterns. The master roll's width, the custom widths, and the demand for each width can be read from an Excel or CSV file.

```python
import pulp

roll_width = 210
# each pattern: (count of width-90 pieces, width-70, width-50)
patterns = [
    (2, 0, 0),  # 2x90
    (1, 1, 0),  # 90+70
    (0, 3, 0),  # 3x70
    (1, 0, 2),  # 90+2x50
    (0, 2, 1),  # 2x70+50
    (0, 0, 4),  # 4x50
    (1, 1, 1),  # 90+70+50
]
demand = {"w90": 80, "w70": 120, "w50": 150}
widths = ["w90", "w70", "w50"]

model = pulp.LpProblem("cutting_stock", pulp.LpMinimize)
x = [pulp.LpVariable(f"x_{p}", lowBound=0, cat="Integer") for p in range(len(patterns))]

model += pulp.lpSum(x)

for idx, w in enumerate(widths):
    model += pulp.lpSum(patterns[p][idx] * x[p] for p in range(len(patterns))) >= demand[w]

model.solve(pulp.PULP_CBC_CMD(msg=False))

for p, var in enumerate(x):
    if var.value() and var.value() > 0:
        print(f"Pattern {patterns[p]}: {int(var.value())} rolls")
```

After solving, the exact number of rolls needed for each pattern is determined. If the number of custom widths is large, generating patterns by hand isn't practical. In that case, the knapsack subproblem has to be solved separately, with its own integer solver, at every iteration. Google's [OR-Tools](https://developers.google.com/optimization) library is also well suited for quickly solving this same knapsack subproblem.

If you need [help with an optimization project](/en/services/) of your own, or want to learn <a href="/courses/optimization-modeling/" hreflang="fa" style="color:#2563EB; font-weight:bold;">mathematical modeling</a> from the ground up, those are both good places to start.

## Frequently Asked Questions

<h3>Does this model only apply to large paper or steel mills?</h3>
<p>No. Any production unit that cuts raw material from a large roll or sheet benefits from this model. Even a few simple custom widths can create a noticeable reduction in waste.</p>

<h3>Which course is a good fit for learning more about this kind of integer model?</h3>
<p>The course <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Supply Chain and Transportation Optimization with Python</a> covers the foundations of modeling allocation and production-planning problems similar to this one.</p>

<h3>Is it possible to design a custom version of this model for our mill?</h3>
<p>Yes. The master roll's width, the list of orders, and even the blade-change cost can all be tuned to your real data. You can reach out through <a href="/en/services/" style="color:#2563EB; font-weight:bold;">the services page</a> to go over your project's details.</p>
