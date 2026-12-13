---
title: "Green Fleet Replacement: When to Switch to Electric"
description: "How integer programming helps transport companies decide which diesel truck to replace with an electric one, and when, under budget and emission caps."
pubDate: 2026-12-06
author: "dr-soroudi"
minimalImage: "./green-fleet-replacement-planning_mini.webp"
minimalImageAlt: "A diesel truck fleet turning into electric trucks with a green arrow"
image: "./green-fleet-replacement-planning.webp"
imageAlt: "Fleet renewal timeline with a diesel truck heading for retirement, a falling emission cap and a new electric truck charging"
tags: ["Green Supply Chain", "Fleet Management", "Integer Programming", "Electric Vehicles", "OR-Tools"]
---

A transport company has one hundred diesel trucks in its fleet. Every year they get a little older and a little more expensive to maintain. At the same time, many cities and governments lower the fleet emission cap every year. Each year the fleet manager has to decide which truck to retire and whether to replace it with a new diesel or an electric one. It sounds simple, but with a hundred trucks and five years of budget involved, it quickly gets complicated.

No simple rule solves this. Replace a truck too early and capital cost goes up; replace it too late and maintenance costs and emission penalties go up. On top of that, each year's budget is limited, so not every truck can be replaced at once, and the emission cap applies to the whole fleet, not to a single truck. So the decision for each truck is tied to the decisions for all the others, which is what turns a simple calculation into a combinatorial optimization problem.

## Why This Matters

This is not just an academic exercise. Many European cities have created **low emission zones** that old diesel trucks are not allowed to enter. DHL has converted a large part of its urban delivery fleet to electric vehicles, a transition that needs a multi-year plan rather than an overnight decision. Every year the plan is delayed, penalty costs grow and so does the risk of access bans.

Financially the decision is critical too. An electric truck still costs more to buy than a comparable diesel, but its energy and maintenance costs are usually lower. If the replacement timing is wrong, the company either spends capital earlier than needed or pays heavy emission penalties. An optimal plan weighs both costs against the limited annual budget at the same time.

![Diesel and electric fleet mix over the planning horizon alongside a falling emission cap](./green-fleet-replacement-planning-mid.webp)

## Mathematical Formulation

Consider a fleet of vehicles $i \in I$ over a planning horizon of years $t \in T$. The binary variable $x_{i,t}$ equals one if vehicle $i$ is still an active diesel in year $t$. The binary variable $r_{i,t}$ equals one if vehicle $i$ is replaced by an electric truck exactly in year $t$. A diesel vehicle's maintenance cost increases with age; we write it as $m_i(a)$, where $a$ is the vehicle's age.

The objective minimizes the maintenance cost of the remaining diesel trucks plus the cost of buying new ones.

$$
\min \sum_{i \in I}\sum_{t \in T} \Big( m_i(a_{i,t})\, x_{i,t} + C^{EV}\, r_{i,t} \Big)

$$

The budget constraint keeps each year's purchases within that year's budget.

$$

\sum_{i \in I} r_{i,t}\, C^{EV} \;\leq\; B_t \qquad \forall t \in T

$$

The emission constraint keeps total fleet emissions below each year's cap.

$$

\sum_{i \in I} \Big(x_{i,t}\, e^{diesel} + (1-x_{i,t})\, e^{EV}\Big) \;\leq\; E_t \qquad \forall t \in T

$$

The last constraint links each truck's status across consecutive years: once a truck has been replaced, it can never go back to diesel.

$$

x_{i,t} = x_{i,t-1} - r_{i,t} \qquad \forall i \in I,\ \forall t \in T

$$

The model combines the classic **equipment replacement** problem with shared caps across the whole fleet. Replacement for a single truck is easily solved with dynamic programming. But when the budget and emission constraints are shared by all trucks, the decisions are no longer independent: the decision for truck ten affects the options for truck eleven. That is why the whole fleet has to be solved together as one integer program.

## Research Potential

The area has considerable research potential and has not been explored as much as classic routing. One open direction models uncertainty in future fuel and electricity prices. A second considers the resale value of diesel trucks, which changes with age. A third combines the decision with locating charging stations for the fleet. A fourth compares regulatory policies such as purchase subsidies or carbon penalties. The topic sits at the intersection of economics, energy and integer optimization, which gives it good potential for papers and theses in green supply chain journals. The daily routing side of a mixed fleet is covered in the note on the [green fleet size and mix VRP](/en/notes/green-fleet-size-mix-vrp/).

## Implementing It in Python

The model can be solved entirely with free, open-source Python tools; no commercial software or solver is needed. Because all decision variables are binary, the CP-SAT module of [OR-Tools](https://developers.google.com/optimization) is a very good fit. Each vehicle gets one binary replacement variable per year, and the budget and emission constraints are simple linear constraints on sums of those variables. For a fleet of a few hundred trucks over a ten-year horizon, open-source solvers such as CP-SAT and [HiGHS](https://highs.dev/) usually reach the optimal answer within seconds.

This kind of integer modeling is very similar to the [facility location problem](/en/notes/facility-location-problem/): in both, a discrete capital decision is tied to a shared resource constraint.

Input data can be read from a simple Excel or CSV file with columns such as truck ID, current age, annual maintenance cost and emissions. The fleet planning team can update the data every year, re-run the model and get a new replacement plan for the whole horizon in seconds.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>Is this model only for freight trucks?</h3>
<p>No. Any fleet with aging vehicles and an emission or budget constraint has the same structure, including city buses, taxis and even mining equipment. Only the cost and emission parameters change.</p>

<h3>Where should I start learning to model problems like this in Python?</h3>
<p>The <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Vehicle Routing with Python</a> course (in Persian) teaches similar planning and resource allocation models with OR-Tools. It is project-based and a good foundation for more specialized models such as fleet renewal.</p>

<h3>What should I do to implement this model for my company's real fleet?</h3>
<p>Every fleet's data is different: the number of trucks, local emission policies and budgets all vary, so the model is best tuned to your conditions. You can use <a href="/en/services/" style="color:#2563EB; font-weight:bold;">expert consulting</a> for that.</p>
