# Improve the harness

Run this at Deploy, after the review fixes and before the merge. If the review's Important findings aren't fixed yet, say so before you start.

1. Look at what went wrong on this change: the review's findings, what the person corrected and what the checks caught. Make sure `docs/STATUS.md` records each of them under this change, with whether it was fixed. Later rounds count repeats from there, so a mistake left out can never reach "twice".
2. Look for repeats: read the earlier changes' review findings and "Changes from the plan" notes in `docs/STATUS.md`. For a mistake that has happened twice, add the correction to AGENTS.md or docs/REVIEW.md, or suggest a change to docs/STANDARDS.md for the person to make. If a tool can catch it, add it to the checks instead.
3. Remove anything out of date in AGENTS.md, docs/REVIEW.md, docs/STATUS.md and this file. A line that names the current state (committed, pushed, CI not run yet, a test count) is the usual suspect.
4. Tell the person what you changed, what you only suggested, and which one-off mistakes to watch for next time.
5. Improve this file, so that the next round makes a better change. Keep this as the last step.
