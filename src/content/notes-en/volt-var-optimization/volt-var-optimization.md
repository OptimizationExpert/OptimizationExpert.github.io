---
title: "Volt/VAR Optimization (VVO) on Distribution Networks"
description: "An introduction to the Volt/VAR Optimization (VVO) problem on distribution feeders, and how to formulate and solve it with open-source Python optimization tools."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./volt-var-optimization-mini.webp"
minimalImageAlt: "A simple icon of a distribution feeder with a capacitor bank and a voltage-profile band"
image: "./volt-var-optimization.webp"
imageAlt: "Diagram of a distribution feeder with an OLTC transformer, capacitor banks, and smart inverters along the feeder, together with a voltage-profile chart before and after optimization"
tags: ["Power Systems", "Distribution Network", "Reactive Power", "Voltage", "Linear Optimization"]
---

If you've ever assumed that voltage control on the grid comes down to simply adjusting the main transformer's tap, the reality is considerably more involved. A long distribution feeder, from near the substation all the way to its far end, experiences a meaningful voltage drop, and how much of a drop depends on instantaneous load, the presence of distributed solar generation, and the network's own configuration. Switched capacitor banks, on-load tap-changing (OLTC) transformers, and the smart inverters inside rooftop solar systems can all inject or absorb reactive power, and in doing so, shape the voltage profile. The question is: at any given moment, which combination of these resources should be active so that every node's voltage stays within its allowed range *and* the network's energy losses are minimized? This problem is known in the power-systems literature as Volt/VAR Optimization, or VVO for short.

## The Problem at a Glance

![Diagram of a distribution feeder with OLTC, capacitor bank, and smart inverter, and a voltage-profile chart before and after VVO](./volt-var-optimization.webp)

VVO can be thought of as a smaller, more applied sibling of AC Optimal Power Flow. Rather than focusing on large-scale generation scheduling, it deals with instantaneous, local decisions at the distribution level: which capacitor step to switch in, how many degrees to turn the transformer tap, and how much reactive power each solar inverter should produce or absorb. These decisions mix continuous variables (inverter reactive power) with discrete ones (capacitor steps, tap position), and that combination is exactly what makes the problem mathematically interesting — and challenging.

## Mathematical Formulation

To keep the problem solvable at the scale of real networks, VVO is typically built on the linearized branch-flow approximation (LinDistFlow) over a radial feeder, rather than the full nonlinear AC power-flow equations. Writing the feeder's branches as $(i,j)$, with $P_{ij}$ and $Q_{ij}$ the active and reactive power flowing through a branch, the governing equations are:

$$
\sum_{k:(j,k)} P_{jk} = P_{ij} - p_j + p_j^{DG}

$$

$$

\sum_{k:(j,k)} Q_{jk} = Q_{ij} - q_j + q_j^{cap} + q_j^{inv}

$$

$$

V_j^2 = V_i^2 - 2(r_{ij} P_{ij} + x_{ij} Q_{ij})

$$

Here $p_j$ and $q_j$ are the active and reactive load at node $j$, $q_j^{cap}$ is the reactive power injected by a capacitor bank (a discrete variable, based on how many steps are active), and $q_j^{inv}$ is the adjustable reactive power from a smart inverter. The objective minimizes total active-power losses along the feeder:

$$

\min \sum_{(i,j) \in E} r_{ij} \frac{P_{ij}^2 + Q_{ij}^2}{V_{nom}^2}

$$

subject to a voltage band at every node:

$$

V_{min}^2 \le V_j^2 \le V_{max}^2 \quad \forall j

$$

and the capacity limits of each reactive-power source. Because capacitor steps and tap positions are discrete, the resulting problem is a Mixed-Integer Linear Program — or, in its more precise form, a Mixed-Integer Second-Order Cone Program — and both are well within reach of open-source solvers.

## Why This Matters

With rooftop solar expanding rapidly across residential and rural feeders, the voltage profile is no longer the smooth, predictable curve it once was. During peak sunlight hours, power flow can reverse direction and push voltage above its upper limit at the far end of the feeder, while the same point can sag below its lower limit during evening peak demand. Without a coordinated control scheme, distribution utilities are left choosing between capping how much solar capacity they allow onto the network, or risking violations of standard voltage limits. This is exactly where VVO comes in: by coordinating capacitor banks, transformer taps, and smart inverters together, it both reduces network energy losses — worth millions of dollars a year at the scale of a large utility — and increases how much renewable generation the network can host, without heavy investment in new equipment. That's why VVO is considered one of the core pillars of the Smart Grid and Active Distribution Network Management concepts.

## Research and Academic Opportunities

This is one of the most active research areas in power systems today, with plenty of room for theses and papers. Promising directions include coordinating VVO with uncertainty in solar generation and load (via robust or stochastic optimization), designing reinforcement-learning-based VVO controllers for real-time decisions without repeatedly re-solving an optimization problem, integrating VVO with EV charging scheduling and feeder-level battery storage, and studying how VVO interacts with local energy markets and peer-to-peer energy trading. More fundamental questions remain open too — narrowing the gap between the LinDistFlow linear approximation and the exact nonlinear AC solution, and designing distributed algorithms that solve VVO without relying on a single central controller.

## Implementation in Python

Solving VVO doesn't require expensive commercial distribution-simulation software. The open-source [pandapower](https://www.pandapower.org/) library, purpose-built for distribution-network modeling and analysis, can run full AC power flow and even optimal power flow (OPF) directly, including transformer-tap and capacitor-bank control. For a more precise MILP or MISOCP formulation built on the LinDistFlow equations shown above, [Pyomo](http://www.pyomo.org/) is a natural fit for writing the model, solved with open-source solvers like [HiGHS](https://highs.dev/) or [CBC](https://github.com/coin-or/Cbc). [PyPSA](https://pypsa.org/) is also a strong option for studies that look at VVO alongside longer-horizon network and renewable-resource planning. This free, open access means even a small distribution utility or a graduate student can model and solve real VVO problems with no license cost at all.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>Is VVO only relevant for networks with high solar penetration?</h3>
<p>No. Even feeders with no distributed generation at all experience a natural voltage drop from distance to the substation and from load variation through the day, and coordinated control of capacitor banks and transformer taps can still reduce losses there. But the widespread adoption of solar has multiplied both the importance and the complexity of the problem.</p>

<h3>What's the difference between VVO and ordinary AC-OPF?</h3>
<p>Ordinary AC Optimal Power Flow typically focuses on scheduling generation at large power plants at the transmission level, while VVO is a distribution-level problem focused on controlling local reactive-power sources — capacitors, tap-changers, and inverters. The underlying mathematical structure is similar, but the scale and the decision variables are different.</p>

<h3>Where should I start to learn how to model problems like this?</h3>
<p>The <a href="/courses/advanced-power-system/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Advanced Power Systems</a> course is designed exactly for this, covering power-flow modeling, optimization, and distribution-network control with hands-on Python examples. If you have a specific project or problem in this area, you can also raise it through the <a href="/en/services/" style="color:#2563EB; font-weight:bold;">services</a> page.</p>
