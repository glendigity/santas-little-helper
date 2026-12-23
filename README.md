# Santa's Little Helper (SLH)

> *"He's a good boy. Your code isn't."*

A [Claude Code](https://code.claude.com/docs) plugin that tries your web app as one of its real users. You describe the people who use it and what they come to do. SLH goes and does those things in a browser, checks every problem it runs into, and tells you what got in the way.

Named after the Simpsons' reject greyhound: chaotic, chews everything, digs up things buried in the yard, but he's trying to help.

## Install

You need [Claude Code](https://code.claude.com/docs) and the [Playwright CLI](https://github.com/microsoft/playwright-cli):

```bash
npm install -g @playwright/cli@latest
```

Then, in Claude Code:

```
/plugin marketplace add glendigity/santas-little-helper
/plugin install slh@glendigity
```

## Use

Just ask:

| Say | What happens |
|---|---|
| "Run SLH as Priya" | Priya's missions are tried in a browser, and you get a short answer and a full report |
| "Use SLH to explore as a new user and tell me what this app is to them" | The same, for someone who isn't in your list |
| "What's left from SLH?" | The problems still open, worst first |
| "Recheck the SLH findings" | Each one is tried again, and the fixed ones are marked fixed |
| "That one's intended" | It comes off the list, and testers are told not to report it again |
| "Add a new SLH person: a student who..." | A new person and their missions |

The first time you use it on an app, SLH drafts the people and missions for you to correct.

## How it works

1. **Testers** each take a few missions and act as that person, in their own browser with their own sign-in. They see only what the person would see: no code, no hints.
2. **A checker**, who is never the one who reported it, tries to make each problem happen again. What can't be reproduced doesn't reach you as a problem.
3. **You** get the answer first: could they do it, and what got in the way? Problems are Broken, Confusing, Inconsistent or Rough, and High, Medium or Low.

A good mission is something the person wants ("Decide what we're eating on Wednesday"), not a page to visit ("Open the planner").

SLH doesn't replace automated tests. Those check what you already know should work. SLH finds what you didn't know to test for, and because missions describe goals, they survive a redesign.

## What it keeps in your project

| Where | What |
|---|---|
| `.slh/profiles/<app>.md` | The people, their missions, how to run and sign in to the app |
| `.slh/knowledge/<app>.md` | What is intended, and what testers get wrong |
| `.slh/findings/<app>.md` | The running list of open and fixed problems |
| `slh-reports/` | A report and screenshots for each run |

The `.slh/` folder is worth committing. Screenshots show whatever was on the screen, so SLH keeps a new `slh-reports/` folder out of Git. Delete the `.gitignore` inside it if you want to commit reports. Passwords are never saved. If an app can only be opened with a password, you sign in once yourself and the signed-in browser state is kept in `~/.slh/`, outside the project.

## Moving from version 2

Your people, missions and notes carry over. SLH renames the files after your app and asks for anything missing, such as how to sign in.

- Instead of `/slh-retest`, ask to "recheck the SLH findings".
- **Delete `credentials.json` and any `auth*.json` files in `slh-reports/`**, or in the `reports_dir` you set in `.slh/config.yml`. Version 2 could save a password or a signed-in session there.
- `.slh/orientation/` and `.slh/config.yml` are no longer used.

## Working on SLH

`practice/` holds a small app with six planted problems and several things that only look like problems. Start it with `node practice/app/server.mjs`, copy `practice/project` somewhere else, and run SLH there as Priya and as Sam. `practice/ANSWERS.md` is the answer key, so don't let a tester see it.

`claude plugin eval . --ablation none` checks that everyday requests start the right skill.

## Thanks

Inspired by Robbie Baskin's idea of using Claude to take on user missions as a QA tester.

## License

MIT

---

*Fetches bugs so you don't have to.*
