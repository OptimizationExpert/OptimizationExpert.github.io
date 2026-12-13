---
title: "Empty Container Repositioning in Shipping Networks"
description: "Why container lines must also move empty boxes, and how network flow optimization cuts this hidden cost of maritime supply chains, with OR-Tools in Python."
pubDate: 2026-12-06
author: "dr-soroudi"
minimalImage: "./empty-container-repositioning_mini.webp"
minimalImageAlt: "Minimal view of two ports and a container ship with empty and full containers"
image: "./empty-container-repositioning.webp"
imageAlt: "Container ship repositioning empty containers between two ports with an unbalanced trade flow"
tags: ["Supply Chain", "Maritime Transport", "Containers", "Network Flow", "OR-Tools"]
---

Every time a container ship sails from Shanghai to Los Angeles, it is usually full. The return voyage is a different story: a large share of the containers going back to Asia are empty. Industry estimates suggest that close to one third of the world's container moves carry no cargo at all. That means fuel, ship space and port labor are spent moving something that earns no revenue.

This is no accident. China and many Asian countries are net exporters, while the United States and Europe are mostly importers. Full containers therefore travel mainly in one direction, and on the way back empty containers have to return to their starting point somehow. Otherwise exporters would have no empty boxes for their next shipment.

In supply chain optimization this challenge is known as **empty container repositioning**. The key question is how many empty containers to send, when, and from which port to which other port, minimizing the total cost of transport, leasing and storage without any port running short. If you know the [berth allocation problem](/en/notes/berth-allocation-problem/), you know how interdependent port decisions are; repositioning happens right alongside berth and crane planning.

Maersk, one of the world's largest container operators, has openly acknowledged the problem: on some routes, repositioning costs are so high that they are hard to justify economically. Carriers such as MSC and COSCO wrestle with the same puzzle every day. A poor decision here means millions of dollars of extra cost a year, just to move empty steel boxes.

## Why This Matters

The importance of the problem goes beyond transport cost. During the COVID-19 crisis it became very visible: US import demand suddenly surged and empty containers got stuck at Asian ports. The lack of empty containers for loading disrupted exports from many small factories, and the rental rate of a standard container rose several times on some routes. That cost flowed straight into consumer prices.

Optimizing repositioning directly affects the landed cost of imported goods. Every dollar saved on this hidden cost helps lower freight rates for everyone and improves the competitiveness of exporters in developing countries. That is why major ports such as Rotterdam and Singapore have invested in smart empty-container management systems. Fewer empty moves also means lower ship fuel consumption and a smaller environmental footprint for the commercial fleet.

Anyone familiar with routing and network models will recognize the structure: in practice, it is a multi-period linear program over time and space.

![Empty container flow network between ports across time periods](./empty-container-repositioning-mid.webp)

## Mathematical Formulation

Each port is a node of the network and each sea route between two ports a directed arc. The network is also expanded over time, since each period's decisions affect the next period's inventory. In optimization this is called a **time-space network**.

The variable $x_{ij}^t$ is the number of empty containers sent from port $i$ to port $j$ in period $t$. The variable $I_i^t$ is port $i$'s empty-container inventory at the end of period $t$. The parameter $d_i^t$ is the port's shortage or surplus in that period; a negative $d_i^t$ means port $i$ needs more containers in period $t$.

The objective minimizes the total cost of moving empty containers plus inventory holding cost:

$$
\min \sum_{t \in T} \sum_{(i,j) \in A} c_{ij}\, x_{ij}^{t} \;+\; \sum_{t \in T} \sum_{i \in P} h_i\, I_i^{t}

$$

The main constraint is the inventory balance of each port in each period: ending inventory equals previous inventory plus arrivals, minus departures, plus net demand:

$$

I_i^{t} = I_i^{t-1} + \sum_{j} x_{ji}^{t-\tau_{ji}} - \sum_{j} x_{ij}^{t} + d_i^{t} \qquad \forall i \in P,\ t \in T

$$

And all variables must be non-negative:

$$

x_{ij}^{t} \ge 0, \qquad I_i^{t} \ge 0

$$

This is a classic **minimum-cost flow** problem on a time-expanded network. The same simple structure underlies most commercial container management systems in practice.

## Implementing It in Python

No expensive commercial software is needed to solve this model; open-source Python tools handle network flow and linear programming well. Google's [OR-Tools](https://developers.google.com/optimization), with its linear solver wrapper, is a fast, free option. [NetworkX](https://networkx.org/) also has ready-made min-cost flow algorithms that are very handy for smaller instances.

For larger problems, the model can be written in [PuLP](https://coin-or.github.io/pulp/) and solved with open-source solvers such as [CBC](https://github.com/coin-or/Cbc) or [HiGHS](https://highs.dev/). Input data usually includes each port's export and import volumes per period, the transport cost between every pair of ports and ship capacities, read from an Excel or CSV file with columns for origin port, destination port, cost and travel time.

A simple skeleton for modeling with OR-Tools starts like this:

```python
from ortools.linear_solver import pywraplp

solver = pywraplp.Solver.CreateSolver("CBC")

ports = ["shanghai", "los_angeles", "rotterdam"]
periods = range(4)

# Decision variable: empty containers sent from each port to another in each period
x = {}
for i in ports:
    for j in ports:
        if i == j:
            continue
        for t in periods:
            x[i, j, t] = solver.NumVar(0, solver.infinity(), f"x_{i}_{j}_{t}")

# Empty-container inventory at each port at the end of each period
inventory = {
    (p, t): solver.NumVar(0, solver.infinity(), f"I_{p}_{t}")
    for p in ports for t in periods
}

# The inventory balance for each port and period, and the cost-minimizing objective,
# are written the same way with loops over ports and periods.
```

This code only shows the skeleton, not a complete, ready-to-run implementation. In practice the inventory balance, real route costs and travel times between ports must be added.

## Research Potential

Empty container repositioning is one of the busiest research areas in maritime transport optimization. The base model above is deterministic and simplified, while the real world is full of uncertainty in each port's export and import demand. That opens plenty of room for stochastic programming and robust optimization.

Another attractive direction combines sea repositioning with inland moves between ports and inland depots. This connects directly to [green intermodal mode selection](/en/notes/green-intermodal-mode-selection/), since every empty move also has a carbon footprint. Another topic is direct matching between local importers and exporters, known as a **street turn**, which reduces the need to return containers to port. For very large networks, heuristics such as large neighborhood search can replace exact solvers. The area is a good fit for a master's thesis or a paper in transportation and logistics journals.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>Is this model only for large shipping lines?</h3>
<p>No. Smaller container operators and even rail or road logistics companies face simpler versions of the same problem, for example repositioning empty trailers or cages between warehouses.</p>

<h3>Where should we start learning these network models?</h3>
<p>The <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Vehicle Routing with Python</a> course (in Persian) teaches the foundations of flow and network modeling with practical examples and real code, and is a good starting point.</p>

<h3>Can this model be implemented on our own company's data?</h3>
<p>Yes. To adapt the model to your ports, costs and fleet, you can get help through <a href="/en/services/" style="color:#2563EB; font-weight:bold;">expert consulting</a>.</p>
