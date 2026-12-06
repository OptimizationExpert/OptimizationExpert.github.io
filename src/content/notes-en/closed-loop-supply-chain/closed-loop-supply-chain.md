---
title: "Closed-Loop Supply Chain: Remanufacture or Recycle?"
description: "A mathematical model for deciding whether returned products are remanufactured or recycled in a closed-loop supply chain, as a MILP in Python."
pubDate: 2026-12-06
author: "dr-soroudi"
minimalImage: "./closed-loop-supply-chain_mini.webp"
minimalImageAlt: "Minimal icon of a product returning from a customer to the factory for remanufacturing or recycling"
image: "./closed-loop-supply-chain.webp"
imageAlt: "Concept diagram of the remanufacture-or-recycle decision for returned products in a closed-loop supply chain"
tags: ["Supply Chain", "Closed-Loop Supply Chain", "Reverse Logistics", "Remanufacturing", "MILP", "PuLP"]
---

When a customer returns a product, the company's story is only beginning. Can the product be remanufactured and sold again, or is only the value of its materials left? This simple question is at the heart of an important decision in the **closed-loop supply chain**. A classic supply chain has only a forward flow; here there is also a return flow from customers back to the company, known as **reverse logistics**. Managing it well requires a precise decision about the fate of every returned unit.

Returned products are rarely uniform. Some are nearly intact and need only a light inspection. Others must be fully disassembled and their faulty parts replaced. Some are so worn that they are only good for material recycling. That variation in quality turns the "remanufacture or dispose" decision into a genuine optimization problem rather than a simple yes-or-no rule. Below we build a complete mathematical model for the decision and solve it in Python.

## Why This Matters

For many industries, **remanufacturing** is a real source of revenue, not just an environmental gesture. Renault runs an engine remanufacturing plant in France that turns thousands of worn engines a year into near-new products, usually at a fraction of the cost of a new engine. But the remanufacturing line's capacity is limited, and not every returned engine can be remanufactured.

That limit makes the allocation decision critical. If the company spends remanufacturing capacity on lower-quality engines, remanufacturing costs rise and the opportunity to use higher-quality cores is lost. A wrong decision either raises costs or forces more new production. Tire, printer and auto parts manufacturers face exactly the same allocation puzzle.

The topic is not limited to heavy industry. Caterpillar has a separate business unit, Cat Reman, devoted to remanufacturing heavy components. In apparel, brands such as Patagonia run serious buy-back and repair programs for used clothing. In both cases the daily decision is the same: which returned unit is worth remanufacturing, and which should only be recycled?

## Why This Is Not a Simple Decision

At first glance, a simple rule might seem enough: remanufacture if it is cheaper than making a new unit, otherwise dispose. Reality is more complicated. Remanufacturing capacity is always limited and has to be shared among quality grades, and market demand for remanufactured products is also limited; you cannot sell unlimited remanufactured units.

The real issue is different: remanufacturing capacity is fixed and the volume of returns is not known in advance. The key question is how limited resources should be divided among quality grades. That is exactly the question an optimization model answers, rather than a fixed, predetermined rule.

![Allocating returned products between remanufacturing, recycling and new production](./closed-loop-supply-chain-mid.webp)

## Mathematical Formulation

Suppose one period's returns are sorted into $K$ quality grades, for example grade A (nearly intact), grade B (needs moderate repair) and grade C (material recycling only). The available quantity of each grade is $r_k$. The decision variable $z_k$ is how much of grade $k$ is actually remanufactured. Each remanufactured unit of grade $k$ costs $c^m_k$, and each unit not remanufactured must be recycled or disposed of at cost $c^d_k$. Total demand in the period is $D$, the cost of producing a new unit is $c^n$, and the variable $p$ is the quantity of new production.

$$
\min \; c^n p + \sum_{k=1}^{K} c^m_k z_k + \sum_{k=1}^{K} c^d_k (r_k - z_k)
$$

Subject to:

$$
p + \sum_{k=1}^{K} z_k = D
$$

$$
0 \le z_k \le r_k \qquad \forall k=1,\dots,K
$$

$$
\sum_{k=1}^{K} z_k \le C^m
$$

The first constraint says demand must be met by a mix of new and remanufactured products. The second sets the natural ceiling of each grade: you cannot remanufacture more than is available. The third enforces the total capacity $C^m$ of the remanufacturing line. Because lower grades cost more to remanufacture, the solver has to decide which grade gets the limited capacity first.

