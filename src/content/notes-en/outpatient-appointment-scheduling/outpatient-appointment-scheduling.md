---
title: "Outpatient Appointment Scheduling: A Smart Booking Math Model"
description: "How an optimization model and the CP-SAT solver can design outpatient clinic scheduling so patient no-shows are compensated for while wait times stay low."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./outpatient-appointment-scheduling_mini.webp"
minimalImageAlt: "Minimal icon of an appointment calendar with a clock symbol"
image: "./outpatient-appointment-scheduling.webp"
imageAlt: "Daily outpatient clinic appointment schedule with a waiting room and exam room"
tags: ["Healthcare Optimization", "Appointment Scheduling", "Scheduling", "OR-Tools", "CP-SAT", "Clinic Management"]
---

Every outpatient clinic faces the same puzzle each day: it has to book appointments for dozens of patients without knowing in advance which ones will actually show up on time. This note shows how that puzzle can be solved with a rigorous optimization model — not the receptionist's guesswork and personal experience.

## Why Outpatient Scheduling Is So Hard

On paper, appointment scheduling looks simple: each patient gets a time slot, and the doctor sees them one by one. In practice, several factors complicate this.

The no-show rate at many clinics runs between 10% and 30%. If you keep exactly one slot reserved per patient, that share of the doctor's time goes unused. If you overbook to compensate, wait times spike sharply whenever all the patients do show up on time.

Visit duration isn't fixed either. A simple check-up might take ten minutes, but a chronic patient's visit with several questions can take half an hour. A model that assumes a fixed visit length always either wastes the doctor's time or triggers a cascade of delays through the rest of the day.

## The Mathematical Model for Appointment Scheduling

To solve this problem, it first has to be translated into precise mathematical language. Suppose $n$ patients must be seen across $m$ time slots over a working day.

### Decision Variables

The binary variable $x_{p,s}$ equals one if patient $p$ is assigned to slot $s$, and zero otherwise. The auxiliary variable $w_{s}$ indicates whether slot $s$ has been double-booked (more than one patient).

### Objective Function

The objective is to minimize the weighted sum of patient wait time and doctor idle time:

$$
\min \; Z = \sum_{p} w_1 \cdot \text{Wait}_p + \sum_{s} w_2 \cdot \text{Idle}_s
$$

The weights $w_1$ and $w_2$ reflect which goal the clinic prioritizes more: patient satisfaction or doctor utilization.

### Key Constraints

Each patient must be assigned to exactly one slot:

$$
\sum_{s} x_{p,s} = 1 \qquad \forall p
$$

Each slot's capacity is limited, though for high-risk slots (with a high no-show probability) the cap can be raised to two:

$$
\sum_{p} x_{p,s} \le \text{cap}_s \qquad \forall s
$$

Another constraint is timing: the total duration of the visits assigned to a slot must not exceed the slot's length. This is exactly where each patient's no-show probability enters the model as a random parameter, turning the problem into a stochastic optimization.

## Why This Matters

Optimal scheduling isn't just an abstract math problem — it has a direct effect on revenue and quality of care. Large health systems like Kaiser Permanente have invested for years in no-show prediction models and smart scheduling, aiming to keep the queue short and avoid wasting physician capacity.

When a doctor's time goes unused, that opportunity cost is passed directly either to the next patient or to the health system as a whole. On the other hand, a long queue causes patient dissatisfaction and can even drive patients to abandon treatment. An optimization model weighs these two conflicting goals simultaneously — something that's practically impossible with manual, experience-based methods. For a related problem elsewhere in the hospital, see the note on [dialysis chair scheduling](/en/notes/dialysis-chair-scheduling/) as well.

![Traditional schedule versus an optimized appointment schedule](./outpatient-appointment-scheduling-mid.webp)

## Room for Academic and Research Work

This problem is one of the most active research areas in healthcare operations management, with several open research directions.

Two-stage stochastic programming is one common approach: the first stage determines the initial appointment assignment, and the second stage models the response to actual no-shows. Another direction is online learning of each patient's individual no-show rate from their own history, rather than a single fixed rate for everyone. Combining both — dynamic no-show risk estimation together with stochastic optimization — still leaves plenty of research work to do, and the opportunity grows larger once multiple physicians and visit types are considered at the same time.

## Implementation in Python

The good news is that solving this problem doesn't require expensive commercial software. Google's open-source [OR-Tools](https://developers.google.com/optimization) library, and specifically its [CP-SAT](https://developers.google.com/optimization/cp/cp_solver) solver, is very well suited to this kind of discrete combinatorial problem.

The model's input is a list of patients with an estimated visit duration and a no-show probability for each. This list is usually read from an Excel or CSV file. The initial model skeleton in CP-SAT looks like this:

```python
from ortools.sat.python import cp_model

model = cp_model.CpModel()
num_patients = len(patients)
num_slots = len(slots)

# assignment variable: does patient p go to slot s?
x = {}
for p in range(num_patients):
    for s in range(num_slots):
        x[p, s] = model.NewBoolVar(f"x_{p}_{s}")

# each patient gets exactly one slot
for p in range(num_patients):
    model.Add(sum(x[p, s] for s in range(num_slots)) == 1)

# each slot's capacity (accounting for overbooking in high-risk slots)
for s in range(num_slots):
    model.Add(sum(x[p, s] for p in range(num_patients)) <= slot_capacity[s])
```

The rest of the timing constraints and the weighted objective are defined the same way. For larger problems with multiple doctors and multiple exam rooms, a network structure also helps. The [NetworkX](https://networkx.org/) library is well suited for modeling patient flow within that structure.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>What's the best overbooking rate for a clinic?</h3>
<p>There's no fixed number. This rate should come from the clinic's own historical data and its patients' actual no-show probability, not a generic rule of thumb.</p>

<h3>Does this model only apply to large clinics?</h3>
<p>No. Even a small single-physician practice can benefit from a simplified version of this model to cut patient wait times. The course <a href="/courses/health-opt/" hreflang="fa" style="color:#2563EB; font-weight:bold;">healthcare systems optimization and decision-making with Python</a> covers this with practical examples.</p>

<h3>What should I do to implement a custom version of this model at my own clinic?</h3>
<p>Because the data and constraints differ from one clinic to another, it's best to tailor the model to actual conditions. You can request <a href="/en/services/" style="color:#2563EB; font-weight:bold;">a consultation</a> for that.</p>
