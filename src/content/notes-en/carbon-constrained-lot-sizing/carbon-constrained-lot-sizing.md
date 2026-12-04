---
title: "Green Lot Sizing: Economic Production Under a Carbon Emission Cap"
description: "The Carbon-Constrained Lot Sizing problem and its MILP formulation, modeled with open-source Python tools."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./carbon-constrained-lot-sizing_mini.webp"
minimalImageAlt: "A simple icon of a production line with a carbon emission cap gauge"
image: "./carbon-constrained-lot-sizing.webp"
imageAlt: "A shared production line with several products, an inventory store beside the line, and a carbon emission cap gauge above the factory's smokestack"
tags: ["Green Supply Chain", "Inventory Control", "Production Planning", "Carbon Constraint", "PuLP"]
---

Imagine you're the production manager of a dairy company. On a single shared filling line, several types of yogurt and drinking yogurt are produced. Every product changeover costs both time and energy. Until a few years ago, your only concern was cost — changeover cost versus inventory-holding cost. But today, a new constraint has entered the picture: a carbon emission cap.

Many manufacturers now operate under carbon trading systems like the EU's Emissions Trading System (EU ETS). That means every ton of carbon released by production carries a defined cost or cap. The old question of "how much and when should we produce" now has a new dimension — this decision has to be optimized under a carbon emission cap too. This is exactly what's called the Carbon-Constrained Lot Sizing Problem.

### Why Is This Different From Classic Models?

Classic lot-sizing models, such as the economic order quantity or multi-product economic production scheduling, only minimize cost. Carbon doesn't appear in them at all. Green supply-chain network design is also a different problem — it's a strategic decision about plant and warehouse location, not day-to-day production planning.

The green lot-sizing problem sits at a more operational level. Every line changeover, every unit produced, and even every unit of inventory held has its own carbon footprint. A changeover usually means equipment powering on and off, which itself draws a high instantaneous burst of energy. Holding inventory, especially for refrigerated products, also consumes cooling energy. The model has to see all of this at once.

### Mathematical Formulation

Suppose the planning horizon is split into periods $t \in T$, and we denote products by $i \in I$. Demand for each product in each period is $d_{i,t}$. The decision variable $x_{i,t} \ge 0$ is the quantity of product $i$ produced in period $t$. The binary variable $y_{i,t}$ equals one if the line is changed over and set up for product $i$ in period $t$. End-of-period inventory is denoted $I_{i,t} \ge 0$.

The model's objective is to minimize the total cost of production, line changeovers, and inventory holding:

$$
\min \sum_{t \in T} \sum_{i \in I} \left( c_i x_{i,t} + s_i y_{i,t} + h_i I_{i,t} \right)
$$

Inventory balance must hold in every period:

$$
I_{i,t-1} + x_{i,t} = d_{i,t} + I_{i,t} \qquad \forall i \in I, t \in T
$$

Production is only allowed once a changeover has taken place:

$$
x_{i,t} \le M_i \, y_{i,t} \qquad \forall i \in I, t \in T
$$

And the line's capacity in each period must be respected:

$$
\sum_{i \in I} \left( a_i x_{i,t} + \tau_i y_{i,t} \right) \le C_t \qquad \forall t \in T
$$

The new constraint that sets this model apart from classic lot sizing is the carbon cap. Every unit produced emits $e_i$, and every changeover also has a fixed emission $\varepsilon_i$:

$$
\sum_{i \in I} \left( e_i x_{i,t} + \varepsilon_i y_{i,t} \right) \le E_t \qquad \forall t \in T
$$

This kind of constraint is, in effect, a version of the [epsilon-constraint technique](/en/notes/epsilon-constraint-bi-objective/): instead of two competing objectives — cost and emissions — one of them enters as a fixed cap in a constraint. What's interesting about this constraint is that it completely changes the model's behavior. Without a carbon cap, the model might choose frequent changeovers and small batches to keep inventory low. With a carbon cap, since every changeover also emits, the model's behavior shifts. It sometimes prefers to build larger batches and hold more inventory, even if holding cost goes up a little.

![A shared production line with several products and a carbon emission cap gauge above the smokestack](./carbon-constrained-lot-sizing-mid.webp)

### Why This Matters in the Real World

Carbon regulation is no longer a theoretical discussion. A company like Nestlé runs dozens of food and dairy production lines across different countries, and has formally announced carbon-reduction targets. For such a company, daily production planning is no longer just about cost — it also has to stay under defined emission caps at the same time.

Economically too, the price per ton of carbon in markets like the EU ETS keeps fluctuating. A model that sees cost and emissions together creates a real competitive advantage. A company that can plan production at lower cost and lower emissions is the real winner — it gets ahead in both the product market and the carbon market. Energy-intensive industries like food, chemicals, and packaging feel the most pressure for this kind of rethink.

