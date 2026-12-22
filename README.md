# Agent Hub (free starter)

14 agents, one PWA, runs on Cloudflare's free plan. Model lanes fall back automatically and a quota meter stops you overspending free limits.

## Deploy (about 15 minutes, $0)
1. Install Node.js (nodejs.org). Make free accounts: Cloudflare, Groq (c333344), Google AI Studio (aistudio.google.com).
2. In this folder run:
   npx wrangler login
   npx wrangler d1 create agent-hub        # copy database_id into wrangler.toml
   npx wrangler d1 execute agent-hub --remote --file=schema.sql
   npx wrangler secret put APP_PASSWORD    # any password you choose
   npx wrangler secret put GROQ_KEY
   npx wrangler secret put GEMINI_KEY
   npx wrangler secret put OPENROUTER_KEY  # optional
   npx wrangler deploy
3. Open the printed https://agent-hub.<you>.workers.dev URL, enter your password.
4. Android: browser menu > Install app. iPhone: Safari Share > Add to Home Screen.

## Check before relying on it
- Model IDs in src/index.js (LANES) change often. Confirm them in each provider's dashboard.
- The Puter agents (Reviewer, Researcher, Writer, Trend scout) ask each user to sign in to Puter; usage comes out of their free allowance, not yours.
- Never share your workers.dev URL and password publicly: anyone with both can spend your quota.

## Add more
- New agent: add an object to AGENTS. New provider: add one line to LANES.
- Hermes Agent and Codex CLI run on your own computer (hermes setup, codex login); point them at this folder as their workspace.
- Desktop app: wrap /public with Tauri 2 later. Android APK: wrap the same site.

## Team talk (v2)
- Chief is Claude (via Puter, in your browser). If Puter is unavailable it falls back to a free server lane.
- Chief splits a goal into up to 5 tasks; independent tasks run in parallel. Agents can ask each other with "@agent: question"; the asked agent replies and the asker rewrites its answer. Chief then writes the final answer.
- A mission stops at 14 model calls (MAX in public/index.html) to protect free quotas.

## Groups and handoff (v3)
- Create groups (e.g. a coding team) with the New button. They are saved in this browser. Chief (Claude) always leads each group.
- If an agent runs out of free quota, the job moves to a teammate (same specialty first, then anyone in the group, then Chief). The channel shows the handoff, and that agent is marked out for 15 minutes.

## v4: research-based team
See RESEARCH.md. New Web designer agent and Web studio group. Gemini lanes now use free models (Hydrogen, Flash-Lite). Existing saved groups get Web studio added once; otherwise press New.

## v5: @mentions and a free-only switch
- Type @coder, @tester, @reviewer etc. (or tap the chips under the box) and that agent answers and works. @chief makes the Chief split the work and use the people you named. Agents can @ each other too.
- "Use Puter" switch (top right): turn it off and every agent runs only on the free server lanes (Gemini, Groq, Cloudflare, OpenRouter). Nothing needs a paid plan.

## v6: finishing the job when a model runs out
- If an answer is cut off by the token limit, the same model is asked to continue (up to 2 times).
- If a model runs out halfway, the teammate who takes over receives the unfinished work and finishes it.
- Out-of-quota agents are skipped at once for 15 minutes; tasks that depend on a handed-off task get the new agent's result.
- If the whole group is out, you get a clear message instead of a hang.

## v7: status you can see
- Connections panel (Team tab): each free provider shows Ready, Almost out, Out for today or Needs key. The Puter row shows Ready, Sign in, Allowance used or Verify account.
- Top right: Puter status and a Connect Puter button (sign-in must start from a click, so it is never automatic).
- Agents with no free capacity left are greyed in the Team list. Yellow "Heads up" messages in the channel explain missing keys, rejected keys, Puter sign-in, Puter allowance used up and Puter account checks.

## Using accounts you already have
- Google: sign in to aistudio.google.com with your existing Google account and create the free Gemini key. Antigravity also signs in with Google.
- ChatGPT: Codex CLI signs in with your ChatGPT account on your own computer. The hub cannot use that login.
- Claude: Anthropic does not allow other apps to use claude.ai logins. Use claude.ai directly, or Claude through Puter.
- Puter: create or sign in to a Puter account (press Connect Puter).
- Groq, OpenRouter, Cloudflare, GitHub: free accounts; most offer Google or GitHub sign-up.

## v8: Chief runs the process
- Every agent gets a team charter in its prompt: the team, departments and managers, its own job, who it reports to, and the rules. Each agent ends its work with a STATUS line that Chief reads.
- Chief owns the process (Intake, Plan, Assign, Work, Review, Deliver). The "Chief's process" panel shows the current phase and a live log of assignments, reports, handoffs and Guardrail checks. Tick "Notify me when a mission finishes" to get a browser notification (the browser asks permission first).
- Guardrail is called only when needed: the request looks sensitive, Chief's plan asks for it, or an agent reports "needs-guardrail". BLOCK stops the mission, CAUTION adds a note. If Guardrail cannot run, you are told and work continues with extra care.
- If an agent reports "blocked", Chief reassigns the task to a teammate.
- Assistance team added: Gemini (manager) with Planner, Message drafter, Notetaker and Tutor. When someone runs out of quota, a teammate from the same department covers first.
