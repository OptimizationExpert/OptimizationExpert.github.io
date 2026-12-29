---
title: "The Complete CP-SAT Scheduling Guide in OR-Tools: A Reference with Python"
seoTitle: "CP-SAT Solver in Python: OR-Tools Scheduling Guide"
description: "A complete CP-SAT scheduling guide in Python: interval variables, no-overlap, job shop, RCPSP and performance tuning, with full OR-Tools code examples."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./cpsat-scheduling-guide_mini.webp"
minimalImageAlt: "A simple icon of the CP-SAT solver for scheduling"
image: "./cpsat-scheduling-guide.webp"
imageAlt: "From modeling to solution with CP-SAT: variables and constraints, the solver, an optimal or feasible solution"
tags: ["Optimization", "Constraint Programming", "OR-Tools", "Scheduling", "Python", "CP-SAT"]
---

This note is your reference for learning the CP-SAT solver from OR-Tools (often searched as "CP SAT" or "CPSAT"). CP-SAT is a free, open-source tool for solving discrete scheduling and optimization problems. This module is part of Google's OR-Tools.

These same techniques underpin many real-world scheduling problems in manufacturing and services. The <a href="/courses/production-planning-scheduling/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Production Planning and Scheduling with Python</a> course teaches these problems with full implementations.

In healthcare too, nurse and operating-room scheduling is solved with exactly this tool. That's precisely the subject of the <a href="/courses/health-opt/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Healthcare Systems Optimization and Decision-Making with Python</a> course.

## Introduction

Installing the package only takes one command:

```bash
pip install ortools
```

Every model starts with two main objects. `CpModel` is where variables and constraints are defined, and `CpSolver` is responsible for solving the model.

```python
from ortools.sat.python import cp_model

model  = cp_model.CpModel()
solver = cp_model.CpSolver()
```

The general idea is that we describe a valid schedule using variables and constraints. Then we specify which schedule is better. The solver either finds the optimal solution, or returns the best solution possible within a limited time.

## Three Basic Modeling Primitives

![Three basic primitives: the interval variable, the no-overlap constraint, and the cumulative constraint](./cpsat-primitives.webp)

Every scheduling model in CP-SAT is built on three basic primitives: the interval variable, the no-overlap constraint, and the cumulative constraint.

**Interval Variable**: represents each job with a start time, a duration, and an end time. The solver itself finds its exact placement on the timeline.

```python
horizon = 30
start    = model.new_int_var(0, horizon, 'start')
end      = model.new_int_var(0, horizon, 'end')
duration = 8
interval = model.new_interval_var(start, duration, end, 'job_a')
```

**No-Overlap**: this constraint guarantees that no two intervals on one machine run at the same time. It applies to unique resources, like a single machine.

```python
intervals = []
for i, duration in enumerate([6, 8, 5]):
    s  = model.new_int_var(0, horizon, f's{i}')
    e  = model.new_int_var(0, horizon, f'e{i}')
    iv = model.new_interval_var(s, duration, e, f'iv{i}')
    intervals.append(iv)

model.add_no_overlap(intervals)
```

**Cumulative**: useful when several jobs can simultaneously use a resource with limited capacity. It's similar to renewable resources, such as a limited number of workers or machine capacity.

```python
tasks   = [{'duration': 6, 'demand': 2},
           {'duration': 6, 'demand': 2},
           {'duration': 6, 'demand': 3}]
capacity = 4

intervals = []
demands   = []
for i, t in enumerate(tasks):
    s  = model.new_int_var(0, horizon, f's{i}')
    e  = model.new_int_var(0, horizon, f'e{i}')
    iv = model.new_interval_var(s, t['duration'], e, f'iv{i}')
    intervals.append(iv)
    demands.append(t['demand'])

model.add_cumulative(intervals, demands, capacity)
```

With just these three constraints, most scheduling problems can be modeled.

## Single-Machine Scheduling

![Sequencing jobs on one machine to minimize makespan](./cpsat-single-machine.webp)

