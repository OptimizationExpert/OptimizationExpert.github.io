---
title: "Consignment Inventory for Medical Devices"
description: "A model for consignment inventory of medical devices, with service-level and capital caps when the supplier owns the stock, implemented in Pyomo."
pubDate: 2026-12-06
author: "dr-soroudi"
minimalImage: "./consignment-inventory-medical-devices_mini.webp"
minimalImageAlt: "Minimal icon of a consignment cabinet of medical implants next to a hospital"
image: "./consignment-inventory-medical-devices.webp"
imageAlt: "Consignment cabinet of orthopedic implants in a hospital operating room with an inventory level chart"
tags: ["Inventory Control", "Supply Chain", "Healthcare Optimization", "Consignment Inventory", "Pyomo", "MILP"]
---

Picture an orthopedic device sales rep carrying a case full of screws and plates into a hospital. None of these parts has been sold yet; they simply wait on an operating room shelf to be used. The hospital only pays when a surgeon actually uses a part. This is **consignment inventory**: the supplier keeps ownership of the goods until the moment they are consumed. It creates an unusual and interesting optimization problem for the supplier.

## What Exactly Is Consignment Inventory?

In a consignment model, the supplier stores goods at the customer's site, but ownership and risk stay with the supplier. The hospital only provides the physical space of a cabinet or shelf. When a surgeon uses an implant, an invoice for that part is issued. Until then, the capital tied up in it is the supplier's, not the hospital's.

The model is very common in the medical device industry. Orthopedic surgery usually needs several sizes and types of an implant, and the surgeon does not know exactly which size is needed until the operation. If the right size is not available, surgery may be postponed, so the supplier must always keep a full range of sizes on hand.

## How Is This Different From Vendor-Managed Inventory?

Consignment inventory resembles vendor-managed inventory but is not the same. In the note on [vendor-managed inventory](/en/notes/vendor-managed-inventory/), the supplier only decides when and how much to ship, and ownership usually passes to the customer on delivery.

In consignment, ownership passes later: at the moment of consumption. That small difference has big financial consequences. All the working capital in consigned goods weighs on the supplier's balance sheet, not the hospital's. The supplier therefore has a strong incentive to keep inventory as low as possible without increasing the risk of stockouts. That tension is exactly what the optimization model must resolve.

## Mathematical Formulation

Let $I$ be the set of consigned items (for example, each implant size) and $T$ the planning horizon. The variable $x_{i,t} \ge 0$ is the quantity shipped from the factory to the consignment cabinet, $I_{i,t} \ge 0$ the consigned stock at the end of the period and $z_{i,t} \ge 0$ the unmet shortage. The binary variable $y_{i,t}$ indicates whether the company's rep travels to restock the cabinet in that period.

The cabinet's inventory balance is:

$$
I_{i,t} - z_{i,t} = I_{i,t-1} + x_{i,t} - d_{i,t} \qquad \forall i \in I,\ t \in T
$$

A restocking trip only happens if something is actually shipped:

$$
x_{i,t} \le M \, y_{i,t} \qquad \forall i \in I,\ t \in T
$$

Cabinet stock must always stay between the contractual floor and ceiling:

$$
S_i^{\min} \le I_{i,t} \le S_i^{\max} \qquad \forall i \in I,\ t \in T
$$

For critical surgical items, the service level must be guaranteed:

$$
z_{i,t} \le (1 - \alpha_i)\, d_{i,t} \qquad \forall i \in I,\ t \in T
$$

What sets this model apart from ordinary inventory models is the cap on the supplier's tied-up capital. Since all consigned stock sits on its own balance sheet, it cannot lock unlimited capital into it:

$$
\sum_{i \in I} c_i \, I_{i,t} \le C^{\max} \qquad \forall t \in T
$$

The objective minimizes holding cost, the cost of each restocking trip and the shortage penalty together:

$$
\min \sum_{i \in I} \sum_{t \in T} \left( h_i I_{i,t} + K_i y_{i,t} + p_i z_{i,t} \right)
$$

Here $h_i$ is the holding cost per unit and $K_i$ the fixed cost per trip. $p_i$ is the shortage penalty, set much higher for critical surgical items, and $\alpha_i$ is each item's contractual service level.

## Why This Matters in the Real World

The implant industry is one of the largest users of consignment inventory in the world. A company such as Stryker keeps thousands of orthopedic implants in consignment cabinets at many hospitals. Each cabinet must cover a full range of sizes, because each patient's exact need is not known before surgery.

That volume of tied-up capital is a serious financial challenge for the supplier. Every part that sits unused in a cabinet is idle capital with no immediate return. On the other hand, a missing size can postpone an operation. A formal optimization model decides this trade-off from each hospital's real usage data rather than from a sales rep's personal experience.

![Consignment cabinet of orthopedic implants in different sizes and the replenishment flow](./consignment-inventory-medical-devices-mid.webp)

## Research Potential

The problem has several attractive research directions. The first models the random, sparse demand for each implant size; some sizes are used so rarely that a Poisson distribution fits better than a normal one.

The second jointly optimizes several consignment cabinets across regional hospitals. The supplier can cover one hospital's shortage with another's surplus through internal transfers, close to the idea of lateral transshipment in the spare parts inventory literature.

The third designs the service-level contract between supplier and hospital, bringing in game theory and risk-sharing contracts. The fourth combines the model with expiry dates of some consigned devices, such as biological implants with a limited shelf life.

## Implementing It in Python

This model is a mixed-integer linear program and needs no expensive commercial solver. [Pyomo](http://www.pyomo.org/) works easily with open-source solvers such as [HiGHS](https://highs.dev/) and [CBC](https://github.com/coin-or/Cbc), which are entirely sufficient for problems with a few dozen implant sizes and a horizon of several months.

Input data usually includes each size's historical demand, unit cost and the cost of each restocking trip. The code below shows the model skeleton:

```python
from pyomo.environ import ConcreteModel, Set, Var, NonNegativeReals, Binary

model = ConcreteModel()
model.I = Set(initialize=["size_42", "size_44", "size_46"])
model.T = Set(initialize=range(1, 13))

model.x = Var(model.I, model.T, domain=NonNegativeReals)
model.y = Var(model.I, model.T, domain=Binary)
model.inv = Var(model.I, model.T, domain=NonNegativeReals)

# Inventory balance, the capital cap and the objective are added the same way.
```

The note on [hospital pharmacy inventory](/en/notes/hospital-pharmacy-inventory/) looks at a related hospital-side inventory problem.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>What is the difference between consignment and vendor-managed inventory in one sentence?</h3>
<p>In VMI, ownership passes at delivery, while in consignment inventory ownership stays with the supplier until the goods are consumed.</p>

<h3>Is this model only for orthopedic implants?</h3>
<p>No. Industries such as industrial spare parts and some retail goods use similar consignment agreements.</p>

<h3>Where can we learn healthcare optimization problems like this through projects?</h3>
<p>The <a href="/courses/health-opt/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Health Systems Optimization and Decision-Making with Python</a> course (in Persian) covers hospital inventory and resource allocation problems like this one.</p>

<h3>What does it take to implement this model on our company's or hospital's real data?</h3>
<p>Capital cost, the service-level agreement and the physical capacity of the cabinet differ in every case. You can discuss these details through <a href="/en/services/" style="color:#2563EB; font-weight:bold;">expert consulting</a>.</p>
