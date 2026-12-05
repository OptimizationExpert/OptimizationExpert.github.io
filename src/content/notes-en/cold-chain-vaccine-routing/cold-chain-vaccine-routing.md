---
title: "Cold-Chain Routing: When Temperature Becomes an Optimization Constraint Too"
description: "A look at vehicle routing for vaccines and temperature-sensitive medicines, where the cumulative risk of a cold-chain break has to be modeled alongside time and capacity."
pubDate: 2026-12-05
author: "Alireza Soroudi"
minimalImage: "./cold-chain-vaccine-routing_mini.webp"
minimalImageAlt: "A refrigerated truck delivering a vaccine box to a clinic"
image: "./cold-chain-vaccine-routing.webp"
imageAlt: "Route map of a cold-chain truck between a central warehouse and several clinics, with vaccine boxes and a temperature gauge"
tags: ["Cold Chain", "Vaccine Distribution", "Vehicle Routing", "Health Optimization", "OR-Tools", "CP-SAT"]
---

Picture a refrigerated truck pulling out of a central vaccine warehouse. Over the course of the day it has to deliver vaccines and other temperature-sensitive medicines to dozens of rural and urban clinics. So far, this sounds like any other Vehicle Routing Problem. But there's a crucial difference: every time the truck's door opens, the shipment loses a little of its "thermal budget." Every time the truck gets stuck in traffic or a stop runs long, the same thing happens again.

A normal shipment just has to arrive complete and on time. A cold-chain shipment carries a hidden, steadily shrinking budget. Once that budget runs out, the shipment is no longer usable — even if it arrives on schedule. That means cold-chain routing isn't just a problem of time and capacity; it's a problem of **accumulated risk**.

## Why Ordinary Routing Isn't Enough for the Cold Chain

In a classic routing problem, the objective is usually to minimize total distance or travel time, with vehicle capacity and delivery time windows as the main constraints. Vaccines, insulin, and some biologic drugs change that picture. Every delivery stop means opening the refrigerated compartment and letting warm air in. Every delay on the road means more time the shipment spends exposed to temperature swings. If these cumulative effects cross a defined threshold, the entire shipment has to be discarded — even if it looks perfectly fine. Health organizations typically set that threshold from vaccine stability data.

That's why cold-chain routing carries one more cumulative state variable: **thermal exposure**, or cold-chain failure risk. The route has to track this quantity alongside distance and time, and keep it under a fixed ceiling.

## Mathematical Formulation

Familiarity with the basics of <a href="/courses/health-opt/" hreflang="fa" style="color:#2563EB; font-weight:bold;">health systems optimization</a> is good preparation for modeling this kind of cold-chain routing. The model builds on a standard vehicle routing problem with time windows, with one extra state variable layered on top for cumulative cold-chain risk. Let the node set include the central warehouse (node 0) and the set of delivery clinics $N$. Let $x_{ij}$ be a binary variable equal to 1 if the truck travels directly from node $i$ to node $j$. Let $t_i$ denote the arrival time at node $i$, and $c_i$ the accumulated cold-chain risk at the moment of arrival at node $i$.

$$
\min \sum_{i,j} d_{ij} x_{ij}
$$

The constraint that sets this problem apart from an ordinary VRP is the recursive risk-accumulation relation:

$$
c_j \ge c_i + \theta_i + \lambda \cdot (t_j - t_i) - M(1 - x_{ij}) \qquad \forall i,j
$$

Here $\theta_i$ is the fixed risk incurred each time the compartment door opens at node $i$. $\lambda$ is the rate at which risk accumulates per unit of travel time, and $M$ is a large constant that disables the constraint on unused arcs. The allowed risk ceiling is then enforced as:

$$
c_i \le C_{\max} \qquad \forall i \in N
$$

This structure is exactly what turns the problem into a VRP with a **cumulative distance constraint** — similar to the state-of-charge constraint in electric-vehicle routing. The difference is that the resource being depleted here isn't energy, but the shipment's thermal window.

Alongside this constraint, all the standard routing constraints still have to be present in the model: truck capacity, clinic delivery time windows, and return to the warehouse at the end of the day.

