---
name: slh-profile
description: Set up or change who SLH tests an app as, and what those people need to get done. Use the first time SLH is run on an app, or to add or change a person, a mission, how to sign in, or what testers may do.
argument-hint: "[app or person]"
---

# Who uses the app, and what they come to do

The profile is `.slh/profiles/<app>.md` in the project. `<app>` is the app's name, never its address.

## A new app

Find out as much as you can first: read the README and product notes, see how the app starts and signs in, and look at it in a browser (see "Using the browser"). Then suggest a complete draft and ask what is wrong with it. That is much less work for the person than answering questions one by one.

```markdown
# <App>

<What it is for, in a sentence or two.>

## Running it

- Address, and how to start it
- Sign in: exact steps that work for several testers at once, each with a separate sign-in
- Testers may: <what they can save, send and delete, and with which accounts>

## <Person>

<A short paragraph: who they are, what they want from this app, how confident they are with apps, what device they use, what makes them give up.>

1. <Mission>
```

Start with the one person who uses the app most. Add others when there is a reason to.

A mission is something the person wants, in their own words, and never names a page or a button. "Decide what we're eating on Wednesday" is a mission. "Open the planner" is not. Five good ones are plenty, most important first.

## Using the browser

Check that `playwright-cli --version` works. If not, ask for `npm install -g @playwright/cli@latest`.

Work from a new temporary folder, because the browser tool saves copies of the pages it visits in the current one:

```bash
cd "$(mktemp -d)" && echo "slh-$(openssl rand -hex 3)"    # use the name it prints as <session>
playwright-cli -s=<session> open <address>
playwright-cli -s=<session> close
```

Close only your own session, never with `close-all` or `kill-all`, and delete the temporary folder when you finish. Only look around: do not save, send or delete anything.

## Signing in

Prefer a way to sign in that needs no password, such as a development sign-in link or a local mailbox that catches the code. Never write a password, code or token in the profile, a report or any file in the project. If a password is the only way, ask the person to sign in once in the browser window, then save that sign-in outside the project:

```bash
playwright-cli -s=<session> open <address> --headed
mkdir -p -m 700 ~/.slh/sign-ins
playwright-cli -s=<session> state-save ~/.slh/sign-ins/<app>-<person>.json && chmod 600 ~/.slh/sign-ins/<app>-<person>.json
```

Give testers the path of that file. `tester.md` in the `slh-test` skill says how to load it. It is one shared sign-in, so say in the profile that testers must run one at a time.

## Changing a profile

Make the change asked for and show it. Keep the file's existing layout: any clear headings work.

The people and missions in files from before version 3 still work, but bring the files up to date:

- If a profile is named after an address, rename it to `<app>.md`. If "Running it" is missing, work out what you can and ask about the rest.
- If knowledge files are named after addresses, merge them into `<app>.md`, dropping repeats and anything that is only true of one port. Delete the old files once everything worth keeping has moved.
- `.slh/orientation/` is no longer used, so offer to delete it.

Say what you renamed or merged.