Another important point is that large supply-chain customers — chain retailers, for instance — now ask their suppliers for a product's carbon-footprint report. Green production planning is no longer just a voluntary choice; it has become part of the entry requirement for many large supply chains.

### Scope for Academic and Research Work

Carbon-constrained lot sizing is a fairly young and very active area in operations research. One common research direction is comparing different carbon-regulation policies. A fixed cap, a tradable cap (cap-and-trade), and a carbon tax each pull a different behavior out of the model. Another direction is extending the model across several supply-chain tiers — optimizing production, warehousing, and distribution together under one shared carbon cap.

A third direction combines this problem with uncertainty in the emission factor or the carbon price. The real emission factor for a process is never known with full precision, and the carbon price also fluctuates on the market. Robust or stochastic optimization for this problem still has plenty of open research room. A fourth direction links green lot sizing to renewable-energy availability — shifting production to hours when renewable electricity is cheaper or more available. This kind of "green scheduling" has been a hot topic in recent years.

### Implementation in Python

The good news is that this model can be solved without any expensive commercial software. The problem's structure is a multi-variable mixed-integer linear program. For this structure, the open-source [PuLP](https://coin-or.github.io/pulp/) library together with solvers like [CBC](https://github.com/coin-or/Cbc) or [HiGHS](https://highs.dev/) is a good fit. For larger, multi-tier supply-chain versions, [Pyomo](http://www.pyomo.org/) also offers more flexibility for modeling more complex constraints.

Input data is usually read from a CSV file. This file holds each product's demand per period, along with changeover and holding costs. The emission factor for each unit produced and each changeover also goes in the same file. The code below solves a simplified version with two products and three periods using PuLP:

```python
import pulp

items = ["A", "B"]
periods = [1, 2, 3]
demand = {("A", 1): 50, ("A", 2): 60, ("A", 3): 55,
          ("B", 1): 40, ("B", 2): 45, ("B", 3): 50}
setup_cost = {"A": 300, "B": 250}
hold_cost = {"A": 2, "B": 2.5}
setup_emission = {"A": 40, "B": 35}
unit_emission = {"A": 0.8, "B": 1.1}
carbon_cap = 140  # allowed emission cap per period

model = pulp.LpProblem("carbon_constrained_lot_sizing", pulp.LpMinimize)
x = pulp.LpVariable.dicts("x", (items, periods), lowBound=0)
y = pulp.LpVariable.dicts("y", (items, periods), cat="Binary")
inv = pulp.LpVariable.dicts("inv", (items, periods), lowBound=0)

model += pulp.lpSum(setup_cost[i] * y[i][t] + hold_cost[i] * inv[i][t]
                     for i in items for t in periods)

for i in items:
    prev_inv = 0
    for t in periods:
        model += prev_inv + x[i][t] == demand[(i, t)] + inv[i][t]
        model += x[i][t] <= 1000 * y[i][t]
        prev_inv = inv[i][t]

for t in periods:
    model += pulp.lpSum(unit_emission[i] * x[i][t] + setup_emission[i] * y[i][t]
                         for i in items) <= carbon_cap

model.solve(pulp.PULP_CBC_CMD(msg=False))

for t in periods:
    for i in items:
        print(f"period {t}, product {i}: production={x[i][t].value()}, changeover={int(y[i][t].value())}")
```

If the solver returns no solution, or cost rises sharply, it usually means the carbon cap isn't compatible with the line's capacity. In that case, the cap should be revisited with the company's sustainability team, or investment in lower-emission equipment should be considered. For larger problems with dozens of products, this same model structure works without conceptual changes — just with more data. The [Vehicle Routing with Python](/courses/vrp-python/) course is a good foundation for this path. Familiarity with multi-tier inventory and supply-chain modeling makes extending this model to real problems easier.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>Does this model only apply to companies subject to formal carbon regulations?</h3>
<p>No — even without a legal requirement, many companies need such a model for sustainability reporting or voluntary environmental commitments. A carbon cap can be an internal company target too, not just an external requirement.</p>

<h3>Where can I learn these inventory-control and green supply-chain problems project-by-project?</h3>
<p>The <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Vehicle Routing with Python</a> course covers the fundamentals of modeling and solving inventory and supply-chain problems with open-source Python tools.</p>

<h3>What should I do to implement this model on my own production line or supply chain's real data?</h3>
<p>Emission factors, line capacity, and cost structure differ at every plant. It's best to design the model around that specific line's real data. You can raise the project details through <a href="/en/services/" style="color:#2563EB; font-weight:bold;">consulting</a>.</p>
