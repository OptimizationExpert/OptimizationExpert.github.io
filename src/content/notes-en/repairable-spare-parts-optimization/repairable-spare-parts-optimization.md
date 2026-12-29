---
title: "Repairable Spare Parts: How Many Units to Stock?"
description: "Why repairable spare parts like aircraft engines are never thrown away, and how marginal analysis sets the optimal stock level for each part."
pubDate: 2026-12-28
author: "Alireza Soroudi"
minimalImage: "./repairable-spare-parts-optimization_mini.webp"
minimalImageAlt: "Minimal icon of the repair cycle between equipment, a warehouse shelf, and a repair shop"
image: "./repairable-spare-parts-optimization.webp"
imageAlt: "Diagram of the repairable spare parts cycle between running equipment, a stock shelf, and a repair shop"
tags: ["Inventory Control", "Supply Chain", "Spare Parts Management", "Stochastic Optimization"]
---

When an aircraft engine or an MRI machine fails, the broken part is never thrown away. The damaged unit is pulled from the equipment, and a healthy one from stock takes its place right away. The equipment is back in service within hours. The broken part, meanwhile, is sent to a repair shop. After some time, that same part comes back repaired and ready to use again. This cycle is the real difference between a **repairable spare part** and a consumable one. The question becomes: to always have a healthy unit on the shelf, how many units should the stock actually hold?

## The Repair Cycle: Why This Differs from Standard Inventory Models

In classic inventory models, a unit leaves the cycle once it's consumed. With repairable parts, a broken unit isn't gone; it's just unavailable for a while. The total number of units of one part stays roughly constant across the whole system. That holds whether units are installed, on the shelf, or in the repair shop. What changes is only how those units are split between three states: in use, in stock, or under repair.

This problem was first studied in the 1960s for the US Air Force. Maintaining aircraft engines and parts there carried an enormous cost. That research produced a model called METRIC, a tool that still underlies much of today's industrial and military spare-parts planning software. The model's core idea is simple. The number of units under repair at any moment is a random variable, not a fixed number.

This is a fundamentally different problem from the [last-time-buy decision for spare parts](/en/notes/last-time-buy-spare-parts-problem/). That decision involves a consumable part that, once production ends, can never be resupplied. With repairable parts, the repair-and-return cycle repeats every single day. The real decision here isn't a one-time purchase quantity; it's the standing stock level of each part.

## Why This Matters

This problem carries special weight in industries with expensive equipment and costly downtime. A company like Rolls-Royce, in its aircraft-engine maintenance contracts, promises customers **availability**, not just parts for sale. That contract model is called Power-by-the-Hour: the customer only pays for actual flight hours. Behind the scenes, the company has to size stock of repairable parts like turbines and compressor blades precisely. The goal is to keep no aircraft grounded waiting for a part.

Other industries face the same logic. Elevator companies like KONE or Otis repair and recondition electronic boards and motors rather than buying new ones every time. Wind-turbine operators manage gearboxes and generators the same way. Holding too much stock locks up capital that could be used elsewhere. Holding too little causes costly equipment downtime. Getting this right takes a precise mathematical model, not an experienced guess.

## Mathematical Formulation

Consider one part with failure rate $\lambda$ and mean repair time $\bar{T}$. By Palm's theorem, the number of units under repair at any moment follows a Poisson distribution with the following mean:

$$
m = \lambda \cdot \bar{T}
$$

This relationship is a version of Little's Law. The average number of units in the repair pipeline equals the arrival rate times the mean time spent in it. Let $S$ denote the ready-for-issue stock level. The **expected backorders (EBO)** are then defined as:

$$
EBO(S) = \sum_{x=S+1}^{\infty} (x - S)\, \frac{e^{-m}\, m^x}{x!}
$$

This function is convex and decreasing in $S$. Each extra unit added to stock reduces backorders, but at a diminishing rate. Now consider several parts $i = 1, \dots, n$, each with unit cost $c_i$. The core optimization problem is:

$$
\min \sum_{i=1}^{n} EBO_i(S_i) \quad \text{s.t.} \quad \sum_{i=1}^{n} c_i\, S_i \le B,\quad S_i \in \mathbb{Z}_{\ge 0}
$$

The goal is minimizing total expected backorders across the fleet, under a total investment budget $B$. Because $EBO_i$ is convex in $S_i$, this problem has an elegant structure. A simple greedy algorithm, known as **marginal analysis**, solves it exactly.

![Repair pipeline for repairable parts, showing the Poisson distribution of units under repair and the expected-shortage region beyond stock level S](./repairable-spare-parts-optimization-mid.webp)

## Room for Academic and Research Work

The marginal-analysis algorithm is one of the most elegant classical results in operations research. At each step, one unit is added to whichever part gives the largest backorder reduction per unit of money spent. Because $EBO_i$ is convex, this greedy method produces the exact optimal solution. It traces out the entire efficient frontier across every budget level at once, not just one fixed budget.

Several open research directions remain here. One extends the original METRIC model to realistic multi-echelon networks, with several local bases alongside a deeper central warehouse. A second combines this model with lateral transshipment between peer bases, for when one base has surplus stock while another runs short. A third replaces the simple Poisson assumption with richer repair-time distributions. This matters when the repair shop has limited capacity and a queue forms. A fourth forecasts the failure rate $\lambda$ with machine learning, using real sensor data instead of fixed historical rates.

## Implementation in Python

The good news is that computing $EBO(S)$ and running marginal analysis needs no expensive commercial solver. [SciPy](https://scipy.org/) already has the Poisson distribution built in. Computing expected backorders for every level of $S$ turns into just a few lines of Python. For a simple multi-part problem, one greedy loop over all parts is enough. If extra constraints exist, like a separate budget cap per base, there's another option. The problem can be formulated as an integer program with [OR-Tools](https://developers.google.com/optimization) or [PuLP](https://coin-or.github.io/pulp/) instead.

The first step is computing $EBO_i(S)$ for every part and every feasible stock level, using the Poisson distribution. The second step builds a greedy loop that, at each iteration, finds the best ratio of backorder reduction to cost. The third step stops once the budget runs out, or once further reduction no longer pays off.

```python
from scipy.stats import poisson
import numpy as np

def expected_backorders(S, m):
    x = np.arange(S + 1, S + 60)
    return np.sum((x - S) * poisson.pmf(x, m))

# m_i = lambda_i * mean_repair_time_i is computed for each part,
# and the marginal-analysis loop continues the same way from there.
```

Input data for each part includes its historical failure rate, mean repair time, and unit cost. This is usually read from a simple Excel or CSV file. The final output is a table of the optimal stock level for each part. It is ready to feed directly into a warehouse planning system.

## Frequently Asked Questions

<h3>Why not just keep a simple safety stock, the way consumable parts do?</h3>
<p>Because a broken repairable unit comes back into the cycle. Simple inventory models ignore that return flow, and they typically suggest holding more stock than is actually needed. The METRIC model captures exactly that return flow through the Poisson assumption.</p>

<h3>How does this connect to the courses on this site?</h3>
<p>Marginal-analysis modeling and inventory optimization under uncertainty are covered in the <a href="/courses/vrp-python/" style="color:#2563EB; font-weight:bold;">Supply Chain Optimization and Routing with Python</a> course.</p>

<h3>How can we implement this model with our own company's real failure data?</h3>
<p>Calibrating failure rates and repair times against real data, and building a custom implementation for your own network of bases, usually needs tailored work. For that, you can <a href="/en/contact/" style="color:#2563EB; font-weight:bold;">get in touch</a>.</p>
