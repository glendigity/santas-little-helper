---
name: slh-test
description: Try a web app as one of its real users and report what got in their way. Use when asked to run SLH or Santa's Little Helper, "run SLH as Priya", test or explore the app as a new user, a parent or any named person, or check whether people can actually do what they came for. Not for writing automated tests or reviewing code.
argument-hint: "[person] [missions] [url]"
---

# Try the app as a real user

Testers act as one of the app's users and try to get something done in a real browser. Someone else then checks every problem they report. The person who asked gets a short, trustworthy answer: could this user do what they came for, and what got in the way?

You run the job. Testers and checkers do the browsing.

## 1. Get ready

Check that `playwright-cli --version` works. If not, ask for `npm install -g @playwright/cli@latest`.

Read these from the project, if they exist:

- `.slh/profiles/<app>.md`: how to run and sign in to the app, what testers may do, the people and their missions.
- `.slh/knowledge/<app>.md`: what is intended and what earlier runs got wrong.
- `.slh/findings/<app>.md`: problems already known.

`<app>` is the app's name, never its address, because addresses and ports change. If profiles or knowledge files are named after addresses, bring them up to date first, as the end of `../slh-profile/SKILL.md` describes.

If there is no profile, use the `slh-profile` skill first.

Work out who and what from the request. "Run SLH as Priya" means Priya and all her missions. If no person is named, choose the one the request fits, or the app's most common user, and say who you chose. If they want someone the profile does not have, such as "a new user", write a short description and one or two missions for this run only, and give that tester a new account if you can. **Do not ask questions the files or the request already answer.** Ask only if you cannot reach or sign in to the app, or if testers might do something the profile does not cover and that cannot be undone.

What testers may do comes from the profile. If it is silent: on a local or test copy with test accounts, they may save, change and delete their own data, but not send messages or invites, because a test copy can still send real ones. Anywhere else, they only look. Nowhere may they contact real people, spend money or delete someone else's data.

Check that the app answers at its address. If the profile says how to start it, start it, and stop it at the end only if you started it.

Make a run folder, `slh-reports/<YYYY-MM-DD-HHMM>-<app>-<person>/`, with `screenshots/` inside. If `slh-reports/` is new, also put a `.gitignore` in it containing `*`, because screenshots can show private details. Use full paths from here on.

Run `openssl rand -hex 3` to get this run's code. Browser sessions are named `slh-<code>-<number>`, with a different number for each tester and checker. Do not make up the code: two runs that make one up tend to choose the same one, and then they share a browser.

## 2. Send the testers

Group the missions so that each tester does what one person would do in one sitting, up to about four. Keep missions that need an empty account in their own group, and run them before any that create content on the same account. Groups that cannot affect each other can run at the same time, up to four at once.

**Every tester signs in separately.** Copying one sign-in to several testers lets them change each other's active person or data. If you can only get one sign-in, run the groups one after another.

Start a general-purpose agent for each group. If you cannot start agents, do each part yourself, in order. Send this, filled in:

> Read `<full path of this skill>/tester.md` and follow it.
> Person: <their whole description>
> Missions: <number and goal of each>
> Address and sign-in: <steps for this tester alone>
> You may: <what is allowed>
> Intended, so not problems: <from the knowledge file>
> Browser session: `slh-<code>-<n>`. Run folder: <full path>. Write to: `<run folder>/tester-<n>.md`

Do not send the list of known problems, the app's page list or anything about its code. Finding their own way is part of the test, and a hint would hide a real problem.

If a tester stops because the browser or sign-in failed, run that group once more. If it fails again, those missions were not tested, and the report must say so.

## 3. Check every problem

Combine reports of the same problem. Then start a new agent for each person, or for every eight or so problems if there are many. Each has its own sign-in, and a session number that no tester has used. If you can only get one sign-in, run them one after another.

> Read `<full path of this skill>/checker.md` and follow it.
> Person: <their whole description>
> Problems: <for each: what was reported, kind and severity, the page and screen size, the steps, what was expected and what happened>
> Address and sign-in, You may, Intended, Browser session, Run folder: <as above>
> Write to: `<run folder>/checks-<n>.md`

While this is going on, say only how far the run has got. Do not list problems in the chat until they have been checked.

Whoever reported a problem must not be the one to check it. Drop what the checker could not reproduce from the results, and list it at the end of the report.

## 4. Report

Write `report.md` in the run folder: who, when, which address, each mission with its result and a few sentences on how it went, then each confirmed problem with its steps, screenshot and suggested fix, then what was not tested or could not be checked, then what could not be reproduced. If only the checker saw a problem, say so beside it.

Read `../slh-findings/SKILL.md` and update `.slh/findings/<app>.md` as it describes. If a problem is already there, update that entry instead of adding another. If it was marked fixed, move it back to Open.

Then answer in the chat, in plain words, in this order:

1. Could they do what they came for? Give the number of missions done, and name any that failed. If you were asked what the app is to them, answer that first.
2. What got in the way, worst first. One or two sentences each: what happened, and why it matters to this person. Mark which are new.
3. Anything not tested, and why.
4. A link to the report.

Never describe something as tested if nobody did it in the browser. If the person says something is intended or wrong, record it straight away, as `slh-findings` describes.

## Tidy up

Close only the browser sessions this run opened: `playwright-cli -s=<session> close` for each. Never use `close-all` or `kill-all`, because they also close other people's.

Then delete `.playwright-cli/` from the run folder. It holds copies of every page visited, which can include names, email addresses and sign-in links. The report and screenshots are what to keep.