In the simplest case, several jobs must be sequenced on a single machine. Three different objectives are common for this problem.

**Minimizing makespan** (the completion time of the last job):

```python
from ortools.sat.python import cp_model

model  = cp_model.CpModel()
solver = cp_model.CpSolver()

durations = [5, 8, 3, 6, 4]
horizon   = sum(durations)

starts    = [model.new_int_var(0, horizon, f's{i}') for i in range(len(durations))]
ends      = [model.new_int_var(0, horizon, f'e{i}') for i in range(len(durations))]
intervals = [
    model.new_interval_var(starts[i], durations[i], ends[i], f'iv{i}')
    for i in range(len(durations))
]

model.add_no_overlap(intervals)

makespan = model.new_int_var(0, horizon, 'makespan')
model.add_max_equality(makespan, ends)
model.minimize(makespan)

status = solver.solve(model)
if status in (cp_model.OPTIMAL, cp_model.FEASIBLE):
    print(f'Makespan: {solver.value(makespan)}')
    for i in range(len(durations)):
        print(f'  Job {i}: [{solver.value(starts[i])}, {solver.value(ends[i])})')
```

**Minimizing total completion time** (the SPT rule is optimal):

```python
model.add_no_overlap(intervals)
model.minimize(sum(ends))

status = solver.solve(model)
if status in (cp_model.OPTIMAL, cp_model.FEASIBLE):
    order = sorted(range(len(durations)), key=lambda i: solver.value(starts[i]))
    print('SPT order:', order)
```

The SPT rule means starting with the shortest job. This order minimizes the total completion time across all jobs.

**Minimizing weighted tardiness**: each job has a due date and an importance weight.

```python
due_dates  = [7, 12, 5, 18, 10]
weights    = [3, 1, 2, 1, 2]

tardiness = []
for i in range(len(durations)):
    t = model.new_int_var(0, horizon, f'tard{i}')
    model.add_max_equality(t, [ends[i] - due_dates[i], 0])
    tardiness.append(weights[i] * t)

model.minimize(sum(tardiness))
```

`add_max_equality` bounds each job's tardiness at zero from below. The objective function minimizes the weighted sum of these tardiness values.

## Parallel Machine Scheduling

![Two parallel machines, with each job assigned to exactly one of them](./cpsat-parallel-machines.webp)

When several identical machines are available, every job must be assigned to exactly one of them. This need is solved with an optional interval variable.

For every job-machine pair, an optional interval variable is defined that is only active when that machine is chosen. The `add_exactly_one` constraint guarantees every job goes to exactly one machine.

```python
num_jobs     = 5
num_machines = 2
durations    = [8, 6, 5, 4, 3]
horizon      = sum(durations)

starts = [model.new_int_var(0, horizon, f's{j}') for j in range(num_jobs)]
ends   = [model.new_int_var(0, horizon, f'e{j}') for j in range(num_jobs)]

machine_intervals = [[] for _ in range(num_machines)]
presences        = [[None] * num_machines for _ in range(num_jobs)]

for j in range(num_jobs):
    for m in range(num_machines):
        is_present = model.new_bool_var(f'p{j}_{m}')
        iv = model.new_optional_interval_var(
            starts[j], durations[j], ends[j], is_present, f'iv{j}_{m}'
        )
        machine_intervals[m].append(iv)
        presences[j][m] = is_present

    model.add_exactly_one(presences[j])

for m in range(num_machines):
    model.add_no_overlap(machine_intervals[m])

makespan = model.new_int_var(0, horizon, 'makespan')
model.add_max_equality(makespan, ends)
model.minimize(makespan)

status = solver.solve(model)
if status in (cp_model.OPTIMAL, cp_model.FEASIBLE):
    for j in range(num_jobs):
        m = next(m for m in range(num_machines) if solver.value(presences[j][m]))
        print(f'  Job {j}: machine={m}  [{solver.value(starts[j])}, {solver.value(ends[j])})')
```

