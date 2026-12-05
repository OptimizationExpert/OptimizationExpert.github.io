---
title: "Medical Oxygen Distribution in Crisis: Which Hospital First?"
description: "How inventory routing helps decide the daily distribution of medical oxygen between hospitals at the peak of a respiratory crisis, going beyond simple transport-cost minimization."
pubDate: 2026-12-05
author: "Alireza Soroudi"
minimalImage: "./medical-oxygen-crisis-distribution_mini.webp"
minimalImageAlt: "Simple icon of an oxygen tanker and a reserve-level indicator"
image: "./medical-oxygen-crisis-distribution.webp"
imageAlt: "An oxygen production plant, a tanker in transit, and several hospitals with reserve-level indicators"
tags: ["Optimization in Healthcare", "Inventory Routing", "Supply Chain", "Crisis Management", "Medical Oxygen", "OR-Tools"]
---

Picture a hospital at the peak of a severe respiratory wave. The central oxygen tank empties a little more every hour. The hospital manager needs to know exactly when the next tanker has to arrive. If it arrives too late, patients on ventilators are put in serious danger. If it arrives too early and with more than is needed, the city's limited tanker capacity is wasted.

Now picture that same decision repeated for dozens of hospitals across a city, on a single day. Each hospital has a different consumption rate, tank capacity, and distance from the oxygen plant. A limited fleet of tankers has to decide which hospital to visit first. This is exactly the problem known in operations research as Inventory Routing. But with one critical difference: here, running out of stock isn't just a cost — it's a direct risk to patients' lives.

## Why This Differs from Ordinary Inventory Routing

In the classic inventory routing problem, the usual goal is to minimize transport and holding costs. The underlying assumption is that if stock doesn't arrive on time, an order is simply delayed. That assumption doesn't hold for hospital oxygen distribution. An oxygen shortage means a direct risk to patients on mechanical ventilation. This shares something with managing perishable inventory in a blood bank, but with one important difference. In the note [managing blood-bank inventory](/en/notes/blood-bank-inventory-management/), a fixed calendar determines the product's lifespan. But the "useful life" of a hospital's oxygen supply is set by how fast patients consume it, not a fixed date — and that rate can multiply within a few hours at the peak of a crisis.

So the decision model has to do two things at once. First, it has to estimate how many more hours before each hospital's reserve runs out. Second, it has to decide how to prioritize the limited tanker fleet across hospitals. This is exactly what turns a simple transportation problem into a "risk-driven" one.

## Mathematical Formulation

Let the set of hospitals under coverage be $h \in H$ and the days of the planning horizon be $t=1,\dots,T$. Each hospital $h$ starts the period with inventory $I_{h,0}$ and consumes oxygen at a daily rate of $d_{h,t}$. Its tank capacity is $C_h$ and each tanker's capacity is $Q$. The binary variable $x_{h,t}$ indicates whether a tanker visits hospital $h$ on day $t$. The variable $q_{h,t}\ge 0$ is the amount of oxygen delivered on that visit.

Each hospital's end-of-day inventory follows the relation below, where $s_{h,t}\ge 0$ captures any shortage that occurs:

$$
I_{h,t} = I_{h,t-1} + q_{h,t} - d_{h,t} + s_{h,t}, \qquad I_{h,t} \ge 0
$$

When a delivery isn't sufficient, the only way to satisfy this relation is to increase $s_{h,t}$. That same variable is multiplied by a heavy penalty in the objective function, so the solver avoids it as much as possible:

$$
\min \; \sum_{t=1}^{T}\sum_{h\in H} c_h\, x_{h,t} \;+\; \sum_{t=1}^{T}\sum_{h\in H} w_h\, s_{h,t}
$$

Here, $c_h$ is the cost of dispatching a tanker to hospital $h$. The weight $w_h$ can be set based on how many patients at that hospital are on ventilators — exactly the same equity logic seen in fair disaster-relief allocation. The fleet's daily capacity and the link between delivery and visit are both guaranteed by two constraints:

