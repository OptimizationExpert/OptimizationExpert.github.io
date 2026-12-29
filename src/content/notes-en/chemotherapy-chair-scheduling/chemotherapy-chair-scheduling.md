---
title: "Chemotherapy Chair Scheduling with Optimization"
description: "The optimization problem behind scheduling chairs and nurses in an outpatient chemotherapy unit, and how to solve it with OR-Tools and other Python tools."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./chemotherapy-chair-scheduling_mini.webp"
minimalImageAlt: "Minimal diagram of chemotherapy chair scheduling"
image: "./chemotherapy-chair-scheduling.webp"
imageAlt: "Layout of an outpatient chemotherapy unit with several infusion chairs, IV pumps, nurses, and a patient scheduling board"
tags: ["Healthcare Optimization", "Chemotherapy Scheduling", "Constraint Programming", "OR-Tools", "Optimization"]
---

Picture a hospital's outpatient chemotherapy unit. A row of reclining chairs lines the room, each hooked up to an infusion pump and an IV bag. Patients sit in these same chairs for hours to receive their medication.

Unlike an operating room, where each surgery occupies one defined time block, here each patient moves through several stages. First comes a blood test and a consultation with the physician. Then a personalized drug is prepared at the pharmacy — a step that can take two to three hours. Finally, the patient sits in a chair to receive the infusion, which can last anywhere from thirty minutes to eight hours.

The unit manager has to make several decisions at once: which patient sits in which chair at what time, which nurse is responsible for which group of chairs, and how to coordinate this whole chain with the pharmacy's preparation time — all while the number of chairs and nurses stays fixed and limited.

This situation has a specific name in the healthcare operations research literature: Chemotherapy Chair Scheduling. It looks similar to operating room scheduling on the surface, but its nature is different. Here, the "chair" is the limiting resource instead of the "room," and the drug preparation time imposes an additional precedence constraint on the whole problem. For a better grasp of the mathematical foundations behind this kind of modeling, the <a href="/courses/health-opt/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Healthcare Systems Optimization</a> material is a useful place to start.

What really makes this problem complex is the chained dependency between different resources. If the pharmacy prepares the drug later than planned, the patient can't sit down in the chair on time — even if the chair itself is free. Conversely, if the chair isn't freed up in time, an already-prepared, expensive, short-shelf-life drug goes to waste. For this reason, a good schedule has to account for three resource layers at once: pharmacy preparation time, infusion chair capacity, and the availability of trained nurses authorized to administer chemotherapy drugs.

### Why This Matters

Outpatient chemotherapy units are typically among the highest-demand departments at any cancer center, and at the same time among the most constrained. Adding a new chair requires new physical space and equipment, plus trained nursing staff, which carries a high capital cost. Meanwhile, demand for cancer treatment keeps growing year over year in many countries.

Poor scheduling in this setting shows up in two ways. On one hand, empty chairs during parts of the day waste the unit's expensive capacity. On the other, patients already weakened by illness sit in the waiting room for hours before their turn comes. This delay isn't just uncomfortable for a cancer patient — it can be clinically harmful, since some treatment protocols are sensitive to the exact interval between sessions.

Large comprehensive cancer centers such as MD Anderson Cancer Center in the United States have run dedicated operations research teams for years, working on optimizing patient flow through the infusion unit. The reason is clear: shaving a few minutes off the average patient wait time matters a great deal. At the scale of thousands of treatment sessions per year, this means both better patient satisfaction and well-being, and the ability to treat more patients within the same existing infrastructure, without the extra cost of physically expanding the unit.

### Mathematical Formulation

To model this problem, patient $i$'s treatment session can be represented with an interval variable, defined over one of the chairs. Let $c_i$ be the time patient $i$'s drug is ready at the pharmacy, $s_i$ the time they start sitting in the chair, and $p_i$ the infusion duration. The first key constraint is that a chair cannot be occupied before the drug is ready:

$$
s_i \ge c_i

$$

Each chair can only be assigned to one patient at a time. This is enforced with a no-overlap constraint between any two patients $i$ and $j$ assigned to the same chair $k$:

$$

x_{ik} = x_{jk} = 1 \Rightarrow s_i + p_i \le s_j \ \text{or} \ s_j + p_j \le s_i

$$

