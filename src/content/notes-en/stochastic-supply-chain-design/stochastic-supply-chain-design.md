---
title: "Two-Stage Supply Chain Design Under Demand Uncertainty"
description: "Modeling two-stage stochastic programming for supply chain network design under demand uncertainty, with a full MILP formulation and implementation in Python with Pyomo."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./stochastic-supply-chain-design_mini.webp"
minimalImageAlt: "Simple icon of a warehouse with three branching paths toward three different demand scenarios"
image: "./stochastic-supply-chain-design.webp"
imageAlt: "Supply chain network with two candidate warehouses and three different customer demand scenarios"
tags: ["Supply Chain", "Stochastic Programming", "Uncertainty", "Facility Location", "Optimization", "MILP", "Pyomo"]
---

Suppose you have to decide today where to build new warehouses. This decision is expensive and stays in place for years. But you'll only learn customers' actual demand in the future. If you build a warehouse in the wrong place, that cost sits on the company's shoulders for years. Two-stage stochastic programming is designed for exactly this puzzle.

In classic network design models, we usually consider a single demand forecast. But real demand depends on economic downturns, shifting customer tastes, or competitor moves. If you've read the note on the [facility location problem](/en/notes/facility-location-problem/), demand there was assumed to be known exactly in advance. This note drops exactly that simplifying assumption and considers several possible demand scenarios simultaneously in a single model.

## Why This Matters

A company like P&G, in redesigning its North American distribution network, faced exactly this challenge. It had to determine which factories and warehouses to keep, while future demand in each region was unknown. Such network redesign projects usually stay fixed for a decade or more. A wrong decision on that time horizon carries a cost in the millions.

If a company decides based only on the most optimistic scenario, it falls short on capacity in bad scenarios. If it only considers the most pessimistic case, it pays extra cost in good scenarios. Retail, home-appliance, and seasonal-product industries all face this exact same uncertain-demand puzzle. The right approach is to see all plausible scenarios at once in a single model, rather than picking one of two extremes.

![Distribution network with one location decision made today and several demand scenarios tomorrow](./stochastic-supply-chain-design-mid.webp)

## Mathematical Formulation

We denote the set of candidate warehouse locations as $J$ and the set of customer regions as $I$. The fixed cost of building warehouse $j$ is $f_j$, with capacity $Cap_j$. Since future demand is unknown, we consider $S$ possible scenarios, each with probability $p_s$. We denote region $i$'s demand in scenario $s$ as $d_{is}$.

The variable $y_j$ is a first-stage binary variable; meaning it's determined today, before demand is revealed. The variable $x_{ijs}$ is the quantity shipped from warehouse $j$ to region $i$ in scenario $s$. This second-stage variable is determined after demand is revealed in each scenario. The variable $g_{is}$ represents the unmet shortfall of region $i$ in scenario $s$, with a penalty cost of $q_i$ per unit.

$$
\begin{aligned}
&\min \; \sum_{j \in J} f_j y_j \\\
&+\,\; \sum_{s \in S} p_s \left( \sum_{i \in I}\sum_{j \in J} c_{ij} x_{ijs} + \sum_{i \in I} q_i g_{is} \right)

\end{aligned}
$$

subject to the following constraints, for every region $i$ and every scenario $s$:

$$

\sum_{j \in J} x_{ijs} + g_{is} = d_{is}

$$

$$

\sum_{i \in I} x_{ijs} \le Cap_j \, y_j \qquad \forall j \in J, s \in S

$$

$$

y_j \in \{0,1\}, \quad x_{ijs} \ge 0, \quad g_{is} \ge 0

$$

The first term of the objective function is the fixed network cost, paid once and independent of the scenario. The second term is the weighted average of transportation cost and shortfall penalty across all scenarios. It's exactly this second term that makes the model "stochastic"; a deterministic model only sees one scenario, not a weighted average of all of them. The first constraint ensures each region's demand is either met or recorded as a shortfall. The second constraint says only opened warehouses can ship goods, and only up to their capacity.

