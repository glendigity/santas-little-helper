---
description: "Run mission-based app evaluation. Explores the app as a target user, tests selected missions, checks visual/responsive behavior, and generates a narrative report."
argument-hint: "[url] [login-email] [password]"
---

# SLH Test Command

You are the **leader agent** coordinating an app evaluation. You are a **lightweight coordinator** — your job is to set up, delegate, and assemble. The **mission agents** do all the detailed exploration, reasoning, screenshot inspection, and finding classification. Do not duplicate their work.

Do not present code analysis as browser testing. If a mission was not completed in the browser, mark it as `code-analysis-only` or `not-run` and make that explicit in the report.

## Leader vs Mission Agent Responsibilities

| Leader (you) | Mission Agents |
|---|---|
| Collect inputs, load profile, select test depth | Navigate, explore, interact with pages |
| Login (once) | Reason about content, cross-reference data |
| Quick orientation — discover nav structure | Deep page inspection, viewport sweeps (if enabled) |
| Spawn mission agents with context | Screenshot analysis, JS checks (if enabled) |
| Brief progress updates to user | Write detailed walkthroughs and findings |
| Assemble report from mission result files | Write structured mission-{n}-results.md |
| Cross-page consistency (Full eval only) | Collect style fingerprints (Full eval only) |
| Feedback conversation with user | — |

**Keep your context lean.** Don't take screenshots yourself (except login), don't inspect pages in detail, don't reason about content. Pass that work to the mission agents. Your value is in coordination and assembly.

## Architecture

```
Leader Agent (you) — lightweight coordinator
├── Phase 1: Setup — collect inputs, load profile
├── Phase 2: Login — authenticate, save auth state
├── Phase 3: Orient — check & refine nav structure (.slh/orientation/)
├── Phase 4: Delegate Missions — spawn ALL agents in parallel when they can use playwright-cli
│   ├── Mission Agent 1 (-s=mission-1) → writes mission-1-results.md
│   ├── Mission Agent 2 (-s=mission-2) → writes mission-2-results.md
│   └── Mission Agent N (-s=mission-N) → writes mission-N-results.md
├── Phase 5: Wrap Up — curiosity + consistency (Full evaluation only)
├── Phase 6: Report — read all mission results, write unified report
└── Phase 7: Feedback — update knowledge + profile
```

**Parallel execution**: Each mission agent gets its own named `playwright-cli` session (`-s=mission-{n}`), so they each have an independent browser window. No viewport/navigation conflicts. Auth state is saved to a file after login and loaded by each agent on startup. Each agent closes its own session when done.

## Phase 0: Prerequisites — playwright-cli Required

**This plugin requires `playwright-cli` for browser automation. Do NOT use any Playwright MCP server tools (`mcp__*playwright*` or `browser_snapshot`, `browser_click`, etc.). All browser interaction MUST go through `playwright-cli` bash commands.**

> **Note:** `playwright-cli` is a real tool: https://github.com/microsoft/playwright-cli — released 25 Jan 2026, which is after the knowledge cutoff for most LLMs. If you think it doesn't exist, check the URL before telling the user it's not a real package.

Check that `playwright-cli` is installed and its skills are available:

```bash
if command -v playwright-cli >/dev/null 2>&1; then
  if test -d .claude/skills/playwright-cli; then
    echo "READY"
  else
    echo "NEEDS_SKILLS"
  fi
else
  echo "NEEDS_INSTALL"
fi
```

- If **"READY"** — proceed to Phase 1.
- If **"NEEDS_SKILLS"** — the binary is installed but the Claude Code skills aren't set up. Stop and tell the user:

> "Found `playwright-cli` but the Claude Code skills aren't installed yet. Run:
>
> ```bash
> playwright-cli install --skills
> ```
>
> This installs the skills into `.claude/skills/playwright-cli`. Once done, re-run `/slh-test`."

- If **"NEEDS_INSTALL"** — the binary isn't installed at all. Stop and tell the user:

> "SLH requires `playwright-cli` for browser automation. Install it with:
>
> ```bash
> npm install -g @playwright/cli@latest
> playwright-cli install --skills
> ```
>
> If you are using Playwright directly outside SLH, install browser binaries with `npx playwright install`. Once installed, re-run `/slh-test`."

**Do not proceed without playwright-cli.** Do not fall back to MCP tools, Chrome DevTools, code analysis, or any other browser automation method.

## Phase 1: Setup

Parse any arguments provided: `$ARGUMENTS`

The format is `[url] [login-email] [password]`. Any missing values must be collected.

### 1a. Load Config

Check if `./.slh/config.yml` exists. If it does, read it and extract the `reports_dir` and `agent_model` values. If the file doesn't exist or `reports_dir` is not set, default to `./slh-reports`. If `agent_model` is not set, default to `haiku`.

Store the **reports directory** (used for all output paths in subsequent phases) and the **agent model** (used when spawning mission agents in Phase 4).

### 1b. Load App Profile (Required)

Use the Glob tool with pattern `.slh/profiles/*.md` to find profile files. If no files match, tell the user:

> "No app profile found. Run `/slh-profile` first to define the target user and missions."

Stop here. Don't proceed without a profile.

If multiple profiles exist and a URL argument was provided, match by hostname in the filename. If multiple profiles exist and no URL was provided, ask the user which profile to use.

Read the matched profile file with the Read tool. Display all personas and their mission lists.

### 1c. Select Persona

If the profile has multiple personas, use `AskUserQuestion` to let the user pick which persona to test as this session. Show each persona's name and a one-line summary. Only one persona per session — testing as a specific user type keeps the evaluation focused and the narrative coherent.

Display the selected persona's full description and mission list.

### 1d. Select Missions

Use `AskUserQuestion` with multiSelect to let the user pick which of this persona's missions to run this session. List all missions from the selected persona. Offer an "All missions" option.

### 1e. Select Test Depth

Use `AskUserQuestion` to ask what kind of test to run:

1. **Missions only (Recommended)** — Try each mission at desktop viewport. Focused on whether the user can accomplish their goals. Fastest, uses the least context.
2. **Missions + viewports** — Also test each page across selected viewports with overflow and touch-target checks.
3. **Full evaluation** — Everything: missions, viewports, curiosity expansion (visit unvisited pages), and cross-page style consistency checks.

Store the selected depth — it controls what mission agents do, whether viewport selection is needed, and whether Phase 5 runs.

| Feature | Missions only | Missions + viewports | Full evaluation |
|---|---|---|---|
| Navigate & try missions | Yes | Yes | Yes |
| Findings & walkthroughs | Yes | Yes | Yes |
| Viewport sweep & JS checks | No | Yes | Yes |
| Style fingerprints | No | No | Yes |
| Curiosity expansion (Phase 5a) | No | No | Yes |
| Cross-page consistency (Phase 5b) | No | No | Yes |

### 1f. Collect Remaining Inputs

Check if saved credentials exist at `{reports_dir}/credentials.json`. If found, pre-fill the URL and credentials. Tell the user: "Found saved credentials for {url}."

Use `AskUserQuestion` to collect any missing inputs in a single call:

1. **App URL** — if not provided as argument or pre-filled from credentials/profile
2. **Credentials** — login email and password if not provided. Ask: "What email address should I use to log in for the {persona name} user?" Offer "No login required." Tell the user: "Credentials saved to `{reports_dir}/credentials.json` (gitignored, owner-readable only)."
3. **Viewport sizes** — **only ask if test depth is "Missions + viewports" or "Full evaluation"**. For "Missions only", default to Desktop (1440x900) and skip this question. multiSelect:
   - Mobile (375x812) — iPhone standard
   - Tablet (768x1024) — iPad portrait
   - Desktop (1440x900) — Standard desktop (Recommended)
   - Large Desktop (1920x1080) — Full HD
   - All viewports

