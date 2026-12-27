---
title: "Data Center Energy Flexibility Optimization: Shifting Load"
description: "A MILP model shifts deferrable data center jobs to cheaper electricity hours, factoring in the power cap and cooling overhead (PUE), without hurting SLAs."
pubDate: 2026-12-27
author: "dr-soroudi"
minimalImage: "./data-centre-energy-flexibility-optimization_mini.webp"
minimalImageAlt: "A data center server rack icon beside a shift arrow from a red point to a green point"
image: "./data-centre-energy-flexibility-optimization.webp"
imageAlt: "A data center server rack and a cooling icon beside an electricity price timeline, with a background job shifting from peak to off-peak hours"
tags: ["Energy Flexibility", "Data Center", "Demand Response", "MILP", "Power Systems", "Optimization"]
---

Picture a data center answering thousands of user requests at once, while also running hundreds of background jobs. Some of these jobs, like training machine learning models or running nightly batch pipelines, carry deadlines. But exactly which hour they run in rarely matters. Data center energy flexibility optimization turns that timing freedom into real economic advantage.

## Why This Problem Matters

Data centers' worldwide electricity use is a fast-growing share of total power demand. A large part of that power goes to cooling equipment, not to computation itself. Power Usage Effectiveness, or PUE, measures exactly that cooling overhead. Every extra kilowatt of compute power usually drags along a few tenths of a kilowatt of extra cooling power.

A company like Google, in its carbon-intelligent computing program, faces exactly this problem. Some deferrable compute loads, like video processing or batch data analysis, get shifted to hours when the grid's carbon intensity is lower. Swap the carbon target for an electricity-price target, and the same logic turns directly into cost savings.

This problem differs from ordinary industrial [demand response scheduling](/en/notes/demand-response-scheduling-milp/) in its cooling overhead structure and its live-user service-level commitment. Live traffic can never be delayed; only background load has room to shift.

## Framing the Problem

Divide the planning horizon into discrete time periods, say one hour each. In every period, a fixed, non-deferrable baseline load serves live traffic at that exact moment. Alongside it, several deferrable compute jobs sit in a queue.

Each job has an allowed execution window: an earliest start time and a latest finish time. Its total energy requirement is also known in advance. A model-training job, say, must consume a set amount of energy in total before it finishes.

The model must decide how much power each job draws in every hour of its allowed window. The main constraint is a cap on total power drawn from the grid. That cap comes from both the electricity contract and the cooling capacity.

## Mathematical Formulation

Let time periods be $t=1,\ldots,T$ and deferrable jobs be $j=1,\ldots,J$. Here $b_t$ is the non-deferrable baseline load in period $t$. $x_{j,t}$ is the decision variable: the power assigned to job $j$ in period $t$. The $\text{PUE}$ factor adds cooling overhead on top of net compute power. The objective minimizes total electricity cost:

$$
\min \sum_{t=1}^{T} c_t \cdot \text{PUE} \cdot \left(b_t + \sum_{j=1}^{J} x_{j,t}\right) \Delta t
$$

Every job must receive exactly its total energy requirement, within its own allowed window:

$$
\sum_{t=r_j}^{d_j} x_{j,t} \, \Delta t = E_j \qquad \forall j
$$

Power assigned to each job is bounded, and only allowed inside that job's own window:

$$
0 \le x_{j,t} \le P_j^{max} \ \text{for} \ t \in [r_j, d_j], \qquad x_{j,t} = 0 \ \text{otherwise}
$$

In every period, total power drawn from the grid must not exceed the contract cap and the cooling capacity:

$$
\text{PUE} \cdot \left(b_t + \sum_{j=1}^{J} x_{j,t}\right) \le P^{cap} \qquad \forall t
$$

This cap constraint is exactly where a large data center with several neighboring server halls shows its real advantage. Deferrable jobs from different halls can compete, or coordinate, for a share of that one shared cap.

![Comparing immediate execution of a background job at peak price against optimal scheduling at off-peak hours](./data-centre-energy-flexibility-optimization-mid.webp)

