---
title: "Food Rescue: Routing Store Surplus to Food Banks"
description: "How routing and scheduling optimization can move safe surplus food from supermarkets to food banks and charities before it spoils, with OR-Tools in Python."
pubDate: 2026-12-06
author: "dr-soroudi"
minimalImage: "./food-rescue-network-optimization_mini.webp"
minimalImageAlt: "Minimal view of a donated food delivery route from a store to a food bank"
image: "./food-rescue-network-optimization.webp"
imageAlt: "Concept view of a network collecting surplus food from stores and delivering it to a food bank by truck"
tags: ["Humanitarian Logistics", "Supply Chain", "Food Waste Reduction", "Vehicle Routing", "OR-Tools"]
---

Every day, supermarkets set aside large amounts of safe food because it is close to its expiry date. The food is still edible, but if it arrives late, it spoils. The question is: which store, to which food bank, with which truck, and at what time? This simple question is a genuine combinatorial problem in transportation and humanitarian logistics. Answering it well can reduce both waste and hunger.

In logistics research this is known as the **food rescue problem**. It combines two well-known problems: vehicle routing with time windows, and allocating supply to demand under perishability. Stores and restaurants are the supply origins; food banks and shelters are the demand destinations. The main difference from ordinary goods distribution is the product's extreme time sensitivity.

## Why This Matters

According to the UN Food and Agriculture Organization, roughly one third of the food produced worldwide is never eaten. A large share of that waste happens at the retail and distribution level, not on the farm. At the same time, millions of people in the same cities lack access to enough food. That mismatch is a clear opportunity for logistics optimization.

Some countries have turned this into law. Since 2016, France has required large supermarkets not to throw away safe surplus food but to donate it to charities. A retailer such as Carrefour in France faces exactly this requirement: collect the surplus of hundreds of stores every day and deliver it to dozens of charities before it spoils. Without smart route planning, much of that donated food effectively arrives too late.

The problem also matters for green supply chains. Reducing food waste indirectly reduces greenhouse gas emissions, because the wasted food consumed water, energy and land to produce. When it is thrown away, all those resources are wasted too. Optimizing this network is both a social and an environmental problem.

![Concept view of a route collecting surplus food from a store and delivering it to a food bank](./food-rescue-network-optimization-mid.webp)

## Mathematical Formulation

Food rescue can be modeled as a bi-objective allocation-routing problem. Let $i$ index donor stores and $j$ index receiving food banks. The variable $x_{ijk}$ equals one if vehicle $k$ travels from store $i$ to food bank $j$, and zero otherwise. Each store has a pickup time window and each food bank a delivery time window. The objective minimizes hauling cost together with a penalty for unrescued food:

$$
\min \sum_{i,j,k} c_{ij} x_{ijk} + \lambda \sum_{i} w_i \left(1 - \sum_{j,k} x_{ijk}\right)

$$

Here $c_{ij}$ is the travel cost between a store and a food bank, and $w_i$ is the weight or importance of the food left uncollected at store $i$. The second term is the penalty for unrescued food. The constraint below ensures each vehicle arrives within its destination's time window:

$$

a_j \le \sum_{i,k} t_{ij} \, x_{ijk} \le b_j \quad \forall j

$$

In this constraint, $t_{ij}$ is the travel time from store $i$ to food bank $j$, and $a_j$ and $b_j$ are the lower and upper bounds of the allowed window. The structure is exactly the vehicle routing problem with time windows; the only difference is that the "demand" itself has a limited shelf life.

## Research Potential

Food rescue is younger than the classic routing problem and still has plenty of room for research. One open direction is modeling uncertainty in the volume and timing of surplus, since each store's surplus differs from day to day.

Another is multi-objective network design that weighs cost, fairness of distribution across neighborhoods and carbon impact at the same time. A third combines routing decisions with temporary storage; sometimes an intermediate cold store makes it possible to rescue more food. All three are good options for a thesis or paper.

There is also room on the solution-method side. Most existing studies use metaheuristics, while exact models based on constraint programming have been explored less. Combining machine learning for surplus forecasting with routing optimization is a fresh research direction with good publication potential.

## Implementing It in Python

This problem can be solved with free, open-source Python tools; no expensive commercial software or solver is needed. For routing with time windows, the CP-SAT module of [OR-Tools](https://developers.google.com/optimization) is a good fit, since it is designed for combinatorial constraint programming problems.

To represent the network of stores and food banks, [NetworkX](https://networkx.org/) is useful: distances and travel times can live on a weighted graph. Input data can be read from an Excel or CSV file with columns for origin, destination, capacity and time window.

The CP-SAT model builds a sequence of visits for each vehicle, deciding both the visit order and which stores each truck serves. The time-window restriction is simply a linear inequality on arrival time. For larger instances, MILP solvers such as [HiGHS](https://highs.dev/) are a good option for a simplified allocation version. Running the model repeatedly over different surplus scenarios gives a good sense of how stable the plan is.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>Is this model only useful for large supermarkets?</h3>
<p>No. The same model applies to restaurants, bakeries and even dairy producers. Wherever there is perishable surplus and a charitable destination, this routing framework works.</p>

<h3>Which course helps most with learning this kind of modeling?</h3>
<p>The <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Vehicle Routing with Python</a> course (in Persian) teaches exactly the foundations of modeling this family of routing and time-window problems.</p>

<h3>What if our city's real data differs from this standard model?</h3>
<p>Every real distribution network has its own constraints. For a tailored implementation on your real data, <a href="/en/services/" style="color:#2563EB; font-weight:bold;">expert consulting</a> is the faster route.</p>
