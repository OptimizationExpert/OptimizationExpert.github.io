---
title: "Industrial Symbiosis: Optimizing Waste Exchange Networks"
description: "How optimization turns one factory's waste into another's raw material, designing an industrial symbiosis network that cuts cost and emissions."
pubDate: 2026-12-06
author: "dr-soroudi"
minimalImage: "./industrial-symbiosis-network-design_mini.webp"
minimalImageAlt: "Minimal view of a waste exchange network between two factories"
image: "./industrial-symbiosis-network-design.webp"
imageAlt: "A network of four factories exchanging waste and raw materials with each other"
tags: ["Supply Chain", "Green Supply Chain", "Industrial Symbiosis", "Circular Economy", "MILP"]
---

## When One Factory's Waste Becomes Another's Raw Material

In the 1970s, several industries grew up side by side in the small town of Kalundborg, Denmark: a power plant, an oil refinery, a pharmaceutical plant and a fish farm. Over time they realized that the power plant's surplus steam, the refinery's gas and the gypsum left over from sulfur removal all had economic value. Instead of landfilling or burning these wastes, they exchanged them. Today the complex is known as the Kalundborg Eco-Industrial Park, one of the oldest real-world examples of **industrial symbiosis**.

Industrial symbiosis means designing a network of plants in which one unit's waste or by-product becomes another unit's input. The idea is at the heart of the **circular economy**. But implementing it at real scale is a complex network optimization problem, not just an environmental slogan.

## Why Is This an Optimization Problem?

Suppose ten factories operate in an industrial zone. Each produces several types of waste and needs several types of raw material. Some wastes are compatible with some other factories' needs, but moving each waste has a transport cost, a processing cost and sometimes a capacity limit. The key question: which factory should send how much waste to which other factory? The goal is to minimize the network's total cost or maximize the waste recycled instead of landfilled.

This is very much like the classic **transportation problem**, with one important difference: several commodities (wastes) flow through the network at once, and only some supplier–consumer pairs are compatible. This kind of problem is called **multi-commodity flow with compatibility constraints**.

## Why This Matters in the Real World

Companies operating in concentrated industrial zones face growing pressure to cut waste and carbon emissions. Large chemical companies such as Dow Chemical face this challenge in petrochemical complexes: how to share steam and process water among different units. Doing so reduces the cost of buying fresh energy and water while cutting the waste sent to the environment.

Designing such a network well makes a big difference to profitability. If exchange routes are chosen by experience alone, without a mathematical model, large savings opportunities are usually missed. An accurate optimization model examines every possible exchange combination and finds the best network design in seconds rather than weeks of manual analysis.

## Research Potential

Industrial symbiosis is an active research area in industrial ecology and green operations research. Topics such as eco-industrial park design have been published in leading journals for years, and many open research directions remain.

For example, uncertainty in the volume and timing of waste generation can be modeled with stochastic or robust optimization. A multi-objective analysis can minimize cost, carbon emissions and water use at the same time. Combining the problem with transport network design or the choice of processing technology is another attractive direction for a thesis or paper. The note on [closed-loop supply chains](/en/notes/closed-loop-supply-chain/) looks at a related circular-economy decision.

![A simple network of three factories exchanging waste](./industrial-symbiosis-network-design-mid.webp)

## Mathematical Formulation

Let $i \in I$ be the set of factories and $k \in K$ the waste types. The decision variable $x_{ijk}$ is the amount of waste type $k$ sent from factory $i$ to factory $j$.

$$
\min \sum_{i \in I} \sum_{j \in I} \sum_{k \in K} c_{ijk} \, x_{ijk} + \sum_{i \in I}\sum_{k\in K} p_k \, w_{ik}

$$

Here $c_{ijk}$ is the transport and processing cost per unit of waste $k$ from $i$ to $j$. The variable $w_{ik}$ is the amount of waste landfilled or incinerated, and $p_k$ the environmental penalty per unit.

$$

\sum_{j \in I} x_{ijk} + w_{ik} = S_{ik} \qquad \forall i \in I, \; k \in K

$$

$$

\sum_{i \in I} x_{ijk} \le D_{jk} \qquad \forall j \in I, \; k \in K

$$

$$

x_{ijk} \le M \, y_{ijk}, \qquad y_{ijk} \in \{0,1\}

$$

The first constraint says each factory either sends or disposes of all the waste it produces. The second respects each consuming factory's demand ceiling. The third uses the binary variable $y_{ijk}$ to activate only genuinely compatible, permitted pairs. The model is a standard mixed-integer linear program (MILP).

## Implementing It in Python

No expensive commercial software is needed; open-source Python tools handle this problem well. [Pyomo](https://www.pyomo.org/) or [PuLP](https://coin-or.github.io/pulp/) are suitable for writing the model, and open-source solvers such as [HiGHS](https://highs.dev/), [CBC](https://github.com/coin-or/Cbc) or [GLPK](https://www.gnu.org/software/glpk/glpk.html) can solve it.

Data can be read from a simple Excel or CSV file: the list of factories, the type and volume of waste each produces, each factory's demand and the transport cost of each permitted route. Each row represents an origin–destination–waste type combination with its cost and capacity. After reading the data with pandas, we build the model in Pyomo or PuLP, defining the set of factories, the variables $x_{ijk}$ and $w_{ik}$ and the three constraints above.

To visualize the final network, which factory is connected to which, [NetworkX](https://networkx.org/) is a very good tool. Factories are nodes and waste flows are edges, with each edge's thickness proportional to the exchanged volume. This kind of picture makes the model's result understandable to non-technical managers too. The [facility location problem](/en/notes/facility-location-problem/) approaches distribution network design from a related angle.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>Is this model only for large chemical industries?</h3>
<p>No. Smaller industrial parks can also benefit from exchanging water, heat or metal and plastic scrap. The model scales and works the same for ten or a hundred factories.</p>

<h3>How is this different from the classic transportation problem?</h3>
<p>The classic problem moves a single commodity and allows every pair. Here there are several waste types and only technically compatible pairs may exchange. The <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Vehicle Routing with Python</a> course (in Persian) covers these differences in more detail.</p>

<h3>Can this model be implemented for my own business?</h3>
<p>Yes. If you want to apply your company's real data to a model like this, specialist help is the best route; <a href="/en/services/" style="color:#2563EB; font-weight:bold;">expert consulting</a> can analyze your data and design a model that fits your conditions.</p>
