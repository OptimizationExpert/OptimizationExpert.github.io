---
title: "Employee Shift Scheduling With CP-SAT in OR-Tools"
description: "How to build an employee shift roster with CP-SAT in OR-Tools that guarantees coverage of every shift and honors as many time-off requests as possible."
pubDate: 2026-12-06
author: "dr-soroudi"
image: "./employee-shift-scheduling-cp-sat.webp"
imageAlt: "Weekly staff roster with morning, evening and night shifts and employees assigned to each cell"
minimalImage: "./employee-shift-scheduling-cp-sat_mini.webp"
minimalImageAlt: "Minimal icon of a shift calendar with morning, evening and night rows"
tags: ["OR-Tools", "CP-SAT", "Workforce Scheduling", "Constraint Programming", "Python"]
---

Every Sunday morning, the manager of a small clinic spent about two hours building the next week's nurse roster. Every time, at least one person ended up with a night shift followed straight by a morning shift, without enough rest in between. When one nurse asked for her birthday off, the manager rebuilt the whole roster from scratch, and someone else was still unhappy.

This is exactly the problem operations research calls **employee scheduling**, often known in academia and hospitals by the more specific name **Nurse Rostering Problem**. The good news is that the CP-SAT module in OR-Tools can build such a roster in a fraction of a second, without human error, while respecting several real constraints at once: enough staff on every shift, the required rest between a night shift and the next morning, and as many time-off requests as possible. It is one of the most widely used OR-Tools topics, because almost every business with shift workers faces this problem sooner or later, from pharmacies and clinics to call centers, retail chains, warehouses and factory lines.

Until a few years ago, most managers followed the clinic's path: a spreadsheet, some guesswork and, at best, a simple formula to count each person's shifts. The problem is not that this is slow. It is that as staff and constraints grow, the number of possible rosters becomes so large that no human can be sure the roster is the best one, or even that it respects every legal constraint.

## Mathematical Formulation

Let $E$ be the set of employees, $D$ the set of days in the planning horizon, and three shifts per day: morning, evening and night, $S = \{m, e, n\}$. The binary decision variable $x_{k,d,s}$ equals one if employee $k$ works shift $s$ on day $d$, and zero otherwise.

The first constraint limits each employee to at most one shift per day:

$$
\sum_{s \in S} x_{k,d,s} \le 1 \qquad \forall k \in E,\ d \in D
$$

The second guarantees enough staff on each shift. If $r_{d,s}$ is the number of people needed on day $d$, shift $s$:

$$
\sum_{k \in E} x_{k,d,s} \ge r_{d,s} \qquad \forall d \in D,\ s \in S
$$

The third is the realistic heart of the model: no employee may work a night shift and then be back at work the next morning. It can be written as a simple inequality:

$$
x_{k,d,n} + x_{k,d+1,m} \le 1 \qquad \forall k \in E,\ d \in D \setminus \{|D|\}
$$

Finally, for fairness, we cap each employee's total number of shifts over the horizon so the workload is spread fairly evenly:

$$
\sum_{d \in D}\sum_{s \in S} x_{k,d,s} \le M \qquad \forall k \in E
$$

The objective maximizes the number of time-off requests granted. If $R$ is the set of (employee, day, shift) triples for which the employee has requested time off:

$$
\max \sum_{(k,d,s) \in R} \left(1 - x_{k,d,s}\right)
$$

Why can't this be solved by trial and error? Even for a small team of eight over two weeks, the number of possible shift assignments quickly reaches millions, because each employee has four choices per day (three shifts or off), and all those choices must be consistent for every employee and every day at once. That is the hallmark of a combinatorial problem, where blind search is useless and a smart solver such as CP-SAT becomes essential.

## Implementation

This model needs no expensive commercial solver. Google's open-source [OR-Tools](https://developers.google.com/optimization) library and its CP-SAT module are built exactly for discrete combinatorial problems like this. The implementation starts by creating a `CpModel`, then defines a Boolean variable with `new_bool_var` for every employee–day–shift triple.

The "at most one shift per day" constraint can be written directly with the helper `add_at_most_one`, without building the inequality by hand. Coverage of each shift is a simple linear constraint, `model.add(sum(...) >= r)`. The more interesting one is the rest constraint between a night shift and the next morning: it can be written with `add_implication` as "if the night shift is on, the next morning shift is off". This is the same conditional pattern usually seen with `OnlyEnforceIf` in OR-Tools, a cleaner alternative to traditional Big-M formulations, as explained in [OnlyEnforceIf vs Big-M](/en/notes/cpsat-only-enforce-if-vs-big-m/).

The cap on each employee's shifts is a linear constraint on the sum of that employee's variables. The objective is defined with `model.maximize` over the (negated) variables tied to time-off requests. To solve, create a `CpSolver` and call `solve` on the model; for larger problems, setting `num_search_workers` to several cores and a time limit with `max_time_in_seconds` lets the solver use parallel search. If you are new to CP-SAT basics, the [introduction to constraint programming](/en/notes/cp-intro/) is a good starting point before this model.

