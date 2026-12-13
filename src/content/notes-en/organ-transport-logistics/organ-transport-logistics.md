---
title: "Organ Transplant Logistics: Routing in a Race Against Time"
description: "Optimizing the route and vehicle choice for transporting a transplant organ before its viability window closes — modeling a routing problem that races against the clock."
pubDate: 2026-12-05
author: "Alireza Soroudi"
minimalImage: "./organ-transport-logistics_mini.webp"
minimalImageAlt: "A minimal icon of a transplant organ shipment beside a countdown clock"
image: "./organ-transport-logistics.webp"
imageAlt: "A multimodal route for transporting a transplant organ from the donor hospital to the recipient hospital, using an ambulance and a helicopter"
tags: ["Health Optimization", "Medical Logistics", "Multimodal Routing", "Integer Linear Programming", "OR-Tools"]
---

The moment an organ is ready for transplant, an invisible clock starts counting down. A human heart stays viable outside the body for only about four to six hours. A liver extends that window to around twelve hours. A kidney can last even longer — twenty-four to thirty-six hours. Within that window, the organ has to travel from the donor hospital to the recipient's operating room. That makes it a logistics problem with about as much urgency as a logistics problem can carry.

This isn't like a routine ambulance dispatch. In ambulance dispatch, a single vehicle and a simple route are usually enough. Organ transport, however, often chains several modes of transport together. An ambulance might carry the organ to the airport. A chartered or commercial flight then carries it to another city. Finally, a second ambulance delivers it to the recipient hospital. Every handoff between vehicles is itself a source of delay and risk.

### Why Ordinary Routing Isn't Enough

In ordinary routing, the objective is usually to minimize distance or travel cost. Here, the primary objective is guaranteeing arrival under a hard time ceiling. Physicians set that ceiling based on the organ type. Even a small delay can mean the complete loss of the organ. That makes the problem resemble routing with a hard time window — except here, the window starts counting down from the moment the organ is procured, rather than from some predetermined planning horizon.

On top of that, ground travel time depends on traffic and time of day — exactly the challenge examined in the note on the [time-dependent vehicle routing problem](/en/notes/time-dependent-vrp/). When an organ is transported at night, traffic is usually light. During urban rush hour, the same route can take twice as long. The decision model has to account for this variability from the start.

### Mathematical Formulation of a Simple Model

The problem can be modeled as a time-expanded multimodal network. Each node in this network is a location at a specific moment in time. Each edge represents a move by a specific vehicle — ground travel, a flight, or a transfer between two vehicles. The goal is to find the shortest time-path from origin to destination.

$$
\min \sum_{(i,j) \in A} t_{ij} x_{ij}

$$

$$

\text{s.t.} \quad \sum_{j} x_{ij} - \sum_{j} x_{ji} = b_i \quad \forall i \in V

$$

$$

\sum_{(i,j) \in A} t_{ij} x_{ij} \leq T_{\max}

$$

$$

x_{ij} \in \{0,1\}

$$

Here, $t_{ij}$ is the travel time along edge $(i,j)$ of the network, and $x_{ij}$ is the binary variable selecting that edge for the final route. $b_i$ sets the flow balance at each node — origin, destination, or an intermediate node. The third constraint caps the total route time at the organ's viability ceiling $T_{\max}$. If no feasible route satisfies this ceiling, the model returns infeasible — in practice, meaning a more expensive option, such as a dedicated charter flight, has to be considered instead.

In the real world, commercial or chartered flights have fixed departure times. The ambulance has to arrive at the airport precisely before that time. These scheduling and coordination constraints push the model beyond a simple shortest-path problem. Here, constraint programming with the CP-SAT module in [OR-Tools](https://developers.google.com/optimization) is a better-suited tool.

### Why This Matters in the Real World

This problem isn't just an academic exercise. A company like FedEx Custom Critical in the US specializes in time-critical transport, part of which involves moving transplant organs and tissue between hospitals. Companies like this have to coordinate a network of ground and air vehicles simultaneously. At the same time, they have to synchronize with airport flight schedules and hospital surgical schedules. Every minute of delay carries a human cost that no financial cost can compare to.

In the US, the national organ-matching organization handles matching donors to recipients, but the physical logistics responsibility usually falls to hospitals and specialized transport companies. In countries with vast geography or weaker road infrastructure, geographic distance alone can be the primary challenge. Optimizing these routes directly affects transplant success rates.

![A simplified route for transporting a transplant organ, with a mode change partway through and a countdown clock](./organ-transport-logistics-mid.webp)

### Research and Academic Opportunities

This area combines several subfields of operations research. One direction is the multimodal shortest-path problem with a hard time window. Another is scheduling coordination across different transport modes. A third, particularly interesting direction is modeling uncertainty in ground travel time and flight delays.

In that case, instead of a deterministic time, multiple scenarios or a probability distribution can be used. This approach can also be combined with the fundamentals of the <a href="/courses/uncertainty-modeling/" hreflang="fa" style="color:#2563EB; font-weight:bold;">uncertainty modeling</a> course. The problem of optimally siting emergency helicopter bases to minimize average transport time is also still open. Many of the ideas discussed in the note on [ambulance station location with Python](/en/notes/ambulance-location-mclp/) apply here too, with some adaptation.

### Implementation in Python

The good news is that the core of these models doesn't need expensive software. The multimodal route network can be built with the [NetworkX](https://networkx.org/) library. Each network node is a location-time pair. Each edge is a move with a specific vehicle and a defined time. The shortest feasible path can then be computed with the library's standard algorithms.

When more logical constraints come in — such as precise coordination with flight departure times — the problem gets more complex. That's where Google's [OR-Tools](https://developers.google.com/optimization) and its CP-SAT module become a more powerful option. This module is built for constraint programming and can model complex scheduling and sequencing constraints well.

Input data for the problem can be read from an Excel or CSV file. This file can include a list of hospitals, nearby airports, and the approximate time for each leg of the route. It can also include available flight schedules for that route. For the linear-programming portions of the problem, open-source solvers like [CBC](https://github.com/coin-or/Cbc) or [HiGHS](https://highs.dev/) perform well. That means even a small team at a regional hospital can implement such a tool for fast decision-making.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>Why can't this problem be solved with an ordinary routing app like online maps?</h3>
<p>Online maps only consider a single vehicle and a single transport mode. Organ transport simultaneously manages multiple vehicles, precise time coordination, and a hard biological time ceiling. That level of complexity calls for a dedicated optimization model.</p>

<h3>Do these models only apply to countries with advanced health systems?</h3>
<p>No. Any country with a transplant program faces the same routing and timing challenge. Even with more limited resources, simply optimizing routes can improve transplant success rates. Want to learn the basics of this modeling with OR-Tools and CP-SAT? The <a href="/courses/health-opt/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Health Systems Optimization with Python</a> course is designed exactly for this purpose.</p>

<h3>If our hospital or organization wants to implement such a system, where should we start?</h3>
<p>Every hospital and every geographic region has its own transport network and its own specific constraints. Generic models need to be tailored to your real data. For a custom implementation suited to your organization's actual circumstances, you can use <a href="/en/services/" style="color:#2563EB; font-weight:bold;">services</a>.</p>
