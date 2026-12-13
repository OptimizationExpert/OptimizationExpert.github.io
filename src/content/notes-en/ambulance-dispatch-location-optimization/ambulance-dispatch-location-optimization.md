---
title: "Ambulance Dispatch: Which Station, to Which Incident, in the Least Time?"
description: "How optimization and probabilistic coverage models help decide ambulance station location and dispatch under uncertain demand."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./ambulance-dispatch-location-optimization-mini.webp"
minimalImageAlt: "City map with ambulance stations and each one's coverage area"
image: "./ambulance-dispatch-location-optimization.webp"
imageAlt: "An ambulance being dispatched from a station to an incident on a city map with coverage circles"
tags: ["Healthcare Optimization", "Facility Location", "Uncertainty", "Mixed-Integer Linear Programming", "OR-Tools"]
---

A few minutes' delay in an ambulance reaching a cardiac arrest can be the difference between life and death. That simple fact turns ambulance location and dispatch into one of the most sensitive applications of optimization in healthcare. Every pre-hospital emergency service faces a deceptively simple question: how many ambulance stations do we need?

Where should each one sit, and when a call comes in, which ambulance should be dispatched? The goal is to cover as much of the city's population as possible within the shortest time. Despite its simple appearance, the answer is a serious combinatorial optimization problem. Beyond the city's geometry, the model must also account for uncertain demand, and it must account for the fact that ambulances are occasionally unavailable — they may already be out on another call.

## Why Simple Location Isn't Enough

The first solution that comes to mind is this: arrange stations so that every point in the city lies within a fixed time radius (say, eight minutes) of at least one station. This is the classic Location Set Covering Problem. The trouble is that in the real world, not every ambulance is always ready at its home station — it may be transporting a patient to a hospital or returning from another call. If the model assumes every station always has a free ambulance, it will hit a real coverage shortfall during the city's busy hours, a shortfall the model itself never sees.

To fix this, researchers developed probabilistic coverage models. The Maximal Covering Location Problem (MCLP) covers the largest possible population with a limited number of stations. This model doesn't necessarily aim for complete coverage of every area:

$$
\max \sum_{i \in I} d_i z_i

$$

$$

\text{s.t.} \quad \sum_{j \in N_i} x_j \geq z_i \quad \forall i \in I

$$

$$

\sum_{j \in J} x_j \leq p

$$

$$

x_j, z_i \in \{0,1\}

$$

In this formulation, $d_i$ is the demand of zone $i$. $x_j$ is the binary variable for siting a station at location $j$. $N_i$ is the set of locations that cover zone $i$ within the acceptable time window. But this model still assumes that any station within range always has a free ambulance — an assumption that doesn't hold in practice. For a closer look at the maximal covering model and its use in ambulance siting, see the note on [maximal covering location models for ambulances](/en/notes/ambulance-location-mclp/).

This is where more advanced models like MEXCLP (Maximum Expected Covering Location Problem) enter the picture. By introducing a busy fraction, or the probability $q$ that any given ambulance is unavailable, these models maximize *expected* coverage rather than guaranteed coverage. The probability that at least one ambulance is available among the $k$ stations covering a zone is $1-q^k$. That's exactly why this family of models sits at the heart of uncertainty modeling — instead of assuming a deterministic world, they bring the probability of resource availability explicitly into the objective function.

## The Other Side of the Problem: Real-Time Dispatch

Siting stations is a long-term (tactical) decision. But when a real emergency call comes in, an immediate, operational decision has to be made too: which free ambulance should be dispatched? The nearest ambulance isn't always the best choice. Sending it to a lower-priority call might leave the zone it was covering without coverage for a few minutes. If a more urgent call comes from that same zone during that window, the cost of that decision is very high. This is why many real systems use targeted dispatch policies (compliance tables) or even dynamic relocation — when one ambulance is dispatched, others are temporarily repositioned to compensate for the resulting coverage gap.

## Why This Matters in the Real World

