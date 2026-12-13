---
title: "Emergency Department Discrete Event Simulation"
description: "Why analyzing emergency department crowding needs discrete event simulation alongside optimization models, and how to implement it in Python with SimPy."
pubDate: 2026-12-06
author: "dr-soroudi"
minimalImage: "./emergency-department-discrete-event-simulation_mini.webp"
minimalImageAlt: "Minimal icon of simulating a patient queue in an emergency department"
image: "./emergency-department-discrete-event-simulation.webp"
imageAlt: "Concept illustration of discrete event simulation in a hospital emergency department"
tags: ["Healthcare Optimization", "Simulation", "Emergency Department", "SimPy", "Operations Research"]
---

An emergency department manager asks herself: if I hire one more physician, will the waiting line really get shorter? If I add two observation beds, will patients be discharged sooner? She cannot test these changes on real patients. She needs the answer some other way before making any decision.

In most notes on this site, answers to questions like these come from an optimization model: an integer program finds the best schedule or allocation. But there is a different kind of question. Patients arrive randomly, treatment times are uncertain and several units share resources at once. How exactly does the real system behave? A simple optimization model cannot answer that. This is where another tool comes in: **discrete event simulation** (DES).

In DES, the system is modeled as a sequence of separate events: patient arrival, start of triage, end of triage, start of treatment, end of treatment, discharge. Each event happens at a random moment in time, and the computer simulates them one by one in time order. At the end, average waiting time, queue length and resource utilization can be measured directly from the simulation output.

### Why This Matters

Emergency department crowding is a global problem, not just a local one. Mayo Clinic has used discrete event simulation for years to analyze patient flow bottlenecks in its emergency departments, and the UK's NHS uses simulation models to plan bed and staff capacity.

The value of DES is that any change can be tried in a virtual world before it happens for real. Adding a physician, changing triage rules or rearranging beds can all be tested in the model first, so the hospital discovers the financial and clinical risk of a wrong decision before implementing it.

Another important point is that DES and optimization are not rivals. An optimal scheduling rule can be embedded in a simulation model and its real behavior tested under full uncertainty. In the research literature this combination is called **simulation optimization**.

### The Mathematical Framework

The theoretical basis of DES comes from queueing theory. The simplest case is a queue with arrival rate $\lambda$ and service rate $\mu$ per server. One of the most useful relations is **Little's law**:

$$
L = \lambda W

$$

Here $L$ is the average number of patients in the system, $\lambda$ the patient arrival rate and $W$ the average time each patient spends in the system. The relation holds for any stable queueing system, regardless of the arrival or service distribution.

The problem is that classic queueing formulas such as the $M/M/c$ model make many simplifying assumptions. They usually assume a single patient class and a uniform resource. A real emergency department has several patient classes by severity and needs several resource types at once, such as physicians, nurses and beds. Once these complexities are added, closed-form formulas no longer work, and that is exactly where discrete event simulation replaces the analytical formula.

![Concept illustration of the sequence of discrete events along an emergency patient's path](./emergency-department-discrete-event-simulation-mid.webp)

### Research Potential

The area is wide open for research. Most existing studies simulate one specific emergency department with local parameters, and generalizing those models to other hospitals is still an open challenge.

One attractive direction combines simulation with machine learning to forecast patient arrival rates; if the model knows how many patients will arrive tomorrow, it can evaluate capacity scenarios more accurately. Another validates simulation models against real hospital data, something that is still not standardized enough.

A newer research direction is the **hospital digital twin**: a live model continuously updated with real data. It leaves plenty of room for theses and papers in both computer science and health services management.

### Implementing It in Python

As with optimization, discrete event simulation needs no expensive software. [SimPy](https://simpy.readthedocs.io/) is the most popular open-source Python library for it, letting you define limited resources, such as the number of physicians or beds, and random arrival and service processes.

The overall model structure is: a patient generator process introduces new patients at random intervals. Each patient in turn requests resources such as a physician or an observation bed; if none is free, the patient waits in the queue. Treatment duration is sampled from a probability distribution, such as an exponential or triangular distribution.

After running the model for several independent replications, average waiting time and utilization of each resource can be computed with [pandas](https://pandas.pydata.org/). Then the same model is run once with the current physicians and once with one extra physician. Comparing the two results answers the manager's original question precisely.

If the ultimate goal is an optimal decision, not just evaluating a scenario, the simulation model can be combined with a solver. Other notes on this site show how to build optimal allocation models with [OR-Tools](https://developers.google.com/optimization), such as [hospital staff scheduling](/en/notes/hospital-staff-scheduling-lns/). Combining such a model with this simulation's output gives the hospital manager a more complete picture of the real decision.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

### Frequently Asked Questions

<h3>Does simulation replace the optimization models on this site?</h3>
<p>No. The two complement each other. Optimization finds the best decision under specific assumptions; simulation shows how that decision performs in the real world under full uncertainty. The <a href="/courses/health-opt/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Health Systems Optimization and Decision-Making with Python</a> course (in Persian) teaches both approaches side by side.</p>

<h3>Is this method only for emergency departments?</h3>
<p>No. The same framework applies to outpatient clinics, laboratories, hospital pharmacies and even factory production lines. Wherever there are queues, limited resources and random events, DES works.</p>

<h3>What should I do to apply this model to my hospital's real data?</h3>
<p>An accurate simulation model needs real patient arrival data and service times for each unit. The best way to fit the model to your hospital's conditions is through <a href="/en/services/" style="color:#2563EB; font-weight:bold;">expert consulting</a>.</p>
