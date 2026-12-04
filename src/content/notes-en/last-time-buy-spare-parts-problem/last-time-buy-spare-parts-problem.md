---
title: "The Last-Time-Buy Problem: How Many Spare Parts to Order?"
description: "The last-time-buy decision for spare parts after production ends: a two-stage stochastic optimization model to size the final order, implemented in Python with Pyomo."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./last-time-buy-spare-parts-problem_mini.webp"
minimalImageAlt: "Simple icon of a halted production line and final inventory moving to a warehouse"
image: "./last-time-buy-spare-parts-problem.webp"
imageAlt: "Diagram of the last-time-buy decision for spare parts after end of production"
tags: ["Supply Chain", "Inventory Control", "Spare Parts Management", "Pyomo", "Optimization"]
---

Every production line eventually shuts down. But customers who already bought the product still need spare parts for it, often for years afterward. Before switching off the line, a manufacturer has to make one irreversible call: how many units should it buy, once and for all, to cover the entire remaining support period? This is the **last-time-buy** decision. Order too few, and customers are stranded mid-way through the product's service life. Order too many, and the warehouse fills up with parts that never get used.

## What the Problem Actually Looks Like

When a part is being discontinued, a supplier typically has three options. The first is a single, final purchase from the same production line right before it shuts down. The second is re-sourcing later from an alternative supplier, which is usually slower and more expensive. The third is re-engineering a compatible replacement part, which carries a high engineering cost. In practice, most companies choose the first option. The real question is: exactly how large should that one-time order be?

Demand for spare parts during this period behaves erratically. In the first few years after production stops, failure rates and replacement needs are still relatively high. As time passes, fewer of the original units remain in service, so demand tapers off. This pattern can be modeled with known statistical distributions — a decaying Poisson process, or a Weibull distribution for failure times. But the uncertainty in these estimates is real and substantial.

## Why This Problem Matters

This is not just an academic exercise. Industries with long product life cycles face it constantly. A company like Caterpillar, in heavy equipment manufacturing, operates under exactly this constraint. It commits to supporting spare parts for its machines for decades after the original sale. That commitment forces it to manage a huge volume of last-time-buy decisions, across thousands of different parts, all at once.

Aerospace and medical-device industries face the same challenge. A medical imaging system or an aircraft engine typically stays in service for twenty to thirty years. The equipment manufacturer has to be confident that critical parts will remain available throughout that entire window. A wrong call here isn't just a financial loss — it can put a patient's or a passenger's safety at risk. That's exactly why this decision should rest on data and a mathematical model, not an engineer's best guess.

## Mathematical Formulation

The simplest version of this problem can be written as a two-stage stochastic model. In the first stage, only one decision is made: the final order quantity $Q$. In the second stage, for every possible future demand scenario, the consequences of that decision are worked out.

Suppose the support horizon spans periods $t = 1, \dots, T$, and demand scenarios are indexed by $s \in S$. Each scenario has a probability $p_s$ and a demand $d_{t,s}$. The variable $I_{t,s}$ is the inventory remaining at the end of period $t$ under scenario $s$. The variable $U_{t,s}$ is the unmet demand that must be covered through an expensive emergency buy.

$$
\min \quad c_p Q + \sum_{s \in S} p_s \left( \sum_{t=1}^{T} c_h I_{t,s} + c_e U_{t,s} \right)
$$

$$
\text{s.t.} \quad I_{1,s} - U_{1,s} = Q - d_{1,s} \qquad \forall s \in S
$$

$$
I_{t,s} - U_{t,s} = I_{t-1,s} - d_{t,s} \qquad \forall t \ge 2,\ \forall s \in S
$$

$$
Q,\ I_{t,s},\ U_{t,s} \ge 0
$$

The objective adds up three cost components: the upfront purchase cost $c_p Q$, the expected holding cost $c_h$, and the expected shortage cost $c_e$. Shortage cost is usually several times the normal purchase price. Because $c_e$ is set much higher than $c_h$, the model naturally favors an order quantity that sharply reduces the shortage risk across the likely scenarios.

