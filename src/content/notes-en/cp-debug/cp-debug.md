---
title: "The MODEL_INVALID Error in CP-SAT: From the Solver Log to Finding the Bug"
description: "We run a CP-SAT script with a hidden bug, get a MODEL_INVALID error, turn on the solver log and interpret it line by line, and learn how to prevent it."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./CP-debug_mini.webp"
minimalImageAlt: "A simple icon of a number line where the lower bound sits ahead of the upper bound"
image: "./CP-debug.webp"
imageAlt: "A terminal window with the CP-SAT solver log, highlighting the Invalid model error line"
tags: ["CP-SAT", "OR-Tools", "Model Debugging", "Constraint Programming", "Production Scheduling"]
---

You run the code. No Python error, no red traceback appears, but the output is just one line:

```text
Status: MODEL_INVALID
```

No solution, no explanation. This note recreates that exact moment: we write a small scheduling model with a hidden bug, trigger the error, and then show, by turning on the solver log, that CP-SAT knew exactly what was wrong from the very start. We just had to ask it.

All outputs in this note are real and were produced with OR-Tools version 9.15.

## The Buggy Code

A workshop has four jobs: cutting, welding, painting, and packing. Every job has a release time, meaning it can't start before that time, a deadline it must finish before, and a processing duration. All jobs run on a single station, so they can't overlap. The goal is to minimize the completion time of the last job.

Before continuing, take a look at the code. Can you spot the bug?

```python
from ortools.sat.python import cp_model

# Job data: (name, release_time, deadline, duration)
jobs = [
    ("cutting",   0, 20, 5),
    ("welding",   3, 25, 8),
    ("painting", 10, 18, 9),
    ("packing",   5, 30, 4),
]

model = cp_model.CpModel()
intervals = []
starts = {}
for name, release, deadline, duration in jobs:
    start = model.new_int_var(release, deadline - duration, f"start_{name}")
    end = model.new_int_var(release + duration, deadline, f"end_{name}")
    interval = model.new_interval_var(start, duration, end, f"interval_{name}")
    starts[name] = start
    intervals.append(interval)

model.add_no_overlap(intervals)
makespan = model.new_int_var(0, 100, "makespan")
model.add_max_equality(makespan, [iv.end_expr() for iv in intervals])
model.minimize(makespan)

solver = cp_model.CpSolver()
status = solver.solve(model)
print("Status:", solver.status_name(status))
```

The logic looks right. Each job's start time lies between its release time and "deadline minus duration," which is the latest possible start time. The end time is bounded the same way. But the output is:

```text
Status: MODEL_INVALID
```

## What Does MODEL_INVALID Mean?

The first step is understanding exactly what this status means. CP-SAT has several terminal statuses, and each one points to a completely different debugging path:

| Status | Meaning | Where to look |
|---|---|---|
| `MODEL_INVALID` | The model is structurally broken and the solver never started solving | Variable and constraint definitions, usually the data |
| `INFEASIBLE` | The model is sound, but the solver proved no solution exists | Conflicting constraints |
| `UNKNOWN` | Time ran out, with no solution and no proof | Solve time or model size |
| `FEASIBLE` | A solution was found, but optimality wasn't proven | Usually not a problem |
| `OPTIMAL` | An optimal solution was found and proven | — |

The difference between `MODEL_INVALID` and `INFEASIBLE` matters a lot. `INFEASIBLE` means the solver understood the problem, solved it, and concluded that no solution exists. `MODEL_INVALID` means the solver couldn't even read the problem. It's like a form that was rejected before review because of a blank field. So in this case, don't look for a conflicting constraint; look for something that was defined incorrectly from the start.

## Step One: Turn On the Solver Log

We add just one line, right after creating the solver:

```python
solver = cp_model.CpSolver()
solver.parameters.log_search_progress = True
status = solver.solve(model)
```

Now the full output is:

```text
Starting CP-SAT solver v9.15.6755
Parameters: log_search_progress: true
Setting number of workers to 1
Invalid model: var #4 has no domain(): name: "start_painting"
CpSolverResponse summary:
status: MODEL_INVALID
objective: 0
best_bound: 0
integers: 0
booleans: 0
conflicts: 0
branches: 0
propagations: 0
integer_propagations: 0
restarts: 0
lp_iterations: 0
walltime: 0.00176607
usertime: 0.00176613
deterministic_time: 0
gap_integral: 0
```

## Reading the Log, Line by Line

