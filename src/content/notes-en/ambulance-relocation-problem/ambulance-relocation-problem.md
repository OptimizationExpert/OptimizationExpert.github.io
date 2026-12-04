---
title: "Dynamic Ambulance Relocation: Where Should We Wait to Arrive Sooner?"
description: "An introduction to the ambulance location and dynamic relocation problem in emergency medical services, and modeling it with open-source Python tools."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./ambulance-relocation-problem-mini.webp"
minimalImageAlt: "An icon of two ambulances at two city stations with response-time coverage zones"
image: "./ambulance-relocation-problem.webp"
imageAlt: "A city map with ambulance stations, response-time coverage zones, and an ambulance relocating between stations"
tags: ["Healthcare Optimization", "Facility Location", "Emergency Medical Services", "Stochastic Programming", "OR-Tools"]
---

It's three in the afternoon in a mid-sized city, and every available ambulance is either out on a call or parked at its fixed station. Suddenly a call comes in for a cardiac arrest in a neighborhood whose nearest ambulance station has just been emptied by a call that happened at that very moment. This is exactly the moment emergency operations managers wrestle with every day. They have to decide how many ambulances to station, and where. They have to decide, as the city's coverage shifts moment to moment because of calls already in progress, which stations the remaining free ambulances should move to. The goal of this relocation is to preserve the city's overall coverage. In the operations research literature, this is called the Ambulance Location and Dynamic Relocation Problem — one of the less-discussed but critically important applications of healthcare optimization.

The subtle point of this problem is that, unlike siting a store or a warehouse, ambulance location is not a static, long-term decision. This problem has two layers. The first layer is the strategic decision about the number and location of fixed stations. For more on this strategic layer, a separate note has been written on [ambulance siting with the MCLP model](/en/notes/ambulance-location-mclp/). The second layer is the dynamic, operational decision. At every moment of the day, given which ambulances are currently busy, a decision has to be made about where the rest should "wait." The goal is to maximize the probability of covering the entire city in time.

It's exactly this second layer that turns a simple siting problem into a stochastic, dynamic optimization problem — because the occupancy status of ambulances is constantly changing. You can't assume every ambulance is always available.

## Why This Matters in the Real World

In many emergency medical protocols around the world, the main quality-of-service metric is response time. A common target, for instance, is for an ambulance to arrive within 8 to 10 minutes. That responsiveness has to happen for some percentage of emergency calls, usually around 90%. For critical cases like cardiac arrest, every minute of delay in arrival noticeably reduces the patient's chance of survival. Medical studies show this probability drops rapidly in the first few minutes. Companies and organizations like Falck operate ambulance services under contract in several European and Latin American countries. These companies face exactly this challenge every day.

The challenge is how to guarantee acceptable time coverage for an entire service area with a limited number of ambulances. This is difficult because demand fluctuates not only throughout the day (rush hour, weekend nights) but also because of unexpected events. A smart siting-and-relocation system can raise the on-time coverage rate by several percentage points without adding a single new ambulance. That improvement translates directly into more lives saved. From an economic standpoint too, buying and maintaining each ambulance and its crew is expensive. That's why optimizing the use of the existing fleet is far more cost-effective than adding more vehicles.

![Two ambulance stations with dashed arrows showing dynamic relocation between them](./ambulance-relocation-problem-mid.webp)

## Mathematical Formulation

The classic starting point for this problem is the Maximum Expected Covering Location Problem (MEXCLP). Suppose we have a set of demand points $j \in J$, each with a call rate $d_j$. We also have a set of candidate stations $i \in I$ where ambulances can be sited. Suppose we have $p$ ambulances across the whole city, and each ambulance is independently busy on a call with probability $q$. Demand point $j$ is covered by whichever ambulances reach it within the acceptable time window. The probability that exactly $k$ of those ambulances are available is approximated by a binomial distribution.

The decision variable $x_i$ is the number of ambulances stationed at station $i$. The binary variable $y_{jk}$ indicates whether demand point $j$ is covered by at least $k$ ambulances:

$$
\max \quad \sum_{j \in J} d_j \sum_{k=1}^{p} (1-q)\, q^{\,k-1} \, y_{jk}
$$

