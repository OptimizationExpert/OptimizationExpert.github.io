---
title: "DC Optimal Power Flow (DC-OPF): Formulation and Python"
description: "The DC-OPF model, the linear approximation of optimal power flow behind electricity markets and grid planning, with its formulation and Python code."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./dc-opf_mini.webp"
minimalImageAlt: "A simple icon of a power grid with generator and load nodes"
image: "./dc-opf.webp"
imageAlt: "A transmission network diagram with generator nodes, load nodes, and transmission lines, showing power flow and a congested line"
tags: ["Power Systems", "DC-OPF", "Optimal Power Flow", "Electricity Markets", "Linear Optimization"]
---

If you've ever wondered why the price of electricity isn't the same at every point on the grid, there's an answer. The same question applies to why a cheap power plant sometimes sits idle while a more expensive one is running. The answer lives inside an optimization model called DC-OPF (DC Optimal Power Flow). Despite what its name suggests, it has nothing to do with household DC electricity. It's actually a linear approximation of the grid's real AC power flow. Because it's simple and fast to solve, it has become one of the most widely used tools for power system operation and planning worldwide.

Electricity market control rooms solve this exact model every few minutes — everywhere from independent system operators in the US to European energy exchanges. The goal is to work out how much each power plant should generate, and what the price of electricity should be at each node in the network.

This is exactly where DC-OPF differs from the [AC power flow studies](/en/notes/ac-studies/) covered earlier on this site. AC power flow looks for a precise, physically exact operating point for the network — one that satisfies the nonlinear active- and reactive-power equations simultaneously. DC-OPF takes a step back instead. With a few reasonable simplifying assumptions — small voltage drops and small angles, for instance — it turns the problem into a linear program. That linear model has both a clear economic interpretation and a solve time of a fraction of a second, even for large networks. That speed and scalability is exactly what electricity markets and transmission-planning studies need.

### Mathematical Formulation

The goal of DC-OPF is to minimize total generation cost, subject to a few constraints: power balance at every node, the capacity limit of every transmission line, and the generation limits of every power plant. If we take the cost function of generator $i$ to be linear, $c_i P_{g_i}$, the base model is written as:

$$
\min \sum_{i \in G} c_i P_{g_i}

$$

$$

\sum_{i \in G_n} P_{g_i} - D_n = \sum_{m \in N} B_{nm} (\theta_n - \theta_m) \quad \forall n \in N

$$

$$

P_{g_i}^{min} \le P_{g_i} \le P_{g_i}^{max} \quad \forall i \in G

$$

$$

-F_l^{max} \le B_l (\theta_{from(l)} - \theta_{to(l)}) \le F_l^{max} \quad \forall l \in L

$$

$$

\theta_{ref} = 0

$$

Here, $P_{g_i}$ is the power output of generator $i$, and $D_n$ is the load at node $n$. $\theta_n$ is the voltage angle at node $n$, and $B_{nm}$ is the susceptance of the line between two nodes. $F_l^{max}$ is the maximum capacity of line $l$. The second equation is the power-balance equation at every node, written in the linearized DC power-flow form. The third equation enforces the thermal limit of each line. The reference bus angle is fixed at zero to remove the model's extra degree of freedom.

What's interesting is that the Lagrange multiplier of the power-balance equation at each node carries real economic meaning. In the electricity-market literature it's called the Locational Marginal Price, or LMP. In other words, this one simple model is the foundation of electricity pricing in many markets around the world.

### Why This Matters

DC-OPF isn't just an academic exercise. It's the real infrastructure behind day-ahead and real-time electricity markets in many countries. Every time a grid operator decides which plants should be online, this model is running in the background. The same is true for the price at which electricity is sold. Sometimes a combined version of the model is used alongside unit commitment as well.

Beyond daily operation, DC-OPF is also the main tool for transmission expansion planning studies. Sometimes we want to know what effect building a new line would have on network congestion, or we want to assess the impact of adding renewable generation capacity at a particular point. To do this, the same model is run over and over, thousands of times, across different scenarios. Wind and solar plants are expanding rapidly, and their output is variable and distributed. Because of that, the need to solve this model quickly and repeatedly is felt more than ever — it's essential for managing congestion and safely integrating renewable energy.

### Research and Academic Opportunities

DC-OPF is one of the most fruitful research areas in operations research and power engineering, and there's still plenty of room for further work. One common research direction is improving the accuracy of the linear approximation — the question being how to refine the DC model so it also captures line losses or reactive-power effects, at least partially, without losing the linearity of the problem. So-called loss-adjusted DC-OPF models are built exactly around this idea.

Another direction is incorporating uncertainty in renewable generation and load, done through Stochastic or Robust DC-OPF. This has been a hot topic for theses and papers in recent years. Combining DC-OPF with investment decisions is also an active area — things like optimal siting of energy storage or new power plants. Cyber-physical security studies of the grid are another avenue, where the model's input data is assumed to possibly be manipulated. Both of these are attractive options for anyone looking for a thesis topic in power engineering or operations research.

![A transmission network with generator nodes, load nodes, and the lines between them](./dc-opf-mid.webp)

### Python Implementation

The nice thing about DC-OPF is that it's a fully linear model, so there's no need for any expensive commercial solver to solve it. The entire problem can be implemented and solved with open-source Python tools. [Pyomo](https://www.pyomo.org/) or [PuLP](https://coin-or.github.io/pulp/) can be used to formulate the model, and free, open-source solvers like [HiGHS](https://highs.dev/) or [CBC](https://github.com/coin-or/Cbc) can solve it — and they perform very well even on large-scale linear problems.

For work that leans more toward analyzing a real network, the two libraries [pandapower](https://www.pandapower.org/) and [PyPSA](https://pypsa.org/) are excellent options. Both directly support DC-OPF and even AC-OPF, along with full modeling of the network, generators, and loads. These tools also connect to open-source solvers by default, which means a student or network engineer can run real optimal-power-flow studies on fairly large networks without paying a cent for software licenses — something that, a few years ago, was practically limited to commercial software.

If you need [help with an optimization project](/en/services/) of your own, or want to learn <a href="/courses/optimization-modeling/" hreflang="fa" style="color:#2563EB; font-weight:bold;">mathematical modeling</a> from the ground up, these two pages are a good place to start.

DC-OPF is also the network model inside long-term grid planning: [transmission expansion planning (TEP)](/en/notes/transmission-expansion-planning-milp/) adds binary build decisions for candidate lines on top of it.

## Frequently Asked Questions

<h3>What's the difference between DC-OPF and AC power flow?</h3>
<p>In AC power flow, the nonlinear active- and reactive-power equations are solved exactly. In DC-OPF, with simplifying assumptions — treating reactive power and losses as negligible and angles as small — the problem is reduced to a linear model. That linear model is faster and much better suited to optimization.</p>

<h3>Do I need to know advanced power systems to learn this model?</h3>
<p>A basic familiarity with power grids is enough to get started. But to fully master the optimization formulation, unit commitment models, and electricity markets, I'd recommend the <a href="/courses/advanced-power-system/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Advanced Power System</a> course.</p>

<h3>What if I want to implement DC-OPF for my own real network?</h3>
<p>You can reach out through the <a href="/en/services/" style="color:#2563EB; font-weight:bold;">services page</a> so we can talk about your data and the scope of your project.</p>
