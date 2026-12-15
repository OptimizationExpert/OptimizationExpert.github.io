---
title: "CP-SAT vs. MILP: which scheduling solver wins?"
description: "A practical benchmark of CP-SAT against MILP on a multi-machine scheduling problem, showing which solver stays fast as the job count grows."
pubDate: 2026-12-14
author: "dr-soroudi"
minimalImage: "./cp-sat-vs-milp-scheduling-benchmark-en_mini.webp"
minimalImageAlt: "Minimal icon of two small groups of colored blocks facing each other, labeled CP-SAT and MILP"
image: "./cp-sat-vs-milp-scheduling-benchmark-en.webp"
imageAlt: "Two scheduling panels for CP-SAT and MILP next to a chart of solve time growing with the number of jobs"
tags: ["CP-SAT", "OR-Tools", "MILP", "scheduling", "optimization"]
relatedCourses: ["vrp-python"]
relatedNotes: ["cpsat-scheduling-guide", "cp-sat-presolve-explained", "cp-sat-conflicting-constraints"]
hubCluster: techniques
---

A scheduling problem can be solved with more than one kind of solver. Two common choices are Google's CP-SAT and an MILP solver such as CBC. Which one is actually faster for your problem? The answer depends on the problem's structure and size. This note runs a practical benchmark between the two approaches. It also explains why the result shifts so sharply as the number of jobs grows.

## Why this matters

Picking the wrong solver has a real cost. A scheduling model that must answer in minutes sometimes runs for hours instead. In an industrial setting, that delay can leave a production line stalled.

A company such as Intel faces exactly this challenge when scheduling a chip fabrication line. Dozens of expensive machines, hundreds of production lots, and strict sequencing constraints are all in play. If the solver cannot answer in reasonable time, the planner falls back to a weaker manual schedule. Knowing which solver fits which problem shape has a direct effect on profitability.

## Framing the problem

The problem benchmarked here is parallel-machine scheduling. Several jobs must be processed on several identical machines. Each job runs on exactly one machine, and no two jobs on the same machine may overlap. The objective is to minimize the completion time of the last job, called the makespan.

This structure sits at the heart of many real production-scheduling problems. It is the same structure covered in more depth in the [CP-SAT scheduling guide](/notes/cpsat-scheduling-guide/). What this note adds is a focused comparison of two solvers, not the modeling itself.

![The scheduling problem: several jobs on several parallel machines](./cp-sat-vs-milp-scheduling-benchmark-en-mid.webp)

## Mathematical formulation

### The MILP formulation with Big-M

The usual MILP formulation for this problem uses pairwise disjunctive constraints. For any two jobs $i$ and $j$ that might share a machine, a binary variable $y_{ij}$ decides which one starts first.

$$
\begin{aligned}
& C_i \geq C_j - p_i + M(1 - y_{ij}) \\
& C_j \geq C_i - p_j + M\, y_{ij} \\
& C_{\max} \geq C_i \quad \text{for every job } i\\
& \min \; C_{\max}
\end{aligned}
$$

Here $C_i$ is the completion time of job $i$, and $p_i$ is its processing time. The constant $M$ must be large enough to make an inactive constraint truly harmless. But the larger $M$ gets, the looser the LP relaxation bound becomes. That looseness makes the branch-and-bound tree grow much larger. The number of these binary variables also scales with the square of the jobs per machine.

### The CP-SAT formulation with interval variables

Instead of ordering variables, CP-SAT uses an interval variable for each job. Every job gets an interval with a start, a length, and an end. A dedicated NoOverlap constraint guarantees that two intervals on one machine never overlap.

$$
\text{NoOverlap}\big(\{I_1, I_2, \dots, I_n\}\big) \quad \text{for each machine, separately}
$$

There is no need for a Big-M constant or an auxiliary binary variable. The solver relies on a dedicated propagator for NoOverlap. That propagator works directly on the problem's sequencing structure, not on a weak linear relaxation.

