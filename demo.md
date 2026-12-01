Read docs/intent.md and interview me about anything is missing or unclear: scope, users, constraints and what sucess looks like. Then update intent.md with my answers

Read docs/intent.md and writes docs/spec.md with the requirements and the design of the MVP. Use the brand skill. List any concerns at the top

Make 3 diffenrt mockups of the MVP's dashboard and pipeline as HTML files in docs/mockups/, following the spec.md and the brand skill.Take a screenshot of each with Playwright and save it beside the HTML


I 'd like to pick Mockup 2 but I 'd like to use the pipeline kanban board style from mockup 3. And for the funnel diagram I prefer mmockup 2 I 'd prefer somethng that has more design to look like a top down funnel please update spec.md to reflect this decision and feedback and make one more mockup

Read `docs/intent.md` and `docs/spec.md`, and write `docs/plan.md` with four sections: Files that change, Order of work, Risks, and Proof. Organize the work into phases. Under Proof, list the unit and end-to-end tests. Don't write any code yet.


Implement `docs/plan.md`, following its order of work. Write the tests listed in its Proof section and run them as you go. Leave the commits to me.

Make sure `npm test` runs all the unit and end-to-end tests and fails if any test fails. Add it to `AGENTS.md`, run it, fix failures until it passes, and show me the output.

Start the app, use Playwright to compare it with the chosen mockup, and fix any differences. Show me the screenshots.

Create `docs/REVIEW.md` by hand, using the policy in `course/instructions/week1day3.md`, and change anything you’d judge differently.


Review this branch against main with `docs/REVIEW.md`. Report only, skip style.
please record these issues discovered in STATUS.md then fix them all, including the knits, then test again