$$
\sum_{h\in H} q_{h,t} \le Q, \qquad q_{h,t} \le C_h \, x_{h,t} \quad \forall h,t
$$

When a single tanker serves several hospitals back-to-back on one trip, the simple cost $c_h$ is no longer enough. At that point the problem becomes a full inventory-routing problem with visit sequencing, not just a simple assignment.

## Why This Matters in the Real World

A medical oxygen shortage crisis is not a hypothetical scenario. During severe waves of respiratory illness, hospital oxygen demand can multiply within a few weeks. Many health systems around the world have faced simultaneous constraints in production capacity, transport capacity, and cylinder-filling capacity. In such conditions, smart tanker routing can be the difference between a well-stocked hospital and one on the verge of crisis.

A company like Air Liquide, one of the largest medical gas suppliers in the world, faces exactly this kind of logistical challenge. Such companies must coordinate oxygen production plants, tanker fleets, and hundreds of hospital customers simultaneously. A poor routing decision can mean a tanker arriving late at a hospital on the verge of running out. For this reason, mathematical optimization tools in this industry have gone from a "competitive advantage" to an "operational necessity."

![A simplified diagram of an oxygen plant, a tanker in transit, and three hospitals with reserve-level indicators](./medical-oxygen-crisis-distribution-mid.webp)

## Research and Academic Opportunities

This area has significant, still largely unexplored research potential. One research direction combines classic inventory routing with uncertainty in consumption rates during crisis conditions, since oxygen consumption depends heavily on the severity of a disease wave rather than a simple historical average. Another direction is multi-objective modeling that simultaneously considers transport cost, shortage risk, and equity across hospitals.

Another compelling research direction is integrating this model with upstream production decisions — simultaneously deciding how much each plant should produce and which hospital to visit when. These two-level models are still relatively underexplored in the healthcare supply chain literature, making them a good opportunity for a thesis or paper.

## Implementation in Python

The good news is that this model doesn't require expensive commercial software. The core version of the model is a mixed-integer program with binary and continuous variables. It can be written using Google's [OR-Tools](https://developers.google.com/optimization), through either its CP-SAT interface or its linear programming interface. For larger scales, open-source solvers such as [CBC](https://github.com/coin-or/Cbc) or [HiGHS](https://highs.dev/) via [PuLP](https://coin-or.github.io/pulp/) are also a good option.

When several hospitals are served by a tanker on a single trip, the problem becomes a full inventory-routing problem. In that case, combining [OR-Tools](https://developers.google.com/optimization) Routing with [NetworkX](https://networkx.org/) to compute the optimal visit sequence is also useful. The <a href="/courses/health-opt/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Health Systems Optimization and Decision-Making with Python</a> course covers exactly this kind of critical-resource allocation problem — from beds and nurses to medication and logistics, all taught project-by-project with OR-Tools and CP-SAT.

Input data for this model can be read from an Excel or CSV file, with columns for hospital name, daily consumption rate, tank capacity, and distance from the plant. Before running it on real operations, it's worth testing the model against several weeks of historical data. This shows how much the proposed policy reduces the actual shortage rate compared to the current approach.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>Does this model only apply to major crises like a pandemic?</h3>
<p>No. A smaller version of the same model is also useful for coordinating day-to-day oxygen distribution between several hospitals in a city. Even under normal conditions, consumption rates and hospital distances vary, and smart routing reduces cost.</p>

<h3>Where can I learn this kind of healthcare optimization problem in a practical, project-driven way?</h3>
<p>The <a href="/courses/health-opt/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Health Systems Optimization and Decision-Making with Python</a> course covers exactly this kind of critical-resource allocation problem. From beds and nurses to medication and logistics, it's all taught project-by-project with OR-Tools and CP-SAT.</p>

<h3>What if we want to implement this model for our own real hospital network?</h3>
<p>Every hospital network has its own consumption rate, tanker capacity, and crisis pattern. This is best done as a custom build using your real data. You can reach out through the <a href="/en/services/" style="color:#2563EB; font-weight:bold;">services</a> page to discuss your project's details.</p>