## A numeric example and benchmark results

To see this difference in practice, the same problem is solved with 3 machines. The job count also grows, from 10 up to 50. At 10 jobs, both solvers return an answer in a fraction of a second. The real gap starts to appear around 25 to 30 jobs.

In that range, CP-SAT still reaches the optimal answer in a few seconds. The MILP solver, for the same accuracy, sometimes needs more than three minutes. The cause is exactly what the previous section described. Looser bounds build a far larger search tree. This pattern repeats across most problems built from pure sequencing constraints, rather than heavy linear costs.

## Room for academic and research work

This comparison is an active research area in its own right. One direction is building MILP formulations with tighter bounds, for example using indicator constraints instead of raw Big-M terms. Another is hybrid CP-MILP models that combine the strengths of both approaches.

A third direction extends this benchmark to richer structures. Flow-shop scheduling, sequence-dependent setup times, and renewable-resource constraints are good candidates. Comparing commercial solvers such as [Gurobi](https://www.gurobi.com/) and CPLEX against open-source CP-SAT on these structures is a strong topic for a master's thesis.

## Implementation in Python

The good news is that neither model needs an expensive commercial solver. The CP-SAT model can be written directly with Google's [OR-Tools](https://developers.google.com/optimization). The MILP model can be built with [PuLP](https://coin-or.github.io/pulp/) or [Pyomo](http://www.pyomo.org/), and solved with the open-source [CBC](https://github.com/coin-or/Cbc) or [HiGHS](https://highs.dev/) solver.

The initial skeleton of the CP-SAT model starts like this:

```python
from ortools.sat.python import cp_model

model = cp_model.CpModel()
horizon = sum(processing_times)

starts, ends, intervals = {}, {}, {}
for j, p in enumerate(processing_times):
    starts[j] = model.NewIntVar(0, horizon, f"start_{j}")
    ends[j] = model.NewIntVar(0, horizon, f"end_{j}")
    intervals[j] = model.NewIntervalVar(starts[j], p, ends[j], f"interval_{j}")

# The rest follows the same pattern: assign each job to a machine,
# add a NoOverlap constraint per machine, and define the makespan variable.
```

The equivalent MILP skeleton in Pyomo starts just as simply. Instead of interval variables, it uses continuous start-time variables. Alongside those, it also needs the binary ordering variables shown above.

## Summary

For scheduling problems built from pure sequencing and overlap constraints, CP-SAT is usually the faster, more reliable choice. When your problem carries complex linear costs or many continuous variables, an MILP solver can be the better fit. The safest approach is always to benchmark both on your own real data, rather than leaning on a single rule of thumb.

## Frequently asked questions

<h3>Why is CP-SAT usually faster than MILP for scheduling?</h3>
<p>Because the NoOverlap constraint in CP-SAT works directly on the problem's sequencing structure. The equivalent MILP formulation needs a Big-M constant, which loosens the search bounds and grows the branch-and-bound tree.</p>

<h3>Should I always reach for CP-SAT in scheduling problems?</h3>
<p>Not necessarily. If your problem carries complex linear costs or a large number of continuous variables, an MILP solver may fit better. More detail on this comparison, with further examples, is covered in the <a href="/courses/vrp-python/" style="color:#2563EB; font-weight:bold;">supply chain and routing optimization with Python</a> course.</p>

<h3>I need help choosing the right solver for my own project. What can I do?</h3>
<p>You can share the details of your problem, and through a <a href="/consultation/" style="color:#2563EB; font-weight:bold;">consultation</a> we can work out the best approach and solver for your problem's scale and structure.</p>

<!-- Paired with the Persian version: potential/cp-sat-vs-milp-scheduling-benchmark/cp-sat-vs-milp-scheduling-benchmark.md (same slug minus "-en"). This English file is a courtesy translation, not part of the site's publishing schema. -->
