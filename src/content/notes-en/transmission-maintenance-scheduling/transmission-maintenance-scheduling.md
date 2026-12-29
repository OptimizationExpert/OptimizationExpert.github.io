---
title: "Transmission Line Maintenance Scheduling with MILP"
description: "Schedule preventive maintenance on transmission lines with a MILP that respects crew limits and N-1 security, so unsafe outage pairs never overlap."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./transmission-maintenance-scheduling_mini.webp"
minimalImageAlt: "A simple icon of two transmission towers linked by a dashed maintenance line, with a calendar below"
image: "./transmission-maintenance-scheduling.webp"
imageAlt: "A diagram showing a transmission line under maintenance between two substations, and a Gantt chart of a four-week maintenance schedule"
tags: ["Power Systems", "Maintenance Scheduling", "N-1 Security", "MILP"]
---

Every transmission line, transformer, and breaker needs periodic preventive maintenance, and every maintenance outage takes a piece of the network out of service for days or weeks at a time. That would be a simple logistics problem if lines could be shut down one at a time with no consequence — but the grid has to stay N-1 secure throughout: able to survive the loss of any single remaining element without cascading into a wider failure. Schedule two maintenance outages that overlap in the wrong way, and for that window the network is left dangerously exposed to a single additional fault. The question, then, is not just *when* each piece of equipment gets serviced, but which combinations of simultaneous outages are safe at all.

## The Problem at a Glance

![Diagram of a transmission line under maintenance, with a four-week Gantt chart schedule below it](./transmission-maintenance-scheduling.webp)

A maintenance-scheduling study takes, as inputs, a planning horizon (commonly a season or a year, split into weeks), a list of equipment due for maintenance with its urgency and expected outage duration, the number of maintenance crews available in each period, and — critically — a list of equipment pairs whose simultaneous outage would violate N-1 security, derived in advance from contingency analysis. The model then picks exactly one start week for each piece of equipment, honoring all three kinds of limits at once.

## Mathematical Formulation

Let $x_{\ell t} \in \{0, 1\}$ be a binary variable equal to 1 if equipment $\ell$ begins its maintenance outage in period $t$. Each piece of equipment is scheduled exactly once over the horizon:

$$
\sum_{t} x_{\ell t} = 1 \quad \forall \ell

$$

The maintenance crews available in period $t$ are limited, so the total crew-hours demanded across all equipment under maintenance that period cannot exceed capacity $K_t$:

$$

\sum_{\ell} x_{\ell t} \le K_t \quad \forall t

$$

N-1 security is enforced directly on the incompatible-pairs set $C$, built beforehand from DC-OPF contingency analysis: for every pair $(\ell, \ell') \in C$ known to be unsafe if taken out together, at most one of the two may be under maintenance in any given period:

$$

x_{\ell t} + x_{\ell' t} \le 1 \quad \forall (\ell, \ell') \in C, \ \forall t

$$

The objective minimizes a weighted measure of scheduling delay — equipment with higher urgency weight $w_\ell$ is penalized more heavily for being pushed later into the horizon:

$$

\min \sum_{\ell} \sum_{t} w_\ell \cdot t \cdot x_{\ell t}

$$

The whole model is a compact Mixed-Integer Linear Program, and the hard engineering work — determining which equipment pairs are actually unsafe to take out together — lives entirely in building the set $C$ upfront, not in the optimization model itself.

## Why This Matters

Power system history includes sobering examples of what happens when N-1 security is treated loosely around maintenance. The 2003 Italy blackout is a widely studied case: a tree contact took down one transmission line into Switzerland while another key interconnector was already out of service, and the combination cascaded into a blackout affecting the entire Italian peninsula. Modern transmission operators — Italy's Terna among them — now run exactly this kind of MILP-based coordination to make sure maintenance outages never create that kind of hidden, compounded exposure. This coordination is also increasingly tied to live control-center data and the concepts behind [smart grid optimization](/en/notes/smart-grid-optimization/).

## Research and Academic Opportunities

There's substantial room to extend this baseline model. Equipment failure rates are uncertain in practice, which motivates stochastic formulations over a deterministic one. Co-optimizing maintenance scheduling jointly with Unit Commitment captures the operational cost impact of taking a line out, rather than treating maintenance timing and dispatch as separate problems. Multi-period extensions that span a full year with seasonal demand variation, integration with maintenance-crew routing and travel time between sites, and scalability work for networks with many thousands of assets are all active, publishable directions.

## Implementation in Python

```python
import pyomo.environ as pyo

assets = ["L1", "L2", "L3", "L4", "L5"]
periods = list(range(1, 9))  # planning horizon: 8 weeks
urgency = {"L1": 5, "L2": 3, "L3": 4, "L4": 2, "L5": 5}
crew_needed = {"L1": 1, "L2": 2, "L3": 1, "L4": 1, "L5": 2}
crew_capacity = {t: 2 for t in periods}

# equipment pairs that, per power-flow analysis, are unsafe to take out simultaneously
incompatible_pairs = [("L1", "L2"), ("L3", "L4"), ("L2", "L5")]

model = pyo.ConcreteModel()
model.x = pyo.Var(assets, periods, domain=pyo.Binary)

def schedule_once(m, l):
    return sum(m.x[l, t] for t in periods) == 1
model.schedule_once = pyo.Constraint(assets, rule=schedule_once)

def crew_limit(m, t):
    return sum(crew_needed[l] * m.x[l, t] for l in assets) <= crew_capacity[t]
model.crew_limit = pyo.Constraint(periods, rule=crew_limit)

def n1_security(m, l1, l2, t):
    return m.x[l1, t] + m.x[l2, t] <= 1
model.n1_security = pyo.Constraint(incompatible_pairs, periods, rule=n1_security)

model.obj = pyo.Objective(
    expr=sum(urgency[l] * t * model.x[l, t] for l in assets for t in periods),
    sense=pyo.minimize,
)

pyo.SolverFactory("appsi_highs").solve(model)
for l in assets:
    for t in periods:
        if model.x[l, t].value > 0.5:
            print(l, "scheduled for maintenance in week", t)
```

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

Maintenance planning works on the existing grid; deciding which new lines to build is the separate [transmission expansion planning (TEP)](/en/notes/transmission-expansion-planning-milp/) problem.

## Frequently Asked Questions

<h3>How is this different from emergency repairs?</h3>
<p>This model schedules *preventive* maintenance — planned outages chosen weeks or months in advance, where the whole point of the optimization is to pick the safest and least disruptive timing. An emergency repair happens after an unplanned failure, with no scheduling choice involved: the equipment is already out, and the task becomes restoring service as fast as possible rather than optimizing when to start.</p>

<h3>Does this model only apply to large transmission networks?</h3>
<p>No — the same structure applies at the distribution level too, just at a smaller scale with fewer assets and shorter planning horizons. Any network operator juggling limited crews, a maintenance backlog, and a reliability constraint it cannot violate can use the same formulation. For a deeper treatment of planning models like this, see the <a href="/courses/advanced-power-system/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Advanced Power Systems</a> course.</p>

<h3>How long does it take to generate the N-1 incompatible-pairs set?</h3>
<p>That depends heavily on network size: it requires running a contingency analysis (typically DC-OPF-based) across many candidate outage combinations, which can range from seconds for a small test network to a significant offline computation for a large real-world grid. It is normally done once per planning cycle, well before the scheduling MILP itself is solved. If you have a specific network and want help setting this up, you can raise the details through the <a href="/en/services/" style="color:#2563EB; font-weight:bold;">services</a> page.</p>
