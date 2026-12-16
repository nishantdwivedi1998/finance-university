# How I write a lesson

One lesson = one .md file in content/lessons/<module-id>/.
File name: <day as 3 digits>-<order>-<short-name>.md, for example 002-1-types-of-income.md

## Top part (details)

Lines like key: value, then a line with only --- under them.

    id: types-of-income            lowercase words with dashes, never change it later
    title: Types of Income
    day: 2                         which study day it belongs to
    order: 1                       position inside that day
    module: personal-finance       one of the module ids in content/curriculum.json
    covers: Types of Income        must match a topic name in curriculum.json exactly
    level: Beginner                Beginner, Intermediate or Advanced
    minutes: 12                    rough reading time
    added: 2026-12-17              the real date I add it
    summary: One or two simple lines about the lesson.
    objective: One thing I will learn (repeat this line for each objective)
    status: draft                  optional. Drafts are skipped by the build.

## Lesson text

- ## Heading starts a section (it also shows in "On this page"). ### for smaller headings.
- Normal paragraphs, - bullet lists, 1. numbered lists.
- **bold**, *italic*, [link text](https://...)
- Tables: | a | b | with a |---|---| line under the header row.
- > starts a highlighted callout.

Boxes (close each one with a line that has only :::)

    ::: example Worked example: Riya's month
    text...
    :::

Box types: example, tip, note, mistake, exercise, formula, takeaways, think, warning

Important terms (shown in the lesson and added to the glossary):

    ::: terms
    Budget :: A plan for how I will use my money in a month.
    :::

Diagrams and calculators (one line, no closing line). The name must exist in assets/app.js:

    ::: diagram money-flow
    ::: calc budget

Quiz (5 to 10 questions, one per lesson). ? question, - wrong option, + right option, = explanation:

    ::: quiz
    ? What is 10% of ₹5,000?
    - ₹50
    + ₹500
    - ₹5,000
    = 10% means 10 out of every 100, so 5,000 × 10 ÷ 100 = 500.
    :::

After adding files: python3 build.py, check the site locally, add a line to content/updates.txt, commit, push.
