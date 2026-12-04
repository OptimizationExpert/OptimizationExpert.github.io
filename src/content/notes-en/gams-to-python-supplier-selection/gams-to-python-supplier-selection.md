---
title: "From GAMS to Python: Supplier Selection and Order Allocation"
description: "Translate a supplier selection and order allocation model with a global quality constraint from GAMS to Pyomo, and the easy-to-miss mistakes in doing so."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./gams-to-python-supplier-selection_mini.webp"
minimalImageAlt: "GAMS code translating into Pyomo code, above suppliers shipping parts into a warehouse that splits them toward two part types"
image: "./gams-to-python-supplier-selection.webp"
imageAlt: "A GAMS model translated into a Python (Pyomo) model, above a supplier selection and order allocation diagram: three suppliers, one selected out, feeding a plant subject to a minimum quality requirement"
tags: ["Optimization", "Python", "GAMS", "Pyomo", "Sourcing", "Procurement", "MILP", "Supplier Selection"]
---

Which suppliers should a company use, and how much should it order from each? Supplier selection and order allocation models answer exactly this, balancing purchase cost, a fixed cost of engaging each supplier, and a minimum acceptable quality level across everything purchased. It shares its core structure with [supply chain network design](/en/notes/gams-to-python-supply-chain-network/) — a binary "select" decision linked to continuous allocation decisions through a capacity constraint — but adds a different kind of constraint that trips up a lot of GAMS-to-Python translations: a single, global requirement that isn't indexed by anything at all.

## The Mathematical Formulation

**Sets**

- $s \in S$: suppliers
- $p \in P$: parts

**Parameters**

- $\text{price}_{sp}$: unit purchase price of part $p$ from supplier $s$
- $\text{ecost}_s$: fixed cost of engaging (contracting with) supplier $s$
- $\text{cap}_{sp}$: maximum quantity of part $p$ that supplier $s$ can supply
- $d_p$: required quantity of part $p$
- $q_s$: a quality score for supplier $s$
- $\theta$: the minimum acceptable weighted-average quality level, as a fraction

**Decision variables**

- $x_{sp} \ge 0$: quantity of part $p$ purchased from supplier $s$
- $y_s \in \{0, 1\}$: 1 if supplier $s$ is engaged, 0 otherwise

**Objective: minimize purchase cost plus engagement cost**

$$
\min \sum_s \sum_p \text{price}_{sp} \, x_{sp} + \sum_s \text{ecost}_s \, y_s
$$

**Constraints**

Demand satisfaction — every part's required quantity must be fully purchased:

$$
\sum_s x_{sp} = d_p \quad \forall p
$$

Capacity, linked to selection — a supplier can only be bought from if it's engaged, and never beyond its capacity for that part:

$$
x_{sp} \le \text{cap}_{sp} \, y_s \quad \forall s, p
$$

Minimum weighted quality — a single, global constraint, not indexed by supplier or part, requiring that the quality-weighted total purchased meet a minimum fraction of total demand:

$$
\sum_s \sum_p q_s \, x_{sp} \ge \theta \sum_p d_p
$$

That last constraint is the one worth pausing on. Unlike every other constraint in this model, it doesn't belong to a family indexed by $s$ or $p$ — there's exactly one of it, for the whole model. This distinction matters quite a bit once the model gets translated into code.

## The GAMS Code

```gams
SETS
    s suppliers / sup1, sup2, sup3, sup4 /
    p parts / part1, part2 /;

PARAMETERS
    ecost(s) supplier engagement cost
        / sup1 2000, sup2 1500, sup3 2500, sup4 1800 /
    d(p) required quantity
        / part1 800, part2 600 /
    q(s) supplier quality score
        / sup1 0.85, sup2 0.70, sup3 0.95, sup4 0.75 /
    theta minimum weighted quality fraction / 0.85 /;

TABLE price(s,p) unit purchase price
          part1   part2
  sup1     12       9
  sup2      9       7
  sup3     16      13
  sup4     10       8;

TABLE cap(s,p) supplier capacity
          part1   part2
  sup1    500     400
  sup2    600     500
  sup3    400     300
  sup4    550     450;

VARIABLES
    z total cost;

POSITIVE VARIABLES
    x(s,p) quantity purchased;

BINARY VARIABLES
    y(s) 1 if supplier s is engaged;

EQUATIONS
    obj
    demand_eq(p)
    cap_eq(s,p)
    quality_eq;

obj..            z =e= sum((s,p), price(s,p)*x(s,p)) + sum(s, ecost(s)*y(s));

demand_eq(p)..   sum(s, x(s,p)) =e= d(p);

cap_eq(s,p)..    x(s,p) =l= cap(s,p)*y(s);

quality_eq..     sum((s,p), q(s)*x(s,p)) =g= theta * sum(p, d(p));

MODEL supsel /all/;
SOLVE supsel USING MIP MINIMIZING z;

DISPLAY x.l, y.l, z.l;
```

