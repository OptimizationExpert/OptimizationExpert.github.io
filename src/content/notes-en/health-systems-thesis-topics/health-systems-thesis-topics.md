---
title: "15 Thesis Topics in Healthcare Systems Optimization"
description: "A guide for optimization and industrial engineering students: 15 healthcare thesis topics, each with a base model, novelty angle and data source."
pubDate: 2026-12-06
author: "dr-soroudi"
minimalImage: "./health-systems-thesis-topics_mini.webp"
minimalImageAlt: "Icon of a thesis book next to a health symbol and an optimization chart"
image: "./health-systems-thesis-topics.webp"
imageAlt: "Guide to choosing a thesis topic in healthcare systems optimization: hospitals, ambulances, drugs and scheduling"
tags: ["Healthcare Optimization", "Thesis Topics", "Mathematical Modeling", "Industrial Engineering"]
---

"What should my thesis be about?" For many master's and PhD students in optimization and industrial engineering, this is the hardest stage of the whole program. The topic has to be new, but not so hard that it cannot be finished in a year. It needs data. And it should lead to a paper.

Healthcare is one of the best areas for this choice. Its problems are real and tangible, their impact is clear, and leading operations research journals are very interested in them. At the same time, in many countries locally grounded research with real data is still scarce in this area, which creates a good opportunity for a publishable thesis.

This note introduces 15 topics. For each one it gives the problem, the base model and, most importantly, the **novelty angle**: the thing that turns a course exercise into a defensible thesis.

## Before You Choose: Four Criteria

Before going through the list, check every topic against these four criteria:

- **Data:** Do you have access to real data? Data from a hospital, a medical university, a city emergency service or official statistics multiplies a thesis's value.
- **Supervisor:** Choose a topic close to your supervisor's area. Good supervision matters more than an exciting topic.
- **Base model:** Every good topic builds on a well-known model from the literature. Build your novelty on that model rather than from scratch.
- **Tools:** The model must be implementable. Free Python tools such as Pyomo and OR-Tools are enough for this.

If you are still unsure about modeling itself, read [the art of mathematical modeling](/en/notes/mathematical-modeling-art/) before continuing.

## Scheduling and Capacity Management

### 1. Operating room scheduling with uncertain surgery times

The problem is assigning surgeries to rooms and days. The main difficulty is the uncertain duration of each surgery. The base model is a mixed-integer scheduling program, with two-stage stochastic or robust versions being common; see [operating room scheduling](/en/notes/operating-room-scheduling/).

**Novelty angle:** Include ICU and post-surgery ward capacity in the same model. A surgery with no post-operative bed is effectively cancelled, and linking these two decisions is rarely seen in local studies.

### 2. Nurse scheduling with fairness and preferences

Shifts must be arranged so coverage is complete, work and rest rules are respected and nurses' preferences are considered. Constraint programming with the CP-SAT solver is a very good fit.

**Novelty angle:** **Rescheduling** after a nurse's sudden absence, so that everyone else's schedule changes as little as possible. For a related example, see [hospital staff scheduling with LNS](/en/notes/hospital-staff-scheduling-lns/).

### 3. Clinic appointment scheduling with no-shows

Some patients do not show up for their appointments. Without overbooking, the physician sits idle; with too much, patients wait. The base model is a stochastic program that balances the two.

**Novelty angle:** Predict each patient's no-show probability with machine learning and use that probability directly in the scheduling model. The note on [outpatient appointment scheduling](/en/notes/outpatient-appointment-scheduling/) is a good starting point.

### 4. Chemotherapy and dialysis chair scheduling

Treatment sessions have different lengths and must fit onto a limited number of chairs, with each nurse's workload cap as a key constraint. This is a resource-constrained scheduling problem.

**Novelty angle:** Coordination with drug preparation in the pharmacy. Chemotherapy drugs must be prepared just before the session, which constrains the start time. For a similar problem, see [dialysis chair scheduling](/en/notes/dialysis-chair-scheduling/).

### 5. ICU capacity management and patient admission

When the ICU is nearly full, which patient should be admitted, and which should be moved to a ward sooner? These decisions repeat every hour. A Markov decision process or multi-period stochastic model is the right tool.

**Novelty angle:** Combine the admission policy with forecasts of emergency arrivals and scheduled surgeries.

### 6. Radiotherapy treatment planning

Treatment start dates and sessions must be scheduled on limited machines. Patients differ in urgency, and some must not wait. The base model is integer scheduling with priorities.

**Novelty angle:** A **capacity reservation** policy for urgent patients who arrive in later days. The note on [radiotherapy scheduling](/en/notes/radiotherapy-scheduling-optimization/) covers this problem in more detail.

## Healthcare Logistics and Supply Chains

### 7. Blood supply chain with perishability and blood types

Blood has a limited life, and blood types are only compatible with certain other types. The problem covers collecting, storing and distributing blood among hospitals. The base model is a multi-period mixed-integer inventory and network program.

