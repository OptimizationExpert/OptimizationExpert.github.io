---
title: "Scheduling Radiotherapy: Setting the Treatment Calendar"
description: "Determining a radiotherapy treatment start date with mathematical optimization, so nurse capacity stays sufficient across every future session, leave included."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./radiotherapy-scheduling-optimization_mini.webp"
minimalImageAlt: "Simple icon of a nurse, a calendar, and treatment sessions spaced several days apart"
image: "./radiotherapy-scheduling-optimization.webp"
imageAlt: "Conceptual chart of daily nurse admission capacity and several patients' radiotherapy sessions on a calendar"
tags: ["Healthcare Optimization", "Radiotherapy Scheduling", "Constraint Programming", "Nurse Scheduling", "CP-SAT"]
---

A patient who receives a cancer diagnosis usually has one urgent question: "When does my treatment start?" Answering that question is a long-term commitment. Suppose every patient's treatment course is exactly twelve radiotherapy sessions. Each session also has to happen exactly five days after the previous one. The moment we tell a patient "start today," all twelve of their dates over the next two months become fixed. None of these sessions can be canceled or rescheduled later.

What makes this problem sensitive is that the limiting resource is a nurse, not a machine. Whatever day a patient is due to come in, a nurse also has to be present to admit them. Each nurse can admit at most twenty patients in a day. The hospital has eight nurses. The trouble arises when several nurses' leave on a particular day coincides with several already-committed patients' session dates. Because cancellation isn't an option, this conflict has to be caught before the commitment is made to the patient, not after.

## Mathematical Formulation

Consider a planning horizon of days $d = 1, \dots, H$. The hospital has $N$ nurses, and the parameter $\text{avail}_{n,d}$ indicates whether nurse $n$ is present on day $d$ or on leave. Each present nurse admits at most $A$ patients. So the admission capacity of day $d$ is computed as:

$$
C_d = A \sum_{n=1}^{N} \text{avail}_{n,d}
$$

Patients whose start date has already been fixed create a fixed load on the calendar. We call this load $L_d$ — the number of sessions from already-committed patients that fall exactly on day $d$. For each new patient $q$, a binary variable $x_{q,s}$ is defined. It equals one if day $s$ is offered to and fixed for that patient.

Every new patient must get exactly one start day.

$$
\sum_{s} x_{q,s} = 1 \quad \forall q
$$

The most important constraint is the admission capacity on every day across the whole horizon, accounting for both the prior load and the new patients.

$$
L_d + \sum_{q} \sum_{k=0}^{11} x_{q,\, d-5k} \leq C_d \quad \forall d
$$

This constraint is exactly what the hospital needs. If patient $q$ starts on day $s$, their twelve sessions fall on days $s, s+5, \dots, s+55$. The constraint above guarantees that none of these twelve days violates nurse admission capacity. The objective function can minimize the total gap between treatment start and each patient's ready day, so that patients start on the earliest possible, safe day.

![Conceptual view of a calendar with radiotherapy sessions every five days and daily nurse admission capacity](./radiotherapy-scheduling-optimization-mid.webp)

## Why This Matters

The main risk is deciding with a short-sighted view. If we only check today's capacity and tell the patient to start, a hidden risk remains. Their sixth session, six weeks later, might land exactly on a day when three nurses are on leave simultaneously. Because the promise to start treatment can't be walked back, this conflict has to be checked at the very first moment, for all twelve future sessions at once. Even hospitals with modern equipment from a company like Varian Medical Systems aren't immune to this problem. The real bottleneck here isn't the machine; it's nurse admission capacity.

The value of this model is preventing a future crisis, not just optimizing today. The hospital can check the nurse leave calendar and the already-fixed patient load at the same time. This way, from day one, only genuinely safe days are offered to a new patient. The result is both a treatment commitment honored without any cancellations, and fairer nurse leave planning without treatment dates being held hostage.

## Research and Academic Potential

This version of radiotherapy scheduling, because of its long-term and non-cancelable commitment constraint, has interesting research directions. One open direction is modeling uncertainty in the nurse leave calendar. Emergency leave can always occur after a patient has already been committed. Another direction is designing a dynamic admission policy (online admission control). Such a policy has to admit patients one at a time, without seeing the future, while still remaining guaranteed feasible.

A third direction is fairness in allocating earlier days. When several patients request a start at the same time, who should get the earlier day? Combining this question with clinical priority criteria takes the research to the intersection of combinatorial optimization and fair resource allocation. This is a good area for a thesis or paper in healthcare operations research.

## Implementation in Python

The good news is that despite its long-term, twelve-session constraint, this model has a simple structure and solves well with free, open-source Python tools. The CP-SAT module from Google's [OR-Tools](https://developers.google.com/optimization) library is well suited to this task. The entire problem consists of just binary variables and a few simple linear sum constraints.

In practice, a binary variable is defined for each new patient and each candidate start day. A constraint is also written for every day of the planning horizon. This constraint compares the sum of the prior load and new patients' sessions against that day's capacity. Each day's capacity is pre-computed from the nurse attendance calendar. By minimizing the total start delay, the solver finds the earliest safe day for each patient. This same simple structure extends easily with the addition of clinical priority or dynamic admission. More on nurse scheduling is also covered in the course <a href="/courses/health-opt/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Healthcare Systems Optimization and Decision-Making with Python</a>.

If you need [help with an optimization project](/en/services/) of your own, or want to learn <a href="/courses/optimization-modeling/" hreflang="fa" style="color:#2563EB; font-weight:bold;">mathematical modeling</a> from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>Why does this model focus on nurse capacity instead of machine capacity?</h3>
<p>Because at this hospital, daily patient admission depends on nurse presence, not on the number of accelerator machines. Each nurse admits at most twenty patients a day, and nurse leave can temporarily lower daily capacity. The course <a href="/courses/health-opt/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Healthcare Systems Optimization and Decision-Making with Python</a> covers this type of admission-capacity problem in more detail.</p>

<h3>Why can't we just check capacity on the start day itself?</h3>
<p>Because once a patient starts, the commitment to their next twelve sessions can no longer be undone. If we only check today and their seventh session runs into a nurse shortage six weeks later, there's no way back. That's why the model has to check all twelve future dates at that very first moment.</p>

<h3>What should we do to implement this model with our own hospital's exact rules?</h3>
<p>Every hospital has its own number of nurses, daily admission capacity, and session spacing. To design and implement such a model precisely tailored to your real conditions, you can raise the project details through <a href="/en/services/" style="color:#2563EB; font-weight:bold;">consultation</a>.</p>