Notice that `quality_eq` has no index in parentheses at all — it's declared and defined exactly once, unlike `demand_eq(p)` and `cap_eq(s,p)`, which GAMS expands into one equation per member of their index sets.

## Translating Line by Line

| GAMS | Pyomo | Note |
|---|---|---|
| `TABLE price(s,p) ...` | `price = {('sup1','part1'): 12, ...}` | Dict keyed by a tuple, same pattern as the other notes in this series |
| `TABLE cap(s,p) ...` | `cap = {('sup1','part1'): 500, ...}` | Keep key order consistent — `(s, p)`, not `(p, s)` — since GAMS is order-sensitive here too |
| `sum((s,p), q(s)*x(s,p))` | `sum(q[s] * model.x[s, p] for s in S for p in P)` | Nested double sum becomes a nested double comprehension |
| indexed equation `demand_eq(p).. ...` | `model.demand_eq = Constraint(model.P, rule=demand_rule)` | A family, one constraint per part |
| **global** equation `quality_eq.. ...` (no index) | `model.quality_eq = Constraint(expr=...)` | **Not** `Constraint(model.S, model.P, rule=...)` — there is exactly one constraint here, not one per `(s, p)` pair |
| `SOLVE supsel USING MIP MINIMIZING z;` | `SolverFactory('cbc').solve(model)` | |

## The Pyomo Code

```python
from pyomo.environ import (
    ConcreteModel, Set, Var, Objective, Constraint,
    NonNegativeReals, Binary, minimize, SolverFactory
)

model = ConcreteModel()

S = ['sup1', 'sup2', 'sup3', 'sup4']
P = ['part1', 'part2']

model.S = Set(initialize=S)
model.P = Set(initialize=P)

ecost = {'sup1': 2000, 'sup2': 1500, 'sup3': 2500, 'sup4': 1800}
d = {'part1': 800, 'part2': 600}
q = {'sup1': 0.85, 'sup2': 0.70, 'sup3': 0.95, 'sup4': 0.75}
theta = 0.85

price = {
    ('sup1', 'part1'): 12, ('sup1', 'part2'): 9,
    ('sup2', 'part1'): 9,  ('sup2', 'part2'): 7,
    ('sup3', 'part1'): 16, ('sup3', 'part2'): 13,
    ('sup4', 'part1'): 10, ('sup4', 'part2'): 8,
}
cap = {
    ('sup1', 'part1'): 500, ('sup1', 'part2'): 400,
    ('sup2', 'part1'): 600, ('sup2', 'part2'): 500,
    ('sup3', 'part1'): 400, ('sup3', 'part2'): 300,
    ('sup4', 'part1'): 550, ('sup4', 'part2'): 450,
}

model.x = Var(model.S, model.P, within=NonNegativeReals)
model.y = Var(model.S, within=Binary)

model.obj = Objective(
    expr=sum(price[s, p] * model.x[s, p] for s in S for p in P)
         + sum(ecost[s] * model.y[s] for s in S),
    sense=minimize,
)

def demand_rule(model, p):
    return sum(model.x[s, p] for s in S) == d[p]
model.demand_eq = Constraint(model.P, rule=demand_rule)

def cap_rule(model, s, p):
    return model.x[s, p] <= cap[s, p] * model.y[s]
model.cap_eq = Constraint(model.S, model.P, rule=cap_rule)

# A single, global constraint -- not indexed, not a family. This is easy to get
# wrong: a beginner's instinct is to write Constraint(model.S, model.P, rule=...),
# which would (incorrectly) create one quality constraint per supplier-part pair
# instead of one constraint for the whole model.
model.quality_eq = Constraint(
    expr=sum(q[s] * model.x[s, p] for s in S for p in P) >= theta * sum(d[p] for p in P)
)

solver = SolverFactory('cbc')
results = solver.solve(model)
```

![Which supplier, what quantity? Diagram of the supplier selection and order allocation model](./gams-to-python-supplier-selection-mid.webp)

## Subtle Differences That Cause Bugs

