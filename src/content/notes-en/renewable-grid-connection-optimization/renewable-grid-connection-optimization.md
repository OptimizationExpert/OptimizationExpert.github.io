---
title: "Renewable Grid Connection: Who Gets Hooked Up?"
description: "When substation capacity is limited, which solar or wind project connects first? An MILP model for allocating scarce grid capacity, with a worked example."
pubDate: 2026-12-25
author: "dr-soroudi"
minimalImage: "./renewable-grid-connection-optimization_mini.webp"
minimalImageAlt: "A substation with several renewable projects waiting to connect"
image: "./renewable-grid-connection-optimization.webp"
imageAlt: "Diagram of several wind and solar farms connecting to a capacity-limited substation"
tags: ["Power Systems", "Renewable Energy", "MILP", "Mixed-Integer Programming", "Pyomo"]
relatedCourses: ["advanced-power-system"]
relatedNotes: ["capacitor-placement-distribution-milp", "transmission-expansion-planning-milp", "wind-farm-layout-optimization"]
---

The queue of solar and wind projects asking to connect to the grid keeps growing. Every developer wants their plant online as soon as possible. But a substation's transformer and feeder capacity is limited. Total requested capacity often exceeds what the substation can carry. Someone has to decide which project connects in full. Someone has to decide which project connects at a reduced level. And someone has to decide which project simply waits. That is exactly the problem this note solves with a mixed-integer linear model.

## Why This Matters

Fast growth in solar and wind generation has turned grid connection queues into a real bottleneck. A company like National Grid ESO in the UK manages exactly this queue for the transmission network. It holds thousands of gigawatts of connection requests. Many of these projects must wait for years. Others end up connecting at far less than their original requested capacity.

A poor decision here is costly. If scarce capacity goes to a lower-value project, total grid revenue drops over time. If connections are granted purely by arrival order, the strongest projects can end up stuck behind weaker ones. For that reason, many grid operators are moving away from strict first-come, first-served queues. They are turning to optimization-based allocation instead.

## Framing the Problem

Picture a grid operator facing several connection requests at once. Each project has a known nameplate capacity, say 40 or 50 MW. Connecting any project carries a fixed cost, covering studies and protection equipment. The economic value of each connected megawatt also differs across projects. That difference comes from power prices, capacity factors, and distance to the grid.

Substation or feeder capacity is limited. It cannot accept every request at full size. The operator must decide which project gets connected at all. Then, for each connected project, it must decide how much of its capacity actually reaches the grid. Part of a project's capacity can be curtailed. That means it connects below its full nameplate rating.

## Mathematical Formulation

Consider a set $I$ of candidate projects, indexed by $i$. Binary variable $x_i$ indicates whether project $i$ connects at all. Continuous variable $p_i$ is the actual connected capacity of project $i$. Parameter $\text{cap}_i$ is its nameplate capacity. Parameter $r_i$ is the revenue per connected MW, and $f_i$ is the fixed connection cost. Total substation capacity is denoted $C$.

The objective maximizes the grid's net benefit across all connected projects:

$$\max \sum_{i \in I} \left( r_i \cdot p_i - f_i \cdot x_i \right)$$

The first constraint keeps total connected capacity within the substation limit:

$$\sum_{i \in I} p_i \le C$$

The second constraint links each project's real capacity to its connection decision:

$$0 \le p_i \le \text{cap}_i \cdot x_i \qquad \forall i \in I$$

This formulation naturally allows a project to connect while delivering less than its full nameplate capacity. That single feature captures curtailment inside a simple linear model.

## A Worked Example

Consider four candidate projects. Project A has 40 MW of capacity and earns 12 units of revenue per MW. Project B has 50 MW and earns 10 units per MW. Project C has 35 MW and earns 11 units per MW. Project D has 25 MW and earns 9 units per MW. The substation's total capacity is 90 MW.

Solving the model connects project A at its full 40 MW. It earns the highest revenue per megawatt. Project C also connects at its full 35 MW. Out of 90 MW of substation capacity, only 15 MW now remains. That remainder goes to project B. Despite its 50 MW nameplate rating, project B connects at only 15 MW. Project D does not connect at all. It has the lowest value, and no capacity is left for it anyway.

This answer matches what an experienced engineer would guess by hand. Scarce capacity should go to the most valuable projects first. The optimization model's advantage is solving the same logic for hundreds of projects at once. It does so precisely, under real network constraints, in a way everyone can audit.

## Research and Academic Potential

This problem offers rich research directions. One extension adds uncertainty in solar and wind output to the model. That calls for stochastic programming or chance constraints. A second extension replaces the simple capacity limit with a full AC power flow. That brings voltage limits and reactive power into the picture.

A third angle looks at this through game theory. When several competing developers request capacity at once, allocation becomes an auction-like mechanism design problem. A fourth angle models the connection queue dynamically over time. Here, substation capacity itself can expand through future investment. Each of these directions could fill a standalone paper.

## Implementation in Python

The good news is that this model can be solved entirely with free, open-source tools. No expensive commercial software is required. [Pyomo](https://www.pyomo.org/) is a solid choice for writing the model. [HiGHS](https://highs.dev/) or [CBC](https://github.com/coin-or/Cbc) are common choices for solving it. The input data can be a simple spreadsheet or CSV file, listing each project's capacity, revenue, and cost.

A first skeleton of the Pyomo model looks like this:

```python
import pyomo.environ as pyo

model = pyo.ConcreteModel()
model.I = pyo.Set(initialize=projects)  # list of candidate projects

model.x = pyo.Var(model.I, domain=pyo.Binary)
model.p = pyo.Var(model.I, domain=pyo.NonNegativeReals)

def capacity_link_rule(m, i):
    return m.p[i] <= cap[i] * m.x[i]
model.capacity_link = pyo.Constraint(model.I, rule=capacity_link_rule)

# the remaining constraints and the objective follow the same pattern
```

To learn this kind of modeling step by step, take a look at the [Advanced Power System Optimization](/courses/advanced-power-system/) course. The model above connects naturally to [capacitor placement on distribution feeders](/en/notes/capacitor-placement-distribution-milp/), another siting-and-sizing problem. Both revolve around allocating scarce grid capacity.

![Mid-article diagram about curtailment in renewable grid connection](./renewable-grid-connection-optimization-mid.webp)

## Summary

Allocating scarce grid connection capacity among renewable projects is a real and growing decision problem. The model in this note solves it cleanly, with just two variable types and two main constraints. From this starting point, it is easy to move toward richer models, ones that include uncertainty or a full power flow.

## Frequently Asked Questions

<h3>Does this model apply to distribution networks, or only transmission?</h3>
<p>Yes, the same framework works for distribution feeders. You simply set the capacity parameter C to match the local transformer or feeder limit.</p>

<h3>Why use optimization instead of a simple first-come, first-served queue?</h3>
<p>A plain queue allocates by arrival order, not by economic value. Optimization makes sure scarce grid capacity goes to the projects with the highest overall benefit.</p>

<h3>Can this model be customized for a specific substation or region?</h3>
<p>Yes. Given real data about your substation and candidate projects, the model can be tailored to your exact network. Reach out through our <a href="/consultation/" style="color:#2563EB; font-weight:bold;">consultation</a> page to get started.</p>

<!-- Paired with the Persian version: potential/renewable-grid-connection-optimization/renewable-grid-connection-optimization.md (same slug minus "-en"). This English file is a courtesy translation, not part of the site's publishing schema. -->
