---
name: grill-me
description: Interview the user relentlessly about a plan or design until reaching shared understanding, resolving each branch of the decision tree. Use when the user wants to stress-test a plan or design, or mentions "grill me".
---

Interview me relentlessly about every aspect of this plan until we reach a shared understanding. Walk down each branch of the design tree, resolving dependencies between decisions one by one.

Ask the questions one at a time. For each question, give your recommended answer.

If a question can be answered by exploring the codebase, explore the codebase instead of asking.

When the session reaches shared understanding, invoke the `write-prd` skill to turn the conversation into a PRD spec file.

After the PRD is implemented and the work is done, and the change is user-facing, you must invoke the `attach-result-image` skill to screenshot the result and attach it to the PRD.