- **Nested double sums need a nested double comprehension.** GAMS's `sum((s,p), q(s)*x(s,p))` iterates over both index sets inside one summation call. The direct Pyomo equivalent is `sum(q[s] * model.x[s, p] for s in S for p in P)` — easy enough once you've seen it once, but a frequent source of `for p in P for s in S` ordering mistakes that don't error but do iterate in a confusing order when debugging.
- **Dictionary key order must match how the table was declared.** Looking up `cap[s, p]` when the dictionary was actually built with `(p, s)` keys produces a `KeyError`, not a silently wrong number — which, inconveniently, is actually the easier failure mode to catch. The harder one is when *both* `price` and `cap` are built with a swapped key order consistently: everything still runs, but every cost and capacity number is attached to the wrong supplier-part pair.
- **The quality constraint is global, not a family — and treating it as a family is a common beginner mistake.** Writing `model.quality_eq = Constraint(model.S, model.P, rule=quality_rule)` is syntactically valid Python and Pyomo, but it creates one quality constraint for *every* supplier-part pair, rather than the single aggregate constraint the model actually calls for. The model will solve, but it's solving a different (and considerably more restrictive) problem than the one written down in the math. The fix is `Constraint(expr=...)` with no index sets at all, exactly as shown above.
- **GAMS's zero-default shows up here too.** If `price[s, p]` or `cap[s, p]` is missing for some supplier-part combination that GAMS would've treated as simply unavailable (cost or capacity of 0), the direct Python translation raises a `KeyError` instead. Decide deliberately whether a missing combination should mean "this supplier cannot supply this part" (in which case, leave it out of the index set entirely, or set capacity explicitly to 0) rather than letting an accidental omission crash the model.

## Why This Matters in Practice

Formal supplier selection models like this one matter most in industries where supplier quality failures are expensive and where cost pressure makes "just pick the cheapest" tempting but risky. [Bosch](https://www.bosch.com/), as a major buyer of automotive electronics components, has discussed using structured sourcing optimization of this kind — balancing purchase cost against supplier reliability and quality — to avoid over-concentrating purchases with the lowest-cost supplier at the expense of quality or supply security.

## Taking This Further: Academic and Research Extensions

- **Multi-objective cost, quality, and delivery performance.** The model above folds quality in as a single global constraint and leaves cost as the only objective. A richer version treats quality and on-time delivery performance as separate objectives to be balanced against cost directly, rather than enforced as a single minimum threshold — see [epsilon-constraint for bi-objective problems](/en/notes/epsilon-constraint-bi-objective/) for one principled way to explore that tradeoff rather than guessing at weights.
- **Disruption risk under uncertainty.** Real supply chains face the possibility that a selected supplier simply can't deliver — a factory fire, a shipping delay, a geopolitical disruption. Risk-aware extensions of this model explicitly account for the probability and cost of supplier unavailability, often by diversifying allocations across more suppliers than the deterministic model alone would choose, even at a higher expected cost.
- **Quantity-discount pricing tiers.** The model above assumes a constant unit price per supplier-part pair. In practice, many suppliers offer price breaks at volume thresholds — the 500th unit costs less per unit than the 50th. Modeling this requires either a piecewise-linear cost function or additional binary variables to select which pricing tier applies, adding real complexity in exchange for a more realistic cost structure.

## Solving It in Python

At the scale shown here, [Pyomo with CBC or HiGHS](/en/notes/pyomo-solvers/) solves this model essentially instantly. As the number of suppliers and parts grows — particularly in categories with dozens of qualified suppliers and hundreds of part numbers — it's worth keeping an eye on how the global quality constraint and the capacity-linking constraints interact; a poorly scaled `theta` relative to the quality scores can occasionally make the model harder to solve than its size alone would suggest, since it forces the solver to work harder to find a combination of suppliers that clears the bar.

If you need [help with an optimization project](/en/services/) of your own, or want to learn <a href="/courses/optimization-modeling/" hreflang="fa" style="color:#2563EB; font-weight:bold;">mathematical modeling</a> from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>Why is the quality constraint written as a single global constraint instead of one per supplier?</h3>
<p>Because the requirement itself is global: it's the overall quality of everything purchased, weighted by quantity, that must clear the threshold — not the quality of each individual supplier-part combination. A supplier with a lower quality score can still be used, as long as enough of the total purchase comes from higher-quality suppliers to keep the weighted average above $\theta$. Writing it as a family of constraints, one per supplier or per supplier-part pair, would incorrectly force every single purchase to individually clear the bar, which is a much stricter (and different) requirement than the one in the mathematical formulation.</p>

<h3>How do I know if I've mixed up the key order in a two-dimensional price or capacity table?</h3>
<p>The cleanest way is to build both dictionaries with a small loop or dict comprehension directly from the same row/column structure you'd see in the GAMS `TABLE` statement, rather than typing each key by hand, and to assert the dictionary's length equals `len(S) * len(P)` right after building it. If the lookup order is wrong system-wide, the model will still solve without error, since both `price[s, p]` and `cap[s, p]` are internally consistent with each other — the mistake only becomes visible by comparing the objective value or the supplier allocations against the GAMS output.</p>

<h3>Does this model assume each supplier must deliver all parts it's engaged for?</h3>
<p>No — engaging a supplier (setting $y_s = 1$) only makes that supplier *eligible* to supply up to its capacity for each part; the actual $x_{sp}$ quantities, decided by the optimizer, can be anywhere from zero up to that capacity. A supplier can be engaged and still end up supplying only one of the two parts, or a small fraction of its capacity, if that's what minimizes total cost while meeting demand and the quality requirement.</p>
