---
title: "Production Scheduling With Varying Daily Capacity in CP-SAT"
description: "Each order occupies the kiln for several consecutive days and daily capacity varies. We model and solve this resource-constrained schedule with CP-SAT."
pubDate: 2026-12-06
author: "dr-soroudi"
minimalImage: "./brick-schedule-mini.webp"
minimalImageAlt: "Minimal chart of several production orders scheduled along kiln days"
image: "./brick-factory-scheduling.webp"
imageAlt: "Brick kiln with daily capacity bars and production orders scheduled over consecutive days"
tags: ["Production Scheduling", "CP-SAT", "OR-Tools", "Pyomo", "Integer Programming", "GAMS"]
---

Suppose a brick factory has several production orders. Each order must occupy the kiln for several **consecutive** days, not one scattered day here and another there, and each day it is active it uses part of the kiln's daily capacity. So far this resembles many classic scheduling problems. But there is a real complication: the kiln's capacity **differs every day**. One day it may be zero because of maintenance; another day it may be low because of a staff shortage. The question is: when should each order start so that no day exceeds that day's capacity?

## Why This Differs From Ordinary Scheduling

In many classic scheduling problems, each job takes a resource (say, a machine) once and that is it. Here there are two simultaneous layers: we must decide **when** each order starts, and we must account for the fact that, while running, each order uses a fixed "consumption rate" from that day's capacity. The sum of these rates over all orders active on a day must not exceed that day's capacity. In the optimization literature this structure is close to **resource-constrained scheduling**, with one important difference: the resource capacity is not fixed but changes over the horizon.

That small difference has big consequences. The problem cannot be handled with a simple capacity constraint such as "at most 2 orders at the same time". Instead, for **each day** we must check which orders are active and compare their total consumption with that day's capacity. The same pattern appears in scheduling production lines with periodic maintenance, planning power plants that are offline on some days for maintenance, and even scheduling operating rooms where nurse capacity differs between shifts.

## Mathematical Formulation

The horizon consists of days $d \in \{0, 1, \dots, H-1\}$. The set of orders is $O$; each order $o \in O$ has a daily consumption rate $r_o$ and a fixed duration $\ell_o$ (the number of consecutive days it must run). The capacity of each day is given by the parameter $c_d$.

We define two families of binary variables:

$$
\text{start}_{o,d} \in \{0,1\} \quad \text{(order } o \text{ starts on day } d\text{)}

$$

$$

\text{occupy}_{o,d} \in \{0,1\} \quad \text{(order } o \text{ is active on day } d\text{)}

$$

**Constraint 1: each order has exactly one start day:**

$$

\sum_{d} \text{start}_{o,d} = 1 \quad \forall o \in O

$$

**Constraint 2: linking start to occupancy.** If order $o$ starts on day $d$, occupancy must be recorded for all of the next $\ell_o$ days:

$$

