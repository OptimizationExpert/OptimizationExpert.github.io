---
title: "Capacitor Placement in Distribution Networks: Where and How Much?"
description: "How mixed-integer programming decides the best location and size for capacitor banks on a power distribution feeder to cut voltage drop and losses."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./capacitor-placement-distribution-milp_mini.webp"
minimalImageAlt: "Icon of a capacitor bank installed on a power distribution feeder"
image: "./capacitor-placement-distribution-milp.webp"
imageAlt: "A power distribution feeder with several capacitor banks and a voltage-profile improvement chart"
tags: ["Power Systems", "Capacitor Placement", "Distribution Network", "Mixed-Integer Linear Programming", "Optimization", "Power Quality"]
---

Suppose a 20 kV distribution feeder runs about ten kilometers. The farther you get from the substation, the more the voltage sags a little. At the far end of the feeder, voltage sometimes drops below the allowed limit. This drop is one of the oldest headaches in distribution engineering. The usual fix is to install capacitor banks at a few points along the feeder — a capacitor supplies reactive power and pushes the voltage back up. But the hard question is: exactly where? And how big?

This question is known in the power-systems literature as the "Capacitor Placement and Sizing Problem." Today, with open-source optimization tools, this decision can be made precisely and repeatably. Instead of engineering guesswork or point-by-point trial and error, a mathematical model finds the best combination of location and size.

## Why This Matters

Power losses on distribution networks typically run between five and fifteen percent of total energy generated. A large share of these losses comes from excess reactive-power flow on the lines. Installing a capacitor at the right point removes exactly that reactive flow. The result is lower losses, better voltage, and even more transfer capacity on the feeder. For a large distribution utility, this saving can add up to a significant amount every year.

A company like Duke Energy in the US is a well-known example here. As part of its grid-modernization program, the utility coordinates automatic control of distribution capacitor banks together with voltage/reactive-power regulation. Investments like this show that this problem is far from a purely academic exercise.

This problem is also closely related to distribution network reconfiguration — both are low-cost tools for improving network performance. For more on smart-grid modeling, see the note on [smart grid optimization](/en/notes/smart-grid-optimization/). The key difference is that capacitor placement is a long-term investment decision, not an instant switching action.

## Mathematical Formulation

To model this, we treat the feeder as a radial tree running from the substation to the end of the lines. Each node is a bus with a known active- and reactive-power demand. To linearize the relationship between voltage and power, we use the well-known LinDistFlow model. This model approximates voltage drop as linear in the power flowing through each branch — and it's exactly this linearity that lets us solve the problem with an ordinary open-source solver.

The objective function minimizes the sum of capacitor investment cost and the annual cost of losses.

$$
\min \; \sum_{i \in C}\sum_{k} c_k\, z_{i,k} \;+\; c_{loss}\cdot L
$$

The active- and reactive-power balance at each bus is written with the two relations below.

$$
P_i = p_i^d + \sum_{j \in Child(i)} P_j
$$

$$
Q_i = q_i^d - \sum_{k} Q_k\, z_{i,k} + \sum_{j \in Child(i)} Q_j
$$

The voltage drop between each bus and its upstream bus is approximated linearly.

$$
V_j = V_i - \frac{r_{ij}\,P_i + x_{ij}\,Q_i}{V_0}
$$

$$
V_{min} \le V_i \le V_{max}
$$

To control the number and size of installed capacitors, these constraints are added.

$$
\sum_{k} z_{i,k} \le 1 \qquad \forall i \in C
$$

$$
\sum_{i \in C}\sum_{k} z_{i,k} \le N_{max}
$$

$$
z_{i,k} \in \{0,1\}
$$

In this formulation, `P_i` and `Q_i` are the active and reactive power flowing into bus i. `p_i^d` and `q_i^d` are the active and reactive load consumed at that same bus. `V_i` is the voltage at bus i and `V_0` is the substation's reference voltage. `z_{i,k}` is a binary variable — one means standard capacitor size k is installed at bus i. The last constraint caps the total number of capacitor banks that can be installed against a budget ceiling. Because the objective and every constraint are linear, this is a mixed-integer linear program — meaning open-source solvers can solve it in a few seconds.

![Feeder voltage-profile improvement before and after optimal capacitor placement](./capacitor-placement-distribution-milp-mid.webp)

## Implementation in Python

The good news is that solving this model doesn't require expensive software. Python's open-source tools handle exactly this class of problem well. [pandapower](https://www.pandapower.org/) can help with distribution network modeling and power-flow checks. The mixed-integer linear program itself can then be written with [Pyomo](https://www.pyomo.org/) or [PuLP](https://coin-or.github.io/pulp/). For the final solve, free solvers like [HiGHS](https://highs.dev/), [CBC](https://github.com/coin-or/Cbc), or [GLPK](https://www.gnu.org/software/glpk/) are entirely sufficient.

The model's input data is simple: each branch's resistance and reactance, each bus's load, and the list of candidate buses for capacitor installation. This data can be read from an Excel file or a CSV with columns for each bus and each branch. The pandas library makes reading and cleaning these tables very easy.

The model's output specifies, for each candidate bus, the install/don't-install decision and the capacitor size. The resulting feeder voltage profile can also be plotted and compared against the no-capacitor case. This simple output becomes the basis for a multi-year investment decision at a distribution utility.

## Scope for Academic and Research Work

This problem still has rich, open research territory. The full version is written with nonlinear AC power-flow equations rather than the linearized version. Solving it exactly usually requires mixed-integer nonlinear programming, which is why many papers have also tried metaheuristics such as genetic algorithms or particle swarm optimization.

A more attractive research direction is combining capacitor placement with the presence of distributed solar generation. When solar panels are added to the network, the voltage pattern changes throughout the day — meaning a fixed-size capacitor may not always be the best answer. Another angle is the joint placement of capacitors and voltage regulators under demand and solar-generation uncertainty. These are good options for a master's thesis or doctoral dissertation.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>What exactly does the capacitor placement problem determine?</h3>
<p>This model identifies which feeder buses are suitable for installing a capacitor bank. It also determines each capacitor's size from a set of standard options.</p>

<h3>Can this model be solved without commercial solvers like Gurobi?</h3>
<p>Yes, completely. The typical size of this problem for real feeders solves well with free solvers like CBC or HiGHS.</p>

<h3>Where should I start to go deeper into these topics?</h3>
<p>The <a href="/courses/advanced-power-system/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Advanced Power System Optimization</a> course covers exactly this kind of distribution-network planning and operation problem, with examples and Python code.</p>

<h3>What if I want to implement this model on my own company's real network?</h3>
<p>For a custom implementation on your own network's real data, you can get in touch through <a href="/en/services/" style="color:#2563EB; font-weight:bold;">services</a>.</p>
