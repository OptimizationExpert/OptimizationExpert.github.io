---
title: "Omnichannel Order Fulfillment: Which Store Ships It?"
description: "How retail chains use an optimization model to decide which store or warehouse fulfills each online order, at the lowest cost and fastest delivery."
pubDate: 2026-12-06
author: "dr-soroudi"
minimalImage: "./omnichannel-order-fulfillment-allocation_mini.webp"
minimalImageAlt: "Minimal icon of assigning an online order between stores and a warehouse"
image: "./omnichannel-order-fulfillment-allocation.webp"
imageAlt: "Concept illustration of assigning online orders between stores and a central warehouse"
tags: ["Supply Chain", "Retail", "Omnichannel", "OR-Tools", "Order Allocation"]
---

A customer orders a pair of running shoes online. The company's central warehouse has them in stock, but so does the physical store near the customer's home. Which one should fulfill the order?

This simple question is now one of the most complex daily decisions in large retail. Companies that sell through both physical stores and online channels call this an **omnichannel** business. Every online order has to ship from one of dozens or hundreds of inventory points: the central warehouse, regional warehouses and even the stores themselves. Shipping from a store shelf instead of a warehouse is known as **ship-from-store**.

The decision looks easy: pick the closest location. Reality is more complicated. If the nearby store's stock is not reserved for walk-in customers, the item may be gone when a real shopper arrives. If every order ships from the central warehouse, shipping cost and delivery time go up. An algorithm that weighs all of this at once does much better than a simple rule. In the supply chain literature this is the **omnichannel order fulfillment allocation** problem.

### Why This Matters

The world's largest retailers have invested in this problem for years. Walmart uses thousands of its stores as both walk-in points of sale and fulfillment points for online orders, cutting shipping cost and speeding up delivery. Zara ships part of its European online orders from stores close to the customer rather than from a central warehouse.

The value is not only in shipping savings. An order shipped from a nearby store usually reaches the customer faster, which means higher customer satisfaction. On the other hand, a badly designed allocation model can drain stores of the stock they need for in-person sales. That is exactly where mathematical optimization comes in: cost, speed and stockout risk have to be considered together in one model.

The problem applies to apparel, home appliances, electronics and even pharmacy chains. Any business that runs physical stores and online sales at the same time will sooner or later face this decision.

### Mathematical Formulation

To simplify, suppose there is a set of online orders and a set of supply nodes (stores or warehouses), each with a known stock of the item. The goal is to assign each order to a node.

The decision variable is:

$$
x_{ij} \in \{0, 1\} \quad \forall i \in \text{orders}, \ j \in \text{nodes}

$$

$x_{ij}$ equals one if order $i$ ships from node $j$. The objective minimizes total fulfillment cost:

$$

\min \sum_{i} \sum_{j} c_{ij} \, x_{ij}

$$

Here $c_{ij}$ is the shipping cost plus any late-delivery penalty for order $i$ from node $j$. Each order ships from exactly one node:

$$

\sum_{j} x_{ij} = 1 \quad \forall i

$$

Each node's stock is limited, and part of it must stay reserved for walk-in customers:

$$

\sum_{i} q_i \, x_{ij} \le I_j - S_j \quad \forall j

$$

Here $q_i$ is the quantity of order $i$, $I_j$ the current stock at node $j$ and $S_j$ the safety stock reserved for in-store sales at that node. Another constraint can be added so that an order is only assigned to nodes whose distance or delivery time stays below a set limit.

In its simplest form this is a classic transportation problem, but with the safety stock reservation and the delivery-time limit it becomes a genuine integer program.

![Concept illustration of allocating orders between a store and a warehouse](./omnichannel-order-fulfillment-allocation-mid.webp)

### Research Potential

This area still has lots of room for research. Most existing papers solve the problem statically, for one short period. In practice orders arrive one after another as a stream, so the model has to decide online and dynamically, not once for the whole day.

One attractive direction combines the problem with demand forecasting and uncertainty in walk-in sales: how much stock should be reserved for future in-store sales when that demand is also unknown? Another combines order allocation with vehicle routing, deciding both which store ships and which vehicle delivers to the customer. The note on [risk pooling and safety stock](/en/notes/risk-pooling-safety-stock/) covers the inventory side of that question.

The area suits a master's thesis or journal paper well: real data is plentiful in retail, and the mathematical models are not yet fully mature.

### Implementing It in Python

This problem can be solved without any expensive commercial solver; open-source Python tools are entirely sufficient. Google's [OR-Tools](https://developers.google.com/optimization), especially its CP-SAT module, is one of the best options for this kind of assignment problem. At the scale of a few hundred orders and a few dozen nodes, the model solves in a fraction of a second.

Data can be read from an Excel or CSV file with columns for order ID, order quantity and customer location. For each supply node, current stock and reserved safety stock are recorded. A simple loop then computes the shipping cost matrix between every order and every node.

The CP-SAT model defines one Boolean variable for each order–node pair, adds the exact-assignment constraint, the stock capacity constraint and, if needed, the distance limit, then defines the cost-minimizing objective and calls the solver. If the problem grows much larger, [PuLP](https://coin-or.github.io/pulp/) with the [CBC](https://github.com/coin-or/Cbc) solver is another lightweight, free option.

The important point is that even this simple model has a noticeable effect on a retail chain's real data, and can cut shipping costs significantly without any expensive software.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

### Frequently Asked Questions

<h3>Is this model only for apparel retailers?</h3>
<p>No. Any business running physical stores and online sales faces this decision, from home appliances and electronics to pharmacy chains. The <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Vehicle Routing with Python</a> course (in Persian) covers more problems of this kind.</p>

<h3>Can the model run with live, changing stock levels?</h3>
<p>Yes. In practice the model should run every few minutes with the latest stock, not once a day. That makes solve speed important, which is exactly why fast solvers such as CP-SAT suit this job.</p>

<h3>What should I do to implement this model on my company's real data?</h3>
<p>To implement the model around your own network of stores and warehouses, <a href="/en/services/" style="color:#2563EB; font-weight:bold;">expert consulting</a> is the best route, so your real data and business constraints are built into the model.</p>
