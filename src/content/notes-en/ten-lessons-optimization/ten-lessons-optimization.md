---
title: "10 Important Lessons in Optimization"
description: "Ten real lessons from years of working on industrial optimization problems; why formulation matters more than solver tuning, and why the optimal answer isn't always the right decision."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./ten-lessons-optimization_mini.webp"
minimalImageAlt: "Minimal icon of a mountain trail with ten numbered flags up to the summit"
image: "./ten-lessons-optimization.webp"
imageAlt: "A mountain trail with ten numbered flags, symbolizing ten lessons on the way to the right decision"
tags: ["Optimization in Practice", "Mathematical Modeling", "Industry Experience"]
---

Years of working on real optimization problems taught me one shared lesson: the hardest part of the job is almost never the solving itself. Sometimes the most important decisions have nothing to do with the solver or the algorithm at all. This note is ten lessons that have stayed with me over these years — not about tuning solver parameters or shrinking the MIP gap, but about things that usually aren't taught in class.

## Lesson One: Formulation Matters More Than Solver Settings

Fine-tuning solver parameters can help. But it rarely rescues a badly formulated model. Correct modeling is still one of the highest-leverage skills in optimization. Time spent on formulation usually pays off more than time spent on solver tuning. If you're not yet familiar with the parts of a good model, the note on [mathematical modeling and why it matters](/en/notes/mathematical-modeling-art/) is a good starting point.

## Lesson Two: Real Industrial Problems Are Messy

Textbooks present problems clean and tidy. Industry doesn't. Incomplete data, undocumented exceptions, planners' personal preferences, and constraints nobody mentioned in advance all get in your way. Usually it's exactly the constraint nobody mentioned that's where your solution breaks.

## Lesson Three: The Optimal Answer Isn't Always the Final Product

Sometimes the user doesn't need a single optimal number. Instead, they need a few options, the reasoning behind each one, or a trade-off between several objectives. Offering five near-optimal solutions is sometimes worth more in practice than one fully optimal solution — because the final decision-maker is a human with unwritten preferences.

## Lesson Four: Optimization Is Only One Part of a Decision System

A great model isn't a product on its own. Turning it into a real system also requires a data pipeline, infrastructure, monitoring, an API, and a user interface. The operational process around the model is sometimes harder than the mathematical modeling itself. If this sounds familiar, the note on [optimization in production](/en/notes/optimization-production-lessons/) covers more of this path.

![An optimization model at the center, surrounded by data, infrastructure, monitoring, and a user interface — a complete decision system](./ten-lessons-optimization-mid.webp)

## Lesson Five: Deterministic Optimization Can Hide Uncertainty

The common industrial path looks like this: forecast first, then optimize, then execute. But replacing a random variable with its expected value doesn't remove the uncertainty — it only hides it from view. When the forecast turns out wrong, that same deterministic model hands you a fragile decision.

## Lesson Six: The Customer Buys a Better Decision, Not Mathematical Complexity

Revenue, cost, service level, risk, and operational throughput — these are the metrics the customer actually cares about. A logistics company doesn't care what complexity class your model belongs to. It cares how much transportation cost comes down. Mathematics is the tool, not the final goal of the work.

This principle holds in academia too — maybe with an even worse flavor. Some theses mash up one metaheuristic algorithm named after an animal with another metaheuristic named after a different animal. An ant gets paired with a grasshopper. A whale sits next to a bee. A pink wolf gets tied to the ear of a krill. The result is a strange name and a new paper, but no real problem gets solved.

This isn't mathematical modeling, and it isn't operations research. The goal of these mashups is usually just producing a publishable "innovation," not solving a real problem. If an advisor is pushing you down this path, be careful. Don't be fooled by the complicated look and the strange name of an algorithm. Strong mathematics always starts from a real problem, not from a random combination of two animal names.

## Lesson Seven: Technical Communication Is Itself a Technical Skill

You need to be able to explain the same model to different people — a data scientist, an operations engineer, and a senior manager. If you're only fluent in mathematical language and can't translate it into business impact, your influence has a hard ceiling. This skill needs to be practiced as seriously as any technical skill.

If you can't explain a concept simply, that usually means you haven't fully understood it yourself. Sometimes you can line up a few complicated terms in front of an audience unfamiliar with the topic, and that same audience might genuinely be impressed. But the moment you stand in front of a real expert, everything is exposed.

## Lesson Eight: Getting a Solution Adopted Can Be Harder Than the Optimization Itself

A mathematically superior solution can still fail. If the end user doesn't trust it, they'll never use it. If the user doesn't believe the model correctly represents reality, they'll set it aside. Building trust usually takes as much time and care as building the model itself.

## Lesson Nine: Solver Expertise Builds a Good Sensor for Detecting Baseless Claims

Once you've seen a few genuinely hard industrial problems up close, you pick up a new skill: telling the difference between real technical progress and an attractive toy problem becomes much easier. This experience lets you look at bold claims about a new method's speed or accuracy with a more critical eye.

## Lesson Ten: Own the Decision Problem, Not Just the Solver

After years of work, I realized that what I actually want to own is the whole decision problem, not just the model-solving part. Uncertainty, simulation, decision economics, organizational policy, human judgment, and final deployment — all of these are part of the same decision-making system. Limiting yourself to just the solver gives up a large part of your potential impact.

If I had to summarize everything learned here in one sentence, it would be this: the hardest part of optimization is rarely finding the optimal answer. The hardest part is correctly defining the decision problem. Adequately representing reality in the model is part of that same difficulty. And in the end, it's about building something people actually use.

If you want to learn how to correctly formulate optimization problems from the ground up, the course [Optimization Modeling](/courses/optimization-modeling/) is a good starting point. If you need help with a real, industrial problem, the [services](/en/services/) page is available.

## Frequently Asked Questions

<h3>Do these ten lessons only apply to operations-research specialists?</h3>
<p>No. Most of these lessons apply to anyone who turns a model or algorithm into a real decision inside an organization — from a data engineer to a product manager. The common thread across all of them is the importance of the gap between the model on paper and the decision in the real world.</p>

<h3>Where should I start to learn how to correctly formulate optimization problems?</h3>
<p>The course <a href="/courses/optimization-modeling/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Optimization Modeling</a> teaches exactly this skill from the ground up — from defining variables and constraints to turning a weak formulation into a tight, reliable one.</p>

<h3>If my model doesn't work in the real world, where's the problem likely to be?</h3>
<p>In most cases, the problem is in the formulation or in how the decision problem was defined, not in the solver's weakness. For a closer look at your own problem, you can reach out through the <a href="/en/services/" style="color:#2563EB; font-weight:bold;">services page</a>.</p>