## A Numerical Example

Consider one batch job that must finish within an eight-hour window. This job needs a total of 200 kWh of compute energy. Its maximum allowed power is 50 kW, and the data center's PUE factor is 1.3. Electricity costs $0.24/kWh during the first four hours of that window, and $0.10/kWh during the last four hours.

If this job runs immediately, with no smart scheduling, all of its energy gets consumed in those first, expensive four hours. That is the default behavior of many simple queueing systems. If a MILP model is allowed to shift it toward the cheaper hours, the result looks very different:

| Scenario | Job's energy cost |
|---|---|
| Immediate execution (peak hours) | $62.40 |
| Optimized scheduling (off-peak hours) | $26.00 |

Just by shifting when one background job runs, its energy cost drops to well under half. This drop happens without any change to hardware or to user-facing service quality. Across hundreds of similar jobs over a month, that saving becomes a substantial figure.

## Room for Academic Work

One clear research direction combines this model with uncertainty. Deadlines for background jobs are often not known precisely in advance, and electricity prices are also only available as a forecast. Combining this model with [rolling horizon optimization](/en/notes/rolling-horizon-battery-optimization/) is one natural way to handle that uncertainty.

A second direction coordinates several geographically distributed data centers. If one company runs several data centers across different time zones and price regions, the problem takes on a new shape. It becomes a job-routing problem across locations, not just scheduling within one site.

A third direction adds more precise thermal constraints. This model assumes a fixed PUE factor, but in reality it fluctuates with ambient temperature and instantaneous load. Modeling that dependency pushes the problem closer to a nonlinear program.

## Python Implementation

This model is a simple linear program with a few structured constraints, and it needs no commercial solver. [Pyomo](https://www.pyomo.org/) or [PuLP](https://coin-or.github.io/pulp/), together with the open-source [HiGHS](https://highs.dev/) solver, solve this model in seconds, even for hundreds of simultaneous jobs.

A basic model skeleton in Pyomo starts like this:

```python
from pyomo.environ import *

m = ConcreteModel()
m.T = RangeSet(1, 24)            # hours in the planning horizon
m.J = Set(initialize=jobs)        # deferrable jobs
m.x = Var(m.J, m.T, within=NonNegativeReals)

def energy_rule(m, j):
    return sum(m.x[j, t] for t in window[j]) == E[j]
# the facility's total power cap constraint is defined the same way
```

The rest of the constraints and the objective are written the same way. The [Advanced Power Systems](/courses/advanced-power-system/) course covers this kind of flexible-demand modeling in full.

## Conclusion

Data center energy flexibility optimization turns background jobs' timing freedom into real savings. The model only shifts deferrable jobs' power within their own allowed windows; live user traffic stays untouched. The result is a lower electricity bill, and sometimes a smaller carbon footprint, with no new hardware investment at all.

## Frequently Asked Questions

<h3>How is this different from industrial demand response scheduling?</h3>
<p>Here, cooling overhead (PUE) and the service-level commitment to live user traffic are both built into the model. Ordinary industrial demand response usually carries no such overhead.</p>

<h3>Does this model only apply to machine learning training jobs?</h3>
<p>No. Any background job with a flexible deadline, from data backups to batch video processing, can be modeled with this same structure.</p>

<h3>Which course covers this kind of flexible-demand modeling in more depth?</h3>
<p>The <a href="/courses/advanced-power-system/" style="color:#2563EB; font-weight:bold;">Advanced Power Systems</a> course covers exactly this kind of flexible-demand and energy-storage modeling.</p>

<h3>Can this model be implemented for our own specific data center?</h3>
<p>Yes. The PUE factor, the contracted power cap, and the job structure all need to be fit to each data center's own infrastructure. To design that implementation, reach out through our <a href="/consultation/" style="color:#2563EB; font-weight:bold;">consultation</a> page.</p>

<!-- Paired with the Persian version: potential/data-centre-energy-flexibility-optimization/data-centre-energy-flexibility-optimization.md (same slug). This English file is a courtesy translation, not part of the site's publishing schema. -->
