---
title: "Battery Storage Scheduling: When to Charge, When to Sell?"
description: "Optimizing the charge and discharge schedule of an energy storage battery for price arbitrage and peak shaving with a MILP model."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./battery-storage-scheduling-milp_mini.webp"
minimalImageAlt: "Minimal diagram of a battery's state of charge over a day"
image: "./battery-storage-scheduling-milp.webp"
imageAlt: "Chart of battery charge and discharge scheduling alongside an electricity price curve and the resulting charge level"
tags: ["Energy Storage", "Battery", "Power Systems", "Optimization", "MILP", "Electricity Market"]
---

Every day, the price of electricity rises and falls. That swing puts a simple but valuable question in front of anyone operating a storage battery: charge now, or discharge? Sell now, or hold out for a more expensive hour? The decision looks simple on its own. But once it's combined with the battery's real physical limits — a finite capacity, bounded charge and discharge rates, round-trip efficiency losses, and a finite lifetime — it becomes a genuinely multi-dimensional optimization problem, and solving it well can make a real difference to profitability or savings.

Energy storage, lithium-ion batteries especially, has gotten cheaper and more common in recent years, showing up everywhere from grid-scale power plants down to home batteries paired with rooftop solar panels. But installing a battery is only half the job; the other half is deciding intelligently when to use it. That's where mathematical optimization comes in.

## What's the Problem?

Suppose we have a battery of known capacity. In every hour of a planning horizon (say, the next twenty-four hours), the battery can charge, discharge, or sit idle. The price of buying and selling electricity differs by the hour (which can come from the wholesale electricity market or from a time-of-use consumer tariff). The goal is to choose the battery's charge/discharge schedule so that the profit from price arbitrage — buying cheap and selling expensive — is maximized, all without violating the battery's physical limits.

If the battery sits next to a consumer load or a renewable power plant, the objective can change. Instead of maximizing market profit, the goal might become peak shaving (cutting the highest demand peak) or smoothing out solar/wind generation fluctuations. In both cases, the mathematical structure of the problem stays essentially the same — only the objective function and a few constraints change.

## Mathematical Formulation

The main decision variables are the charging power in hour $t$, which we call $p^{ch}_t$, and the discharging power, $p^{dis}_t$. A third variable is the energy level stored in the battery (the State of Charge), which we call $e_t$. The objective function maximizes the profit from selling minus the cost of buying, over the planning horizon $T$:

$$
\max \sum_{t=1}^{T} \left( \pi_t \cdot p^{dis}_t - \pi_t \cdot p^{ch}_t \right)
$$

where $\pi_t$ is the electricity price in hour $t$. The battery's charge-level dynamics are modeled with a recursive relationship that also accounts for charging efficiency ($\eta^{ch}$) and discharging efficiency ($\eta^{dis}$):

$$
e_t = e_{t-1} + \eta^{ch} \, p^{ch}_t \, \Delta t - \frac{p^{dis}_t \, \Delta t}{\eta^{dis}}
$$

The battery's capacity and charge/discharge power limits are expressed as:

$$
0 \le e_t \le E^{max}, \qquad 0 \le p^{ch}_t \le P^{ch,max}, \qquad 0 \le p^{dis}_t \le P^{dis,max}
$$

The important technical detail is that a battery must never charge and discharge at the same time. This is enforced with a binary variable $u_t$ that indicates whether the battery is in charging or discharging mode:

$$
p^{ch}_t \le P^{ch,max} \cdot u_t, \qquad p^{dis}_t \le P^{dis,max} \cdot (1-u_t)
$$

Adding this binary variable turns the problem from a simple linear program (LP) into a mixed-integer linear program (MILP). In practice, many implementations drop this binary constraint entirely, since simultaneous charging and discharging is rarely profitable at the optimum anyway. But for a mathematically airtight guarantee, keeping the constraint is the safer choice — especially when buy and sell prices aren't equal.

If the problem is framed as peak shaving instead, the objective changes to minimizing the maximum net grid load, and an auxiliary variable for the peak load is added to the model. The battery's own constraint structure, though, stays untouched.

