---
title: "Scheduling MRI and CT Scanner Appointments in a Hospital"
description: "Optimizing the daily schedule of MRI and CT machines with CP-SAT, to cut patient wait times and react quickly to emergency cases in the hospital."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./mri-ct-scanner-scheduling_mini.webp"
minimalImageAlt: "Simple icon of an MRI and a CT scanner next to a clock"
image: "./mri-ct-scanner-scheduling.webp"
imageAlt: "Daily schedule of two imaging scanners with scheduled patients and one emergency patient"
tags: ["Healthcare Optimization", "OR-Tools", "CP-SAT", "Scheduling", "Medical Imaging", "Hospital"]
---

An MRI machine costs millions of dollars. Most hospitals own only one or two of them. A CT scanner is cheaper, but still a limited resource. When two expensive resources are this scarce, every idle minute carries a real cost. Every day, the radiology manager has to fit dozens of outpatient, inpatient, and emergency patients onto just these few machines.

The challenge isn't simply lining up appointments back to back. Each patient spends a different amount of time on the machine depending on the type of imaging. A simple CT scan might take ten minutes. An MRI with contrast injection can take up to fifty minutes. After each patient, the machine also has to be cleaned and prepared for the next one; this cleaning gap can't be ignored.

On top of all this, emergency patients show up too. When the emergency department needs an urgent scan, the pre-built schedule has to be rearranged on the spot. The real problem is finding a schedule that satisfies all of these constraints at once.

## Mathematical Formulation

We divide the working day into short time slots, say five minutes each, denoted $t = 1, \dots, H$. The hospital has a set of machines indexed by $m \in M$. Each patient $i$ has an imaging duration $p_i$ and a fixed cleaning gap $c$.

The binary decision variable $y_{i,t,m}$ equals one if patient $i$'s imaging starts exactly at slot $t$ on machine $m$. Each patient must start exactly once, on one of the machines compatible with their type of imaging.

$$
\sum_{m \in M_i} \sum_{t=1}^{H} y_{i,t,m} = 1 \quad \forall i
$$

Here, $M_i$ is the subset of machines capable of performing that particular type of imaging. For example, some studies are only possible with MRI and cannot be done with CT.

The most important constraint of the problem is preventing overlap on each machine. In any time slot $\tau$, at most one patient can be being imaged or having the machine cleaned on machine $m$.

$$
\sum_i \sum_{t=\tau-p_i-c+1}^{\tau} y_{i,t,m} \leq 1 \quad \forall m, \tau
$$

The objective function can minimize the total patient wait time relative to each patient's ready time $r_i$.

$$
\min \sum_i \sum_{m \in M_i} \sum_{t=1}^{H} (t - r_i)\, y_{i,t,m}
$$

An emergency patient enters the model with $r_i$ equal to their arrival moment, and with a much higher weight in the objective function. This high weight forces the solver to give them the earliest possible slot. Even if a few other patients' schedules shift slightly, that shift is accounted for in the objective.

![Comparing a manual schedule full of overlaps and gaps against an optimized, gap-free schedule](./mri-ct-scanner-scheduling-mid.webp)

## Why This Matters

A hospital that schedules its machines by hand usually has hidden idle hours. These hours result from messy cleaning gaps or incorrectly spaced-out patients. Even hospitals with equipment from a company like GE HealthCare aren't immune to this problem. The real bottleneck isn't the machine itself; it's the discipline of the daily schedule.

Both the patient and the hospital pay the cost of this disorder. An outpatient sometimes waits weeks for an MRI slot. The hospital also underuses the expensive capacity it has purchased. An optimization model, without buying any new equipment, reveals exactly this hidden capacity.

The model's second benefit is a fast response to emergency cases. The radiology manager no longer has to manually rearrange the schedule. The solver finds the next open slot for the emergency patient within seconds, then adjusts the rest of the appointments with the smallest possible disruption.

The third benefit is transparency in conversations with patients. When the model has already checked every constraint in advance, front-desk staff can give an exact date with more confidence. That confidence raises patient satisfaction and reduces the number of later cancellations and reschedules.

## Research and Academic Potential

