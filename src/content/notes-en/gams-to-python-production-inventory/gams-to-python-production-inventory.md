---
title: "From GAMS to Python: Multi-Period Production and Inventory Planning"
description: "Translate a multi-period, multi-product lot-sizing model with a shared production line from GAMS to Pyomo, including the special handling that time-indexed constraints need."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./gams-to-python-production-inventory_mini.webp"
minimalImageAlt: "GAMS code translating into Pyomo code, above a production line producing two products across four time periods with carried-over inventory"
image: "./gams-to-python-production-inventory.webp"
imageAlt: "A bar chart of production and carryover inventory for two products across four periods, with a shared setup indicator below each period"
tags: ["Optimization", "Python", "GAMS", "Pyomo", "Production Planning", "Inventory", "MILP", "Lot Sizing"]
---

A capacitated, multi-period, multi-product production and inventory planning model decides, for each product and each time period, how much to produce and how much inventory to carry forward — while respecting a shared production capacity and a fixed setup cost each time a product line is started up. It's one of the most common MILP structures in manufacturing, and also one of the easiest to translate incorrectly from GAMS to Python, because of how heavily it leans on *time period ordering*, something GAMS handles implicitly and Python does not.

This note works through the full model, side by side with its companions on [supply chain network design](/en/notes/gams-to-python-supply-chain-network/) and [supplier selection](/en/notes/gams-to-python-supplier-selection/), and spends extra time on the parts of the translation that most often go wrong.

## The Mathematical Formulation

**Sets**

- $p \in P$: products
- $t \in T$: time periods, ordered $t_1, t_2, \ldots, t_n$

**Parameters**

- $h_p$: holding cost per unit of product $p$ carried from one period to the next
- $s_p$: fixed setup cost incurred whenever product $p$ is produced in a period
- $\text{cap}_t$: shared production capacity available in period $t$
- $d_{p,t}$: demand for product $p$ in period $t$

**Decision variables**

- $x_{p,t} \ge 0$: quantity of product $p$ produced in period $t$
- $I_{p,t} \ge 0$: ending inventory of product $p$ at the end of period $t$
- $y_{p,t} \in \{0, 1\}$: 1 if product $p$ is produced (set up) in period $t$

**Objective: minimize holding and setup cost**

$$
\min \sum_p \sum_t h_p \, I_{p,t} + \sum_p \sum_t s_p \, y_{p,t}
$$

**Constraints**

Inventory balance — what carries in, plus what's produced, equals what's sold, plus what carries out:

$$
I_{p,t-1} + x_{p,t} = d_{p,t} + I_{p,t} \quad \forall p, t
$$

Shared production capacity across all products in a period:

$$
\sum_p x_{p,t} \le \text{cap}_t \quad \forall t
$$

Setup linking, via a tight big-M — production can only happen in a period where the line was set up for that product, and the bound should be the tightest valid one, not an arbitrarily large number:

$$
x_{p,t} \le M_{p,t} \, y_{p,t} \quad \forall p, t
$$

A loose, arbitrary $M_{p,t}$ (say, a huge constant used everywhere) technically keeps the constraint correct but weakens the LP relaxation and can slow the solve substantially. $M_{p,t}$ should instead be the tightest valid upper bound on $x_{p,t}$ — in this case, the total remaining demand for product $p$ from period $t$ onward, since there's never a reason to produce more than that in a single period.

The inventory balance constraint needs a boundary condition: in the first period, $I_{p,t-1}$ doesn't exist, so it's replaced with a given starting inventory (often zero).

## The GAMS Code

```gams
SETS
    p products / prodA, prodB /
    t periods / t1*t4 /;

PARAMETERS
    h(p) holding cost
        / prodA 2, prodB 3 /
    s(p) setup cost
        / prodA 500, prodB 400 /
    cap(t) shared production capacity
        / t1 300, t2 300, t3 300, t4 300 /
    initInv(p) starting inventory
        / prodA 0, prodB 0 /;

TABLE dem(p,t) demand
           t1    t2    t3    t4
  prodA    90   140   105   180
  prodB    65    50    95    60;

VARIABLES
    z total cost;

POSITIVE VARIABLES
    x(p,t) production quantity
    inv(p,t) ending inventory;

BINARY VARIABLES
    y(p,t) 1 if product p is set up in period t;

EQUATIONS
    obj
    balance(p,t)
    cap_eq(t)
    link(p,t);

obj..               z =e= sum((p,t), h(p)*inv(p,t)) + sum((p,t), s(p)*y(p,t));

balance(p,t)$(ord(t) eq 1)..
                    initInv(p) + x(p,t) =e= dem(p,t) + inv(p,t);

balance(p,t)$(ord(t) gt 1)..
                    inv(p,t-1) + x(p,t) =e= dem(p,t) + inv(p,t);

cap_eq(t)..         sum(p, x(p,t)) =l= cap(t);

link(p,t)..         x(p,t) =l= sum(tt$(ord(tt) ge ord(t)), dem(p,tt)) * y(p,t);

MODEL ppip /all/;
SOLVE ppip USING MIP MINIMIZING z;

DISPLAY x.l, inv.l, y.l, z.l;
```