**The first three lines** are environment information: the solver version, the parameters you've set, and the number of workers. The number of workers depends on your machine's core count, and you'll likely see a larger number on your own system. When asking someone for help, always mention the solver version too, since error messages shift slightly between versions.

**The fourth line is the answer:**

```text
Invalid model: var #4 has no domain(): name: "start_painting"
```

This line tells us three things:

- `var #4`: the fifth variable you created. Numbering starts at zero and follows creation order. In our code, two variables are created per job, so variables 0 and 1 belong to cutting, 2 and 3 to welding, and 4 is the first painting variable.
- `has no domain()`: this variable's domain is empty. There's no integer it's allowed to take.
- `name: "start_painting"`: the name you gave the variable. This is the most useful part of the message.

**The rest of the log**, the `CpSolverResponse summary` block, is essentially meaningless in this case. The `objective: 0` value doesn't mean a solution with zero cost was found; it's just the default value. All the counters, like `branches` and `conflicts`, are zero because the search never started. `walltime` is only about two milliseconds too: the time it took the solver to read the model and reject it.

One more subtle point: in the log of a healthy run, right after the first few lines comes a model summary titled `#Variables`, followed by a `Starting presolve` stage. Neither appears in our log. Their absence itself confirms the model was rejected at the validation stage, before presolve.

## Root Cause: The Lower Bound Exceeds the Upper Bound

Now that we know the problem is the `start_painting` variable, let's look at the line that creates it:

```python
start = model.new_int_var(release, deadline - duration, f"start_{name}")
```

For painting, `release = 10`, `deadline = 18`, and `duration = 9`. So in practice this line becomes:

```python
start = model.new_int_var(10, 9, "start_painting")
```

The lower bound is 10 and the upper bound is 9. There's no integer that is both greater than or equal to 10 and less than or equal to 9. The domain is empty.

![An empty domain: the lower bound 10 sits ahead of the upper bound 9, with no number between them](./CP-debug-mid.webp)

Mathematically, the domain of job $j$'s start time is the interval $[r_j,\; d_j - p_j]$, and this interval is non-empty only when

$$
r_j + p_j \le d_j
$$

In other words, even if the job starts at the earliest possible moment, it must still be able to finish by its deadline. For painting, $10 + 9 = 19$, which exceeds the deadline of 18. The bug isn't in the code; it's in the data. The code just passed it along.

This is exactly what makes this bug dangerous. The code works perfectly for three of the four jobs. If the data is read from a spreadsheet or a database, it only takes one order with an unrealistic deadline to halt the entire scheduling run, with no Python error at all.

## Why Naming Variables Is Critical

`new_int_var` requires a name, but many people pass an empty string `""` for convenience. Let's see what the log says in that case:

```text
Invalid model: var #4 has no domain(): 
```

Just a number. In a real model with tens of thousands of variables, finding "variable number 48317" means you'd have to reconstruct the exact creation order of every variable. Meaningful names like `start_painting` or `x_truck3_customer17` cost nothing and save hours of debugging.

## The Log Only Shows the First Error

Look at the data again. The painting end variable was also created with bounds `release + duration = 19` and `deadline = 18`, so it also has an empty domain. But the log only reported `var #4`. CP-SAT's validation stops at the first error.

If you only fix that one error, rerun, and catch the next one, you might repeat this cycle dozens of times on a large model. A faster approach is to find all the empty-domain variables at once. The model is actually a protobuf data structure you can read directly:

```python
for index, var in enumerate(model.proto.variables):
    if not var.domain:
        print(index, var.name)
```

Output:

```text
4 start_painting
5 end_painting
```

## Validating Without Solving

You don't need to run the solver to see this error. The `validate` method returns the same message:

```python
print(repr(model.validate()))
```

```text
'var #4 has no domain(): name: "start_painting"'
```

If the model is sound, the output is an empty string. This is great for automated tests: in a unit test, build the model with sample data and check that `validate` returns an empty string.

## Prevention: Check the Data Before Building the Model

The best place to catch this bug is before it ever reaches the solver. Here's a small function that checks the data and produces a clear error message for the end user:

```python
def check_jobs(jobs):
    """Raise a clear error before building the model if any job window is impossible."""
    problems = []
    for name, release, deadline, duration in jobs:
        latest_start = deadline - duration
        if release > latest_start:
            problems.append(
                f"{name}: release={release} but latest start={latest_start} "
                f"(deadline {deadline} - duration {duration})"
            )
    if problems:
        raise ValueError("Impossible time windows:\n  " + "\n  ".join(problems))
```

Output on our data:

```text
ValueError: Impossible time windows:
  painting: release=10 but latest start=9 (deadline 18 - duration 9)
```

