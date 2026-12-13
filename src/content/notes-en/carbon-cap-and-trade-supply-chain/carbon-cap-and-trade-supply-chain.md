---
title: "Carbon Cap-and-Trade in the Supply Chain: Where and How Much to Produce?"
description: "How a cap-and-trade carbon system shapes the decision of which plant should produce how much and when to buy or sell emission permits, with a Python implementation."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./carbon-cap-and-trade-supply-chain_mini.webp"
minimalImageAlt: "A factory and smokestack next to a carbon-permit-trading symbol"
image: "./carbon-cap-and-trade-supply-chain.webp"
imageAlt: "Conceptual diagram of allocating production among plants under a carbon cap-and-trade system"
tags: ["Supply Chain", "Green Supply Chain", "Optimization", "Pyomo", "Carbon Trading", "MILP"]
---

Suppose you're the production-planning manager of a multi-plant company. The company has factories in several European countries, and each plant can produce part of the shared demand. Until a few years ago, your decision was simple: put production wherever it's cheapest. But now a new variable has entered the equation: carbon emission permits.

Under cap-and-trade systems, each factory gets an annual allowance of emission permits — free or purchased. If it wants to produce more and its emissions exceed that allowance, it has to buy extra permits on the market. If it emits less than its allowance, it can sell the surplus on that same market. That means the cost of production is no longer just labor and raw materials — the carbon price has become part of it too.

That's exactly where this note's core question sits. We have several plants with different emission intensities and a permit market with a known price. How should we decide, simultaneously, who produces how much, and when to enter the carbon market? This is exactly where mathematical optimization comes in.

## Why This Matters

Carbon trading systems are no longer a theoretical idea. The EU Emissions Trading System (EU ETS) has run on heavy industry and power generation for years. China has launched the world's largest carbon market, and California has a similar system. Since 2026, the EU's Carbon Border Adjustment Mechanism (CBAM) has also taken effect, which subjects imports of certain goods to a carbon cost as well.

For a multinational manufacturer, this means the decision of "where should we produce" is no longer just a logistics question. A company like Unilever runs dozens of plants making detergent and food products across Europe. Such a company has to weigh shipping cost, production cost, and each plant's carbon cost together, all at once. Shifting production to a plant that uses cleaner energy can save hundreds of thousands of euros in permit-purchase cost.

The more important point is that this decision changes every month or every quarter. The carbon-permit price fluctuates on the market, and customer demand isn't fixed either. Without a formal optimization model, the production-planning team usually makes this decision with a spreadsheet and guesswork — a cost that a simple MILP model could clearly reduce.

![Conceptual diagram of production allocation and permit trading across several plants](./carbon-cap-and-trade-supply-chain-mid.webp)

## How This Model Differs From a Fixed Carbon Cap

You might confuse this problem with [green lot sizing under a carbon emission cap](/en/notes/carbon-constrained-lot-sizing/). That model has a single production line and treats the emission cap as a hard, impassable constraint. But in a real cap-and-trade system, the cap can be exceeded — you just have to pay for crossing it.

The second difference is that here we have several plants, not one production line. The model's core decision is allocating production among plants, not scheduling production batches on one line. These two differences make the model mathematically and industrially quite distinct.

## Mathematical Formulation

To keep things simple, we split the planning horizon into several time periods (say, months). We denote the set of plants by $i$ and the time periods by $t$.

Model parameters:

$$
\begin{aligned}
&d_t = \text{total demand in period } t,\\
&cap_i = \text{capacity of plant } i
\end{aligned}
$$