$$
\sum_{i \in N_j} x_i \ge \sum_{k=1}^{p} y_{jk} \qquad \forall j \in J
$$

$$
\sum_{i \in I} x_i = p, \qquad y_{j,1} \ge y_{j,2} \ge \dots \ge y_{j,p}, \qquad x_i, y_{jk} \in \{0,1,2,\dots\}
$$

$N_j$ is the set of candidate stations whose distance or travel time to demand point $j$ is short — meaning less than the desired response threshold, say 8 minutes. This model solves the problem's strategic layer; that is, it decides how many ambulances to station at which stations.

The dynamic, operational layer is this: whenever an ambulance is dispatched, where should the rest immediately relocate to? The goal of this relocation is to preserve instantaneous coverage. This decision is usually solved with a dynamic relocation model. On every dispatch or return event, this model re-solves an assignment subproblem.

The goal is to recover the most instantaneous coverage with the fewest relocations. This approach is known in the literature as Dynamic Ambulance Management or Ambulance Redeployment.

## Research and Academic Potential

This field is one of the most fruitful intersections of operations research and public health, and still leaves plenty of room for research work. One active direction is developing multi-period stochastic optimization models. In these models, the demand pattern is forecast based on time of day, day of week, and even city events (concerts, sports matches). That forecast then feeds into the relocation decision.

Another direction is using reinforcement learning to learn the dynamic relocation policy, instead of repeatedly solving an optimization model for every event. This approach has drawn considerable attention in the literature in recent years, largely because it can produce a decision in a fraction of a second.

Combining this problem with travel-time uncertainty (due to traffic), using robust optimization, is one open avenue. Extending the model to a heterogeneous fleet (critical-care ambulances versus simple patient transport) is another open avenue. These directions haven't yet fully matured.

For students looking for a thesis or paper topic with direct, measurable social impact, this field is a good option, because emergency call data in many cities is available to researchers — often publicly, or through collaboration with local organizations.

## Implementing It in Python

The good news is that modeling and solving the strategic version of this problem — the MEXCLP model — doesn't require expensive commercial software. It's a mixed-integer linear program with a fairly simple structure. It can be written with [PuLP](https://coin-or.github.io/pulp/) or [Pyomo](https://www.pyomo.org/). Open-source solvers like [CBC](https://github.com/coin-or/Cbc) or [HiGHS](https://highs.dev/) solve it quickly. Even for cities with several hundred demand points and several dozen candidate stations, this solve takes just a few seconds.

For the dynamic, operational layer — the real-time decision of relocating ambulances after each dispatch — the CP-SAT module in [OR-Tools](https://developers.google.com/optimization) is a good fit. This module can solve the subproblem of assigning free ambulances to empty stations with relocation-time constraints.

This is done while respecting coverage priority, in a fraction of a second. This process repeats inside a discrete-event simulation loop, written with [SimPy](https://simpy.readthedocs.io/).

The input data for these models typically includes the coordinates of demand points, each zone's call rate, the list of candidate stations, and a travel-time matrix between them. This data can be read directly from a simple Excel or CSV file. That means a regional emergency organization, without a budget for specialized GIS and commercial optimization software, can build an initial version of this system. It can build this version with open-source Python tools and develop it incrementally over time.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>Is this model only useful for ambulances?</h3>
<p>No. This same dynamic-coverage framework, with minor changes, also applies to siting and relocating roadside-assistance vehicles and firefighting teams. Even medical relief drones used to deliver a defibrillator or medication rely on the same logic.</p>

<h3>Where should I start to learn how to model this kind of healthcare optimization problem?</h3>
<p>The <a href="/courses/health-opt/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Optimization and Decision-Making for Health Systems with Python</a> course focuses on exactly this kind of resource allocation and scheduling problem in healthcare, using OR-Tools and CP-SAT. It's a good starting point for this field.</p>

<h3>What should I do if I want to implement a model like this for our own emergency organization or city?</h3>
<p>You can share your real operational data and constraints through the <a href="/en/services/" style="color:#2563EB; font-weight:bold;">consulting</a> page. These constraints include the number of ambulances, existing stations, and call patterns. A model is then designed to fit your circumstances.</p>