Even a production manager can understand this message. Only a programmer can understand `var #4 has no domain()`.

## Fix and Rerun

Suppose we talked to sales and the painting deadline is actually 22. We fix the data and run again:

```text
Status: OPTIMAL
cutting   starts at 0
welding   starts at 5
painting  starts at 13
packing   starts at 22
makespan = 26
```

The model is now sound, and the solver found the optimal schedule with a completion time of 26.

## Comparison: When the Model Is Sound but Has No Solution

To see the difference clearly, let's build data where every domain is valid individually, but they don't fit together. We reduce the packing deadline to 12. Each variable's domain is valid on its own, but now the latest deadline among all jobs is 25, while the combined duration of the four jobs on a single station is 26 units. No ordering can fit 26 units of work into a window of zero to 25. Part of the log:

```text
#Variables: 9 (#ints: 1 in objective) (8 primary variables)
...
Starting presolve at 0.00s
...
INFEASIBLE: 'during probing initial propagation'
...
Problem closed by presolve.
CpSolverResponse summary:
status: INFEASIBLE
objective: NA
```

The differences are clear. This time, the model summary was printed with `#Variables`, so the model passed validation. The presolve stage ran, and the conflict was found right there. `objective` is also `NA` instead of 0. For this case, the approach to finding the culprit constraint is covered in the note [Infeasible Model: How to Find the Culprit Constraint?](/en/notes/infeasible-model-diagnosis/).

## Other Common Causes of MODEL_INVALID

An empty domain is the most common cause, but not the only one. We tested a few others on the same version:

- **A negative-length interval:** if a job's duration in `new_interval_var` is negative, for example due to a mistake subtracting two times, you'll get the message `The size of a performed interval must be >= 0` along with the interval's name.
- **Bounds that are too large:** bounds close to the largest 64-bit integer, for example when a very large number is used instead of "infinity," produce the message `domain do not fall in [-kint64max / 2, kint64max / 2]`. Use a realistic bound, such as the length of the planning horizon, instead of an arbitrarily large number.

There's a similar error that doesn't even reach `MODEL_INVALID`: a fractional coefficient in a constraint. Writing `0.5 * x <= 3` raises a `TypeError` the moment the constraint is created, because CP-SAT only accepts integer coefficients. The fix is to multiply the whole constraint by a suitable number; here, that means `x <= 6`.

## An Exercise for You

This snippet was written to allocate loads to trucks, and it gives `MODEL_INVALID` on some data:

```python
# capacity[t]: capacity of truck t, min_load[t]: contractual minimum load
for t in trucks:
    free_space = model.new_int_var(0, capacity[t] - min_load[t], f"free_{t}")
```

Without running the code, say what data it fails on, exactly what message the log produces, and write a data-validation function for it.

## Continuing From Here

This note is part of the [comprehensive OR-Tools guide](/notes/ortools/) (in Persian). If you're just getting started with CP-SAT, the note [solving all solutions with OR-Tools](/en/notes/cp-intro/) is a good starting point, and the note [delivery scheduling with CP-SAT](/en/notes/job-shop-scheduling-cp-sat/) shows this same kind of scheduling model at a larger scale.

If your organization's CP-SAT model is throwing errors or solving too slowly and you'd like an expert to take a look, get in touch through the [consultation page](/en/services/).

If you need [help with an optimization project](/en/services/) of your own, or want to learn [mathematical modeling](/en/notes/mathematical-modeling-art/) from the ground up, these two pages are a good place to start.

## Frequently Asked Questions

<h3>What's the difference between MODEL_INVALID and INFEASIBLE?</h3>
<p><code>MODEL_INVALID</code> means the model is structurally broken and the solver never started solving, for example because a variable has an empty domain. <code>INFEASIBLE</code> means the model is sound, but the solver proved that no solution satisfies all the constraints.</p>

<h3>Why doesn't CP-SAT raise a Python error for a lower bound greater than the upper bound?</h3>
<p>Because creating a variable only registers it in the model; full validation happens when you solve or call <code>validate</code>. That's why the best approach is to check the data before building the model.</p>

<h3>Where does the var number in the error message come from?</h3>
<p>It's the order in which variables were created in the model, starting from zero. By iterating over <code>model.proto.variables</code>, you can map the number back to the variable's name, as long as you gave it a meaningful name when you created it.</p>

<h3>Does the log show every error at once?</h3>
<p>No. Validation stops at the first error. To find every variable with an empty domain, iterate over all of <code>model.proto.variables</code> yourself.</p>
