---
title: "Disaster Volunteer Scheduling: Who Does What, and When?"
description: "Assigning disaster volunteers to relief tasks by skill, availability and priority: a workforce scheduling model solved with OR-Tools CP-SAT."
pubDate: 2026-12-06
author: "dr-soroudi"
minimalImage: "./disaster-volunteer-scheduling_mini.webp"
minimalImageAlt: "Minimal icon of a relief volunteer next to a time slot label"
image: "./disaster-volunteer-scheduling.webp"
imageAlt: "Relief coordination base assigning volunteers to a medical tent, food distribution, debris clearance and temporary shelter"
tags: ["Humanitarian Logistics", "Disaster Management", "Workforce Scheduling", "Constraint Programming", "OR-Tools"]
---

A few hours after a major earthquake, hundreds of volunteers sign up at the relief base. Some are nurses, some are drivers, and some arrive with empty hands and full hearts. Within minutes, the coordinator must decide which volunteer goes to which medical tent, who joins the food distribution line and who is sent to clear debris. It sounds simple, but it isn't. Each person's skills, hours of availability, distance to the work site and the priority of each task all matter at once. When all of these combine, the decision is no longer intuitive. That is exactly where mathematical optimization comes in.

## The Problem: Beyond a Whiteboard

In the first days of any relief operation, the volunteer list lives on paper or a whiteboard. Each volunteer has one or more skills: first aid, driving, carpentry, translation, or simply the physical strength for manual work. Each volunteer is available only during certain time slots, not around the clock. On the other side, relief tasks are not fixed either. The medical tent needs several trained people, food distribution needs steady general help, and debris clearance needs strong people with safety equipment. Each task also has a different priority; rescuing people from rubble is more urgent than stacking the warehouse.

The problem is really a crisis version of the **Generalized Assignment Problem**. The difference is that the human resources are unpaid volunteers, not employees on fixed contracts. Volunteers may not show up without notice or may leave early, and their numbers fluctuate sharply in the first hours after a disaster. The model therefore has to be flexible and fast enough to run in the field.

## Why This Matters in the Real World

The worst thing that can happen in a relief operation is wasted volunteer energy. When ten people wait around for a low-priority task while a critical task is short-staffed, volunteers lose trust as well. Research in disaster management shows that many volunteers do not come back after a chaotic first experience. Organizations such as Team Rubicon, which work with thousands of volunteers in relief operations in the United States and elsewhere, face exactly this challenge: getting the right skill to the right task at the right time. Such organizations increasingly turn to data-driven and optimization tools, because manual decisions stop working at the scale of hundreds of people.

The impact goes beyond operational efficiency. Good volunteer assignment directly affects how fast help reaches the people affected. A few minutes' delay in dispatching first-aid volunteers can change an injured person's clinical outcome.

![Weekly schedule assigning volunteers to relief tasks across time slots](./disaster-volunteer-scheduling-mid.webp)

## Research Potential

This area is largely untouched for research. Most classic workforce assignment papers focus on a company's permanent employees, not volunteers. Modeling volunteer behavior is an interesting problem in itself: volunteers who may not show up, tire sooner or never register again. One strong direction is **online assignment**: volunteers arrive gradually, without knowledge of the full population in advance. The model must make the best decision now without knowing the future, just like classic online matching problems in algorithm theory.

A second direction combines fairness and efficiency. If we maximize efficiency alone, the heavy workload may fall on a small number of active volunteers, who then burn out first. Multi-objective models that balance task coverage with a fair distribution of working hours are good thesis or paper topics. A third direction adds uncertainty in volunteer attendance. The note on [debris clearance after disasters](/en/notes/debris-clearance-arc-routing/) shows similar tools for heavy machinery; the same logic applies here to the volunteer workforce.

## Mathematical Formulation

We define three main sets: volunteers $V$, tasks $K$ and time slots $S$. The parameter $a_{vk}$ equals one if volunteer $v$ has the skill required for task $k$. The parameter $h_{vs}$ indicates whether volunteer $v$ is available in slot $s$. Each task has a priority weight $p_k$, and each volunteer has a maximum allowed number of working hours $H_v$ to prevent burnout.

The decision variable $x_{vks}$ is binary and equals one if volunteer $v$ is assigned to task $k$ in slot $s$. The objective maximizes weighted coverage of higher-priority tasks:

$$
\max \sum_{v \in V} \sum_{k \in K} \sum_{s \in S} p_k \, a_{vk} \, x_{vks}

$$

The skill and availability constraint ensures that assignments go only to qualified, available volunteers:

$$

x_{vks} \le a_{vk} \cdot h_{vs} \qquad \forall v \in V,\ k \in K,\ s \in S

$$

Each volunteer can take at most one task per time slot:

$$

\sum_{k \in K} x_{vks} \le 1 \qquad \forall v \in V,\ s \in S

$$

Finally, each volunteer's total working time over the whole period must not exceed their limit, again to prevent burnout:

$$

\sum_{k \in K} \sum_{s \in S} x_{vks} \le H_v \qquad \forall v \in V

$$

## Implementing It in Python, With No Expensive Software

The good news is that this model can be solved entirely for free. Open-source solvers such as Google's [OR-Tools](https://developers.google.com/optimization), especially its CP-SAT module, work very well for combinatorial assignment and scheduling problems like this. An alternative is modeling with [PuLP](https://coin-or.github.io/pulp/) and solving with the open-source [HiGHS](https://highs.dev/) solver. None of these tools needs a commercial license, so they are fully accessible to a small relief organization or a student.

Input data usually comes from an Excel or CSV file with columns for volunteer name, skills, available time slots and maximum working hours. Tasks are kept in a similar file with columns for task type, required skill, priority and the number of people needed. The skeleton of the CP-SAT model starts like this:

```python
from ortools.sat.python import cp_model

model = cp_model.CpModel()

volunteers = ["v1", "v2", "v3"]
tasks = ["medical", "food", "debris"]
shifts = ["morning", "afternoon"]

# Decision variable: is volunteer v assigned to task k in shift s?
x = {}
for v in volunteers:
    for k in tasks:
        for s in shifts:
            x[v, k, s] = model.NewBoolVar(f"x_{v}_{k}_{s}")

# Example constraint: each volunteer takes at most one task per shift
for v in volunteers:
    for s in shifts:
        model.Add(sum(x[v, k, s] for k in tasks) <= 1)

# Skill, working-hour limits and the objective are added the same way
```

The code is deliberately incomplete and only shows the skeleton. In practice, you would add the skill and availability constraints, each volunteer's working-hour limit and the weighted objective.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>Is this model only for large disasters such as earthquakes?</h3>
<p>No. The same model works at a smaller scale for NGOs, charity events and even managing volunteers at a refugee camp. The core problem, matching skills and time to needs, is the same in all of them.</p>

<h3>How is this different from ordinary staff scheduling at a company?</h3>
<p>In corporate staff scheduling, the workforce is fixed and contracted, and attendance is guaranteed. Here, volunteers are unpaid and uncommitted and may become unavailable at any moment. For the foundations of these models in Python, the <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Vehicle Routing with Python</a> course (in Persian) is a good starting point.</p>

<h3>If we want to implement this model for our own relief organization, where do we start?</h3>
<p>The best start is an accurate list of your volunteers' real skills and time slots. For a model designed and implemented around your organization's structure, you can get in touch through <a href="/en/services/" style="color:#2563EB; font-weight:bold;">expert consulting</a>.</p>