Each nurse can be responsible for several chairs at once, but only up to a fixed cap on active patients. This gives a nurse capacity constraint of the form:

$$

\sum_{i \in A(t)} y_{in} \le N_n \quad \forall n, \forall t

$$

Here, $A(t)$ is the set of patients receiving treatment at time $t$, and $N_n$ is nurse $n$'s maximum simultaneous capacity. The objective is usually a combination of minimizing total patient waiting time and maximizing chair utilization across the unit's operating hours:

$$

\min \sum_{i} w_i (s_i - r_i) + \beta \sum_{k} \text{IdleTime}_k

$$

where $r_i$ is the time patient $i$ is ready and present to begin treatment, and $w_i$ is their clinical priority weight. In practice, this problem has a chained structure across several resource types at once — drug, chair, and nurse. For this reason, it's typically modeled with interval variables and cumulative constraints within a constraint programming framework, since a classical linear formulation becomes complicated and slow for this kind of chained dependency.

### Room for Academic and Research Work

Chemotherapy chair scheduling is a younger field than operating room scheduling or nurse scheduling, but it's growing fast in the healthcare operations research literature, and there's still plenty of room for research here. One active research direction is modeling uncertainty in infusion duration — a patient's reaction to the drug isn't known exactly in advance, and the likelihood of side effects during treatment isn't either. Approaches like stochastic programming or robust optimization can make the schedule more resilient to this uncertainty. Another direction is coordinating the pharmacy-chair-nurse chain simultaneously; much of the literature still studies these three resources separately rather than as one integrated system, even though in practice they're tightly interdependent.

Other topics can also make for good research. One example is fair scheduling across patients with different clinical priorities. Another is multi-day planning for patients whose treatment protocol spans several weeks, where the exact spacing between sessions must be respected. These topics can form the basis of a master's thesis or a research paper, sitting right at the intersection of operations research and healthcare service management.

![Layout of several chemotherapy chairs with IV lines and scheduled appointment slots](./chemotherapy-chair-scheduling-mid.webp)

### Implementation in Python

Solving this problem doesn't require expensive commercial software. Google's open-source [OR-Tools](https://developers.google.com/optimization) library is very well suited to it, and its CP-SAT module in particular is a powerful tool here. The concept of interval variables and cumulative constraints is designed exactly for this kind of problem, making it straightforward to model the chair, the nurse, and the drug-preparation precedence all at once. The input data includes a patient list, the estimated infusion duration for each protocol, and pharmacy preparation time.

This data can be read directly from an Excel or CSV file, with columns for patient ID, protocol type, duration, and drug-ready time, and fed straight into the model. For centers that view the problem through a more cost-based, linear lens, there's another option: combining [Pyomo](https://www.pyomo.org/) or [PuLP](https://coin-or.github.io/pulp/) with open-source solvers like [HiGHS](https://highs.dev/) or [CBC](https://github.com/coin-or/Cbc). The key point is that even a small chemotherapy unit in a public hospital, with no budget for commercial hospital scheduling software, can build a practical, free scheduling system for itself using these same open-source Python tools.

Chair scheduling is one piece of wider hospital operations scheduling; the same CP-SAT ideas drive [operating room scheduling](/en/notes/operating-room-scheduling/), where surgeries must fit into rooms without overlap.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

### Frequently Asked Questions

<h3>What's the difference between chemotherapy chair scheduling and operating room scheduling?</h3>
<p>In operating room scheduling, the main resources are the "room" and the "surgeon." In a chemotherapy unit, the main resources are the "chair" and the "nurse." On top of that, an extra precedence constraint gets added to the problem: pharmacy drug preparation, which creates its own distinct chained dependency.</p>

<h3>Where should I start to learn how to model this kind of healthcare optimization problem?</h3>
<p>The <a href="/courses/health-opt/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Healthcare Systems Optimization with Python</a> course covers exactly this kind of problem through a project-based approach. It teaches scheduling and resource allocation in a hospital setting with OR-Tools, and is a good place to start.</p>

<h3>What if my treatment center needs a dedicated scheduling system for its infusion or chemotherapy unit?</h3>
<p>Every treatment center has its own constraints around chair count, nurse count, and drug protocols. Modeling these constraints precisely requires looking at your specific case. You can share the details of your problem through the <a href="/en/services/" style="color:#2563EB; font-weight:bold;">services</a> page.</p>