Two things stand out here. First, the `balance` equation is split into two cases using `$(ord(t) eq 1)` and `$(ord(t) gt 1)` — GAMS's way of saying "the first period is special, because there's no previous period to pull inventory from." Second, the `link` equation's right-hand side sums demand over *all periods from $t$ onward* (`tt$(ord(tt) ge ord(t))`), which is exactly the tight big-M described above: nothing is gained by producing more than everything that will ever be demanded from this point forward.

## Translating Line by Line

| GAMS | Pyomo | Note |
|---|---|---|
| `t / t1*t4 /` with `ord(t)` | `T = ['t1', 't2', 't3', 't4']` as an explicit, ordered Python list | GAMS sets are ordered by declaration; a Python `list` preserves that order, a plain `set` does not |
| `ord(t)` | `T.index(t)` | Gets the zero-based position of `t` within the ordered list |
| `t-1` (previous period reference) | a small `prev_period(t)` helper function | There's no built-in "subtract one from a set member" in Python — it has to look up the index and step back by one |
| `balance(p,t)$(ord(t) eq 1)` vs `$(ord(t) gt 1)` | an `if` branch inside the constraint rule function | The two GAMS equation definitions become two branches of one Python function |
| `sum(tt$(ord(tt) ge ord(t)), dem(p,tt))` | a list comprehension filtering on index comparison | `sum(dem[p, tt] for tt in T if T.index(tt) >= T.index(t))` |

## The Pyomo Code

```python
from pyomo.environ import (
    ConcreteModel, Set, Var, Objective, Constraint,
    NonNegativeReals, Binary, minimize, SolverFactory
)

model = ConcreteModel()

P = ['prodA', 'prodB']
T = ['t1', 't2', 't3', 't4']  # order matters -- this is a list, not a set

model.P = Set(initialize=P)
model.T = Set(initialize=T, ordered=True)

h = {'prodA': 2, 'prodB': 3}
s = {'prodA': 500, 'prodB': 400}
cap = {'t1': 300, 't2': 300, 't3': 300, 't4': 300}
init_inv = {'prodA': 0, 'prodB': 0}

dem = {
    ('prodA', 't1'): 90, ('prodA', 't2'): 140, ('prodA', 't3'): 105, ('prodA', 't4'): 180,
    ('prodB', 't1'): 65, ('prodB', 't2'): 50, ('prodB', 't3'): 95, ('prodB', 't4'): 60,
}

def prev_period(t):
    """Equivalent of GAMS's t-1: the period immediately before t, or None if t is first."""
    idx = T.index(t)
    return T[idx - 1] if idx > 0 else None

model.x = Var(model.P, model.T, within=NonNegativeReals)
model.inv = Var(model.P, model.T, within=NonNegativeReals)
model.y = Var(model.P, model.T, within=Binary)

model.obj = Objective(
    expr=sum(h[p] * model.inv[p, t] for p in P for t in T)
         + sum(s[p] * model.y[p, t] for p in P for t in T),
    sense=minimize,
)

def balance_rule(model, p, t):
    prev = prev_period(t)
    if prev is None:
        # first period: pull from the given starting inventory, not from a previous period
        return init_inv[p] + model.x[p, t] == dem[p, t] + model.inv[p, t]
    return model.inv[p, prev] + model.x[p, t] == dem[p, t] + model.inv[p, t]
model.balance = Constraint(model.P, model.T, rule=balance_rule)

def cap_rule(model, t):
    return sum(model.x[p, t] for p in P) <= cap[t]
model.cap_eq = Constraint(model.T, rule=cap_rule)

def link_rule(model, p, t):
    remaining_demand = sum(dem[p, tt] for tt in T if T.index(tt) >= T.index(t))
    return model.x[p, t] <= remaining_demand * model.y[p, t]
model.link = Constraint(model.P, model.T, rule=link_rule)

solver = SolverFactory('cbc')
results = solver.solve(model)
```

![Inventory carried from period t-1 into period t, with production flowing in and demand flowing out, tied together by the balance equation I(p,t-1) + x(p,t) = d(p,t) + I(p,t)](./gams-to-python-production-inventory-mid.webp)

## Subtle Differences That Cause Bugs

