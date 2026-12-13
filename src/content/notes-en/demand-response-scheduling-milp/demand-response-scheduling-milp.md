---
title: "Demand Response Scheduling: Cheap Consumption Without Stressing the Grid"
description: "Demand response scheduling in power systems and its MILP formulation, for shifting industrial consumption, cutting electricity costs, and flattening grid peak load."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./demand-response-scheduling-milp_mini.webp"
minimalImageAlt: "Minimal diagram of shifting consumption from a peak hour to a cheap hour"
image: "./demand-response-scheduling-milp.webp"
imageAlt: "Chart of the electricity price curve over a day alongside consumption bars before and after demand response"
tags: ["Power Systems", "Demand Response", "MILP", "Optimization", "Electricity Market", "Energy Management"]
---

Picture the energy manager of a steel or cement plant. Part of the plant's equipment — mills or melting furnaces, say — draws a huge amount of power, but exactly when it runs during the day doesn't matter much; what matters is that a certain amount of material gets processed by the end of the shift, not that it runs at exactly 10 a.m. or 2 p.m. Meanwhile, electricity prices on the wholesale market, or in the plant's contract rate with its utility, vary hour by hour: the grid's peak-demand hours are usually also the most expensive, while off-peak hours like midnight or early morning are the cheapest. The question facing the energy manager is: how do we spread this shiftable equipment's consumption across the day so that it minimizes the plant's electricity bill, doesn't jeopardize production commitments, and — from the utility's perspective — doesn't make the grid's peak demand even worse? This is exactly what the power-systems literature calls demand response scheduling.

Demand response is different from energy storage; there's no battery or reservoir holding energy here — instead, the timing of an energy-consuming process itself gets shifted. That's a subtle but important distinction, because the problem's constraints differ too: instead of a battery's state of charge, here we deal with allowed time windows for carrying out a task, equipment's maximum consumption rate, and sometimes a required sequence between the different stages of a production process.

## Why This Matters

As distributed generation and variable renewable sources like wind and solar expand, power grids can no longer guarantee the balance of supply and demand just by controlling the generation side; solar output is high at midday, but in the evening, as the sun sets and household consumption rises, the grid needs more power at exactly the moment generation is dropping off. Managing this swing is either covered by expensive, polluting peaker plants, or by heavy investment in storage, or — usually the cheapest of the three options by a wide margin — by smart demand shifting. Demand response programs are no longer an experimental idea in many countries; electricity market operators and distribution utilities pay significant sums to industry and large consumers for voluntarily cutting consumption during critical hours, and for energy-intensive industries themselves, optimizing consumption timing can mean millions of dollars in annual savings on their electricity bill. From the utility's perspective too, every unit of peak load removed through demand response means less need to invest in power plants and transmission lines that only run at full capacity for a few hours a year.

## Research Potential

Demand response is one of the most actively published areas of power-systems research, and it still has plenty of open problems. One compelling research direction is combining demand response with price uncertainty or renewable-generation uncertainty; instead of assuming a known price for tomorrow, the model has to decide under several possible price or wind/solar generation scenarios (see stochastic or robust optimization approaches). Another direction is coordinating demand response across several neighboring industrial consumers all connected to a shared feeder or distribution substation; here the problem turns into a game or a distributed optimization problem, where every player has its own interest but still has to respect the grid's shared constraint. The "rebound peak" effect — when all consumers shift their load to the same cheap hour at once, and that hour itself turns into a new peak — is also an active research area, where coordination constraints and dynamic pricing mechanisms play a key role. These are topics with real, current potential both for a master's thesis and for journal papers in power-systems publications.

## Mathematical Formulation

Consider the simplest version of the problem for a single shiftable load with a known total energy requirement. Suppose the planning horizon is divided into $T$ time periods (say, the hours of a day), $c_t$ is the electricity price in period $t$, and $p_t$ is the decision variable indicating how much power is allocated to this shiftable load in period $t$. If the process must complete between start period $t_s$ and end period $t_e$, and its total energy requirement is $E$, the base model looks like this:

$$
\min \sum_{t=1}^{T} c_t \cdot p_t

$$

$$

\sum_{t=t_s}^{t_e} p_t = E

$$

$$

0 \le p_t \le p_{max} \quad \forall t \in \{1, \dots, T\}

$$

If several shiftable loads $i=1,\dots,N$ are connected to a shared grid or feeder, a total-consumption cap constraint is also added to prevent a new peak from forming (addressing exactly the collective-behavior issue mentioned in the research section):

$$

\sum_{i=1}^{N} p_{i,t} \le P_{cap} \quad \forall t \in \{1, \dots, T\}

$$

This structure is a simple linear program (LP); but as soon as more realistic constraints are added — equipment startup/shutdown costs, a minimum on-time, or a required sequence between different stages of a production process (say, a furnace must run before the mill) — binary variables enter the model, and the problem becomes a mixed-integer linear program, or MILP; exactly the same structure seen in unit commitment.

## Implementation in Python

The good news is that solving this model needs no expensive commercial software or solver. The model above can easily be written in [Pyomo](https://www.pyomo.org/) or [PuLP](https://coin-or.github.io/pulp/) and solved with open-source solvers like [HiGHS](https://highs.dev/), [CBC](https://github.com/coin-or/Cbc), or [GLPK](https://www.gnu.org/software/glpk/); even for problems with hundreds of binary variables (when several pieces of equipment and several feeders are modeled at once), these solvers reach an optimal or near-optimal solution within seconds to a few minutes. For analyzing the distribution network alongside demand response — that is, examining how shifting consumption affects voltage drop or feeder loading — the [pandapower](https://www.pandapower.org/) library is also a good fit, and it can be combined with the optimization model's output. This means a researcher or industrial engineer can implement a complete real-world demand response program from scratch, with zero licensing cost.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>How is demand response different from battery-based response?</h3>
<p>With battery storage, energy is actually stored and discharged later, but in demand response, the timing of an energy-consuming process (not the energy itself) is shifted; that's why the problem's constraints revolve around allowed time windows and production-process sequencing, not state of charge.</p>

<h3>Does this model only apply to large industries?</h3>
<p>The industrial version is usually designed for heavy-consumption equipment like mills and furnaces, but the same mathematical structure, with small modifications, also applies to residential demand response (such as scheduling EV charging or a smart air conditioner).</p>

<h3>Where should I start to learn this modeling in more depth?</h3>
<p>If you want to learn similar models for unit commitment, energy storage, and demand response with Python from the ground up, the <a href="/courses/advanced-power-system/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Advanced Power Systems</a> course was designed for exactly this purpose. For advice on implementing a model like this on your own plant's or distribution network's real data, the <a href="/en/services/" style="color:#2563EB; font-weight:bold;">services</a> page is also a good place to start.</p>
