---
title: "Conflicting Constraints in CP-SAT: How to Find Them"
description: "When CP-SAT returns INFEASIBLE, assumption literals let you pinpoint the exact small subset of conflicting constraints in seconds, not hours."
pubDate: 2026-12-07
author: "dr-soroudi"
minimalImage: "./cp-sat-conflicting-constraints-en_mini.webp"
minimalImageAlt: "Minimal icon of tangled constraints with one highlighted in red"
image: "./cp-sat-conflicting-constraints-en.webp"
imageAlt: "Diagram of several scheduling constraints where two conflict and are highlighted in red"
tags: ["CP-SAT", "OR-Tools", "Constraint Programming", "Model Debugging", "Scheduling"]
relatedCourses: ["vrp-python"]
relatedNotes: ["cp-debug", "infeasible-model-diagnosis", "job-shop-scheduling-cp-sat"]
hubCluster: debugging
---

The CP-SAT solver hands back a single word instead of a solution: `INFEASIBLE`. No explanation, no hint about which constraint is at fault. Real scheduling models usually carry dozens of constraints. Finding the guilty one by hand feels like searching for a needle in a haystack.

Fortunately, Google's [CP-SAT](https://developers.google.com/optimization/cp) ships a precise built-in tool for exactly this: assumption literals. This note shows how a few extra lines of code pinpoint the exact small subset of constraints that cannot be satisfied together. No guessing, no removing constraints one by one.

This technique is fundamentally different from the structural bug we debugged in [the MODEL_INVALID note](/notes/cp-debug/). There, the model was syntactically broken and never even got built. Here, the model builds fine and the solver accepts it, but its constraints logically contradict each other.

## Why This Matters

In real scheduling, constraints come from different sources: labor law, staff requests, contractual commitments to a client. Each one is reasonable on its own. Combined, they sometimes turn out impossible to satisfy. When that happens, the operations team needs to know fast which constraint to relax.

A company like Amazon faces exactly this in scheduling shifts across its fulfillment centers. Dozens of operators, dozens of coverage and leave constraints at once. A single new leave request can make the model infeasible. At that moment, someone needs to know within minutes which coverage rule it collides with. Without automation, this eats hours of an analyst's time.

## Framing the Problem

A constraint satisfaction problem can be viewed as a set of constraints: $C = \{c_1, c_2, \dots, c_m\}$. If no assignment to the variables satisfies all of them at once, the model is infeasible. The goal is to find the smallest subset $S \subseteq C$ that is itself unsatisfiable. Removing any single member of $S$ must make the model feasible again. The research literature calls this a Minimal Unsatisfiable Subset.

## Mathematical Formulation

The idea: attach a boolean indicator variable $b_j$ to every constraint $c_j$. The real constraint only applies when $b_j$ equals one:

$$c_j(x) \quad \text{only if} \quad b_j = 1$$

We then hand all the $b_j$ to the solver as assumptions, asserting they are all true, and solve. If the model turns out infeasible, the solver itself returns a subset of these assumptions:

$$S = \{\, b_j \in B \mid \text{removing } b_j \text{ alone is not enough, yet the set } S \text{ stays unsatisfiable} \,\}$$

Those are exactly the constraints that conflict with one another. Any constraint whose indicator is not in $S$ played no part in the contradiction.

## A Worked Example

A fulfillment center has two operators and two working days. Three simple constraints apply. First, each day needs at least two operators present. Second, operator one is on approved leave on day one. Third, operator two is unavailable on day one for a training session.

With these three constraints, day one needs two operators, but neither is available. The model becomes infeasible. We hand all three as indicators to the solver. It returns exactly these three as the conflicting subset, not the day-two constraints, since they played no role in the contradiction.

![Schematic of a scheduling model with several constraints, two of which are linked together and shown in red as a conflict](./cp-sat-conflicting-constraints-en-mid.webp)

## Room for Academic and Research Work

Extracting minimal unsatisfiable subsets is an active research area in the SAT and CP communities. One open direction compares the speed of this assumption-based approach against classic trial-and-error constraint removal. Another ranks the constraints inside a MUS by the real cost of relaxing each one, say overtime pay against staff dissatisfaction. Combining this technique with multi-objective optimization is also promising. Instead of just reporting a conflict, a solver could suggest the nearest relaxable constraint too.

## Python Implementation

The biggest advantage here is that this is fully doable with the free, open-source [OR-Tools](https://developers.google.com/optimization) library, no commercial solver required. An initial skeleton looks like this:

```python
from ortools.sat.python import cp_model

model = cp_model.CpModel()
num_operators, num_days = 2, 2

x = {}
for w in range(num_operators):
    for d in range(num_days):
        x[w, d] = model.new_bool_var(f"x_{w}_{d}")

assumptions = []

# Coverage constraint for day 0, guarded by its own indicator
cov0 = model.new_bool_var("coverage_day0")
model.add(sum(x[w, 0] for w in range(num_operators)) >= 2).only_enforce_if(cov0)
assumptions.append(cov0)

# Operator 0's leave constraint, also behind its own indicator
leave0 = model.new_bool_var("leave_operator0")
model.add(x[0, 0] == 0).only_enforce_if(leave0)
assumptions.append(leave0)
```

The operator-two unavailability constraint and the `add_assumptions` call are defined the same way. After solving, if the status is `INFEASIBLE`, `solver.sufficient_assumptions_for_infeasibility()` returns exactly the conflicting subset as a list of indicators.

## Conclusion

When the solver reports infeasibility, there is no need to guess. Tying each constraint to an indicator and using assumption literals in CP-SAT makes this possible. The result is the exact small subset of conflicting constraints, with no trial and error. This cuts debugging time on large models from hours down to seconds.

## Frequently Asked Questions

<h3>How is this different from removing constraints one by one manually?</h3>
<p>Manual removal works for small models, but it does not scale past a handful of constraints. Assumption literals automate and sharpen this process; the solver itself finds the smallest conflicting subset.</p>

<h3>Is this specific to CP-SAT, or does it work in MILP too?</h3>
<p>The indicator idea is similar, but automatic minimal-subset extraction in MILP solvers is done through IIS instead. In CP-SAT, assumption literals offer a simpler and faster route to the same goal. If you want to learn these skills through hands-on projects, the <a href="/courses/vrp-python/" style="color:#2563EB; font-weight:bold;">Vehicle Routing with Python</a> course is a good starting point.</p>

<h3>My model is much bigger than this example. Where should I start?</h3>
<p>For real models with hundreds of constraints, it helps to group them by source first: labor law, staff requests, client commitments. Then attach one indicator per group rather than per individual constraint. If you want us to implement this for your specific business model, you can reach out through <a href="/consultation/" style="color:#2563EB; font-weight:bold;">consultation</a>.</p>

<!-- Paired with the Persian version: potential/cp-sat-conflicting-constraints/cp-sat-conflicting-constraints.md (same slug minus "-en"). This English file is a courtesy translation, not part of the site's publishing schema. -->
