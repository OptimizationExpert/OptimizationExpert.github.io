---
title: "Scheduling Surgical Instrument Sterilization in a Hospital"
description: "Why coordinating the central sterilization unit with the operating room schedule is a real optimization problem, and how to model and solve it with CP-SAT."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./surgical-instrument-sterilization-scheduling_mini.webp"
minimalImageAlt: "Minimal icon of a surgical instrument sterilization cycle"
image: "./surgical-instrument-sterilization-scheduling.webp"
imageAlt: "Flow of surgical instrument trays from the operating room to the central sterilization unit"
tags: ["Healthcare Optimization", "CP-SAT", "OR-Tools", "Operating Room Scheduling", "Hospital Operations Management"]
---

When a surgery starts a few minutes later than scheduled, the first suspicion is usually a shortage of doctors or nurses. But in many hospitals, the real reason is something else entirely: the instrument tray hasn't come back from the central sterilization unit yet. This note is about a less visible but very real problem: coordinating surgical instrument sterilization scheduling with the operating room schedule.

## What Exactly Does the Central Sterilization Unit Do?

The central sterilization unit, usually known as the CSSD, is the hidden heart of any surgery-driven hospital. After a procedure ends, every instrument tray follows a defined path. First, disinfection and washing happen in a washer-disinfector machine. Next comes inspection and re-arranging of the instruments in the tray. Finally, the tray enters the sterilization stage in a steam autoclave. After sterilization, a mandatory cooling period is also required. Until that period is over, the tray must not go into storage or into the next operating room.

Each of these stages takes a specific amount of time. Washing in the washer usually takes around fifteen to twenty minutes. The steam sterilization cycle, depending on the type of instrument, takes between thirty and sixty minutes. The cooling period usually adds another twenty to thirty minutes. In other words, from the moment a dirty tray arrives until it's ready again, about an hour and a half is needed.

The key point is that the number of trays of each instrument type is limited. A hospital usually has only two or three complete sets of a given tray for each type of procedure. If several surgeries need the same tray type at the same time, they have to wait. They have to wait for the previous tray's washing and sterilization cycle to finish. This is exactly where a classic scheduling problem takes shape. Resources like washers, autoclaves, and technicians all have limited capacity.

## Why Does This Problem Need Optimization?

You might think buying a few extra trays is enough to fix the problem. But purchasing each surgical tray set can carry a significant cost. Keeping extra trays also means storage and inventory-control costs. The real solution is often a mix of two things: limited investment in extra trays, and smarter scheduling of the washing and sterilization cycles.

A company like STERIS, one of the world's well-known suppliers of hospital sterilization equipment and services, is familiar with this challenge. Companies like this have to match sterilization unit capacity with the daily fluctuations of the surgery schedule. When this coordination isn't done right, the result isn't just extra cost. The result is an actual surgery cancellation or delay. A ten-minute delay at the start of one procedure seems small on its own. But repeated across several operating rooms over the course of a day, it turns into hours of lost capacity.

From a data standpoint, this is also an interesting topic. Every tray, every washing cycle, and every sterilization cycle has a precise time record. That means a hospital's operations manager can build a real optimization model. They no longer have to decide based only on guesswork and personal experience.

## Research and Academic Potential

This problem has a rich research space that hasn't been fully explored yet. One direction is stochastic modeling of surgery durations. A delayed procedure also shifts the time the tray returns to the sterilization unit. So any realistic model has to account for this uncertainty.

A second direction is joint optimization of the operating room schedule and the sterilization schedule. These two schedules are usually designed separately. But if optimized together, the result is better. Sterilization is no longer purely a follower of the surgery schedule; it also influences how the surgery schedule itself is designed.

A third direction is reactive scheduling. When an emergency procedure enters the schedule, everything gets disrupted. The system has to react within seconds. It has to revisit the scheduling of the remaining sterilization cycles for the rest of the day. Combining RFID tray tracking with real-time re-optimization is one of the most exciting current research areas in hospital operations management.

## Mathematical Formulation

To simplify, we model the problem as a multi-stage job-shop scheduling problem with limited resources. Suppose we have a set of trays denoted $i \in I$. Each tray must go through three sequential stages: washing, sterilization, and cooling. Each stage has a fixed, known duration.

The main decision variables are the start time of each stage for each tray:

