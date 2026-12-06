---
title: "Retail Staff Scheduling With Boolean Variables in CP-SAT"
description: "Building a retail shift scheduling model step by step with CP-SAT in OR-Tools, from Boolean variables and role qualifications to a fairness objective."
pubDate: 2026-12-06
author: "dr-soroudi"
image: "./retail-staff-scheduling-cp-sat.webp"
imageAlt: "Weekly shift table for a store with cashier and restocker roles across morning, afternoon and evening shifts"
minimalImage: "./retail-staff-scheduling-cp-sat_mini.webp"
minimalImageAlt: "Minimal icon of a store shift calendar with two role rows"
tags: ["OR-Tools", "CP-SAT", "Workforce Scheduling", "Constraint Programming", "Python"]
---

Suppose you manage a small store. Every week you have to build the shift schedule for four employees, each qualified for only one or two roles: cashier and restocker. There must always be a cashier on duty, a restocker must not take a morning shift right after an evening shift, and the workload should be shared fairly. We saw the same problem with a different formulation in [employee shift scheduling with CP-SAT](/en/notes/employee-shift-scheduling-cp-sat/). This time we build the model with nested Boolean variables based on each employee's roles, rather than a simple linear index.

## Creating an Empty Model

Every CP-SAT model starts with an empty `CpModel` object. All variables and constraints are added to it later.

```python
from ortools.sat.python import cp_model

model = cp_model.CpModel()
```

## Employees, Days, Shifts and Roles

First we list the employees together with the roles each one is qualified for. Each employee can have one or two roles.

```python
employees = {"Phil": ["Restocker"],
             "Emma": ["Cashier", "Restocker"],
             "David": ["Cashier", "Restocker"],
             "Rebecca": ["Cashier"]}
```

The schedule covers one week, each day has three shifts, and the store has two roles.

```python
days = ["Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
        "Sunday"]

shifts = ["Morning",
          "Afternoon",
          "Evening"]

roles = ["Cashier",
         "Restocker"]
```

## Decision Variables

For every combination of employee, role, day and shift, we need a Boolean variable that indicates whether that employee works that role, on that day, in that shift. A Boolean variable has domain $\{0,1\}$.

```python
schedule = {e:
             {r:
               {d:
                 {s: model.new_bool_var(f"schedule_{e}_{r}_{d}_{s}")
                   for s in shifts}
                 for d in days}
               for r in roles}
             for e in employees}
```

These four nested levels correspond exactly to the problem's four dimensions: employee, role, day and shift. From here on, each new constraint adds just one real-world restriction on these variables.

## Cashier Coverage

At any moment there must be exactly one cashier on duty.

```python
for d in days:
    for s in shifts:
        model.add(sum(schedule[e]["Cashier"][d][s] for e in employees) == 1)
```

## Restocker Coverage

Restocking only needs one shift per day, not all three.

```python
for d in days:
    model.add(sum(schedule[e]["Restocker"][d][s] for e in employees for s in shifts) == 1)
```

## No Evening-Then-Morning Shifts for Restockers

Limiting the restocking shifts in each consecutive evening–morning pair to at most one prevents accumulated fatigue.

```python
for i in range(len(days)-1):
    model.add(sum(schedule[e]["Restocker"][days[i]]["Evening"] + schedule[e]["Restocker"][days[i+1]]["Morning"] for e in employees) <= 1)
```

![The no evening-then-morning rule: if a restocker takes the evening shift on day d, they cannot also take the morning shift on day d+1](./retail-staff-scheduling-cp-sat-mid.webp)

## At Most One Role per Shift

An employee qualified for both roles can only do one of them in a given shift, not both at once.

```python
for e in employees:
    for d in days:
        for s in shifts:
            model.add(sum(schedule[e][r][d][s] for r in roles) <= 1)
```

## Respecting Role Qualifications

To prevent assigning an employee to a role they are not qualified for, we fix the corresponding variable to zero.

```python
for e in employees:
    for r in roles:
        for d in days:
            for s in shifts:
                if r not in employees[e]:
                    model.add(schedule[e][r][d][s] == 0)
```

## No Morning and Evening Shift on the Same Day

On any given day, each employee takes the morning shift, the evening shift or neither, but never both.

```python
for e in employees:
    for d in days:
        model.add(sum(schedule[e][r][d]["Morning"] + schedule[e][r][d]["Evening"] for r in roles) <= 1)
```

