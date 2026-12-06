---
title: "Green Mode Selection: Road, Rail or Sea?"
description: "An optimization model for green modal choice that cuts cost and carbon emissions together in a multimodal supply chain, built with open-source Python."
pubDate: 2026-12-06
author: "dr-soroudi"
minimalImage: "./green-intermodal-mode-selection_mini.webp"
minimalImageAlt: "Minimal icon of choosing between road, rail and sea transport with a carbon badge"
image: "./green-intermodal-mode-selection.webp"
imageAlt: "A shipment leaving an origin warehouse with truck, freight train and ship options toward its destination, each with cost and carbon emissions"
tags: ["Supply Chain", "Green Supply Chain", "Intermodal Transport", "Carbon Reduction", "PuLP"]
---

A home appliance manufacturer in Europe sends thousands of shipments to customers every month. Until a few years ago, the only question was whether to send a truck. Today there are more options on the table: freight rail, container ships and combinations of both with trucks. Each offers a different route, with its own cost, delivery time and carbon footprint.

This is the **green modal choice problem**. The real question is not which mode is best on its own. It is: for each shipment, with a given origin, destination, volume and delivery deadline, which route is optimal? The problem sits exactly where transport network optimization meets environmental targets.

## Mathematical Formulation

Let $K$ be the set of shipments. Each shipment $k$ has volume $q_k$ and must be delivered by deadline $\tau_k$. Each shipment has several candidate routes, and each route can combine road, rail and sea, for example truck to port, then ship, then truck again to the final destination. The set of candidate routes for shipment $k$ is $P_k$.

Each route $p \in P_k$ has three numbers attached: cost $c_p$, delivery time $t_p$ and carbon emissions $e_p$. The binary decision variable $x_p$ indicates whether route $p$ is chosen for its shipment. The model minimizes the weighted sum of cost and emissions:

$$
\min \sum_{k \in K} \sum_{p \in P_k} \left( c_p + \theta \, e_p \right) x_p
$$

Here $\theta$ sets the relative importance of carbon versus cost. Each shipment must travel on exactly one route:

$$
\sum_{p \in P_k} x_p = 1 \qquad \forall k \in K
$$

The delivery deadline must also be respected:

$$
t_p \le \tau_k \qquad \forall k \in K,\ p \in P_k : x_p = 1
$$

Another important constraint is the limited capacity of each rail or sea link; every train or ship has a fixed weekly capacity. If $a$ is a rail or sea link with capacity $Cap_a$:

$$
\sum_{k \in K} \sum_{p \in P_k : a \in p} q_k \, x_p \le Cap_a \qquad \forall a
$$

This constraint stops the model from putting every shipment on the cheapest rail link. In practice, once rail capacity is full, part of the freight has to move by road or sea.

## Why This Matters

This is not just an academic exercise. Maersk, one of the world's largest container shipping companies, has invested for years in combining sea and rail transport, to reduce reliance on road for long-distance routes. Per tonne-kilometer, trucks usually emit more carbon than trains or ships.

EU regulations on transport emissions have added pressure in this direction, and many large retailers now ask suppliers for supply chain carbon reports. For these companies, mode choice is no longer a simple decision; cost, delivery time and carbon have to be considered together. That is exactly where a multi-objective optimization model helps, and the [epsilon-constraint method](/en/notes/epsilon-constraint-bi-objective/) is a good tool for mapping the cost–carbon trade-off.

## Research Potential

Green mode selection is an active and growing area of operations research. One direction compares deterministic and stochastic approaches to travel-time uncertainty: ship or train departures are usually more fixed than trucks, but not always predictable.

A second direction extends the model to multiple commodities and periods. A third combines mode choice with locating freight transfer hubs, a question very close to the classic [facility location problem](/en/notes/facility-location-problem/) with one extra decision layer: the mode between each pair of hubs. A fourth models the strategic pricing behavior of rail and shipping companies. Each of these directions has good potential for a thesis or paper.

![Multimodal transport network with road, rail and sea options between origin and destination](./green-intermodal-mode-selection-mid.webp)

## Implementing It in Python

The model can be solved entirely with open-source Python tools. Since it is an integer program with binary variables, [PuLP](https://coin-or.github.io/pulp/) or [Pyomo](http://www.pyomo.org/) are good choices, and free solvers such as [CBC](https://github.com/coin-or/Cbc) or [HiGHS](https://highs.dev/) handle a few hundred shipments and candidate routes well. For problems with a stronger network structure, [NetworkX](https://networkx.org/) can help generate each shipment's candidate routes.

Input data usually includes the list of shipments, each one's volume and deadline, and the candidate routes with their cost, time and emissions, read from a simple Excel or CSV file. The code below solves a simplified version with three shipments and a few candidate routes in PuLP:

```python
import pulp

shipments = ["S1", "S2", "S3"]
routes = {
    "S1": [("road", 1200, 2.0, 0.9), ("rail", 850, 3.5, 0.3), ("sea", 600, 6.0, 0.15)],
    "S2": [("road", 900, 1.5, 0.7), ("rail", 650, 3.0, 0.25)],
    "S3": [("road", 1500, 2.5, 1.1), ("sea", 800, 7.0, 0.2)],
}
deadline = {"S1": 5.0, "S2": 4.0, "S3": 8.0}
theta = 200  # Relative weight of carbon versus cost

model = pulp.LpProblem("green_modal_choice", pulp.LpMinimize)
x = {(k, i): pulp.LpVariable(f"x_{k}_{i}", cat="Binary")
     for k in shipments for i in range(len(routes[k]))}

cost_terms = []
for k in shipments:
    valid = [i for i, (mode, cost, time, emis) in enumerate(routes[k]) if time <= deadline[k]]
    model += pulp.lpSum(x[(k, i)] for i in valid) == 1
    for i in valid:
        mode, cost, time, emis = routes[k][i]
        cost_terms.append((cost + theta * emis) * x[(k, i)])

model += pulp.lpSum(cost_terms)
model.solve(pulp.PULP_CBC_CMD(msg=False))

for k in shipments:
    for i, (mode, cost, time, emis) in enumerate(routes[k]):
        if x[(k, i)].value() == 1:
            print(f"Shipment {k}: mode {mode}, cost {cost}, emissions {emis}")
```

If the solver cannot find a solution for a shipment, it usually means no candidate route meets the delivery deadline. In that case, either the deadline needs to be renegotiated with the customer or faster, more expensive routes should be added to the candidate list.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>Is this model only for large transport companies?</h3>
<p>No. Any company that regularly ships between several origins and destinations can use it. Even with a few simple candidate routes, decisions become more transparent.</p>

<h3>Where can I learn transport and supply chain models like this through projects?</h3>
<p>The <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Vehicle Routing with Python</a> course (in Persian) covers modeling and solving transport network and supply chain problems with open-source Python tools.</p>

<h3>What does it take to apply this model to our company's real network?</h3>
<p>The number of candidate routes, the capacity of each link and the emission factor of each have to be set from your real data. We can review your project details through <a href="/en/services/" style="color:#2563EB; font-weight:bold;">expert consulting</a>.</p>
