---
title: "Degradation-Aware Battery Scheduling: Beyond Arbitrage"
description: "A degradation-aware scheduling model weighs battery wear cost against arbitrage revenue, so charge and discharge decisions stay profitable long-term."
pubDate: 2026-12-24
author: "dr-soroudi"
minimalImage: "./battery-degradation-aware-scheduling_mini.webp"
minimalImageAlt: "A battery icon with a health gauge and a capacity-fade curve beside it"
image: "./battery-degradation-aware-scheduling.webp"
imageAlt: "A storage battery with a health gauge and a capacity-fade chart caused by charge and discharge cycles"
tags: ["Energy Storage", "Battery", "Power Systems", "Optimization", "Pyomo", "Battery Degradation"]
---

A battery scheduling model that only chases price arbitrage misses something important. Every charge and discharge cycle uses up part of the battery's remaining life. Leave that cost out, and the solver cycles the battery far more than it should for tiny gains.

## Why This Problem Matters

Unlike most industrial equipment, a battery wears down a little with every use. That wear has a real cost, since replacing a battery is a far bigger number than one day's arbitrage profit. A model that ignores this makes decisions that look good on paper but wear the battery out early in practice.

A company like Fluence Energy, which builds dispatch software for grid-scale batteries, puts exactly this problem at the center of its product. Its dispatch algorithm weighs every charge and discharge decision against that decision's degradation cost. The goal isn't maximum possible cycling; it's maximum net profit over the battery's lifetime.

That's exactly where gross revenue and net revenue diverge. A [simple arbitrage model](/en/notes/battery-storage-scheduling-milp/) maximizes gross revenue. A degradation-aware model maximizes revenue minus cycle cost, and the two answers are often not the same.

## Framing the Problem

The simplest way to model degradation ties its cost to power flow, not just to full cycle counts. Every kilowatt-hour charged or discharged consumes a share of the battery's cycle life. This is called throughput-based degradation cost.

Real battery physics is more complex than that. Cycles with a high Depth of Discharge age a battery far faster than shallow cycles do. That relationship is nonlinear. For a linear model solvable with open-source solvers, though, a simpler approximation is needed. A flat cost coefficient per kilowatt-hour of throughput is that common, useful approximation.

That cost coefficient comes from the battery's cycle life and its replacement cost. Suppose the battery has a replacement cost $C_{rep}$ and a cycle life of $N_{cyc}$ full cycles. One full cycle equals twice the rated capacity $E^{max}$ in throughput; one full charge plus one full discharge.

## Mathematical Formulation

The decision variables in hour $t$ are the same charging power $p^{ch}_t$ and discharging power $p^{dis}_t$ from simpler models. The degradation cost coefficient $c_{deg}$ is computed from the battery's own parameters:

$$
c_{deg} = \frac{C_{rep}}{2 \, N_{cyc} \, E^{max}}
$$

The objective maximizes arbitrage revenue minus degradation cost. The second term is a cost tied to the total power that flows through the battery that hour:

$$
\max \sum_{t=1}^{T} \Big( \pi_t \left(p^{dis}_t - p^{ch}_t\right) - c_{deg} \left(p^{ch}_t + p^{dis}_t\right) \Delta t \Big)
$$

The energy-level dynamics and the rated power limit stay exactly like a standard arbitrage model. The only difference is this one penalty term in the objective:

$$
e_t = e_{t-1} + \eta^{ch} p^{ch}_t \Delta t - \frac{p^{dis}_t}{\eta^{dis}} \Delta t, \qquad 0 \le p^{ch}_t,\, p^{dis}_t \le P^{max}
$$

This one penalty term changes the solver's behavior in a qualitative way. It stops chasing every small price swing, and only acts once arbitrage profit clears that cycle's degradation cost.

