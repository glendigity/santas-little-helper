---
name: slh-findings
description: Show, recheck or update the running list of problems SLH has found in an app. Use for "what's left from SLH?", "where's the SLH list?", "recheck the SLH findings", "is that fixed now?", or when told that something SLH reported is intended, wrong or fixed.
argument-hint: "[what's left | recheck | <number> is intended]"
---

# The running list of problems

Each app has one list, `.slh/findings/<app>.md`, kept in the project so that it outlives any single run. `<app>` is the app's name, never its address.

```markdown
# <App>: problems SLH has found

Next number: 13

## Open

- **12. Serves is not saved on a recipe.** Broken, high. Priya, `/recipes/2`. Found 2026-12-23, last seen 2026-12-23. [Report](../../slh-reports/2026-12-23-1040-larder-priya/report.md)

## Fixed

- **9. ...** Fixed: checked 2026-12-20.
```

Numbers are never reused, even when a problem is taken off the list, so take each new one from "Next number" and then raise it. Keep each problem to one entry, and put the detail in the report. Order open problems worst first.

If the list does not exist but there are older reports in `slh-reports/`, offer to build it from them. Mark those entries "not rechecked", because the app has probably changed since.

## What's left

Answer from the list: how many are open, then each one in a sentence, worst first. Say when each was last seen, and point out any not checked for a month or more.

## Recheck

Read `../slh-test/SKILL.md`. Get ready as its step 1 describes, naming the run folder `<YYYY-MM-DD-HHMM>-<app>-recheck`. Then check the problems asked about, or all the open ones, as its step 3 describes, and finish with its "Tidy up".

Take each problem's person, screen size and steps from its linked report. If the report is missing, work the steps out from the entry, but then "not reproduced" counts as "could not check".

- Not reproduced, and the checker followed the steps fully: move it to Fixed, with today's date.
- Confirmed: update "last seen".
- Could not check: leave it open and say why.
- Intended: take it off the list.

Only move something to Fixed when it has been checked in the browser. "I've fixed that" means it is ready to recheck, so offer to do it.

## Intended or wrong

When told that a problem is intended, or that a tester misunderstood, take it off the list and add one line to `.slh/knowledge/<app>.md`, under "Intended" or "Testers get this wrong". Write what is true and how to recognise it, so that a tester who has never seen the app would not report it again.