- **Time periods need an explicit, ordered list — not an unordered set.** This is the single most important difference in this model. If `T` is built as a Python `set` (or dict keys are iterated without guaranteed order in an older Python version), `prev_period(t)` and the remaining-demand filter both break silently, because "previous" and "from here onward" stop meaning anything consistent. Always keep the period sequence as a `list` (or a Pyomo `Set` with `ordered=True`), never a plain set.
- **The first-period special case is the most common source of a `KeyError`.** It's tempting to write `balance_rule` as a single expression without the `if prev is None` branch, which works fine for every period except the first — where `prev_period(t)` returns `None` and indexing `model.inv[p, None]` crashes. GAMS's `$(ord(t) eq 1)` filter handles this invisibly; Python needs the boundary case written out by hand.
- **A loose big-M slows the solver down even when the model is "correct."** Using one large constant for every $M_{p,t}$ (instead of the tight remaining-demand bound) doesn't change what's feasible, but it drastically weakens the LP relaxation that the branch-and-bound solver relies on, which can turn a sub-second solve into a slow one as the model grows. This is worth checking any time a translated model solves correctly but noticeably slower than its GAMS counterpart. See [linearizing binary products](/en/notes/linearizing-binary-products/) for more on getting big-M constraints tight rather than merely correct.
- **A conditional sum over a time subset needs to be rewritten explicitly.** GAMS's `sum(tt$(ord(tt) ge ord(t)), ...)` folds a filter directly into the summation syntax. Pyomo has no equivalent shorthand — the filter has to become an explicit `if` clause inside a Python comprehension, as shown in `link_rule` above. Forgetting the filter (and simply summing over all of `T`) silently computes a bound that includes demand from *before* period $t$, which is never a harmless accident — it directly changes what the model allows.

## Why This Matters in Practice

Multi-period lot sizing with setup costs is at the core of production scheduling for any manufacturer running multiple products on shared equipment. [Unilever](https://www.unilever.com/) has discussed using this class of model — balancing changeover costs against inventory holding costs across its manufacturing network — to decide production sequences and batch sizes across its plants, at a scale involving many more products and a much finer time grid than the four periods used here for illustration.

## Taking This Further: Academic and Research Extensions

- **Sequence-dependent setup times.** In the model above, a setup cost $s_p$ is paid once per product per period, independent of what was produced just before. In practice, switching from product A to product B on the same line often takes longer (and costs more) than switching from B to A, or than staying on the same product. Capturing this requires tracking the *sequence* of products within a period, not just which products are produced — a meaningfully harder scheduling problem, related to the ideas in [job-shop scheduling with CP-SAT](/en/notes/job-shop-scheduling-cp-sat/).
- **Stochastic or robust demand.** The demand table `dem(p,t)` above is treated as known with certainty. A more realistic model treats future-period demand as uncertain, either through a stochastic program with demand scenarios or a robust formulation that protects against a bounded set of possible demand realizations — see [uncertainty modeling](/en/notes/uncertainty-modeling-note/) for the general approaches.
- **Rolling horizon planning.** Rather than solving the full four-period problem once, a rolling-horizon approach re-solves a sliding window (say, four periods) every time a new period's actual demand becomes known, committing only to the near-term decisions and re-optimizing the rest as new information arrives. This is closer to how production planning is actually run in most plants.

## Solving It in Python

This model solves quickly with [Pyomo and an open-source solver](/en/notes/pyomo-solvers/) like CBC at the scale shown here. As the number of products and periods grows — particularly with finer time grids, such as daily rather than weekly periods — the number of binary setup variables grows with it, and it's worth watching solve time closely. For larger instances, Google's OR-Tools (and its CP-SAT solver in particular) is often a good alternative to try, since lot-sizing and scheduling problems with many binary setup decisions sometimes solve faster as constraint programs than as MILPs.

If you need [help with an optimization project](/en/services/) of your own, or want to learn <a href="/courses/optimization-modeling/" hreflang="fa" style="color:#2563EB; font-weight:bold;">mathematical modeling</a> from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>Why is the big-M in the setup-linking constraint set to the remaining demand instead of just one large fixed number?</h3>
<p>Because a loose big-M weakens the relaxation the solver works with at every node of its branch-and-bound search, even though it doesn't change which solutions are feasible. The remaining-demand bound is the tightest valid value: producing more than everything that will ever be demanded from period $t$ onward in a single period would never make sense, so that sum is a safe and much tighter upper bound on $x_{p,t}$ than an arbitrary constant. See <a href="/en/notes/linearizing-binary-products/">linearizing binary products</a> for the same idea applied more generally.</p>

<h3>What happens if I forget to handle the first period as a special case?</h3>
<p>In GAMS, nothing breaks, because the `$(ord(t) eq 1)` filter handles it transparently. In a direct Python translation without that check, looking up `prev_period('t1')` returns `None`, and trying to index a variable with it raises a `KeyError` or similar error immediately — which is at least a loud, visible failure rather than a silent wrong answer. The fix is to explicitly branch on whether a previous period exists, as shown in `balance_rule` above.</p>

<h3>Can this model be extended to more than one production line?</h3>
<p>Yes, by adding a set of lines/machines and either assigning each product to a specific line in advance (simplest) or adding an extra index to $x$, $y$, and the capacity constraint so that the model also decides which line produces which product in which period. That additional assignment decision is itself a binary variable, which pushes the model toward the structure used in <a href="/en/notes/job-shop-scheduling-cp-sat/">job-shop scheduling</a> once sequencing within a line also matters.</p>