The key here is `new_optional_interval_var`. This interval only participates in the `no_overlap` constraint when its presence variable equals one.

## Flow Shop

![Flow shop: the same machine sequence for every job](./cpsat-flow-shop.webp)

In a flow shop, every job must pass through the same sequence of machines. This restriction is enforced with a simple precedence constraint.

```python
proc = [
    [3, 4],
    [5, 2],
    [2, 6],
]
num_jobs     = len(proc)
num_machines = len(proc[0])
horizon      = sum(sum(row) for row in proc)

starts    = [[None]*num_machines for _ in range(num_jobs)]
ends      = [[None]*num_machines for _ in range(num_jobs)]
intervals = [[None]*num_machines for _ in range(num_jobs)]

for j in range(num_jobs):
    for m in range(num_machines):
        s  = model.new_int_var(0, horizon, f's{j}_{m}')
        e  = model.new_int_var(0, horizon, f'e{j}_{m}')
        iv = model.new_interval_var(s, proc[j][m], e, f'iv{j}_{m}')
        starts[j][m] = s; ends[j][m] = e; intervals[j][m] = iv

for m in range(num_machines):
    model.add_no_overlap([intervals[j][m] for j in range(num_jobs)])

for j in range(num_jobs):
    for m in range(num_machines - 1):
        model.add(starts[j][m + 1] >= ends[j][m])

makespan = model.new_int_var(0, horizon, 'makespan')
model.add_max_equality(makespan, [ends[j][num_machines-1] for j in range(num_jobs)])
model.minimize(makespan)

status = solver.solve(model)
if status in (cp_model.OPTIMAL, cp_model.FEASIBLE):
    print(f'Makespan: {solver.value(makespan)}')
    for j in range(num_jobs):
        row = '  '.join(
            f'M{m}:[{solver.value(starts[j][m])},{solver.value(ends[j][m])})'
            for m in range(num_machines)
        )
        print(f'  Job {j}: {row}')
```

The `proc` matrix shows the processing time of every job on every machine. The second constraint guarantees that the next job on the next machine only starts after the previous machine finishes.

## Job Shop

![Job shop: a different route for each job between machines](./cpsat-job-shop.webp)

Job shop is the most general and most heavily studied case of machine scheduling. Each job has its own specific route between machines.

```python
jobs_data = [
    [(0, 3), (1, 2), (2, 2)],
    [(1, 3), (0, 2), (2, 3)],
    [(2, 2), (0, 3), (1, 2)],
]
num_machines = 3
horizon      = sum(d for job in jobs_data for _, d in job)

all_tasks            = {}
machine_to_intervals = {}

for j, job in enumerate(jobs_data):
    for task_id, (m, dur) in enumerate(job):
        s  = model.new_int_var(0, horizon, f's{j}_{task_id}')
        e  = model.new_int_var(0, horizon, f'e{j}_{task_id}')
        iv = model.new_interval_var(s, dur, e, f'iv{j}_{task_id}')
        all_tasks[(j, task_id)] = (s, e, iv)
        machine_to_intervals.setdefault(m, []).append(iv)

for m, ivs in machine_to_intervals.items():
    model.add_no_overlap(ivs)

for j, job in enumerate(jobs_data):
    for task_id in range(len(job) - 1):
        model.add(
            all_tasks[(j, task_id + 1)][0] >= all_tasks[(j, task_id)][1]
        )

makespan = model.new_int_var(0, horizon, 'makespan')
model.add_max_equality(
    makespan,
    [all_tasks[(j, len(job)-1)][1] for j, job in enumerate(jobs_data)]
)
model.minimize(makespan)

status = solver.solve(model)
if status in (cp_model.OPTIMAL, cp_model.FEASIBLE):
    print(f'Optimal makespan: {solver.value(makespan)}')
    for j, job in enumerate(jobs_data):
        for task_id, (m, _) in enumerate(job):
            s, e, _ = all_tasks[(j, task_id)]
            print(f'  Job {j} on M{m}: [{solver.value(s)}, {solver.value(e)})')
```

