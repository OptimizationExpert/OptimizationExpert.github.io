---
title: "Wind Farm Layout: Where Should the Turbines Go?"
description: "A MILP formulation for optimal wind turbine layout accounting for the wake effect, with the mathematical formulation and a Python implementation using Pyomo and free solvers."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./wind-farm-layout-optimization_mini.webp"
minimalImageAlt: "Minimal icon of several wind turbines on a white background"
image: "./wind-farm-layout-optimization.webp"
imageAlt: "Conceptual diagram of wind turbine layout on a candidate grid, with wind flow and the wake shadow behind each turbine"
tags: ["Power Systems", "Renewable Energy", "Optimization", "MILP", "Pyomo"]
---

When a wind-energy developer leases land to build a wind farm, its biggest decision is still ahead: exactly where each turbine should stand. Despite how simple it sounds, this decision can swing the farm's annual energy output by ten to twenty percent. The reason is a phenomenon called the wake effect: when wind passes through a turbine, its speed drops and becomes turbulent. Any turbine standing downstream in that slowed flow generates less energy. This note shows how to turn this layout decision into a mixed-integer linear optimization (MILP) model, and then how to solve it with open-source Python tools.

## What Is the Real Problem?

Suppose you have a rectangular plot of land for a wind farm. Wind engineers have handed you a map of the area's prevailing wind speed and direction. You need to place, say, twenty turbines on this land so they generate the most annual energy. If there were no constraints, the best approach would be to space every turbine as far apart as possible — that way none would experience another's wake. But land is limited, and greater spacing means higher costs for underground cabling and access roads. On the other hand, packing turbines too close together means more of them fall into each other's wakes. In that case, the actual energy produced ends up far below the simple sum of their nameplate capacities.

To avoid exactly this kind of loss, an old rule of thumb is commonly used: the distance between any two turbines should be at least five to seven times the rotor diameter. This rule is simple, but it doesn't always give the best answer. Sometimes an irregular, asymmetric layout — one that carefully respects the physics of the area's prevailing wind — outperforms a regular grid. This is exactly where mathematical optimization comes in: instead of a rule of thumb, we solve the problem precisely and numerically.

## Mathematical Formulation

The simplest and most common approach to this problem is to discretize the land into a grid of candidate points. Instead of searching a continuous coordinate space, turbines are only allowed at points on this grid. This trick turns the nonlinear layout problem into a linear integer model — and it's the approach commonly used in the scientific literature on this topic as well.

For each candidate point $i$ in the grid, a binary variable $y_i$ equals one if a turbine is installed at that point. For each pair of points $(i,j)$ where one might fall in the other's wake, we define an auxiliary binary variable $z_{ij}$. This variable equals one when both points have turbines and the wake effect genuinely applies between them. Because the coordinates of the points are already known in advance, the power loss from the wake effect between any pair of points can be precomputed. We call this value $L_{ij}$, derived from the classic Jensen model, and it's computed outside the optimization model. The objective function is to maximize the grid's net energy.

$$
\max \sum_{i} P_i \, y_i - \sum_{(i,j) \in W} L_{ij} \, z_{ij}

$$

Here, $P_i$ is the turbine's nameplate power under free-stream wind conditions. $W$ is the set of point pairs where a wake effect might exist between them. The relationship between $z_{ij}$ and the variables $y_i$, $y_j$ is enforced with three standard linear constraints.

$$

z_{ij} \le y_i, \quad z_{ij} \le y_j, \quad z_{ij} \ge y_i + y_j - 1

$$

These three constraints are exactly equivalent to the logical "AND" operator. Finally, we limit the total number of turbines by the project's budget.

$$

\sum_i y_i \le K

$$

For points whose distance falls below the minimum safe spacing, a separate constraint is also added so both are never selected at the same time. The interesting thing about this formulation is that the final model is entirely linear, despite the nonlinear physical phenomenon behind it. The reason is that all the distances, and the airflow interaction between them, are precomputed and known in advance. This pattern — "discretize the space, then linearize with an AND constraint" — also showed up in [transmission expansion planning](/en/notes/transmission-expansion-planning-milp/). There too, continuous physics was combined with a discrete decision.

## Why This Matters

