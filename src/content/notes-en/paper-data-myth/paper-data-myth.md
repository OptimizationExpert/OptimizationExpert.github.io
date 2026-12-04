---
title: "Why Won't They Give You the Paper's Data?"
description: "Most optimization papers don't publish their real data, and the reason is usually not confidentiality. A blunt look at this issue, plus a practical alternative strategy."
pubDate: 2026-12-04
author: "Alireza Soroudi"
minimalImage: "./paper-data-myth_mini.webp"
minimalImageAlt: "Icon of a single blue puzzle piece, alone, without the rest of the puzzle"
image: "./paper-data-myth.webp"
imageAlt: "A lone blue puzzle piece among scattered gray puzzle pieces, under a paper being examined with a magnifying glass"
tags: ["Optimization in Practice", "Research", "Industry Experience", "Public Data"]
---

One of the things anyone who enters the world of optimization research quickly learns is this: most papers don't give you their data. You read the paper, you see a nice mathematical model, you see a great results table. But when you go looking for the input data, you find nothing.

## Why Does This Happen?

Two reasons are usually given for this:

1. The data is confidential, and the author isn't allowed to publish it.
2. The author made up the numbers themselves, and there was never any real data in the first place.

Let's be blunt here. Guess the odds: which of these two is it 99% of the time?

Exactly. Most of the time the data isn't confidential, and there isn't really anywhere for it to be confidential about. It's just a set of plausible-looking random numbers, strung together so the model on paper gives a good answer.

So the practical path is this: instead of chasing down the real data behind every paper, use public, available data — a dataset whose source is clear, that can be reproduced, and that nobody has to take on faith.

And please, stop repeating that funny line your professor may have told you too: "just go get the data from that same paper." As we've seen, often there's no data there to get in the first place. All that does is wear out you and everyone else.

![A lone blue puzzle piece among scattered gray puzzle pieces, under a paper being examined with a magnifying glass](./paper-data-myth-mid.webp)

## Even If You Did Have the Data, So What?

Now let's go a step further and assume you really do have the data. Meaning you even know which day, with what spice, someone ate their stew! Okay, so what?

Do you also know the optimization tool that's supposed to work with that data? Having the data is only one piece of the puzzle, not the whole thing.

Research is exactly like a scattered hundred-piece puzzle. If you only snap one piece into place, you don't get anywhere. You need to know how to model, clean the data, choose the right tool, and correctly analyze and validate the result. Only all of these together produce a meaningful picture.

This "not getting anywhere" is usually something you understand in year five of a PhD — right around the time you've burned through your funded years and your advisor is telling you to defend sooner.

## What's the Right Strategy?

So a robust strategy is this:

Learn the tool yourself. Implement it yourself on test data, even simple, made-up data. Don't wait around dependent on some specific paper — those "Wang and Zhang" or "Sahebi et al." papers. The kind of papers that make you dizzy just looking at the reference list; who is Sahebi, and who are the co-authors, anyway?

Because if you wait for that specific data and that specific paper, you might never get started. If you're not yet familiar with the components of a good optimization model, the note on [mathematical modeling and why it matters](/en/notes/mathematical-modeling-art/) is a good starting point.

## Frequently Asked Questions

<h3>So why should we read papers at all, then?</h3>
<p>A paper is valuable for its formulation, its model structure, and its solution ideas — not necessarily for its exact data. Learn the formulation from the paper, and get your own data yourself, from public or test sources.</p>

<h3>How do I tell whether a paper's data is made up or real?</h3>
<p>If the data or code isn't attached in a public repository like GitHub, that's a warning sign. If the author gives no indication at all of a real source, it's safer to look at that paper more skeptically.</p>

<h3>Where should I start to properly learn optimization tools?</h3>
<p>The course <a href="/courses/optimization-modeling/" hreflang="fa" style="color:#2563EB; font-weight:bold;">Optimization Modeling</a> starts exactly here: correctly formulating a problem and implementing it with real tools. If you need guidance for your own problem, you can reach out through the <a href="/en/services/" style="color:#2563EB; font-weight:bold;">services page</a>.</p>

## A Few Sources for Public, Citable Data

Instead of chasing down the data behind one specific paper, these well-known public sources are a better starting point:

- [OR-Library](http://people.brunel.ac.uk/~mastjjb/jeb/info.html): a classic collection of test instances for all kinds of operations-research problems, from scheduling to facility location.
- [MIPLIB](https://miplib.zib.de/): the standard library of mixed-integer programming instances, including real industrial problems.
- [TSPLIB](https://comopt.ifi.uni-heidelberg.de/software/TSPLIB95/): standard instances for the traveling salesman problem and related routing problems.
- [VRP-REP](https://www.vrp-rep.org/): a platform for sharing vehicle routing problem instances and their best-known solutions.
- [UCI Machine Learning Repository](https://archive.ics.uci.edu/): a large collection of public, citable datasets for machine learning and data analysis.
- [Kaggle Datasets](https://www.kaggle.com/datasets): thousands of public datasets with clear sources and descriptions, from industry data to research data.
- [Figshare](https://figshare.com/): a research repository where researchers can publish their data, code, and outputs alongside a formal citation.

These are all datasets whose source and structure are clear. None of them force anyone to wait on a reply from an author who might never answer their email.

## Summary

A paper's data is rarely the real data, and even when it is, it's only one piece of the research puzzle. The robust strategy isn't chasing down the data behind some specific paper. The robust strategy is learning the tool yourself and implementing it on test data. That one decision alone can save years of your research life.