This problem is a version of parallel-machine scheduling with eligibility (compatibility) constraints. Each patient is compatible with only a subset of the machines, not all of them. This constraint alone makes the problem harder than plain parallel-machine scheduling, and it's a good setting for research in combinatorial scheduling.

One open research direction is modeling uncertainty in the actual duration of each scan. Sometimes a patient is restless and the scan takes longer than scheduled. Research on robust optimization or dynamic scheduling can address this kind of uncertainty.

A second direction is designing a policy for reserving emergency capacity. If the hospital always holds a few empty slots for emergencies, it pays an opportunity cost. If it holds none at all, an emergency causes a cascading delay across the whole schedule. Finding the right balance between these two is an interesting topic for a thesis or paper in healthcare operations research.

A third direction is fair allocation across several hospital departments. The outpatient, inpatient, and emergency departments each compete for a larger share of machine time. Combining these three objectives into one multi-objective model raises an interesting research question about fairness in clinical resource allocation.

## Implementation in Python

The good news is that this problem has a fairly simple structure. It can be modeled well using interval variables in CP-SAT from the [OR-Tools](https://developers.google.com/optimization) library. This library is completely open source and free, with no need to purchase an expensive commercial solver. Instead of hundreds of binary time-slot variables, each patient just needs one optional interval on each compatible machine.

The no-overlap constraint is also written with a single built-in function per machine. That function alone guarantees that two intervals on the same machine never coincide. For the emergency patient, it's enough to make their delay weight in the objective function much larger than the other patients'. For more on constraint-based modeling logic, see the note on [scheduling dialysis chairs](/en/notes/dialysis-chair-scheduling/), which uses this same interval-based approach.

Unlike the time-discretized formulation above, this model doesn't need an explicit variable for every five-minute slot. The CP-SAT solver searches for the start time directly as a continuous integer. This difference means the model solves in a fraction of a second, even on busy days with several dozen patients.

```python
from ortools.sat.python import cp_model

model = cp_model.CpModel()
horizon = 96  # five-minute slots across a twelve-hour working day

# One optional interval per patient, for each compatible machine
intervals_per_machine = {m: [] for m in machines}
for i in patients:
    for m in compatible_machines[i]:
        start = model.NewIntVar(0, horizon, f"start_{i}_{m}")
        presence = model.NewBoolVar(f"presence_{i}_{m}")
        duration = patient_duration[i] + cleaning_time
        interval = model.NewOptionalIntervalVar(
            start, duration, start + duration, presence, f"interval_{i}_{m}"
        )
        intervals_per_machine[m].append(interval)

# No-overlap constraints and the objective are defined the same way
```

The course <a href="/courses/health-opt/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Healthcare Systems Optimization and Decision-Making with Python</a> covers this type of constrained hospital resource scheduling in full detail.

If you need [help with an optimization project](/en/services/) for your own hospital or imaging center's specific problem, you can start from that same page.

Scanner slots compete for the same patients and staff as the surgical plan; [operating room scheduling](/en/notes/operating-room-scheduling/) applies the same interval-variable approach to surgeries.

## Frequently Asked Questions

<h3>Why can't this schedule just be built with a simple Excel sheet?</h3>
<p>Because the number of possible combinations between patients, machines, and time slots is huge. Once emergencies are added, manual rescheduling stops being practical. A solver finds the best combination out of thousands of possibilities within seconds.</p>

<h3>Does this model only apply to MRI and CT?</h3>
<p>No, the model's structure applies to any expensive, shared hospital resource. Operating rooms, endoscopy equipment, or even chemotherapy chairs are scheduled with this same logic. The course <a href="/courses/health-opt/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Healthcare Systems Optimization and Decision-Making with Python</a> covers several more examples of this type of problem.</p>

<h3>How long does it take to solve this model for a busy working day?</h3>
<p>For one or two machines and a few dozen patients a day, the CP-SAT solver usually responds very quickly, often finding an optimal or near-optimal answer in under a few seconds. That speed is exactly what's needed for an instant response to an emergency patient.</p>

<h3>What should we do to implement this model with our own imaging center's exact rules?</h3>
<p>Every center has its own number of machines, patient mix, and emergency admission policy. To design a model tailored to your real conditions, you can raise the project details through <a href="/en/services/" style="color:#2563EB; font-weight:bold;">consultation</a>.</p>