$$
\begin{aligned}
&c_i = \text{unit production cost at plant } i,\\
&e_i = \text{plant } i\text{'s carbon emission intensity}
\end{aligned}
$$

$$
\begin{aligned}
&CAP_t = \text{free emission allowance in period } t,\\
&p_t = \text{market permit price in period } t
\end{aligned}
$$

The main decision variables are each plant's production quantity per period, end-of-period inventory, and the quantity of permits bought or sold:

$$

x_{i,t} \ge 0, \quad Inv_t \ge 0, \quad b_t \ge 0, \quad s_t \ge 0

$$

The objective function minimizes the sum of production cost, inventory-holding cost, and net carbon-permit purchase cost:

$$
\begin{aligned}
&
\min \sum_{t}\sum_{i} c_i\, x_{i,t} \\\
&+\,\; \sum_{t} h\, Inv_t \;+\; \sum_{t} p_t\,(b_t - s_t)

\end{aligned}
$$

The first constraint ensures inventory-demand balance in each period:

$$

Inv_{t-1} + \sum_i x_{i,t} - Inv_t = d_t \qquad \forall t

$$

The second constraint respects each plant's capacity:

$$

x_{i,t} \le cap_i \qquad \forall i, t

$$

The third constraint is the heart of the model: each period's total carbon emissions can't exceed the allowance plus purchased permits (minus sold permits):

$$

\sum_i e_i\, x_{i,t} \le CAP_t + b_t - s_t \qquad \forall t

$$

Once this model is solved, the solver automatically decides whether it's cheaper to shift production to a lower-emission plant, or simply buy more permits on the market. This is exactly the trade-off that planning teams in the real world have to make by hand every month.

## Scope for Academic and Research Work

This problem has rich research territory. The simplest extension is accounting for uncertainty in the carbon-permit price — the real market price fluctuates every day, and a two-stage stochastic model can capture that fluctuation. Another extension adds a "banking and borrowing" feature for permits between periods — letting this year's unused permits carry over to next year.

A more interesting direction is bilevel modeling. The regulator (government) sets the carbon cap, and the company responds at the lower level. Such a model approaches bilevel optimization and could be its own standalone paper. Combining this model with distribution-network design — deciding plant locations and production allocation simultaneously — is another research path.

## Implementation in Python

The good news is that solving this model needs no expensive commercial software. The model above is a classic mixed-integer linear program, and it solves well with open-source Python tools like [Pyomo](https://www.pyomo.org/) paired with the [HiGHS](https://highs.dev/) solver. For larger problems, [CBC](https://github.com/coin-or/Cbc) is another free option.

The model's input is usually a simple Excel or CSV file. One table holds each plant's capacity and emission intensity. Another holds demand, the allowance, and the permit price for each period. pandas reads these tables easily and turns them into Python parameter dictionaries — something that's usually slow and error-prone in manual spreadsheet models.

Here's how the initial model skeleton starts in Pyomo:

```python
from pyomo.environ import *

model = ConcreteModel()

model.I = Set(initialize=plants)       # plants
model.T = Set(initialize=periods)      # time periods

model.x = Var(model.I, model.T, domain=NonNegativeReals)   # production
model.b = Var(model.T, domain=NonNegativeReals)             # permits bought
model.s = Var(model.T, domain=NonNegativeReals)             # permits sold

def emission_cap_rule(m, t):
    return sum(emission_factor[i] * m.x[i, t] for i in m.I) <= cap[t] + m.b[t] - m.s[t]
model.emission_cap = Constraint(model.T, rule=emission_cap_rule)

# the remaining constraints (capacity, inventory balance) and the objective
# are defined the same way
```

An important point for a real implementation is validating the carbon-permit price. This price comes from a real, volatile market. It's best to run the model across several different price scenarios — that way you also see how sensitive the answer is to price.

## Frequently Asked Questions

<h3>How does this model differ from lot sizing under a carbon cap?</h3>
<p>In lot sizing, the emission cap is a hard, impassable boundary on a single production line. In this model, the cap can be exceeded, and the company can produce beyond its own allowance by buying permits on the market. This model also considers several plants at once, not one production line.</p>

<h3>Can this model be solved with an uncertain carbon price?</h3>
<p>Yes. The most common approach is two-stage stochastic programming: several price scenarios with known probabilities are defined, and instead of one deterministic answer, the model finds an answer that's optimal on average across scenarios. This is exactly the approach taught with practical examples in the <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Supply Chain and Routing with Python</a> course.</p>

<h3>If I don't have my company's real data, how should I get started?</h3>
<p>You can start with a few plants and two or three hypothetical time periods, then scale the model up to the real size. If you want this model implemented exactly on your own company's data, the best route is getting dedicated <a href="/en/services/" style="color:#2563EB; font-weight:bold;">consulting help</a>.</p>
