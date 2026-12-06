---
title: "Berth Allocation Problem: Where and When Ships Moor"
description: "The Berth Allocation Problem and its mathematical model for reducing ship waiting times in ports, built with open-source Python tools such as OR-Tools."
pubDate: 2026-12-06
author: "dr-soroudi"
minimalImage: "./berth-allocation-problem-mini.webp"
minimalImageAlt: "Minimal view of several ships moored along a port quay"
image: "./berth-allocation-problem.webp"
imageAlt: "Port illustration with a quay, cranes and several ships moored or waiting to berth"
tags: ["Supply Chain", "Maritime Transport", "Port Logistics", "OR-Tools", "Constraint Programming", "MILP"]
---

Every time a large container ship approaches a port, the port manager faces a decision that looks simple but is costly: where along the quay should this ship moor, and from what time? Get it wrong and the ship waits hours or even days offshore, cranes stand idle or crowd together, and the queue of following ships is disrupted. In optimization this is the **Berth Allocation Problem** (BAP), one of the core problems of port operations planning around the world.

Think of it this way. The quay of a container port is a limited, continuous resource, a strip of space that must be shared among ships over time. Each ship occupies a length interval (its hull length) and must moor within a time window (between arriving in port waters and its cargo deadline). Each ship also has a handling time that depends on where it moors, because the distance to suitable cranes varies. The goal is a simultaneous schedule and placement that minimizes total ship waiting time, lateness against deadlines and crane operating costs.

## Mathematical Formulation

The continuous BAP can be written as a mixed-integer linear program (MILP). Suppose there are $n$ ships and the quay length is $L$. Ship $i$ has length $l_i$ and handling time $p_i$; $x_i$ is its mooring position along the quay and $t_i$ its service start time. To avoid space-time overlap between any two ships $i$ and $j$, at least one of four conditions must hold: ship $i$ finishes completely before $j$ starts, or starts after $j$ finishes, or lies entirely below $j$ along the quay, or entirely above it. This is controlled with binary variables $z^1_{ij}, z^2_{ij}, z^3_{ij}, z^4_{ij}$:

$$
t_i + p_i \le t_j + M(1 - z^1_{ij}), \quad
x_i + l_i \le x_j + M(1 - z^3_{ij})
$$

$$
z^1_{ij} + z^2_{ij} + z^3_{ij} + z^4_{ij} \ge 1 \quad \forall i \ne j
$$

$$
0 \le x_i \le L - l_i, \qquad t_i \ge a_i
$$

Here $a_i$ is ship $i$'s arrival time and $M$ a large enough constant to switch off a constraint when that particular ordering is not selected. The objective is usually a combination of waiting time and lateness penalty:

$$
\min \sum_{i=1}^{n} w_i \Big( (t_i - a_i) + \max(0, t_i + p_i - d_i) \Big)
$$

$d_i$ is ship $i$'s due time and $w_i$ its priority weight, higher for example for ships carrying perishables or lines with priority contracts. In more realistic versions, $p_i$ is itself a function of $x_i$: the closer a ship moors to faster cranes, the sooner it is unloaded. That dependency makes the problem nonlinear and harder, and it is usually handled by discretizing positions (the discrete BAP) or by linear approximation.

## Why This Matters

World trade depends heavily on shipping; estimates put more than 80 percent of international trade volume on ships. Every extra hour a container ship waits to berth brings direct fuel and charter costs, indirect costs from delays in customers' supply chains, and even contractual penalties. Maersk operates a large fleet of container ships on intercontinental routes and faces exactly this kind of decision every day at dozens of ports; every hour of berthing delay ripples through its entire transport schedule.

Major ports such as Rotterdam, Singapore and Shanghai handle dozens of ships a day, so even a few percent of improvement in berth allocation efficiency can save millions of dollars a year. Ultra-large container vessels are also growing, with hulls longer than 400 meters, which makes quay space far scarcer. Manual or experience-based decisions are no longer enough, and BAP is exactly where mathematical optimization creates tangible, measurable economic value.

![Simple layout of a port quay with moored and waiting ships, a crane and a berthing time axis](./berth-allocation-problem-mid.webp)

## Research Potential

Berth allocation is a very active research area at the intersection of operations research and maritime logistics, and many of its variants still offer open questions. One is the integrated **Berth Allocation and Quay Crane Assignment Problem**. Another considers uncertainty in ship arrival times due to weather or delays at sea. Dynamic models, where information about new ships is added gradually during the day, are also studied. Integrating BAP with landside transport planning inside the port (trucks and trains) matters for full coordination of the port logistics chain.

Comparing exact methods (MILP, constraint programming) with metaheuristics (genetic algorithms, simulated annealing) is another topic, especially for ports with hundreds of ships a day. Using machine learning to predict actual ship handling times is also a good research direction. These directions suit a thesis or paper well, and the area is not yet fully mature, particularly for smaller regional ports with less data and fewer analytical tools.

## Implementing It in Python

Solving BAP does not require expensive commercial port software. The discrete version, where the quay is divided into fixed sections, can be modeled well with [OR-Tools](https://developers.google.com/optimization), particularly its CP-SAT module. The reason is that the problem is very similar to job shop scheduling: each ship is a "job" that must be processed on a "machine" (a quay section) within a given time window.

Non-overlap constraints are expressed easily with CP-SAT interval variables; the note on [job shop scheduling with CP-SAT](/en/notes/job-shop-scheduling-cp-sat/) shows the same modeling pattern. For the continuous version, where the mooring position is a continuous variable, the MILP above can be written in [Pyomo](http://www.pyomo.org/) and solved with open-source solvers such as [CBC](https://github.com/coin-or/Cbc) or [HiGHS](https://highs.dev/). For smaller ports with up to a few dozen ships a day, these solvers return optimal or near-optimal answers within seconds to minutes.

The advantage of this approach is that a port logistics team can build its own model without buying a specialized software license, and add its port's real constraints, such as water depth along different parts of the quay or crane reach limits. If needed, the model can also be connected to the port's existing systems.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>Is berth allocation only relevant for large ports?</h3>
<p>No. Even medium and small ports with a few berths and a handful of ships a day benefit from optimizing scheduling and placement. At a smaller scale, even a simple MILP model can noticeably reduce average ship waiting time.</p>

<h3>Where should I start learning to model scheduling and routing problems like this?</h3>
<p>The <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Vehicle Routing with Python</a> course (in Persian) covers exactly these combined space-time problems with OR-Tools and CP-SAT, and is a good foundation for this area.</p>

<h3>What should I do to implement this model for my own port or fleet?</h3>
<p>Share your problem details and real data through <a href="/en/services/" style="color:#2563EB; font-weight:bold;">expert consulting</a>, and a model can be designed around your port's operating constraints.</p>