## Why This Matters

As solar and wind power plants expand, the grid faces more generation variability than ever. That's made flexibility — the ability to store energy when generation is abundant and release it when it's scarce — one of the power industry's most important challenges. Storage batteries play exactly that role, but their economic value depends directly on how well their operating schedule is optimized. A battery run with a poor operating strategy may never recoup its initial investment cost; the same battery, run with a good optimization model, can pay back its full investment within a few years.

For utilities and energy-market operators, storage-scheduling optimization models underpin large-scale investment decisions: they answer questions like whether installing a battery at a specific point on the grid is economically justified, and what size of battery is optimal. The same questions come up at a smaller scale for homeowners who have solar panels and a battery. That's why mastering this kind of modeling is a highly marketable skill, valuable to power-system engineers and energy-market analysts alike. The <a href="/courses/advanced-power-system/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Advanced Power Systems</a> course provides a good foundation for learning this type of battery-scheduling modeling.

## Research and Academic Potential

This is one of the most active research areas in power systems today, with plenty of room for thesis or paper work. One common research direction extends this deterministic model into a stochastic or robust one, where future market prices or solar/wind output aren't known with certainty — this calls for tools like two-stage stochastic optimization or robust optimization. Another direction is modeling battery degradation more precisely, since the number of charge/discharge cycles affects battery lifetime, and ignoring this effect can produce unrealistic operating schedules.

A less-explored research angle is co-optimizing battery sizing and operation simultaneously: instead of assuming the battery's capacity is already fixed, the model decides at once what capacity to install and how to operate it — which pushes the problem toward a two-stage or bilevel formulation. Combining this with a real distribution network (i.e., optimally siting the battery at different points along the feeder) is also a very applicable and relatively under-explored research direction.

## Implementation in Python

The good news is that solving this model doesn't require expensive commercial software or solvers. The model above is a MILP with a fairly limited number of variables and constraints, and it's easily solved with open-source Python tools. [Pyomo](https://www.pyomo.org/) is one of the most popular optimization modeling frameworks in Python, letting you write exactly these equations (the objective function, charge-level dynamics, binary constraints) and then hand the model off to an open-source solver like [HiGHS](https://highs.dev/) or [CBC](https://github.com/coin-or/Cbc) to solve. For smaller, faster problems, [PuLP](https://coin-or.github.io/pulp/) is also a simple, lightweight option that works with the same open-source solvers.

If the model is framed within a more realistic distribution network — where you also want to see the effect of battery charge/discharge on voltage drop or line loading — the [pandapower](https://www.pandapower.org/) library is well suited for modeling the distribution network and running power flow alongside the battery optimization model. For larger-scale power-system studies, including long-term storage planning alongside other generation resources, [PyPSA](https://pypsa.org/) is a powerful open-source framework for energy-system modeling. The key point is that none of these tools require an expensive license — any student or engineer can implement and solve this model on their own laptop today.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>Does solving this model require commercial solvers like Gurobi or CPLEX?</h3>
<p>No. For battery-scheduling problems at the scale of a single battery, or even several batteries on a distribution network, open-source solvers like HiGHS and CBC typically find the optimal solution easily and in a reasonable amount of time. Commercial solvers matter more for very large-scale problems, such as scheduling thousands of batteries across an entire country.</p>

<h3>How does this model differ from the Unit Commitment model?</h3>
<p>Both models use a MILP structure with binary variables, but unit commitment is about turning power plants on and off, while this model is about charging and discharging a storage device. In practice, real power-system studies often solve the two models together, in an integrated way, so the interaction between power plants and storage is captured.</p>

<h3>Where should I start to go deeper into this kind of modeling?</h3>
<p>If you want to learn MILP modeling in power systems from the ground up — including unit commitment, optimal power flow, and energy storage — and implement it in Python, the <a href="/courses/advanced-power-system/" style="color:#2563EB; font-weight:bold;">Advanced Power Systems</a> course is built exactly for that. If you have a specific project or problem in this area, you can also get in touch through the <a href="/en/services/" style="color:#2563EB; font-weight:bold;">services</a> page.</p>