Each tuple in `jobs_data` is a (machine number, duration) pair. The order of these tuples in each row determines that row's route.

This is exactly the kind of problem seen in real manufacturing and supply chain industries. The <a href="/courses/production-planning-scheduling/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Production Planning and Scheduling with Python</a> course solves several similar projects with real data.

## RCPSP: Resource-Constrained Project Scheduling

![RCPSP: a precedence network of jobs with simultaneous resource consumption under a capacity cap](./cpsat-rcpsp.webp)

In this problem, activities both need precedence relationships and share a common resource. The cumulative constraint is combined with a precedence constraint.

```python
tasks = [
    {'duration': 3, 'demand': 2},
    {'duration': 5, 'demand': 3},
    {'duration': 2, 'demand': 1},
    {'duration': 4, 'demand': 2},
]
precedences = [(0, 1), (0, 2), (1, 3), (2, 3)]
capacity    = 4

horizon     = sum(t['duration'] for t in tasks)

starts    = [model.new_int_var(0, horizon, f's{i}') for i in range(len(tasks))]
ends      = [model.new_int_var(0, horizon, f'e{i}') for i in range(len(tasks))]
intervals = [
    model.new_interval_var(starts[i], tasks[i]['duration'], ends[i], f'iv{i}')
    for i in range(len(tasks))
]

for i, j in precedences:
    model.add(starts[j] >= ends[i])

demands = [t['demand'] for t in tasks]
model.add_cumulative(intervals, demands, capacity)

makespan = model.new_int_var(0, horizon, 'makespan')
model.add_max_equality(makespan, ends)
model.minimize(makespan)

status = solver.solve(model)
if status in (cp_model.OPTIMAL, cp_model.FEASIBLE):
    print(f'Project duration: {solver.value(makespan)}')
    for i, task in enumerate(tasks):
        print(f'  Task {i} (demand={task["demand"]}): '
              f'[{solver.value(starts[i])}, {solver.value(ends[i])})')
```

The `precedences` list specifies which activity must finish before another. The total simultaneous capacity is also bounded by a fixed value.

The RCPSP model is also the foundation of many hospital scheduling problems. Assigning an operating room or a nurse to a patient belongs to exactly this family. The <a href="/courses/health-opt/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Healthcare Systems Optimization and Decision-Making with Python</a> course implements exactly this kind of problem in Python.

## Sequence-Dependent Setup Times

![An optimal circuit sequence between jobs with a setup time between every two consecutive jobs](./cpsat-circuit-setup.webp)

Some machinery requires setup time between two consecutive jobs. This time depends on the order the jobs run in. `add_circuit` models this sequencing.

```python
durations = [3, 5, 2, 4]
setup = [
    [0, 2, 3, 1],
    [2, 0, 1, 4],
    [3, 1, 0, 2],
    [1, 4, 2, 0],
]
n       = len(durations)
horizon = sum(durations) + sum(max(row) for row in setup)

starts    = [model.new_int_var(0, horizon, f's{i}') for i in range(n)]
ends      = [model.new_int_var(0, horizon, f'e{i}') for i in range(n)]
intervals = [
    model.new_interval_var(starts[i], durations[i], ends[i], f'iv{i}')
    for i in range(n)
]

arcs = []
for i in range(n):
    arcs.append((n, i, model.new_bool_var(f'first_{i}')))
    arcs.append((i, n, model.new_bool_var(f'last_{i}')))
    for j in range(n):
        if i == j:
            continue
        lit = model.new_bool_var(f'succ_{i}_{j}')
        arcs.append((i, j, lit))
        model.add(starts[j] >= ends[i] + setup[i][j]).only_enforce_if(lit)

model.add_circuit(arcs)
model.add_no_overlap(intervals)

makespan = model.new_int_var(0, horizon, 'makespan')
model.add_max_equality(makespan, ends)
model.minimize(makespan)

status = solver.solve(model)
if status in (cp_model.OPTIMAL, cp_model.FEASIBLE):
    order = sorted(range(n), key=lambda i: solver.value(starts[i]))
    print('Sequence:', ' → '.join(f'J{i}' for i in order))
```