## Solving the Initial Model

With just these constraints, we can hand the model to the solver.

```python
solver = cp_model.CpSolver()

solver.solve(model)
```

## Weekly Hours Cap

The store owner does not want to pay overtime, so each employee works at most 10 shifts per week (40 hours).

```python
for e in employees:
    model.add(sum(schedule[e][r][d][s] for r in roles for d in days for s in shifts) <= 10)
```

## Employee-Specific Constraints

Sometimes an employee has their own conditions. Phil, for example, is a full-time student who wants to work exactly 4 shifts per week and cannot take morning or afternoon shifts on weekdays.

```python
model.add(sum(schedule["Phil"][r][d][s] for r in roles for d in days for s in shifts) == 4)

model.add(sum(schedule["Phil"][r][d][s] for r in roles for d in days if d not in ["Saturday", "Sunday"] for s in shifts if s in ["Morning", "Afternoon"]) == 0)
```

Sometimes the restriction is between two employees. Phil and Emma do not get along, so they should never work the same shift.

```python
for d in days:
    for s in shifts:
        model.add(sum(schedule[e][r][d][s] for e in ["Phil", "Emma"] for r in roles) <= 1)
```

## Sharing Weekend Shifts Equally

For fairness, Saturday and Sunday shifts should be divided equally among all employees.

```python
for e in employees:
    model.add(sum(schedule[e][r][d][s] for r in roles for d in ["Saturday", "Sunday"] for s in shifts) == 2)
```

## Time-Off Requests

Emma wants Monday to Friday off. We write this request as a hard constraint too.

```python
model.add(sum(schedule["Emma"][r][d][s] for r in roles for d in ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"] for s in shifts) == 0)
```

If she later changes her mind and only wants Monday to Wednesday off, we simply rewrite the same constraint with the shorter range of days.

```python
model.add(sum(schedule["Emma"][r][d][s] for r in roles for d in ["Monday", "Tuesday", "Wednesday"] for s in shifts) == 0)
```

## Objective: Fair Distribution of Shifts

So far every constraint has been hard; there is no objective yet. To balance the workload across employees as much as possible, we first define an integer variable for each employee's total number of shifts.

```python
# total_shifts[e] indicates the number of shifts worked by employee `e`
total_shifts = {e: model.new_int_var(0, 10, f"total_shifts_{e}")
                for e in employees}

for e in employees:
    model.add(total_shifts[e] == sum(schedule[e][r][d][s] for r in roles for d in days for s in shifts))
```

Then we find the largest and smallest number of shifts among the employees, excluding Phil, who works part-time.

```python
min_shifts = model.new_int_var(0, 10, "min_shifts")
model.add_min_equality(min_shifts, [total_shifts[e] for e in employees if e != "Phil"])

max_shifts = model.new_int_var(0, 10, "max_shifts")
model.add_max_equality(max_shifts, [total_shifts[e] for e in employees if e != "Phil"])
```

Finally, the objective minimizes the gap between the busiest and the least busy employee. The smaller the gap, the fairer the distribution.

```python
model.minimize(max_shifts - min_shifts)
```

## Summary

What stands out in this model is how it is built incrementally. Each new constraint adds only one simple statement to the code; role qualifications, rest between shifts and even fairness in the objective do not make the model complicated. This modular style is exactly what makes constraint programming attractive for real scheduling problems: we add constraints one by one, and the solver finds a solution consistent with all of them.

To try the model on larger problems or with another objective, the core constraints (coverage, qualification, rest, hours cap) stay almost unchanged; only the input data and the objective change.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/courses/optimization-modeling/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>Why use a nested dictionary for schedule instead of a simple variable?</h3>
<p>Because the problem has four dimensions: employee, role, day and shift. A nested dictionary is the most readable way to access each variable directly by those dimensions; larger projects often use NumPy arrays or pandas for the same purpose.</p>

<h3>Can this model also be written with interval variables?</h3>
<p>Yes. When shifts have variable length or the exact start time should also be optimized, modeling with interval variables and a cumulative constraint is more suitable. The <a href="/en/notes/cpsat-scheduling-guide/">CP-SAT scheduling guide</a> covers that approach in more detail.</p>

<h3>Where should I start learning this kind of modeling step by step?</h3>
<p>The <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Vehicle Routing with Python</a> course (in Persian) starts from these basics and teaches assignment and scheduling with CP-SAT step by step through several hands-on projects.</p>