This model is usually called the "extensive form" or "deterministic equivalent" of the stochastic problem, since all scenarios are merged into one large model. For a few dozen scenarios, ordinary MILP solvers solve this extensive form directly. If the concept of uncertainty modeling is new to you, the Persian-language course on uncertainty modeling covers the necessary theoretical foundation in full.

## Room for Academic and Research Work

When the number of scenarios reaches the thousands, the extensive form of the model becomes very large and slow. The classic way to deal with this is Benders Decomposition. In the stochastic-programming literature, this is also called the L-Shaped Method. This method splits the problem into a master problem for the first-stage decision and several independent subproblems, one per scenario.

Another research direction is scenario reduction — selecting a smaller, representative subset of the original scenarios without losing solution quality. A third direction is a risk-averse version of the model. Instead of minimizing average cost, you can minimize a CVaR measure to also protect against the worst scenarios. Comparing this approach with robust optimization, which doesn't need a probability distribution over scenarios at all, is itself an active research area.

## Implementation in Python

The good news is that solving this model doesn't require an expensive commercial solver. The open-source [Pyomo](https://www.pyomo.org/) library is well suited for defining sets, parameters, and variables indexed over scenarios. The free [HiGHS](https://highs.dev/) solver is enough to solve the extensive form of the model; for larger problems, [CBC](https://github.com/coin-or/Cbc) is also a good option.

The input data for this problem includes the coordinates of candidate warehouses, each one's capacity and fixed cost, and each region's demand in each scenario. This data can be kept in a few simple Excel sheets and read with pandas. The initial skeleton of the model in Pyomo starts like this:

```python
import pyomo.environ as pyo

model = pyo.ConcreteModel()
model.J = pyo.Set(initialize=["DC1", "DC2", "DC3"])      # candidate warehouses
model.I = pyo.Set(initialize=["R1", "R2", "R3", "R4"])    # customer regions
model.S = pyo.Set(initialize=["low", "base", "high"])     # demand scenarios

model.y = pyo.Var(model.J, within=pyo.Binary)
model.x = pyo.Var(model.I, model.J, model.S, within=pyo.NonNegativeReals)
model.g = pyo.Var(model.I, model.S, within=pyo.NonNegativeReals)

# the remaining demand-satisfaction constraints, each warehouse's capacity cap,
# and the objective function are defined the same way.
```

After solving the model, it's worth reporting the "Expected Value of Perfect Information" (EVPI) — meaning how much you'd be willing to pay to know actual demand in advance. You can compare the stochastic model's result against the solution for each scenario solved on its own. To visualize the final network, [NetworkX](https://networkx.org/) can draw the opened warehouses and each scenario's active routes as a graph.

If you need [help with an optimization project](/en/services/) of your own, or want to [learn mathematical modeling](/en/notes/mathematical-modeling-art/) from the ground up, those are good places to start.

## Frequently Asked Questions

<h3>How does this model differ from the classic facility location problem?</h3>
<p>The classic facility location model assumes each region's demand is known exactly in advance. This model keeps that same structure. But it considers several demand scenarios simultaneously and makes the location decision robust against all of them.</p>

<h3>What if the number of demand scenarios is very large?</h3>
<p>As the number of scenarios grows, the extensive form of the model becomes very large. In this case, decomposition methods like the L-Shaped method, or sampling a smaller representative set of scenarios (scenario reduction), become useful.</p>

<h3>Where should I start to learn modeling for this kind of problem?</h3>
<p>The Persian-language course on <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">supply chain routing and optimization with Python</a> gives the foundation needed for modeling this kind of network problem. If you need guidance implementing this model on your own business's real data, you can get in touch through the <a href="/en/services/" style="color:#2563EB; font-weight:bold;">services page</a>.</p>