The cost of building an offshore wind farm easily reaches hundreds of millions of dollars. At that scale, even a few percentage points of improvement in annual energy production matter a great deal. Over the project's twenty-to-twenty-five-year lifetime, that improvement translates into millions of dollars in additional revenue. A company like Ørsted is among the pioneers of offshore wind farm development in Europe. Before any investment, such a company has to evaluate dozens of different layout plans for each site. The final layout choice has to maximize energy production, while also respecting real-world constraints like shipping lanes, submarine cables, and safe distances from oil platforms. The difference between an average layout and an optimal one can be the difference between a profitable project and a marginal one.

This problem matters just as much for onshore wind farms, just with different constraints. For instance, the irregular shape of farmland, distance from residential areas because of noise, and existing roads for transporting the massive blades all matter. In both cases, the same underlying mathematical idea governs the trade-off: denser turbine placement versus the energy loss from the wake effect.

## Research and Academic Potential

This problem is one of the active research areas at the intersection of integer optimization and computational fluid dynamics. The simple Jensen model we saw above is a linear and fairly conservative approximation of reality. More advanced models, such as the Gaussian wake model, are more physically accurate, but nonlinear. One attractive research direction is piecewise-linearizing these more accurate models to keep them solvable with MILP solvers.

Another research direction is adding uncertainty in wind direction and speed to the model, since in reality wind doesn't always blow from a single fixed direction. A good layout should perform acceptably across a range of possible wind directions, not just the dominant one. This pushes the problem toward stochastic or robust optimization. Combining this problem with the simultaneous design of the farm's internal cabling network is also an active research area. This combination makes the problem's scale substantially larger.

![Conceptual image of wind turbine layout and the wake effect](./wind-farm-layout-optimization-mid.webp)

## Implementation in Python

The good news is that solving this problem doesn't require expensive commercial software. The entire model can be written in [Pyomo](https://www.pyomo.org/) and solved with an open-source solver such as [CBC](https://github.com/coin-or/Cbc) or [HiGHS](https://highs.dev/). For small and medium problems — a few dozen to a few hundred candidate points — these free solvers are effective. They typically reach an optimal or near-optimal solution in reasonable time.

An important practical detail is data preprocessing. Before writing the model, the distance and angle between every pair of candidate points relative to the prevailing wind direction need to be computed. Only pairs that actually fall within the wake cone are included in set $W$. This substantially reduces the model's size. The initial model skeleton in Pyomo starts like this:

```python
from pyomo.environ import *

model = ConcreteModel()

# Set of candidate points and point-pairs exposed to the wake effect
model.SITES = Set(initialize=candidate_sites)
model.WAKE_PAIRS = Set(initialize=wake_pairs, dimen=2)

# Decision variables
model.y = Var(model.SITES, within=Binary)
model.z = Var(model.WAKE_PAIRS, within=Binary)

# Turbine count budget constraint
model.turbine_budget = Constraint(
    expr=sum(model.y[i] for i in model.SITES) <= max_turbines
)

# The remaining z-linearization constraints and the objective function
# are defined the same way
```

This skeleton is only a starting point. You still need to add the three $z_{ij}$ linearization constraints, the minimum safe-distance constraint, and the final objective function to the model.

## Frequently Asked Questions

<h3>Can this problem be solved with a metaheuristic instead of MILP?</h3>
<p>Yes, many papers in this area also use genetic algorithms or particle swarm optimization. The advantage of the MILP approach is that, for discrete candidate points, it guarantees a provably optimal solution — not just a good approximate one.</p>

<h3>Is this model solvable for a farm with several hundred turbines?</h3>
<p>As the number of candidate points grows, the number of $z_{ij}$ variables grows quickly. At that scale, the grid usually needs to be partitioned into smaller clusters, or bounding and cutting-plane techniques need to be used. If you'd like to learn more about modeling power-system problems at this scale, the <a href="/courses/advanced-power-system/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Advanced Power Systems</a> course is a good place to start.</p>

<h3>Can this model be implemented for a real project?</h3>
<p>Yes, but every real site has its own specific constraints: terrain elevation maps, cabling routes, and local spacing regulations. For a custom implementation on your site's data, you can reach out through the <a href="/en/services/" style="color:#2563EB; font-weight:bold;">services</a> page.</p>
