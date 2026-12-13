---
title: "Transmission Expansion Planning: Where Should the Grid Build Its Next Line?"
description: "A practical look at the Transmission Expansion Planning (TEP) problem: a MILP formulation built on DC power flow for deciding which candidate transmission lines to build, where, and at what capacity."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./transmission-expansion-planning-milp-mini.webp"
minimalImageAlt: "A simple icon of four network nodes connected by an existing line and a dashed candidate line"
image: "./transmission-expansion-planning-milp.webp"
imageAlt: "A transmission network diagram showing existing lines, dashed candidate lines, a congested bottleneck line, a power plant, a wind farm, and a load center"
tags: ["Power Systems", "Transmission Expansion Planning", "MILP", "DC Power Flow", "Optimization"]
---

Every transmission network was built for the load and generation pattern of its own time, and neither one stays still. New power plants come online, new wind and solar farms connect far from the cities that need their output, and demand keeps growing. Sooner or later, an existing line starts being asked to carry more power than it safely can. At that point, a grid planner has to answer a genuinely hard question: among dozens of possible new lines, which one should actually be built, where should it run, and how much capacity should it have? This is the Transmission Expansion Planning (TEP) problem, and it sits right at the center of long-term power-system planning.

## The Problem at a Glance

![A transmission network diagram showing a congested line and a candidate line as an alternative](./transmission-expansion-planning-milp.webp)

A TEP study starts from a candidate set: a list of transmission corridors engineers believe are technically feasible to build, each with its own cost, capacity, and electrical parameters. The optimization model then has to decide which candidate lines get built so that the resulting network can carry projected future demand and generation reliably and at minimum cost, now and for years to come.

## Mathematical Formulation

The classic TEP model builds on the same linearized DC power-flow equations used in [DC-OPF](/en/notes/dc-opf/) studies, but adds a binary decision for every candidate line: should it be built or not. If $x_c \in \{0, 1\}$ is this binary variable for candidate line $c$ and $I_c$ its investment cost, the objective is:

$$
\min \sum_{c \in L_C} I_c x_c

$$

Power balance has to hold at every node, exactly as in ordinary DC-OPF:

$$

\sum_{i \in G_n} P_{g_i} - D_n = \sum_{l \in L_n} P_l \quad \forall n \in N

$$

For an existing line, power flow is fixed by the line's susceptance and the angle difference across it:

$$

f_l = B_l(\theta_{o(l)} - \theta_{d(l)}) \quad \forall l \in L_E

$$

A candidate line is where things get interesting: Kirchhoff's voltage law only has to hold across it *if* it gets built. This conditional relationship is enforced with a big-M constraint:

$$

-M(1 - x_c) \le f_c - B_c(\theta_{o(c)} - \theta_{d(c)}) \le M(1 - x_c) \quad \forall c \in L_C

$$

When $x_c = 1$, this pins $f_c$ to exactly the value the line's physics dictates. When $x_c = 0$, the constraint is slack enough to let $f_c$ be set to zero elsewhere, as if the line simply weren't there. Every line, existing or candidate, is also bounded by its thermal capacity, with a candidate line's flow limit scaled by $x_c$ so an unbuilt line cannot carry any power at all:

$$
\begin{aligned}
&-F_l^{max} \le f_l \le F_l^{max} \quad \forall l \in L_E,\\
&-F_c^{max} x_c \le f_c \le F_c^{max} x_c \quad \forall c \in L_C
\end{aligned}
$$

Because every $x_c$ is binary and everything else is linear, the whole model is a Mixed-Integer Linear Program (MILP) — large, but very much within reach of modern open-source solvers.

## Why This Matters

A single TEP decision commits a utility to a multi-year, often multi-hundred-million-dollar investment, so getting the candidate set and the cost assumptions right matters enormously. Underbuild, and the result is chronic congestion, higher dispatch costs, and renewable energy curtailment whenever a wind or solar plant cannot export its output. Overbuild, and ratepayers end up carrying the cost of infrastructure the system barely uses. TEP studies are exactly how grid operators and regulators strike that balance before a single tower goes into the ground.

## Research and Academic Opportunities

This is one of the most active sub-fields of power-system optimization, and there is plenty of room to contribute. Open questions include comparing the DC approximation used here against a full nonlinear AC power-flow formulation, incorporating uncertainty in future demand and renewable output through stochastic or robust optimization, and — one of the richer directions — Generation and Transmission Co-planning, where generation siting and transmission building are decided jointly rather than in sequence. That joint problem is naturally bilevel in structure and is usually tackled with Benders decomposition, splitting the investment decision from the operational sub-problems it has to support.

## Implementation in Python

None of this requires a commercial modeling suite. [Pyomo](https://www.pyomo.org/) and [PuLP](https://coin-or.github.io/pulp/) both build this kind of MILP cleanly in native Python, and free solvers — [HiGHS](https://highs.dev/), [CBC](https://github.com/coin-or/Cbc), [GLPK](https://www.gnu.org/software/glpk/) — solve it without a license server anywhere in the picture. For building and visualizing the underlying network itself, [pandapower](https://www.pandapower.org/) and [PyPSA](https://pypsa.org/) are both purpose-built for power-system studies and integrate naturally with a Pyomo or PuLP model layered on top.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>Is a DC power-flow model accurate enough for this kind of decision?</h3>
<p>For the investment-screening stage, yes — DC power flow is the standard simplification because it keeps the problem linear and solvable at the scale TEP studies require. Once a shortlist of candidate lines comes out of the MILP, it is common practice to validate the chosen plan with a full nonlinear <a href="/en/notes/ac-studies/">AC power-flow study</a> before committing to construction.</p>

<h3>How is this different from distribution network reconfiguration?</h3>
<p>Distribution network reconfiguration decides how to switch an already-built, meshed distribution network into a radial operating configuration — no new lines are built, only switches are opened or closed. TEP instead decides which brand-new transmission assets to construct in the first place. One reconfigures what exists; the other decides what gets built.</p>

<h3>Where can I start learning to build models like this?</h3>
<p>The <a href="/courses/advanced-power-system/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Advanced Power Systems</a> course covers this kind of planning model, along with power-flow and unit-commitment formulations, using hands-on Python examples. If you have a specific project in mind, you can also raise it through the <a href="/en/services/" style="color:#2563EB; font-weight:bold;">services</a> page.</p>