The number of scenarios can get large in practice. A common approach is to sample from the demand distribution and build a Sample Average Approximation from a few hundred random paths. More scenarios bring the solution closer to the true optimum, but they also make the model larger and slower to solve.

![Scenario tree showing low, medium, and high demand paths following the first-stage decision Q](./last-time-buy-spare-parts-problem-mid.webp)

## Room for Academic and Research Work

This problem is a rich and relatively under-explored research area. One direction is extending the model to multiple related parts; when components are shared across several products, their last-time-buy decisions become interdependent. A second direction combines this model with a remanufacturing decision — sometimes refurbishing used parts is more economical than buying new ones.

A third direction models the decision-maker's risk aversion using measures like Conditional Value-at-Risk, instead of minimizing expected cost alone. In industries like healthcare and aerospace, where shortages carry safety consequences, this is a more realistic approach than a risk-neutral model. A fourth direction uses machine learning to better forecast part failure rates from real field data, instead of relying solely on conventional statistical distributions.

## Implementation in Python

The good news is that solving this model doesn't require expensive commercial software. It can be implemented entirely with open-source Python tools. [Pyomo](https://www.pyomo.org/) is well suited for writing the mathematical model, and solvers like [HiGHS](https://highs.dev/) or [CBC](https://github.com/coin-or/Cbc) can solve it for free. Since the model is a standard linear program (not an integer program), it solves quickly even with several hundred scenarios.

The first step is generating demand scenarios from historical failure data or an assumed distribution. This can be done with a simple Monte Carlo simulation in Python. For each scenario, a demand path is generated across the support horizon. The second step is defining the Pyomo model with the variables and constraints from the formulation above. The third step is calling the solver and checking how sensitive the solution $Q$ is to the ratio of shortage cost to holding cost.

```python
import pyomo.environ as pyo

model = pyo.ConcreteModel()
model.T = pyo.RangeSet(1, n_periods)
model.S = pyo.RangeSet(1, n_scenarios)

model.Q = pyo.Var(domain=pyo.NonNegativeReals)
model.I = pyo.Var(model.T, model.S, domain=pyo.NonNegativeReals)
model.U = pyo.Var(model.T, model.S, domain=pyo.NonNegativeReals)

def obj_rule(m):
    holding = sum(prob[s] * holding_cost * m.I[t, s]
                  for t in m.T for s in m.S)
    shortage = sum(prob[s] * shortage_cost * m.U[t, s]
                   for t in m.T for s in m.S)
    return purchase_cost * m.Q + holding + shortage
model.obj = pyo.Objective(rule=obj_rule, sense=pyo.minimize)

# Inventory-balance constraints are defined the same way, continued below.
```

Demand and scenario-probability inputs can be read from a simple Excel or CSV file: each row a scenario, each column a period of the support horizon. This simple structure lets a planner adjust demand assumptions without touching the code.

## Frequently Asked Questions

<h3>Why not just buy a huge quantity to drive shortage risk to zero?</h3>
<p>Because holding cost for parts that are never used is real too: warehouse space, the risk of technical obsolescence, and capital tied up in unused stock. The optimal model finds the balance point between that cost and shortage cost, rather than eliminating risk entirely.</p>

<h3>Does this model only apply to heavy industry?</h3>
<p>No. Any product with a long life cycle and proprietary parts — from high-end home appliances to telecom equipment — faces this same decision. For a deeper, example-driven treatment, see the note on <a href="/en/notes/uncertainty-modeling-note/" style="color:#2563EB; font-weight:bold;">uncertainty modeling</a> that this two-stage structure builds on.</p>

<h3>How do I apply this model to my own company's real data?</h3>
<p>Since cost parameters and failure distributions differ from one company to another, you'll typically need to calibrate and validate the model against real data. For that step, you can <a href="/en/contact/" style="color:#2563EB; font-weight:bold;">get in touch</a>.</p>
