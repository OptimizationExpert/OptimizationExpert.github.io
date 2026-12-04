---
title: "P2P Energy Trading: A Local Electricity Market in the Microgrid"
description: "Optimizing peer-to-peer energy trading among solar-equipped homes in a microgrid, with a linear programming model and a practical Pyomo implementation."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./p2p-energy-trading-optimization_mini.webp"
minimalImageAlt: "Minimal view of solar energy exchange among several houses in a microgrid"
image: "./p2p-energy-trading-optimization.webp"
imageAlt: "A microgrid network of solar-equipped homes trading energy with each other"
tags: ["Power Systems", "Microgrid", "Renewable Energy", "Pyomo", "Energy Market"]
---

Picture a neighborhood where half the houses have rooftop solar panels. At midday, when the sun is strong, these houses generate more electricity than they consume. Their neighbors without panels need electricity at that very same hour. The traditional path is for the surplus to be sold to the grid at a low price, while that same neighbor buys the electricity they need from the grid at a higher price. But what if the two traded directly with each other instead?

That's exactly the idea behind "peer-to-peer energy trading," or P2P energy trading. In this model, small consumers and producers trade electricity directly with each other instead of depending entirely on the utility. A software platform solves an optimization problem to find the best match between buyers and sellers — and the result is that both sides come out ahead of the grid price.

## Why This Matters

With the spread of residential solar panels, local microgrids are no longer just a lab idea. A company like LO3 Energy implemented one of the first real local energy markets in its well-known "Brooklyn Microgrid" project. Residents of that neighborhood could sell their surplus solar power directly to a neighbor. This example showed that peer-to-peer trading isn't just a theoretical concept confined to academic conferences.

The importance of this comes from several directions. First, direct trading puts surplus renewable energy to better use. Second, it reduces pressure on the main distribution lines, since the electricity is consumed within the same neighborhood. Third, it increases people's participation in the energy market, which in turn boosts the incentive to invest in solar panels. For utilities, designing these markets well is a fresh business opportunity, not just a technical challenge.

## The Problem, From an Optimization Point of View

Suppose a microgrid has several houses, each of which can be both a consumer and a producer. In every time interval, each house has a solar-generation forecast and a consumption forecast. The difference between the two determines that house's surplus or deficit. The optimization problem has to decide how much energy to trade between each pair of houses.

This resembles the classic transportation problem, but with two important differences. First, the trading price is itself a decision variable, not just the quantity of energy. Second, the physical line capacity between houses must be respected — otherwise, the grid becomes overloaded and voltage drops occur. The usual objective is to maximize the microgrid's total "social welfare": the sum of buyers' savings and sellers' profit relative to the grid price.

![A microgrid network with energy-exchange flows between houses](./p2p-energy-trading-optimization-mid.webp)

## Practical Implementation Challenges

Implementing these markets isn't as simple as their mathematical formulation. First, every house needs a smart meter that reports real-time consumption and generation. Second, the electricity regulatory framework has to actually permit direct sales between customers — which still isn't clear in many countries. Third, trust between neighbors matters too; everyone wants to be sure prices are calculated fairly. That's why most pilot projects in this space, like the Brooklyn project itself, start small-scale and under close supervision.

## Mathematical Formulation

This problem can be written as a linear programming (LP) model. Let $i$ and $j$ denote houses, and $t$ a time interval. The main decision variable is $x_{ij,t}$: the amount of energy house $i$ sells to house $j$ in interval $t$. In more advanced models, the price of each trade is also a variable; in simpler models, this price is taken as a fixed number between the grid's buying and selling prices.

The objective function maximizes the total savings:

$$
\max \sum_{t} \sum_{i,j} \left( c^{grid}_{buy} - c^{P2P}_{ij,t} \right) x_{ij,t}
$$

Three main constraint categories must also be respected. The first is the supply-demand balance of each house in each interval:

$$
\sum_{j} x_{ij,t} \le \text{house } i\text{'s surplus generation at time } t
$$

The second is the capacity cap on the transmission line between each pair of houses. The third is simply that neither buying nor selling can be negative:

$$
0 \le x_{ij,t} \le \text{line capacity}_{ij}
$$

In practice, this model has to be solved for hundreds of time intervals over a year — and that repetition itself creates a serious computational challenge.

## Research and Academic Potential

This area still has plenty of open questions, which makes for good student research opportunities. One direction is designing a fair pricing mechanism — instead of a fixed price, game theory or a combinatorial auction could be used. A second direction is modeling the uncertainty of solar generation and demand with a stochastic or robust approach, which could be combined with the material in the <a href="/courses/uncertainty-modeling/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Uncertainty Modeling</a> course.

A third direction combines home batteries with peer-to-peer trading: instead of selling surplus immediately, houses store it and sell later, at a better price. A fourth direction looks at the effect of these markets on distribution-grid voltage stability, a topic also touched on in the note on [smart grid optimization](/en/notes/smart-grid-optimization/). Any of these directions could be the subject of a master's thesis or a research paper.

## Implementation in Python

The good news is that a model like this can be solved entirely with open-source Python tools — no expensive commercial software needed. [Pyomo](https://www.pyomo.org/) for writing the mathematical model, and [HiGHS](https://highs.dev/) or [CBC](https://github.com/coin-or/Cbc) as a free solver, are entirely sufficient at this problem scale. For larger networks with hundreds of houses, [Google OR-Tools](https://developers.google.com/optimization) is also an option for the trade-matching part.

The overall code structure starts like this:

```python
import pyomo.environ as pyo

model = pyo.ConcreteModel()

# Set of houses and time intervals
model.H = pyo.Set(initialize=houses)
model.T = pyo.Set(initialize=time_slots)

# Decision variable: amount of energy traded from i to j at time t
model.x = pyo.Var(model.H, model.H, model.T, domain=pyo.NonNegativeReals)

# Line-capacity constraint between each pair of houses
def line_capacity_rule(model, i, j, t):
    return model.x[i, j, t] <= line_capacity[i, j]
model.line_capacity = pyo.Constraint(model.H, model.H, model.T, rule=line_capacity_rule)
```

The remaining supply-demand balance constraints and the social-welfare objective function are defined the same way. The important point is that for a small neighborhood, this model solves on an ordinary laptop in a few seconds. For large networks with thousands of houses and fine-grained time intervals, you'd need to turn to problem decomposition or approximate methods.

## Frequently Asked Questions

<h3>Does peer-to-peer energy trading require changing the grid infrastructure?</h3>
<p>Not necessarily. Most pilot projects run on the existing distribution network and just add a software layer for matching trades and issuing bills. The main challenge is the market software and the optimization model, not new wiring.</p>

<h3>What's the difference between this model and ordinary net metering?</h3>
<p>In net metering, a house settles accounts with the grid, not with a neighbor. In peer-to-peer trading, the trading price between the two parties is set directly, and it's usually better than the grid price for both sides. This distinction is covered in detail in the <a href="/courses/advanced-power-system/" style="color:#2563EB; font-weight:bold;">Advanced Power Systems</a> course.</p>

<h3>Can this model be implemented for a real project or thesis?</h3>
<p>Yes, absolutely. If you have generation and consumption data for a real or simulated microgrid, the model can be tailored to that data. For a more detailed model design or to interpret results on your own data, you can get help through <a href="/en/services/" style="color:#2563EB; font-weight:bold;">services</a>.</p>