## Why This Matters in the Real World

Global health organizations have warned for years that a significant share of vaccine doses in low-income countries are lost — not because of production shortfalls, but because of cold-chain failures during distribution. A company like DHL runs a dedicated "Life Sciences and Healthcare" division specifically for temperature-controlled transport of drugs and vaccines, and it faces exactly this kind of routing and thermal-risk-management challenge at global scale.

In large vaccination campaigns — from COVID-19 vaccination to routine childhood immunization programs in remote areas — routing matters enormously. The decision of which truck takes which route, and in what delivery sequence, has a direct effect on vaccine wastage rates, which in turn affects cost and vaccination coverage. Unlike many optimization problems that simply reduce cost, this one is different: a bad routing decision can directly mean the loss of life-saving doses.

![Minimal view of a refrigerated truck, a vaccine box, a thermometer, and the distribution route between stations](./cold-chain-vaccine-routing-mid.webp)

## Research Potential in This Area

Cold-chain routing hasn't matured in the academic literature to the extent that classic VRP, or even electric-vehicle routing, has. That makes it a promising area for theses and papers. One interesting research direction is stochastic modeling of thermal risk: instead of assuming a fixed rate of risk accumulation $\lambda$, it can be tied to ambient temperature, traffic conditions, and the health of the refrigeration unit. That rate can be modeled as a random variable, and the problem solved through stochastic or robust optimization.

Another direction combines this problem with network-level decisions — namely, where to site intermediate cold-chain storage points (such as regional refrigeration hubs), with the goal of shortening each delivery route and reducing cumulative risk. That is itself a two-level location-routing problem. One can also study the effect of carrying several drug types with different temperature thresholds in a single truck simultaneously, which turns the problem into a multi-commodity routing problem with several independent cumulative constraints.

## Implementation in Python

The good news is that solving this doesn't require expensive commercial software. Because this problem is fundamentally a routing problem with logical and combinatorial constraints, Google's [OR-Tools](https://developers.google.com/optimization) is an excellent fit — particularly its CP-SAT module, built for constraint programming. The variable $c_i$ can be defined as an integer variable, and the recursive risk-accumulation constraint added directly as a linear constraint over the routing variables.

These same open-source solvers, like CP-SAT, handle this kind of conditional, cumulative constraint comfortably — exactly the way state-of-charge is managed in electric-vehicle routing. For the network portion of the problem (for example, computing shortest paths between clinics over a real road network), [NetworkX](https://networkx.org/) is a good fit too. Input data such as clinic locations, time windows, and each route's thermal-risk parameters can be read from an Excel or CSV file with columns for origin, destination, distance, and risk rate, and fed directly into the model.

The advantage of this approach is that a health logistics team with a limited budget can use it too — building a complete model for daily cold-chain truck planning without needing to buy commercial solvers like [Gurobi](https://www.gurobi.com/) or [CPLEX](https://www.ibm.com/products/ilog-cplex-optimization-studio).

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>Why can't cold-chain routing be solved with an ordinary VRP with time windows?</h3>
<p>Because an ordinary VRP assumes the cargo stays intact until the moment of delivery, and only arrival time matters. In cold-chain distribution, the travel time itself and the number of stops progressively damage the shipment. So the model needs an extra state variable for thermal risk, similar to the battery-level constraint in electric-vehicle routing.</p>

<h3>Does this model apply to anything besides vaccines?</h3>
<p>Yes — the same structure applies to distributing perishable food, plasma, and blood products, and to some temperature-sensitive chemicals. The only thing that changes is the risk-rate parameters and the allowed threshold. For a deeper look at this class of health-optimization problems, the <a href="/courses/health-opt/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Health Systems Optimization with Python</a> course covers them through a project-based approach.</p>

<h3>If we want to implement this model for a real distribution network at a health organization, where should we start?</h3>
<p>The best starting point is gathering real route data and the relevant drug stability parameters, then building a small pilot model. If you need a custom implementation for your own network, you can use <a href="/en/services/" style="color:#2563EB; font-weight:bold;">services</a> to design and build a model tailored to your organization's actual constraints.</p>