The model is easy to extend. A time dimension can be added for several periods, carrying unremanufactured inventory from one period to the next. Location variables can be added to decide where each remanufacturing center is built; the [facility location problem](/en/notes/facility-location-problem/) provides the theory for that part.

Another extension adds a **yield rate**. In practice, not every unit set aside for remanufacturing succeeds; some turn out to be more damaged than expected during detailed inspection. Adding a success rate per grade brings the model closer to factory reality.

## Research Potential

The remanufacture-or-dispose decision is one of the most widely used subproblems of closed-loop supply chains in the literature. One open direction models uncertainty in the volume and quality of returns; unlike forward demand, which is usually more predictable, returns fluctuate a lot. Another models the decision over several periods together with inventory planning for remanufactured parts.

A third combines the model with dynamic pricing: by changing the price of remanufactured products, the company can steer demand for them and balance the new and remanufactured channels better.

A fourth models customer return behavior. Some studies show that a company's refund policy directly affects the volume and even the quality of returns: easy, fast refunds increase return volume but may lower average quality. These four directions are rich options for a thesis or paper in operations management. The note on [returnable packaging pooling networks](/en/notes/returnable-packaging-pooling-network/) applies a similar circular logic to pallets and crates.

## Implementing It in Python

Like many mixed-integer programs, this model needs no expensive commercial solver. The open-source [PuLP](https://coin-or.github.io/pulp/) library is enough to write it quickly, and the free [CBC](https://github.com/coin-or/Cbc) solver handles it easily. For larger problems with several periods and remanufacturing centers, [HiGHS](https://highs.dev/) is a faster option.

Suppose the input data, the available quantity of each grade and the remanufacturing and recycling costs, lives in a simple Excel file. It can be read directly with pandas and turned into the model's parameter dictionaries. The model skeleton in PuLP starts like this:

```python
import pulp

grades = ["A", "B", "C"]
r = {"A": 120, "B": 200, "C": 150}         # Available quantity per grade
c_reman = {"A": 40, "B": 65, "C": 90}      # Remanufacturing cost per grade
c_new = 150
capacity_reman = 250
demand = 400

model = pulp.LpProblem("Closed_Loop_Disposition", pulp.LpMinimize)

z = {k: pulp.LpVariable(f"reman_{k}", lowBound=0, upBound=r[k]) for k in grades}
p = pulp.LpVariable("new_production", lowBound=0)

# Demand and remanufacturing capacity constraints and the objective follow the same pattern.
```

After solving, [NetworkX](https://networkx.org/) can draw the flow of products between grades and their final destinations (remanufacturing, recycling, disposal), which makes the final decision easier for operations managers to understand.

To extend the model to several periods, add a time index to $z_k$ and $p$, plus a new inventory variable that carries each period's unremanufactured units to the next. That brings the model close to a multi-period production-inventory planning problem, as in the note on [multi-period production and inventory planning](/en/notes/gams-to-python-production-inventory/).

Before trusting the final answer, run a simple sensitivity analysis. For example, raise and lower the remanufacturing capacity $C^m$ a little and see how total cost changes. If a small capacity increase cuts total cost sharply, that is a good signal to invest in expanding the line. The same analysis can be repeated for each grade's remanufacturing cost to see which parameter matters most.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>How is this model different from a green closed-loop network design?</h3>
<p>Green closed-loop network design focuses on designing the collection network and weighting carbon costs. This note focuses on the operational decision of allocating limited remanufacturing capacity across quality grades.</p>

<h3>Do I have to assign quality grades by hand?</h3>
<p>No. In practice many companies use visual inspection or simple sensors to estimate each return's grade quickly. The more accurate that estimate, the better the optimization model's decision.</p>

<h3>Where should I start learning to model supply chain problems like this?</h3>
<p>The <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Vehicle Routing with Python</a> course (in Persian) gives a solid foundation for modeling problems like this. If you need guidance applying the model to your business's real data, you can get in touch through <a href="/en/services/" style="color:#2563EB; font-weight:bold;">expert consulting</a>.</p>

<h3>Is this model useful for small companies too?</h3>
<p>Yes. Even with a few dozen returns a month, allocating limited remanufacturing capacity remains a meaningful decision. The model gets smaller, but its mathematical structure stays the same.</p>

## Summary

This note showed why the remanufacture-or-recycle decision for returned products is a genuine optimization problem. Quality grading, limited remanufacturing capacity and total market demand all fit together in one simple MILP model, which can be extended to multi-period, location and dynamic pricing versions. For the basics of modeling before these more complex problems, the note on [the art of mathematical modeling](/en/notes/mathematical-modeling-art/) is a useful refresher.