**Novelty angle:** Simultaneous uncertainty in donation and demand, plus lateral transshipment of blood between hospitals. The note on [blood bank inventory management](/en/notes/blood-bank-inventory-management/) explains the base model.

### 8. Drug inventory under shortages

Drugs differ in importance, the budget is limited and some drugs have substitutes. You must decide which drug to order, when and how much. The base model is multi-period inventory with a robust approach.

**Novelty angle:** Modeling **shortages and supply disruptions**. In countries with frequent supply disruptions this is a very real problem, and local research on it has high publication value. See [hospital pharmacy inventory](/en/notes/hospital-pharmacy-inventory/).

### 9. Vaccine distribution in the cold chain

Where should vaccination centers be, and which routes should refrigerated vehicles take to deliver vaccines? Temperature and time are the two main constraints. This is a location-routing problem; see [cold chain vaccine routing](/en/notes/cold-chain-vaccine-routing/).

**Novelty angle:** The risk of cold chain failure, and fair coverage of rural and remote areas.

### 10. Home health care routing and scheduling

Nurses have to visit patients at home. Each patient has a time window and needs particular skills. The problem is vehicle routing with time windows and skill matching.

**Novelty angle:** **Continuity of care**, meaning a fixed nurse for each patient over a multi-day horizon. This constraint makes the problem noticeably harder and more interesting.

## Emergency and Disaster Management

### 11. Ambulance location and dynamic relocation

Where should ambulances be stationed, and when one is dispatched, how should the others move to keep the city covered? Classic covering models are the starting point.

**Novelty angle:** Using time-of-day traffic data. For three different angles on this problem, see [ambulance station location](/en/notes/ambulance-location-mclp/), [ambulance dispatch with probabilistic coverage](/en/notes/ambulance-dispatch-location-optimization/) and [dynamic ambulance relocation](/en/notes/ambulance-relocation-problem/).

### 12. Casualty allocation in mass-casualty incidents

After a major incident, which hospital, and which ambulance, should each casualty go to based on triage? Allocation and routing must be decided together.

**Novelty angle:** Hospital capacity changes constantly in the first hours of a crisis. Modeling that dynamic sets the topic apart from the common static versions.

### 13. Emergency department patient flow with simulation

How many physicians, nurses and beds does each emergency shift need to reduce waiting time? Discrete event simulation combined with optimization is the standard approach.

**Novelty angle:** Optimizing the patient **prioritization policy**, not just staffing levels. The note on [emergency department discrete event simulation](/en/notes/emergency-department-discrete-event-simulation/) teaches the simulation basics.

## Network Design and Health Policy

### 14. Kidney exchange

When a kidney donor is incompatible with their own patient, pairs can be matched in exchange cycles and chains. The goal is the largest number of transplants. The base model is an integer program on a graph.

**Novelty angle:** Accounting for the probability that a transplant in a cycle fails, and fairness for patients who rarely find a compatible donor.

### 15. Locating healthcare facilities with equitable access

Where should new clinics or specialist centers be built to improve access for deprived areas? P-median and covering models are the basis.

**Novelty angle:** An **equity objective** instead of only average distance. This change meaningfully alters the model's answer, and with real data from one region it becomes a fully publishable, locally grounded topic.

## From Topic to Proposal

Once a topic catches your eye, take these five steps:

1. **Read two or three review papers** on the problem to see where the literature stands and where the gaps are.
2. **Choose a base model** from a reputable paper and understand it precisely.
3. **Implement the base model.** If you can reproduce the paper's results, you have understood the model deeply and the foundation of your thesis is ready. The [Pyomo optimization guide](/en/notes/pyomo-optimization-guide/) and the [CP-SAT scheduling guide](/en/notes/cpsat-scheduling-guide/) can help.
4. **Define your novelty angle** and finalize it with your supervisor.
5. **Secure your data source** before the proposal is approved, not after.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>Do I need a medical background for a thesis in this area?</h3>
<p>No. These are operations research problems, and you can learn what you need about hospitals from the literature and from talking to clinical staff. More important is mastery of modeling and implementation, which is exactly what the <a href="/courses/health-opt/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Health Systems Optimization and Decision-Making with Python</a> course (in Persian) teaches, with twenty complete projects in this area.</p>

<h3>What if I do not have access to real hospital data?</h3>
<p>Many papers publish their sample datasets. You can start with those and also build realistic synthetic data. Still, real data, even from one small unit, noticeably increases a thesis's value and its chance of publication.</p>

<h3>Which tool is better for implementation?</h3>
<p>For scheduling and assignment problems, OR-Tools and the CP-SAT solver are a strong, free option. For linear, integer and stochastic programming models, Pyomo with free solvers such as HiGHS is a good fit. Both are completely free and sufficient for a thesis.</p>

<h3>Is a model review or expert guidance available?</h3>
<p>Yes. If you have written your model and are stuck on implementation, infeasibility or slow solves, you can get an expert review through <a href="/en/services/" style="color:#2563EB; font-weight:bold;">expert consulting</a>. This is a review and guidance service; it does not include writing the thesis for the student.</p>