Another practical point: the objective does not always have to focus on time-off requests. In real projects the goal is sometimes minimizing overtime cost, sometimes maximizing staff satisfaction with preferred shifts, and sometimes a weighted combination of several criteria. The core constraints (coverage, rest, fairness cap) stay the same in all of these, and only the objective changes. That modularity is one reason CP-SAT is so popular for this family of problems.

## Results

To test the model we built a realistic scenario: eight employees, a two-week horizon (14 days) and three shifts per day. Staffing needs differ between weekdays and weekends: weekdays need three, two and one person on the morning, evening and night shifts, and weekends need slightly fewer. Eight scattered time-off requests were recorded over the period.

Running the model with OR-Tools 9.15, CP-SAT reached a proven optimal solution (OPTIMAL) in about 0.02 seconds, effectively instantly. All eight time-off requests were granted, and 78 roster cells were filled across the 14 days and three shifts. Even more interesting, the workload came out balanced: the least-loaded employee had nine shifts and the most-loaded ten over the two weeks, even though the objective did not target balance directly. The shift cap alone was enough to produce it.

![An employee with a Sunday night shift, and the rest constraint that frees them from the Monday morning shift](./employee-shift-scheduling-cp-sat-mid.webp)

The lesson is that a simple night-to-morning rest constraint on its own prevented accumulated fatigue without making the model more complex. That is the balance most real workforce scheduling problems look for: simple, understandable constraints rather than heavy, slow formulations.

Solve speed is also notable. Even if we grow the team to twenty or thirty people and the horizon to a full month, the search space gets much larger, but CP-SAT usually still reaches an optimal or near-optimal solution within seconds, because the constraints (coverage, rest, shift cap) are local and propagate quickly during constraint search. The same model, without structural changes, works for a ten-person store or a hundred-person call center; only the input data changes.

## Common Mistakes

The first common mistake is forgetting the "at most one shift per day" constraint. Without it, the solver can give one employee two or three shifts on the same day, because mathematically nothing forbids it.

The second is formulating the rest constraint with heavy Big-M methods instead of `add_implication` or `OnlyEnforceIf`. Big-M is not only less readable; a poorly chosen M can slow the solve dramatically or even lead to a wrong answer.

The third is a mismatch between defined staffing needs and the actual number of employees. If total shift requirements exceed the team's real capacity, the model has no feasible solution and the solver returns INFEASIBLE. If that happens, the guide to [diagnosing infeasible models](/en/notes/infeasible-model-diagnosis/) walks through debugging step by step.

The fourth is ignoring fairness. If the objective focuses on a single criterion, such as granted requests, with no cap on each employee's shifts, the solver may spread the workload very unevenly, the same issue addressed in a similar way in the [crew pairing problem](/en/notes/crew-pairing-problem/).

## Exercise for the Reader

Make the model a little more realistic: add a constraint that no employee works more than three consecutive days, and that every employee gets at least one full day off each week. Many real labor laws contain exactly these rules.

If you write your own model, or just have an idea for formulating the new constraint, [send it to us](/en/contact/). We would be glad to see different readers' solutions and feature the best ones in future updates of this note.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

For more CP-SAT modeling patterns, from interval variables to performance tuning, see the [CP-SAT scheduling guide](/en/notes/cpsat-scheduling-guide/).

## Frequently Asked Questions

<h3>How is this different from airline crew pairing?</h3>
<p>In employee shift scheduling, the basic decision unit is a fixed shift at one location, such as the morning or night shift at a clinic. In <a href="/en/notes/crew-pairing-problem/">crew pairing</a>, the decision unit is a multi-day chain of flights across several cities. Both have a covering/assignment structure, but their scale and geographic complexity differ.</p>

<h3>Is CP-SAT suitable for hundreds of employees and a full one-year horizon?</h3>
<p>For larger scales, it is usually better to split the planning horizon into smaller pieces, for example monthly, and pass each piece's solution to the next. Tuning parameters such as the number of parallel solver workers also has a big effect on solve speed at these scales.</p>

<h3>Where should I start learning this kind of modeling?</h3>
<p>The <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Vehicle Routing with Python</a> course (in Persian) starts from the basics of decision variables, objectives and constraints and, through 20 hands-on OR-Tools and CP-SAT projects, including one on calendar planning, builds the skill to model assignment and scheduling problems like this one.</p>

<h3>Does the model handle conflicting time-off requests?</h3>
<p>Yes. The objective only tries to grant as many requests as possible rather than treating them as hard constraints. If two requests conflict with each other or with shift coverage, the model still returns a feasible solution and simply leaves some requests unmet.</p>