![Comparing a battery's cycling pattern under a simple arbitrage model versus a degradation-aware model over one week](./battery-degradation-aware-scheduling-mid.webp)

## A Numerical Example

Consider a battery with 200 kWh of rated capacity, a $110,000 replacement cost, and a cycle life of 4,000 full cycles. Plugging these into the formula above gives $c_{deg}$ of roughly $0.07 per kWh of throughput.

Two strategies are compared over one week. The first only sees price swings; the second also subtracts cycle cost.

| Strategy | Weekly gross revenue | Weekly degradation cost | Weekly net revenue |
|---|---|---|---|
| Simple arbitrage | $3,900 | $1,600 | $2,300 |
| Degradation-aware | $3,350 | $940 | $2,410 |

The simple model, by chasing every small price swing, generates more gross revenue. But its degradation cost rises right along with it. The degradation-aware model cycles less and ends up with higher net revenue.

## Room for Academic Work

Replacing the flat coefficient $c_{deg}$ with a Depth-of-Discharge-dependent curve is a common research direction. These curves are usually added to the model through piecewise-linear approximations. Another route is cycle counting through the rainflow-counting method.

A second direction combines cycle aging with calendar aging. A battery degrades with the passage of time even when it sits idle. Jointly modeling both mechanisms still has significant open research room.

A third direction merges this model with [battery revenue stacking](/en/notes/battery-revenue-stacking-optimization/). When a battery serves several markets at once, degradation cost has to be split across all of those decisions, not just arbitrage. That merge noticeably raises the model's size and complexity.

## Python Implementation

Despite the added degradation term, this model stays fully linear. No expensive commercial solver is needed; [Pyomo](https://www.pyomo.org/) together with the [HiGHS](https://highs.dev/) or [CBC](https://github.com/coin-or/Cbc) solver handles it quickly.

A basic skeleton, defining the variables and the degradation coefficient, starts like this:

```python
from pyomo.environ import *

m = ConcreteModel()
m.T = RangeSet(1, 168)   # one week, hourly steps
m.p_ch = Var(m.T, within=NonNegativeReals, bounds=(0, 100))
m.p_dis = Var(m.T, within=NonNegativeReals, bounds=(0, 100))

c_deg = 0.07  # dollars per kWh of throughput

def obj_rule(m):
    return sum(price[t] * (m.p_dis[t] - m.p_ch[t])
               - c_deg * (m.p_ch[t] + m.p_dis[t]) for t in m.T)
m.obj = Objective(rule=obj_rule, sense=maximize)
```

The energy-level dynamics and the storage capacity limits are written the same way. The [Advanced Power Systems](/courses/advanced-power-system/) course covers this kind of storage-scheduling modeling in full.

## Conclusion

Degradation-aware battery scheduling adds one simple term to the objective: the cost of every kilowatt-hour that flows through the battery. That one term is enough to steer the solver away from maximum possible cycling, toward maximum net profit over the battery's lifetime. The result is decisions that are actually profitable, on paper and in practice.

## Frequently Asked Questions

<h3>Is a flat degradation-cost coefficient the most accurate way to model this?</h3>
<p>Not entirely, since the real relationship between wear and Depth of Discharge is nonlinear. For a fast, linear model, though, it's a widely used and reasonable approximation in industry.</p>

<h3>How does this differ from a simple arbitrage model?</h3>
<p>A <a href="/en/notes/battery-storage-scheduling-milp/" style="color:#2563EB; font-weight:bold;">simple arbitrage model</a> only maximizes gross revenue. This model also subtracts the degradation cost that each cycle creates from that same revenue.</p>

<h3>Which course covers battery scheduling modeling in more depth?</h3>
<p>The <a href="/courses/advanced-power-system/" style="color:#2563EB; font-weight:bold;">Advanced Power Systems</a> course teaches exactly this kind of storage-scheduling modeling from the ground up.</p>

<h3>Can the degradation coefficient be tuned for our own battery and warranty?</h3>
<p>Yes. Cycle life and replacement cost vary significantly from one battery and warranty to another. To fit this coefficient precisely to your own battery, reach out through our <a href="/consultation/" style="color:#2563EB; font-weight:bold;">consultation</a> page.</p>

<!-- Paired with the Persian version: potential/battery-degradation-aware-scheduling/battery-degradation-aware-scheduling.md (same slug). This English file is a courtesy translation, not part of the site's publishing schema. -->