Node `n` in the arc list is a virtual node. This approach marks the first and last job of the sequence. The `setup` matrix shows the changeover time from job i to job j.

## Advanced Patterns

![Four advanced patterns: release date, hard deadline, machine downtime, and an optional job](./cpsat-advanced-patterns.webp)

There are four common, widely used patterns for bringing a model closer to real conditions.

**Release date**: every job can't start before a specified time.

```python
release_dates = [0, 4, 2, 7, 1]
for i in range(num_jobs):
    model.add(starts[i] >= release_dates[i])
```

**Hard deadline**: every job must finish before a specified time cap.

```python
deadlines = [20, 26, 10, 26, 15]
for i in range(num_jobs):
    model.add(ends[i] <= deadlines[i])
```

**Machine downtime**: a fixed interval is added to the list of intervals in the no-overlap constraint as downtime.

```python
break_start    = model.new_constant(10)
break_end      = model.new_constant(14)
break_interval = model.new_fixed_size_interval_var(break_start, 4, 'break')

all_machine_intervals = intervals + [break_interval]
model.add_no_overlap(all_machine_intervals)
```

**Optional jobs with value**: when not every job can be done, each one has a value, and the best subset must be chosen.

```python
values    = [10, 25, 8, 15, 20]
durations = [3,   8, 2,  5,  6]
horizon   = 15

intervals  = []
presences  = []

for i, (dur, val) in enumerate(zip(durations, values)):
    is_sched = model.new_bool_var(f'scheduled_{i}')
    s  = model.new_int_var(0, horizon, f's{i}')
    e  = model.new_int_var(0, horizon, f'e{i}')
    iv = model.new_optional_interval_var(s, dur, e, is_sched, f'iv{i}')
    intervals.append(iv)
    presences.append(is_sched)

model.add_no_overlap(intervals)
model.maximize(sum(values[i] * presences[i] for i in range(len(values))))
```

Here, the goal isn't minimizing time. The goal is maximizing the total value of the selected jobs.

## Solve Performance Tuning

![Running several parallel searches and improving solutions](./cpsat-performance.webp)

For larger problems, a few simple techniques improve solve speed: tightening the time horizon (bounding the variables more tightly), warm-starting from a known solution, running in parallel across several cores, and a time limit. A solution callback also lets you print improving solutions as they're found.

```python
class SolutionPrinter(cp_model.CpSolverSolutionCallback):
    def __init__(self, makespan_var):
        super().__init__()
        self._makespan = makespan_var
        self._count    = 0

    def on_solution_callback(self):
        self._count += 1
        print(f'  Solution {self._count}: makespan = {self.value(self._makespan)}')

solver.parameters.max_time_in_seconds   = 30.0
solver.parameters.num_search_workers    = 8
solver.parameters.log_search_progress   = True

cb     = SolutionPrinter(makespan)
status = solver.solve(model, cb)
print(f'Status: {solver.status_name(status)}')
```

`num_search_workers` sets the number of parallel search threads. This option makes a dramatic difference on larger problems.

## Summary

CP-SAT is a powerful, free tool for discrete scheduling and optimization. This note is the starting point of an OR-Tools learning path.

If your problem relates to supply chain, routing, or logistics, see the <a href="/courses/vrp-python/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Transportation and Supply Chain Optimization with Python</a> course. This course uses these same CP-SAT techniques to solve real-world projects.

If your field is healthcare, we recommend the <a href="/courses/health-opt/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Healthcare Systems Optimization and Decision-Making with Python</a> course. Twenty real hospital projects are solved with this same solver in this course.

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/en/notes/mathematical-modeling-art/) from the ground up, these two pages are a good place to start.