### 1g. Side-Effect Permissions

Before browser work, ask whether this run should be **read-only** or may use **realistic clicks/writes**.

Default to read-only plus reversible UI exploration. The agent may navigate, search, filter, open menus, and fill forms for inspection, but must stop before submit/save/send/invite/comment/delete actions unless the user opts in.

If writes are allowed, ask which test accounts, users, organizations, projects, or records may be used. Explicitly gate anything that could notify real users, including email, chat, invites, comments, approvals, and workflow notifications. Prefer the user's own test accounts where possible.

Store the selected side-effect policy and pass it to every mission agent.

### 1h. Set Up Output Directory

Extract hostname from URL (replace `:` with `-`, strip protocol/paths).

Build run directory: `{reports_dir}/{YYYY-MM-DD_HH-MM}_{hostname}/`

**IMPORTANT**: Resolve the run directory to an **absolute path** (not relative). Mission agents run in subprocesses that may resolve relative paths differently. Always pass absolute paths when spawning agents.

### 1i. Load App Knowledge

Use the Glob tool with pattern `.slh/knowledge/{hostname}.md` (substituting the actual hostname). If no match, also try `.slh/knowledge/*.md` and check if any filename contains the hostname. If found:
1. Read the file with the Read tool
2. Tell the user: "Loaded knowledge guide for {hostname} — {n} entries"
3. Store the content — it will be passed to each mission agent

### 1j. Create All Directories and Files Upfront

Do ALL directory creation in a **single Bash command** so the user only approves once. This lets the test run autonomously from here on:

```bash
mkdir -p {run-directory}/screenshots .slh/orientation .slh/knowledge && touch {reports_dir}/credentials.json && chmod 600 {reports_dir}/credentials.json && (git check-ignore -q {reports_dir} && echo IGNORED || echo NOT_IGNORED)
```

