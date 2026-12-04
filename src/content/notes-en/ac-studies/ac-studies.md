---
title: "10 Studies in Power Systems That Need AC Power Flow"
description: "An introduction to 10 important power-system studies that, because they depend on voltage, reactive power, or precise losses, can only be carried out with AC power flow."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./ac-studies-mini.webp"
minimalImageAlt: "A minimal optimization icon"
image: "./ac-studies.webp"
imageAlt: "AC power flow studies: which problems actually require AC power flow?"
tags: ["Power Systems", "Power Flow", "AC Power Flow"]
---

DC power flow is a simple, fast method, but it doesn't answer many of the important questions in power system engineering. That's because the DC model assumes voltage magnitude is always exactly one per unit at every bus, assumes network losses are zero, and leaves reactive power out of the equations entirely. So any study that actually revolves around one of these three things — voltage, reactive power, or losses — has to be done with AC power flow instead.

## Video walkthrough

Watch the video walkthrough of which studies need AC power flow (in Persian): [https://www.aparat.com/v/aug8432](https://www.aparat.com/v/aug8432)

## 10 Power System Studies That Need AC Power Flow

### 1. Voltage Stability Studies
This study matters because it tells you how much load the grid can carry before voltage collapse — a phenomenon that, if it occurs, can cascade into widespread outages and large-scale blackouts. The analysis establishes the grid's voltage security margin and tells the operator how far the current operating point is from the critical point. P-V and Q-V curve analysis depends entirely on voltage magnitude and reactive power — quantities that simply don't exist in the DC model.

### 2. Optimal Reactive Power Dispatch
This study is one of the main tools for fixing a grid's voltage problems. By precisely tuning how much reactive power is produced or absorbed at different points in the network, you can correct excessive voltage sag or rise. In practice, this is usually carried out through optimal capacitor placement and operation, transformer tap adjustment, and reactive-power control of inverters at renewable sources (such as PV and wind).

### 3. Sizing and Siting Capacitors and FACTS Devices
Deciding where to install capacitors or FACTS (Flexible AC Transmission System) devices, and how much capacity they need, requires knowing the precise voltage profile along the network — information that only comes from solving AC power flow. Because they respond far faster than traditional mechanical equipment, FACTS devices play an important role in grid control, with applications including:

- **Voltage control** — precise, continuous bus-voltage regulation at high response speed (e.g., SVC and STATCOM)
- **Power-flow control on lines** — steering power flow toward less-loaded lines and preventing overload on critical ones (e.g., TCSC and UPFC)
- **Increased transmission capacity** — getting more use out of existing line capacity without building new lines
- **Improved grid stability** — widening the voltage-stability and transient-stability margin, especially under disturbances or faults
- **Reduced losses** — optimizing reactive power flow across the network and cutting losses from unnecessary current flow

### 4. Precise Loss Calculation and Minimization
Network losses are the portion of generated energy that never reaches the consumer, dissipated as heat in the resistance of lines and equipment — and they directly affect utilities' operating costs and profitability. Cutting losses doesn't just save money; by reducing the need for extra generation, it also reduces environmental impact and emissions. Both active and reactive losses depend on the actual current magnitude and the voltage-angle difference — quantities the DC model ignores.

### 5. Distribution System Studies
In distribution feeders, the resistance-to-reactance (R/X) ratio is much higher than in transmission networks. The DC model's simplifying assumption of ignoring line resistance produces significant error under these conditions, which is why nearly all distribution-feeder studies are carried out with the AC model.

### 6. State Estimation
State estimation is the process of inferring the true state of the power system — the voltage magnitude and angle at every bus — from a limited, and sometimes incomplete, set of field measurements (such as power, current, and voltage). This study plays a central role in the grid operations control center, since it provides a reliable, real-time picture of system conditions that underpins other operational decisions, including security analysis, optimal power flow, and fault detection. Because this process is built directly on the nonlinear active- and reactive-power equations, its accuracy depends on the full AC power-flow model.

### 7. DG / Renewable Hosting Capacity
Assessing the voltage rise caused by connecting distributed generation — such as solar PV — to a distribution feeder can't be analyzed without the AC model. Only by precisely computing voltage magnitude can you determine how much distributed generation capacity a feeder can host without running into voltage problems.

### 8. Microgrid Analysis in Islanded Operation
Under normal conditions, microgrids stay connected to the main grid and take their voltage and frequency reference from it. But during a fault, or by design, they can disconnect from the main grid and continue operating in islanded mode. In that state, the microgrid no longer has an external voltage and frequency reference and must stabilize and control both quantities on its own, using its internal generation sources — such as diesel generators, batteries, or smart inverters. That task requires a precise, moment-to-moment analysis of the active and reactive power balance, to prevent excessive voltage or frequency drift.

### 9. Setting the Initial Operating Point for Stability Studies
Before running any dynamic or transient stability simulation, the power system must be placed at a well-defined, stable initial operating point that serves as the starting basis for the calculations. This operating point includes the precise voltage magnitude and angle at every bus, along with the active and reactive power output of every generator under steady, pre-disturbance conditions. This information can only come from fully solving the AC power-flow equations; any error in establishing this operating point feeds directly into incorrect results in the subsequent dynamic and transient stability analysis.

### 10. Distribution Network Reconfiguration
Distribution network reconfiguration is the process of changing the open/closed status of switches already present in the network, reshaping its topology without changing any physical equipment. The main goal of this study is to find a network configuration that minimizes power losses and improves the voltage profile across the feeders, all while respecting constraints such as the network's radial structure and equipment capacity. Evaluating any candidate configuration requires precisely computing the actual losses and voltage at every point in the network — two quantities that come directly out of solving AC power flow. For more on this problem, see the note on [distribution network reconfiguration](/en/notes/dist-reconfiguration/).

## The common thread

Any study where **voltage (magnitude, not just angle)**, **reactive power**, or **precise losses** matter can't rely on the DC model's simplifying assumptions (fixed voltage, no losses, no reactive power).

> Choosing correctly between DC and AC is itself an engineering decision: DC for speed and scalability in large planning studies, and AC for accuracy in studies where voltage and reactive power play the central role.

If you want to learn how to model and solve AC-OPF in Python with Pyomo step by step, this is covered project-by-project in the <a href="/courses/advanced-power-system/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Advanced Power System Optimization course</a>. Before you start, reviewing the note on [mathematical modeling and why it matters](/en/notes/mathematical-modeling-art/) gives a good conceptual foundation, and for running things without any local installation, the [Google Colab guide](/en/notes/google-colab/) and the note on [practical ways to call solvers in Pyomo](/en/notes/pyomo-solvers/) can help.

If you need [help with an optimization project](/en/services/) of your own, the services page is a good place to start.