Pre-hospital emergency organizations around the world grapple with this problem directly. A company like Falck in Denmark and several other European countries provides ambulance and pre-hospital emergency services. It has to balance budget constraints against citizens' expectations of a fast response. It has to decide how many ambulances to station in each area, and how to reposition them throughout the day, since call patterns vary significantly by time of day.

In large cities, even a few percentage points of improvement in response time can mean saving several patients' lives a year. That's exactly why probabilistic coverage models have moved from an academic exercise to an operational tool inside emergency command centers. Beyond the human dimension, the economic dimension is serious too: every additional station and ambulance carries a substantial fixed and variable cost. So the decision on the optimal number and location of stations has a direct effect on the public-health budget.

![City map with ambulance stations, an incident location, and coverage radii](./ambulance-dispatch-location-optimization-mid.webp)

## Room for Academic and Research Work

This area is one of the most fruitful research fields at the intersection of operations research and public health. Probabilistic queueing models like the Hypercube Queueing Model capture the dynamic behavior of multiple servers. These models are more precise than simple fixed-$q$ formulas and remain the subject of numerous theses and papers.

Other open research directions include combining demand forecasting with machine learning to estimate the spatiotemporal pattern of emergency calls. Another direction is dynamic ambulance relocation models under uncertainty. There's also multi-objective optimization that simultaneously considers efficiency (average response time) and equity — meaning an even distribution of service quality between urban and underserved or peripheral areas. The intersection of this problem with stochastic optimization and dynamic programming keeps several avenues open for serious research work.

## Implementing It in Python

The good news is that this class of models can be fully implemented with free, open-source Python tools. No expensive commercial software or solver is needed. For location-coverage models like LSCP and MCLP, which have a mixed-integer linear structure, a library like [PuLP](https://coin-or.github.io/pulp/) is a good choice. This library, paired with open-source solvers like [CBC](https://github.com/coin-or/Cbc) or [HiGHS](https://highs.dev/), handles it well.

When the problem grows more complex and needs more logical and combinatorial constraints (such as dispatch rules or multi-layer coverage), Google's [OR-Tools](https://developers.google.com/optimization), and especially its CP-SAT module, is a very powerful choice for constraint programming. For analyzing the city's street network and computing real access times (rather than straight-line distance), the [NetworkX](https://networkx.org/) library can be used. Combined with road-network data, it can compute more realistic travel-time distances than Euclidean distance.

In practice, the problem's input data can be read from an Excel or CSV file. That file typically contains columns such as demand-zone ID, population or historical call count, along with the coordinates of candidate station locations and a travel-time matrix between zones and stations. This data can be fed directly into the model. This simplicity in data preparation is exactly what makes these models accessible to municipalities and emergency organizations with limited budgets too.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>What's the difference between a simple maximal-coverage model and a probabilistic coverage model?</h3>
<p>The simple Maximal Covering Location Problem (MCLP) assumes that any station within the time radius always has a free ambulance. Probabilistic coverage models like MEXCLP drop that assumption. By accounting for the probability that each ambulance is busy, they provide a more realistic estimate of expected coverage, which is why these models sit closer to uncertainty modeling.</p>

<h3>Are these models only useful for large cities?</h3>
<p>No. Even in rural areas or smaller cities with fewer ambulances, the decision about where to site a small number of stations matters even more, since there's no way to compensate with a large ambulance fleet. If you want to learn the fundamentals of this kind of modeling with OR-Tools and CP-SAT, dozens of project-based healthcare problems are taught in the <a href="/courses/health-opt/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Optimization and Decision-Making for Health Systems with Python</a> course, which was built exactly for this purpose.</p>

<h3>What if our organization's data doesn't match the standard models in the papers?</h3>
<p>That's completely normal. Every city and every emergency organization has its own call pattern, street network, and budget constraints, so standard models usually need to be adapted. For this kind of custom implementation tailored to your organization's real data, you can use the <a href="/en/services/" style="color:#2563EB; font-weight:bold;">consulting services</a>.</p>