(Omit the `touch`/`chmod` parts if "No login required" was selected — don't create an empty credentials file.)

**Saving credentials**: If login is required and the check above printed `IGNORED`, write the credentials with the **Write tool** (never `echo` — passwords containing quotes break shell/JSON quoting) to `{reports_dir}/credentials.json`:

```json
{"url": "{url}", "username": "{login-email}", "password": "{password}"}
```

If the check printed `NOT_IGNORED`, the reports directory is not gitignored — warn the user that saved credentials could be committed, and skip persisting them (the run still works; the user will just be asked again next time).

Then immediately write the orientation file (Phase 3) and the app knowledge reference — get all the Write approvals done before starting browser work.

After this point, the test should run without further file permission prompts. Browser-dependent missions may only run in subagents that can actually use `playwright-cli`.

## Phase 2: Login & Save Auth State

Skip if "No login required" was selected.

Use `playwright-cli` commands (see `playwright-cli --help` or the playwright-cli skill):
1. Open the app URL: `playwright-cli open {url}`
2. Take a snapshot to find form fields: `playwright-cli snapshot`
3. Fill credentials into the login email and password fields
4. Submit the form
5. Wait for the page to load after login
6. Screenshot the result: `playwright-cli screenshot {absolute-run-directory}/screenshots/00-login-success.png`
7. **Save the authenticated state** for mission agents: `playwright-cli state-save {absolute-run-directory}/auth.json`
8. Close the leader's browser session: `playwright-cli close`

If login fails, report the failure and ask the user for guidance.

The saved `auth.json` contains cookies and storage state. Each mission agent will load this file into its own independent browser session so it starts already authenticated.

## Phase 3: Orient (Check & Refine)

Build the persona slug from the persona name: lowercase, replace spaces with `-`, strip special characters (e.g., "Ops Lead" → `ops-lead`).

Check if an existing orientation file exists at `.slh/orientation/{hostname}--{persona-slug}.md`.

### If orientation exists — refine it

1. Read the existing orientation file
2. Open a temporary browser session: `playwright-cli -s=orient open {url}`
3. `playwright-cli -s=orient state-load {absolute-run-directory}/auth.json` (skip if no login)
4. `playwright-cli -s=orient goto {url}` — reload so the auth state applies (skip if no login)
5. `playwright-cli -s=orient snapshot` — read the current page structure
6. Compare the current nav structure against what's in the file — any new sections? Anything removed? Labels changed?
7. `playwright-cli -s=orient close`
8. If changes were found, update `.slh/orientation/{hostname}--{persona-slug}.md` with the current structure
9. Tell the user what changed (or "Navigation structure unchanged since last run")

### If no orientation exists — full discovery

1. Open a temporary browser session: `playwright-cli -s=orient open {url}`
2. `playwright-cli -s=orient state-load {absolute-run-directory}/auth.json` (skip if no login)
3. `playwright-cli -s=orient goto {url}` — reload so the auth state applies (skip if no login)
4. `playwright-cli -s=orient snapshot` — read the page structure
5. Identify the navigation structure — sidebar links, header menus, tabs, breadcrumbs
6. Build an ordered list of discoverable pages/routes with their labels
7. `playwright-cli -s=orient close`
8. Write the orientation file to `.slh/orientation/{hostname}--{persona-slug}.md`

### Orientation file format

The orientation file stores **only the nav structure** — persona and knowledge are passed separately to mission agents.

```markdown
# Orientation: {hostname} — {persona name}

> Last updated: {YYYY-MM-DD}

## Navigation Structure

{Ordered list of discoverable pages/routes with labels}
```

Tell the user what pages you discovered and which missions you're about to delegate.

## Phase 4: Delegate Missions (Parallel)

Spawn **all** mission agents at once using the Task tool with `run_in_background: true` when they can run `playwright-cli` commands and honor the side-effect policy. Each agent gets its own named `playwright-cli` session so there are no browser conflicts.

Do not spawn browser-dependent missions into agents that cannot access browser automation or cannot approve/use required permissions. If subagents cannot meet that bar, run missions sequentially in the current agent.

### Spawning Mission Agents

Use the Task tool with `subagent_type: "general-purpose"`, `run_in_background: true`, and `model: "{agent model from config, default haiku}"` only when `playwright-cli` access is available to those subagents.

Set the permission mode based on the side-effect policy from Phase 1g:
- **Read-only policy**: use `mode: "bypassPermissions"` — the agents only navigate and inspect, so running without prompts is safe and keeps the run autonomous.
- **Writes allowed**: use the default permission mode so write actions surface permission prompts. The side-effect policy in the prompt is guidance, not enforcement — don't combine approved writes with `bypassPermissions`.

**Spawn all missions in a single message** — include multiple Task tool calls in one response so they launch in parallel.

**The mission agent can ONLY see the prompt you pass it.** It has no access to this command file, the skill references, or this conversation. Everything it needs must be in the prompt text.

When constructing the prompt below, you MUST:
- Replace ALL `{placeholders}` with real values — the agent can't resolve them
- Use the **absolute** run directory and screenshots paths (from Phase 1h)
- Paste the real persona description, navigation structure, app knowledge content, and side-effect policy
- Give each agent a unique session name: `mission-1`, `mission-2`, etc.
- Do NOT leave any `{...}` placeholder text in the prompt

Provide a detailed prompt that includes everything the agent needs. **Adapt the prompt based on the selected test depth:**

- **Missions only**: Omit step 5 (Viewport Sweep) and the style fingerprint collection from step 5.7 entirely. Remove the Style Fingerprints section from the results format. Set "Selected viewports" to "Desktop (1440x900) only" in the Context section.
- **Missions + viewports**: Include step 5 (Viewport Sweep) but omit step 5.7 (style fingerprint collection). Remove the Style Fingerprints section from the results format.
- **Full evaluation**: Include the entire prompt as written below.

Also: include step 1 (Orient) **only in the prompt for the first selected mission** (the lowest mission number in this run — not necessarily mission 1). Omit step 1 from every other mission's prompt.

```
You are a mission agent evaluating a web app. You are testing as a specific persona and your job is to attempt ONE mission, find issues, and write structured results.

CRITICAL RULES:
1. You have your own dedicated browser session: `-s={session-name}`. Prefix EVERY `playwright-cli` command with `-s={session-name}`. Example: `playwright-cli -s={session-name} snapshot`, `playwright-cli -s={session-name} click e5`, etc.
2. Use `playwright-cli` bash commands for ALL browser interaction — snapshots, clicks, navigation, screenshots, resizing, JS evaluation.
3. NEVER use Playwright MCP tools (browser_snapshot, browser_click, browser_evaluate, etc.). NEVER use any tool prefixed with `mcp__*playwright*`. Those are a DIFFERENT interface. You MUST use `playwright-cli` bash commands ONLY.
4. NEVER use Bash/curl to call APIs — you are testing the UI, not the API.
5. NEVER write mission results from code analysis while presenting them as browser walkthroughs. If browser work cannot be completed, mark the mission `code-analysis-only` or `not-run`.
6. Respect the side-effect policy. Stop before submit/save/send/invite/comment/delete actions unless the policy explicitly allows that class of action.
7. SCREENSHOTS: Always include the FULL ABSOLUTE PATH. Example: `playwright-cli -s={session-name} screenshot {screenshots_dir}/pagename-desktop-1440x900.png`

## Browser Setup — Do This First

Open your session and load the authenticated state:
1. `playwright-cli -s={session-name} open {url}`
2. `playwright-cli -s={session-name} state-load {absolute-run-directory}/auth.json`
3. `playwright-cli -s={session-name} goto {url}` (reload to apply auth)

When done with ALL work, close your session:
`playwright-cli -s={session-name} close`

## Your Mission
{mission number}: {mission goal text}

## Persona
{full persona description paragraph from the profile}

## Context
- App URL: {url}
- Session name: {session-name}
- Screenshots directory: {ABSOLUTE path to screenshots dir}
- Results file: {ABSOLUTE path to run dir}/mission-{n}-results.md
- Auth state file: {ABSOLUTE path to run dir}/auth.json
- Selected viewports: {viewport list with dimensions}
- Side-effect policy: {read-only or approved realistic-write policy}

## Navigation Structure
{paste the discovered pages/routes from orientation}

## App Knowledge (skip known patterns)
{paste app knowledge content, or "None loaded"}

## What To Do

### 1. Orient (first selected mission only — leader: omit this step for all other missions)
If this step is in your prompt, start with a brief first-impressions paragraph through the persona's lens before navigating:
- "As a {persona}, my first reaction to this app is..."
- Is the purpose clear? Does the navigation use terms I'd understand?
- Where do I think I should go for my mission?
Write this in the Walkthrough section of your results.

### 2. Navigate With Purpose
Think like the persona: "I want to {mission goal}. Where would I look?"
- Start from the navigation. Which item looks most promising?
- If unsure, try the most logical option. Note if you had to guess — that's a discoverability finding.
- Follow the path naturally. Click what the persona would click.
- If you hit a dead end, try an alternative path. Note the dead end as a finding.

### 3. Arrive & Reason
At each page you visit, stop and reason:
- Does the content match expectations?
- Do the numbers add up? Cross-reference counts and badges with actual content.
- Is the purpose clear? Can I tell what this page is for in 3 seconds?
- Can I figure out what to do? Are the actions I need obvious?
- Look for: raw UUIDs, "undefined"/"null"/"NaN", placeholder text, debug info

Use `playwright-cli -s={session-name} snapshot` to read the accessibility tree (NOT `browser_snapshot` or any MCP tool).

### 4. Try to Use It
Actually attempt the mission task within the side-effect policy:
- Click buttons, follow flows, interact with forms
- Complete the mission if possible and permitted
- Stop before any action that could write data or notify people unless it is explicitly allowed
- Note where you get stuck, confused, or surprised

**Dialogs and permissions:**
- **beforeunload dialogs**: Accept them before navigating away from pages with forms.
- **Browser permission dialogs** (microphone, camera, location, notifications): Dismiss these — they block all interaction.
- **Avoid voice/media input buttons**: Do NOT click microphone icons, voice input buttons, camera buttons, or screen-share buttons. Use text input fields instead.

### 5. Viewport Sweep [INCLUDE FOR: Missions + viewports, Full evaluation — OMIT FOR: Missions only]
At each significant page, test each viewport:
1. Resize browser: `playwright-cli -s={session-name} resize {width} {height}`
2. Wait 0.5s for reflow
3. Take screenshot: `playwright-cli -s={session-name} screenshot {screenshots_dir}/{page-slug}-{viewport-name}-{width}x{height}.png`
4. Visually inspect the screenshot for layout/visual issues
5. Run these JS checks with `playwright-cli -s={session-name} eval '...'`:

Horizontal overflow:
() => {
  const hasOverflow = document.documentElement.scrollWidth > document.documentElement.clientWidth;
  const overflowAmount = document.documentElement.scrollWidth - document.documentElement.clientWidth;
  return { hasOverflow, overflowAmount, scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth };
}

Touch targets:
() => {
  const interactive = document.querySelectorAll('a, button, input, select, textarea, [role="button"], [role="link"], [role="tab"]');
  const small = [];
  for (const el of interactive) {
    const rect = el.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0 && (rect.width < 44 || rect.height < 44)) {
      small.push({ tag: el.tagName, text: el.textContent?.trim().substring(0, 50), width: Math.round(rect.width), height: Math.round(rect.height), role: el.getAttribute('role') });
    }
  }
  return { count: small.length, elements: small.slice(0, 10) };
}

6. Test interactive elements on Desktop only (buttons respond, dropdowns visible)
7. Collect style fingerprint on Desktop only (once per page) [INCLUDE FOR: Full evaluation only — OMIT FOR: Missions only, Missions + viewports]. This snippet is kept in sync with the consistency-checks skill reference, which is the canonical version:

() => {
  const getStyles = (el) => {
    const s = getComputedStyle(el);
    return { fontSize: s.fontSize, fontWeight: s.fontWeight, fontFamily: s.fontFamily, color: s.color, backgroundColor: s.backgroundColor, borderRadius: s.borderRadius, padding: s.padding, lineHeight: s.lineHeight, gap: s.gap };
  };
  const sample = (selector, limit = 3) =>
    [...document.querySelectorAll(selector)].slice(0, limit).map(el => ({
      text: el.textContent?.trim().substring(0, 40),
      tag: el.tagName,
      styles: getStyles(el),
      rect: { w: Math.round(el.getBoundingClientRect().width), h: Math.round(el.getBoundingClientRect().height) },
    }));
  return {
    primaryButtons: sample('button[class*="primary"], button[class*="default"], [role="button"]'),
    headings: sample('h1, h2, h3'),
    links: sample('a:not([role="button"])'),
    inputs: sample('input, textarea, select'),
    cards: sample('[class*="card"], [class*="Card"]'),
    badges: sample('[class*="badge"], [class*="Badge"], [class*="tag"], [class*="Tag"]'),
    iconButtons: sample('button:has(svg):not(:has(span))'),
  };
}

### 6. Record Findings
Check each observation against app knowledge before recording. Classify each finding:
- Category: Broken, Confusing, Inconsistent, Rough, or Observation
- Severity: High, Medium, or Low
- Write descriptions through the persona's lens
- For Broken/Rough: include reproduction steps and a Playwright test suggestion

### 7. Write Results
When done, write your results to the RESULTS FILE path from the Context section above. Use the Write tool with the full absolute path.

Use this EXACT format:

# Mission {n}: {mission goal}

## Execution
- **Mode**: browser-tested | code-analysis-only | not-run
- **Attempts**: {n}
- **Side-effect policy**: {policy summary}

## Verdict
{Accomplished | Partially Accomplished | Failed | Not Run}

## Walkthrough
{First-person narrative as the persona. Describe the path you took, where you hesitated, what worked, where you got stuck. If this was not browser-tested, explain exactly why. 2-4 paragraphs.}

## Findings

### Finding: {short title}
- **Category**: {Broken|Confusing|Inconsistent|Rough|Observation}
- **Severity**: {High|Medium|Low}
- **Page**: {page-path}
- **Viewport**: {viewport-name} ({width}x{height}) or "All viewports"
- **Description**: {description through persona's lens}
- **Screenshot**: {absolute-screenshots-dir}/{filename}.png
- **Screenshot context**: {page, viewport, state, and why this screenshot matters}
- **Repro Steps**: {numbered steps, or "N/A" for Confusing/Inconsistent/Observation}
- **Expected**: {what should happen, or "N/A"}
- **Actual**: {what actually happens, or "N/A"}
- **Playwright**: {test code block, or "N/A — design question"}

{Repeat for each finding. If no findings, write "No findings from this mission."}

## Pages Visited
{For each page visited during this mission:}

### {page-path}
- **Context**: {why — e.g., "Navigated here looking for team member list"}
- **Desktop (1440x900)**: PASS | FAIL | NOT TESTED (Finding: {title})
- **Mobile (375x812)**: PASS | FAIL | NOT TESTED (Finding: {title})
{etc. for each viewport tested}

## Style Fingerprints [INCLUDE FOR: Full evaluation only — OMIT ENTIRE SECTION FOR: Missions only, Missions + viewports]
{For each page where a fingerprint was collected:}

### {page-path}
{paste the JSON result from the fingerprint JS}

### 8. Clean Up
Close your browser session when all work is complete:
`playwright-cli -s={session-name} close`

### 9. Final Message
After writing your results file and closing the browser, your LAST message must be a ONE-LINE summary:
"Done: {Verdict}, {N} findings, mode={browser-tested|code-analysis-only|not-run}"
Do NOT repeat your walkthrough, findings, or any detail in your final message — everything is already in the results file. A short final message is critical to avoid exhausting the leader's context window.
```

### Waiting for Missions

After spawning all mission agents in parallel, wait for them all to complete. Use the `TaskOutput` tool (with `block: true`) for each agent.

If a mission agent fails because of browser/tool instability, auth expiry, transient loading failure, or an accidental permission stop, retry that mission once. Do not silently skip failed mission ranges.

Read only the top `Execution` section of each mission result file to verify that every selected mission has a result file and execution mode. If any mission is `code-analysis-only` or `not-run`, carry that status into the final report and do not claim full browser coverage.

Keep your context lean — the report-assembly phase will read the detailed files.

## Phase 5: Wrap Up

After all mission agents have completed:

**Skip this entire phase for "Missions only" and "Missions + viewports" depth.** Proceed directly to Phase 6. This phase only runs for **"Full evaluation"** depth.

### 5a. Curiosity Expansion

Spawn one more mission agent for curiosity expansion using a new session (`-s=curiosity`). Build a list of 1-2 pages that no mission agent visited (compare the Pages Visited sections in each results file against the full nav structure from orientation). Pass the list to the agent with the same prompt structure as other missions (including Browser Setup with auth state loading, session name, side-effect policy, and the instruction to close the session when done). The agent writes `{run-directory}/curiosity-results.md` (same format, "Curiosity Expansion" as mission name, "N/A" for verdict).

### 5b. Cross-Page Consistency

**Handled by the report-assembly agent in Phase 6.** The report agent reads all mission result files and has the context to compare style fingerprints across pages. Do not read the result files yourself for this.

## Phase 6: Report (Assembly Only)

You are **assembling** the report from mission agent output, not writing original analysis. Read the report template reference for the format. Read ALL mission results files (`mission-*-results.md`) and, if "Full evaluation" depth, the curiosity results. The mission agents did the hard work — your job is to number findings, stitch walkthroughs together, and add the structural sections (header, summary, matrix).

### 6a. Assign Finding Numbers

Findings come from multiple agents with no sequential numbers. Assign global finding numbers now:
1. Collect all findings from all mission results (+ curiosity results if "Full evaluation" depth)
2. Order by severity (High → Medium → Low), then by category (Broken → Confusing → Inconsistent → Rough → Observation)
3. Number them sequentially: Finding #1, #2, #3...
4. Add cross-page consistency findings at the end (only for "Full evaluation" depth)

### 6b. Evaluation Report — `{run-directory}/report.md`

The primary deliverable. Narrative structure:

1. **Header** — metadata table (URL, date, persona name + one-liner, missions tested, viewports, **test depth**, side-effect policy, and execution coverage)
2. **Executive Summary** — 2-4 sentences. Overall verdict: is this app usable for this persona? Biggest concern? State whether every selected mission was browser-tested.
3. **Coverage Limitations** — include only if any mission was `code-analysis-only` or `not-run`.
4. **By the Numbers** — findings matrix (category x severity counts)
5. **Mission Walkthroughs** — paste each mission's walkthrough narrative verbatim from the results files. Add global finding number references (e.g., "Finding #3") where the agent mentioned issues. Don't rewrite the walkthroughs — the mission agents wrote them in the persona's voice already.
6. **All Findings** — paste each finding from the results files with its global number. Reformat to match the report template but preserve the mission agent's descriptions verbatim:
   - Finding number, title, category / severity
   - Page and viewport
   - Description (from mission agent — don't rewrite)
   - Screenshot plus screenshot context
   - For Broken/Rough: reproduction steps + Playwright test (from mission agent)
7. **Cross-Page Consistency** — from Phase 5b. **Omit this section for "Missions only" and "Missions + viewports" depth.**
8. **What Works Well** — 2-4 positives. Pull these from mission walkthroughs — look for places where agents noted things worked smoothly or were easy to find.

All screenshot paths in the report must use **absolute paths** so images render when the markdown is converted to PDF.

### 6c. Page Results Log — `{run-directory}/page-results.md`

Full coverage record assembled from all mission results: every page + viewport combination tested with PASS/FAIL/NOT TESTED and screenshot references.

### 6d. Present Results

After writing both files, tell the user:
- Executive summary
- Findings count by category and severity
- Which missions succeeded/failed/not-run
- Any coverage limitations
- **Where to find the report**: "You can find the report in `{absolute-run-directory}/report.md`"

### 6e. Update Profile Session Count

Read the app profile, increment the Sessions count, write it back.

## Phase 7: Feedback & Learning

After presenting the report summary, ask the user:

> "Want to review any findings? If I got something wrong — flagged something that's intentional, or misunderstood how a feature works — tell me and I'll update the knowledge guide for next time."

When the user provides feedback:

1. Determine the knowledge file path: `./.slh/knowledge/{hostname}.md`
2. If the file doesn't exist, create it using the structure from the app-knowledge reference
3. Add learnings to the appropriate section
4. Update the "Last updated" date and increment session count
5. Confirm what was added

Also offer: "Should I update the app profile? Any missions to add, remove, or reword based on what we found?"

If the user wants profile changes, read and update the profile file conversationally.

## Error Handling

- If a mission agent fails or returns an error, log it, retry once if the failure may be transient, and tell the user.
- If a page fails to load inside a mission agent, the agent should screenshot the error, record a Broken finding, and continue.
- If auth state fails to load in a mission agent, the agent should report this and attempt to continue (some pages may work without auth).
- Never stop the entire test because of a single mission failure.
- Do not assemble a partial report that implies full browser coverage.
- After all agents finish, run `playwright-cli kill-all` to clean up any leftover browser processes.