\text{occupy}_{o,d'} \geq \text{start}_{o,d} \quad \forall d \leq d' \leq d+\ell_o-1

$$

**Constraint 3: actual run length.** The total number of occupied days must equal the order's duration exactly:

$$

\sum_{d} \text{occupy}_{o,d} = \ell_o \quad \forall o \in O

$$

**Constraint 4: daily capacity.** On each day, the total consumption of active orders must not exceed that day's capacity:

$$

\sum_{o \in O} r_o \cdot \text{occupy}_{o,d} \leq c_d \quad \forall d

$$

These four families of constraints are exactly what is implemented in the Python/CP-SAT code.

## A Common Modeling Pitfall

The most common mistake in implementing this model is filtering the `occupy` variable incorrectly. It is tempting to think that because `start_{o,d}` only makes sense for days on which the order can start (that is, $d + \ell_o - 1 \leq H-1$), `occupy` should be filtered by the same condition. That is wrong. The variable `occupy_{o,d}` must be defined for **every** day of the horizon, for every order, because an order that starts late may stay active until the last days of the horizon, even if those last days are not "valid start days" themselves.

If that wrong filter is applied, then when the code looks up `occupy[(o, d2)]` for the final days and does not find it, it is usually replaced by a default of zero. The result is a constraint such as $0 \geq \text{start}_{o,d}$ that silently forbids any long order from starting in the middle of the horizon or later, and when the early days are unavailable because of low or zero capacity, the whole model is declared **infeasible for no real reason**. This kind of bug is especially nasty because the model and its constraints look perfectly reasonable. The guide to [diagnosing infeasible models](/en/notes/infeasible-model-diagnosis/) covers how to track down problems like this.

## Implementing It in Python and Drawing the Schedule

The full model with OR-Tools CP-SAT:

```python
from ortools.sat.python import cp_model
import matplotlib.pyplot as plt

H = 11
orders = {
    "A": (2, 1),  # (daily consumption rate, duration in days)
    "B": (1, 4),
    "C": (1, 4),
    "D": (1, 2),
    "E": (2, 4),
}
capacity = [2, 1, 0, 1, 1, 3, 3, 3, 3, 3, 1]

model = cp_model.CpModel()
days = list(range(H))

start = {(o, d): model.NewBoolVar(f"start_{o}_{d}")
         for o in orders for d in days if H - d >= orders[o][1]}
occupy = {(o, d): model.NewBoolVar(f"occupy_{o}_{d}")
          for o in orders for d in days}  # no incorrect filter — defined for all days

for (o, d), v in start.items():
    for d2 in days:
        if d <= d2 <= d + orders[o][1] - 1:
            model.Add(occupy[(o, d2)] >= v)

for d in days:
    expr = [orders[o][0] * occupy[(o, d)] for o in orders]
    model.Add(sum(expr) <= capacity[d])

for o in orders:
    model.Add(sum(occupy[(o, d)] for d in days) == orders[o][1])
    model.AddExactlyOne(start[(o, d)] for d in days if (o, d) in start)

solver = cp_model.CpSolver()
solver.parameters.max_time_in_seconds = 20
status = solver.Solve(model)
print(solver.StatusName(status))
```

For each order, the output gives exactly one start day and the corresponding occupancy interval. To visualize it, we draw a simple Gantt chart with matplotlib: days on the horizontal axis, orders on the vertical axis and a light background bar showing each day's capacity, so you can quickly see which days are fully used and cannot fit another order.

The model is not tied to OR-Tools/CP-SAT. The same model can be written in **Pyomo**, with the same four families of constraints, using `ConstraintList` and `Var` instead of `NewBoolVar`:

```python
from pyomo.environ import (
    ConcreteModel, Set, Param, Var, Binary, Objective,
    ConstraintList, Constraint, SolverFactory, value
)

H = 11
orders = {
    "A": (2, 1),
    "B": (1, 4),
    "C": (1, 4),
    "D": (1, 2),
    "E": (2, 4),
}
capacity = [2, 1, 0, 1, 1, 3, 3, 3, 3, 3, 1]
days = list(range(H))

m = ConcreteModel()
m.O = Set(initialize=orders.keys())
m.D = Set(initialize=days)

# only days where a start is actually feasible
valid_start = [(o, d) for o in orders for d in days if H - d >= orders[o][1]]

m.start = Var(valid_start, domain=Binary)
m.occupy = Var(m.O, m.D, domain=Binary)  # no filter — for all days (the common pitfall above)

m.link = ConstraintList()
for (o, d) in valid_start:
    for d2 in days:
        if d <= d2 <= d + orders[o][1] - 1:
            m.link.add(m.occupy[o, d2] >= m.start[o, d])

m.duration = ConstraintList()
for o in orders:
    m.duration.add(sum(m.occupy[o, d] for d in days) == orders[o][1])

m.capacity_con = ConstraintList()
for d in days:
    m.capacity_con.add(
        sum(orders[o][0] * m.occupy[o, d] for o in orders) <= capacity[d]
    )

m.one_start = ConstraintList()
for o in orders:
    m.one_start.add(sum(m.start[o, d] for d in days if (o, d) in valid_start) == 1)

m.obj = Objective(expr=0)  # feasibility-only problem

solver = SolverFactory("cbc")
result = solver.solve(m, tee=False)

for o in orders:
    st = [d for d in days if (o, d) in valid_start and value(m.start[o, d]) > 0.5]
    occ = [d for d in days if value(m.occupy[o, d]) > 0.5]
    print(o, "start:", st, "occupy:", occ)
```

The logic is exactly the same four constraints; the only difference is how variables and constraints are defined in Pyomo (`ConstraintList`) versus adding them directly in CP-SAT (`model.Add`). The choice usually depends on your solver: CP-SAT is often faster for combinatorial problems like this, while Pyomo makes it easy to switch between solvers (CBC, HiGHS, Gurobi) without changing the model.

```python
plt.bar(days, capacity, width=0.5, alpha=0.2, color="gold", zorder=-1)
for i, o in enumerate(orders):
    occ = [d for d in days if solver.Value(occupy[(o, d)]) > 0]
    plt.plot([min(occ), max(occ)], [i, i], lw=3 * orders[o][0])
plt.yticks(range(len(orders)), orders.keys())
plt.grid()
plt.show()
```

Here is the actual output of this code. The light yellow bars in the background show each day's capacity; the colored lines show each order's occupancy interval:

![Gantt chart of orders A to E on the day axis, with yellow bars showing the kiln's daily capacity](./brick-schedule-gantt.webp)

## The Same Model in GAMS

If you also work with GAMS, or just want to see the model in another format, the same four families of constraints and the same logic can be written in a GAMS block:

```gams
Sets
  o      'orders'  / A, B, C, D, E /
  d      'days'    / d0*d10 /;
Alias (d,d2);

Parameter dnum(d); dnum(d) = ord(d) - 1;

Parameters
  rate(o) 'daily consumption rate' / A 2, B 1, C 1, D 1, E 2 /
  dur(o)  'duration in days'       / A 1, B 4, C 4, D 2, E 4 /
  cap(d)  'daily capacity'
          / d0 2, d1 1, d2 0, d3 1, d4 1, d5 3, d6 3, d7 3, d8 3, d9 3, d10 1 /;

Binary Variables
  start(o,d)    'order o starts on day d'
  occupy(o,d)   'order o is running on day d';
Variable dummy;

start.fx(o,d)$(dnum(d) + dur(o) > card(d)) = 0;

Equations
  eq_link(o,d,d2)
  eq_duration(o)
  eq_capacity(d)
  eq_onestart(o)
  eq_obj;

eq_link(o,d,d2)$(dnum(d2) >= dnum(d) and dnum(d2) <= dnum(d) + dur(o) - 1)..
    occupy(o,d2) =g= start(o,d);

eq_duration(o)..
    sum(d, occupy(o,d)) =e= dur(o);

eq_capacity(d)..
    sum(o, rate(o)*occupy(o,d)) =l= cap(d);

eq_onestart(o)..
    sum(d, start(o,d)) =e= 1;

eq_obj.. dummy =e= 0;

Model brickSchedule / all /;
Solve brickSchedule using MIP minimizing dummy;

Parameter startDay(o);
startDay(o) = sum(d, dnum(d)*start.l(o,d));
display startDay, occupy.l;
```

That said, if you are just starting out, our recommendation is to learn Python rather than GAMS. Python is free and open source, has a much larger community, and the same model can be written with libraries such as OR-Tools or Pyomo, with no license worries, and run on any system. The note on [why switch from GAMS to Python](/en/notes/gams-to-python-why-switch/) explains the trade-offs in more detail.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>Why use two families of variables (start and occupy) instead of a built-in CP-SAT interval variable?</h3>
<p>OR-Tools has the native <code>NewIntervalVar</code> and the <code>AddCumulative</code> constraint for this kind of problem, and with fixed capacity that is the simplest route. But when capacity differs every day, as in this example, explicit day-by-day start/occupy variables give more control and readability and make it easier to add other custom constraints, such as priorities between orders.</p>

<h3>If the model is declared infeasible, where should I start?</h3>
<p>First check whether the occupy variable is defined for every day of the horizon or has been filtered by mistake; that is the most common cause. Next, compare the total resource need (rate × duration of each order) with the total capacity of the horizon. If it is very close to or above total capacity, the model may genuinely be on the edge of feasibility.</p>

<h3>Can an objective be added to this model?</h3>
<p>Yes. The current version is feasibility-only, but you can add an objective such as minimizing the last finish day (makespan) or maximizing use of spare capacity. If more than one objective matters at the same time, for example low makespan and a balanced load across days, the <a href="/en/notes/epsilon-constraint-bi-objective/" style="color:#2563EB; font-weight:bold;">epsilon-constraint method</a> is the tool for mapping the Pareto front between them.</p>

<h3>Where should I start learning this kind of modeling?</h3>
<p>The <a href="/courses/optimization-modeling/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Optimization Modeling</a> course (in Persian) teaches how to build scheduling and assignment models like this with OR-Tools from the ground up.</p>
