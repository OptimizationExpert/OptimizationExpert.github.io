---
title: "Cross-Dock Truck Scheduling: Which Truck, Which Door?"
description: "Scheduling trucks and dock doors at cross-docking terminals, a key combinatorial problem in logistics, and solving it with OR-Tools CP-SAT in Python."
pubDate: 2026-12-06
author: "dr-soroudi"
minimalImage: "./cross-docking-truck-scheduling_mini.webp"
minimalImageAlt: "Minimal diagram of inbound and outbound trucks at the doors of a cross-dock terminal"
image: "./cross-docking-truck-scheduling.webp"
imageAlt: "Cross-dock terminal with inbound and outbound trucks, dock doors, pallet flows between them and a schedule chart"
tags: ["Supply Chain", "Logistics", "Cross-Docking", "Constraint Programming", "OR-Tools"]
---

If you have ever driven past a large distribution center, you may have seen a familiar scene: a row of trucks backed up against a wall full of doors. Chances are it was a **cross-dock** terminal. The idea of cross-docking is simple on the surface. Instead of goods entering a warehouse and sitting on shelves, inbound trucks bring large mixed loads that are re-sorted on the spot, within a few hours, by final destination, and then loaded straight onto outbound trucks. The goods do not spend even one night in storage.

This model almost eliminates inventory holding cost and sharply shortens the distribution cycle. But it has a hidden price: all this delicate coordination has to happen in a very short window, and the number of dock doors is limited. If the coordination breaks down, the whole advantage of cross-docking disappears.

The problem behind this coordination has a clear name in operations research: **truck scheduling and dock door assignment** at a cross-dock. Unlike routing problems, where a vehicle travels between geographic points, everything here happens inside one fixed terminal. What has to be scheduled is the order and location of trucks at the terminal's limited doors.

Each inbound truck must park at a door, have its pallets unloaded and sorted by destination. Each outbound truck must park at another door and wait until the pallets for its destination arrive from several inbound trucks. Assigning the wrong door to the wrong truck causes problems, and so does an outbound truck that is ready to leave before all its pallets have arrived. In both cases the whole chain is delayed and the queue of waiting trucks outside the terminal grows.

What sets this problem apart from ordinary scheduling is that there are two kinds of "jobs" linked by a material flow. Inbound and outbound trucks are not independent; they are locked together by the pallets that move from one to the other. That brings the problem close to [job shop scheduling](/en/notes/job-shop-scheduling-cp-sat/), except that the "machines" are the terminal's limited doors, and precedence between operations comes not from a production line's technical rules but from the physical destination of each pallet.

## Mathematical Formulation

Let $I$ be the set of inbound trucks, $O$ the set of outbound trucks and $D$ the set of doors. For each truck $t$, inbound or outbound, the binary variable $y_{t,d}$ equals one if truck $t$ is assigned to door $d$. The continuous variable $s_t$ is the time the truck starts being processed at its door, and the processing time $p_t$ (unloading or loading) can be estimated in advance. Each truck gets exactly one door:

$$
\sum_{d \in D} y_{t,d} = 1 \qquad \forall t \in I \cup O

$$