$$
\begin{aligned}
&w_i,\\
&s_i,\\
&c_i \quad \text{the start times of washing, sterilization, and cooling for tray } i, \text{ respectively}
\end{aligned}
$$

The stage-sequencing constraint guarantees that each stage only starts after the previous one ends:

$$

s_i \ge w_i + d^{wash}_i, \qquad c_i \ge s_i + d^{ster}_i \qquad \forall i \in I

$$

Here, $d^{wash}_i$ and $d^{ster}_i$ are the washing and sterilization durations for tray $i$. Washer and autoclave capacity limits are also defined as a no-overlap constraint on each machine. Two trays using the same washer or the same autoclave must not overlap in time.

The most important constraint is the deadline constraint. Each tray must be ready before the start time of the next surgery that needs it:

$$

c_i + d^{cool}_i \le t^{need}_i \qquad \forall i \in I

$$

The objective function can take several forms. One option is minimizing the total weighted tardiness relative to each tray's need time. A simpler option is minimizing the number of trays that are ready later than their deadline. Both formulations are NP-hard scheduling problems. For real hospital-sized instances, constraint-programming-based solvers perform very well.

![Scheduling the washing, sterilization, and cooling stages relative to the next surgery's need time](./surgical-instrument-sterilization-scheduling-mid.webp)

## Implementation in Python

The important point is that solving this problem doesn't require expensive commercial scheduling software. Google's open-source [OR-Tools](https://developers.google.com/optimization) library is designed exactly for this type of problem. Its [CP-SAT](https://developers.google.com/optimization/cp/cp_solver) solver in particular performs strongly for multi-stage scheduling with limited resources.

The key concept in CP-SAT is the interval variable. This variable holds the start, duration, and end of each activity as a single object. Then, with the `AddNoOverlap` constraint, you can guarantee that intervals on a shared resource never overlap.

If you're not already familiar with mathematical modeling, the note on [the art of mathematical modeling](/en/notes/mathematical-modeling-art/) is a good place to start. For more complete examples of hospital resource scheduling, also see the course <a href="/courses/health-opt/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Healthcare Systems Optimization and Decision-Making with Python</a>.

The code below shows just the initial skeleton of the model: building interval variables for one stage, and defining the time horizon.

```python
from ortools.sat.python import cp_model

model = cp_model.CpModel()
horizon = 480  # minutes, the length of one working shift

trays = list(range(12))
wash_dur, ster_dur, cool_dur = 15, 45, 20

wash_intervals, ster_intervals = [], []
for i in trays:
    w_start = model.NewIntVar(0, horizon, f"w_start_{i}")
    w_end = model.NewIntVar(0, horizon, f"w_end_{i}")
    wash_iv = model.NewIntervalVar(w_start, wash_dur, w_end, f"wash_{i}")
    wash_intervals.append(wash_iv)
    # The sterilization and cooling intervals, and the no-overlap
    # constraints on each washer and autoclave, are built the same way
```

The remaining sequencing constraints, machine capacity, and the weighted-tardiness objective are defined in this same fashion, using `AddNoOverlap` and a handful of helper boolean variables.

One important practical point is validating the model against a few weeks of real data. Before running the full model across the whole hospital, it's better to test it on just one or two high-traffic tray types first. This also builds the operations team's trust in the model's output.

If you need [help with an optimization project](/en/services/) of your own, the consultation page is a good place to start.

Sterilization capacity only matters because of the surgery plan upstream; see [operating room scheduling](/en/notes/operating-room-scheduling/) for how that daily schedule is built with CP-SAT.

## Frequently Asked Questions

<h3>Does this model only apply to large hospitals?</h3>
<p>No. Even a small hospital with two or three operating rooms can benefit from more precise sterilization cycle scheduling. The more trays shared between surgeries, the greater the value of this optimization.</p>

<h3>What's the difference between this problem and regular operating room scheduling?</h3>
<p>Operating room scheduling focuses on assigning surgery time to rooms and surgeons. This problem targets a more hidden layer: the physical lifecycle of surgical instruments between two consecutive procedures.</p>

<h3>Where should we start to implement this model in our own hospital?</h3>
<p>The best starting point is precisely logging the actual washing and sterilization times for a few weeks. If you need help designing and implementing a custom version of this model, you can get in touch through <a href="/en/services/" style="color:#2563EB; font-weight:bold;">consultation</a>.</p>