Two trucks assigned to the same door must not overlap in time: one must finish completely before the other starts. This is usually written linearly with binary ordering variables $z_{tt'}$ and a large number $M$:

$$
\begin{aligned}
&
s_t + p_t \le s_{t'}\\
&+\,M \big(1 - z_{tt'} + 2 - y_{t,d} - y_{t',d}\big) \qquad \forall t \ne t', \; d \in D

\end{aligned}
$$

The real heart of the problem is the material-flow precedence constraint. Suppose some pallets from inbound truck $i$ must move to outbound truck $o$, written $f_{i,o} > 0$. Then the outbound truck cannot leave before that inbound truck has been fully unloaded:

$$

s_o \ge s_i + p_i \qquad \forall (i,o):\; f_{i,o} > 0

$$

The objective is usually a combination of the makespan of the whole operation and a penalty for outbound trucks leaving later than their allowed departure window:

$$

\min \sum_{o \in O} w_o \max\big(0,\; s_o + p_o - d_o\big)

$$

Here $d_o$ is the departure deadline of outbound truck $o$ and $w_o$ its importance weight, for example higher for trucks carrying perishable goods or high-priority customer orders. In practice a terminal has anywhere from ten to a few hundred doors, but the number of trucks to serve in a few hours can be several times that, so the search space becomes very large even for mid-sized terminals.

## Why This Matters

Cross-docking is one of the pillars of modern high-volume, low-margin logistics, where every extra hour goods spend in transit hits cost and customer satisfaction directly. Walmart pioneered large-scale cross-docking in the 1980s and faces this problem daily across dozens of distribution centers. Deciding which truck is served at which door, and in what order, directly affects whether store shipments arrive on time.

In e-commerce, delivery speed has become a critical competitive advantage, and large distribution centers increasingly use cross-docking or hybrid versions of it. Poor door and truck scheduling has several knock-on effects: individual shipments are delayed, the truck queue outside grows, overtime labor costs rise, and the terminal's effective capacity drops even though the number of physical doors has not changed. A few percent of improvement in cross-dock scheduling efficiency can therefore be worth millions of dollars a year across a national distribution network, in both transport and labor costs.

## Research Potential

Cross-dock scheduling remains an active research area at the intersection of operations research and supply chain management. A natural direction models uncertainty in inbound truck arrival times; traffic or loading delays at origin mean exact arrival times are not known in advance. Robust or stochastic scheduling models can include that uncertainty explicitly in door assignment decisions. Another direction integrates truck scheduling with labor assignment, because in many terminals the real bottleneck is not doors but the number of workers who must serve several doors at once.

Door layout is another research direction: deciding which doors sit closest to which flows so that internal forklift travel is minimized. It is a complementary facility design problem that can be combined with scheduling. Integrating the problem with upstream fleet routing decisions, which determine when each truck reaches the terminal, is an emerging area known as cross-dock vehicle routing. Finally, machine learning can predict real arrival times and real unloading durations more accurately and feed a real-time rescheduling model, an attractive combination for theses in optimization and data science.

![Cross-dock terminal with inbound and outbound trucks and pallet flows between doors](./cross-docking-truck-scheduling-mid.webp)

## Implementing It in Python

No expensive commercial logistics software is needed to model and solve this problem. Cross-dock scheduling is very similar to job shop scheduling: a set of jobs (trucks) must be scheduled on a set of machines (doors) with precedence constraints. That makes the CP-SAT module of [OR-Tools](https://developers.google.com/optimization) a natural and efficient choice. An interval variable is defined for each truck at its door, the no-overlap condition on each door is expressed with a NoOverlap constraint, and the pallet-flow precedence between inbound and outbound trucks is a simple temporal ordering constraint.

The pallet-flow network between inbound and outbound trucks also needs to be modeled and validated, showing how much each inbound truck brings for each outbound truck. [NetworkX](https://networkx.org/) is a good tool for this, modeling the flow as a bipartite graph. Before calling the solver, data consistency should be checked, for example that each outbound truck's pallets match what arrives from inbound trucks.

In practice, the model's input is usually a CSV file with columns such as truck ID, truck type, estimated arrival time and processing time, plus the destination or origin of each group of pallets. A basic CP-SAT model for the problem can look like this:

```python
from ortools.sat.python import cp_model

model = cp_model.CpModel()
horizon = 480  # Scheduling horizon in minutes

# One interval variable per truck on its door
truck_intervals = {}
for t in trucks:
    start = model.NewIntVar(0, horizon, f"start_{t.id}")
    end = model.NewIntVar(0, horizon, f"end_{t.id}")
    interval = model.NewIntervalVar(start, t.duration, end, f"interval_{t.id}")
    truck_intervals[t.id] = (start, end, interval)

# No overlap on each door
for d in doors:
    intervals_on_door = [truck_intervals[t.id][2] for t in trucks if t.assigned_door == d]
    model.AddNoOverlap(intervals_on_door)

# Pallet-flow precedence: an outbound truck cannot start before its related inbound trucks finish
for (inbound_id, outbound_id) in flow_pairs:
    _, inbound_end, _ = truck_intervals[inbound_id]
    outbound_start, _, _ = truck_intervals[outbound_id]
    model.Add(outbound_start >= inbound_end)

# Objective: minimize makespan
makespan = model.NewIntVar(0, horizon, "makespan")
model.AddMaxEquality(makespan, [end for _, end, _ in truck_intervals.values()])
model.Minimize(makespan)

solver = cp_model.CpSolver()
status = solver.Solve(model)
```

This is a simplified skeleton. In a real implementation, door assignment should also be a decision variable rather than a fixed input, and the tardiness penalty should be added to the objective. The key point is that this free, open-source solver is enough: for terminals with a few dozen trucks and doors, it usually returns an optimal or near-optimal answer within seconds to minutes, fast enough to reschedule during a shift when a truck arrives early or late.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>How is cross-dock scheduling different from job shop scheduling?</h3>
<p>The mathematical structure is very similar, but the source of precedence differs. In production scheduling, precedence comes from the technical sequence of operations on a part. In cross-docking, it comes from a physical pallet that must move from an inbound truck to an outbound truck. To learn combinatorial scheduling like this from the ground up, the <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Vehicle Routing with Python</a> course (in Persian) is a good foundation.</p>

<h3>Can this model handle real truck delays?</h3>
<p>The base model is a deterministic schedule. In practice a rolling-horizon rescheduling layer is usually added: each time a truck arrives early or late, the model is re-solved with updated information. CP-SAT is very fast at this scale, so frequent rescheduling is entirely practical.</p>

<h3>What should I do to implement this model for my own distribution terminal?</h3>
<p>Share your terminal's details, number of doors and flow patterns through <a href="/en/services/" style="color:#2563EB; font-weight:bold;">expert consulting</a>, and a model can be designed around your real operating constraints.</p>
