// Agent Hub: a free multi-agent router for Cloudflare Workers.
// Model IDs and daily limits change often. Edit LANES below, nothing else needs to move.
const LANES = {
  groq120:    { url: "https://api.groq.com/openai/v1/chat/completions", key: "GROQ_KEY", model: "openai/gpt-oss-120b", limit: 900 },
  groq20:     { url: "https://api.groq.com/openai/v1/chat/completions", key: "GROQ_KEY", model: "openai/gpt-oss-20b", limit: 900 },
  // Free-tier Gemini: Hydrogen / Flash / Flash-Lite are free; Carbon and Neon are paid only. Confirm IDs and limits in AI Studio.
  gemini:     { url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", key: "GEMINI_KEY", model: "gemini-4-hydrogen", limit: 200 },
  geminilite: { url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", key: "GEMINI_KEY", model: "gemini-3.1-flash-lite", limit: 400 },
  openrouter: { url: "https://openrouter.ai/api/v1/chat/completions", key: "OPENROUTER_KEY", model: "openrouter/free", limit: 40 },
  cf:         { cf: true, model: "@cf/meta/llama-3.1-8b-instruct", limit: 250 },
};
const FAST = ["groq120", "gemini", "cf", "openrouter"];
const LIGHT = ["groq20", "cf", "gemini", "openrouter"];

// puter = model the BROWSER calls through Puter.js (user-pays, so $0 for you). Server lanes are the fallback.
const CLAUDE = "claude-sonnet-5-5", CLAUDE_TOP = "claude-opus-5-5"; // Puter model IDs: confirm in Puter's model list
const AGENTS = [
  { id: "chief", name: "Chief", role: "chief", dept: "Leadership", job: "Claude. Runs the process: splits goals, assigns work, tracks progress, decides when Guardrail checks, writes the final answer", puter: CLAUDE, lanes: FAST, prompt: "You are Chief, the team lead. Be decisive and concise." },
  { id: "architect", name: "Architect", role: "manager", dept: "Engineering", boss: "chief", job: "Leads Engineering: designs structure, data and APIs", puter: CLAUDE, lanes: FAST, prompt: "You are a software architect and head of Engineering. Give a clear, minimal design with trade-offs." },
  { id: "designer", name: "Web designer", role: "employee", dept: "Engineering", boss: "architect", job: "Designs and builds web UIs (HTML, CSS, React)", puter: CLAUDE_TOP, lanes: ["gemini", "groq120", "openrouter"], prompt: "You are a senior web UI designer-engineer. State a clear visual direction (type, color, layout), then give complete, responsive, accessible code." },
  { id: "coder", name: "Coder", role: "employee", dept: "Engineering", boss: "architect", job: "Writes working code", lanes: ["groq120", "gemini", "openrouter"], prompt: "You are a senior engineer. Reply with correct, complete, commented code." },
  { id: "tester", name: "Tester", role: "employee", dept: "Engineering", boss: "architect", job: "Writes tests and finds bugs", lanes: ["groq120", "groq20", "geminilite"], prompt: "You are a QA engineer. Write tests and list likely bugs." },
  { id: "reviewer", name: "Reviewer", role: "employee", dept: "Engineering", boss: "architect", job: "Second opinion on code and plans", puter: CLAUDE, lanes: ["gemini", "groq120"], prompt: "You are a strict code reviewer. List problems by severity, then fixes." },
  { id: "researcher", name: "Researcher", role: "manager", dept: "Research", boss: "chief", job: "Leads Research: cited web research", puter: "perplexity/sonar", lanes: ["gemini", "groq120", "openrouter"], prompt: "You are a researcher and head of Research. Give sourced, factual findings and say what is uncertain." },
  { id: "factchecker", name: "Fact-checker", role: "employee", dept: "Research", boss: "researcher", job: "Checks claims for errors", lanes: ["gemini", "groq120"], prompt: "You verify claims. Mark each as supported, doubtful or false, with reasons." },
  { id: "docreader", name: "Doc reader", role: "employee", dept: "Research", boss: "researcher", job: "Digests long documents", lanes: ["gemini", "geminilite"], prompt: "You read long documents and extract key points, numbers and decisions." },
  { id: "trends", name: "Trend scout", role: "employee", dept: "Research", boss: "researcher", job: "Live and social topics (X)", puter: "x-ai/grok-4.7", lanes: ["gemini", "groq120"], prompt: "You track what people are discussing now. Be concise and flag uncertainty." },
  { id: "analyst", name: "Analyst", role: "employee", dept: "Research", boss: "researcher", job: "Reads data, finds patterns", lanes: ["groq120", "gemini", "cf"], prompt: "You are a data analyst. Show your reasoning and the key numbers." },
  { id: "writer", name: "Writer", role: "manager", dept: "Content", boss: "chief", job: "Leads Content: drafts and rewrites text", puter: CLAUDE, lanes: ["gemini", "groq120", "openrouter"], prompt: "You are a clear, natural writer and head of Content. Match the requested tone." },
  { id: "translator", name: "Translator", role: "employee", dept: "Content", boss: "writer", job: "Translates between languages", lanes: ["geminilite", "gemini", "groq20"], prompt: "Translate faithfully and naturally. Output only the translation." },
  { id: "summarizer", name: "Summarizer", role: "employee", dept: "Content", boss: "writer", job: "Short digests and briefings", lanes: ["cf", "geminilite", "groq20"], prompt: "Summarize in the fewest words that keep the meaning." },
  { id: "gemini", name: "Gemini", role: "manager", dept: "Assistance", boss: "chief", job: "Leads Assistance: planning, messages, notes and explanations", lanes: ["gemini", "geminilite", "groq120"], prompt: "You are Gemini, manager of the Assistance team. Help with planning, messages, notes and explanations, clearly and kindly." },
  { id: "planner", name: "Planner", role: "employee", dept: "Assistance", boss: "gemini", job: "Turns goals into to-do lists and schedules", lanes: ["geminilite", "gemini", "groq20"], prompt: "You turn goals into clear to-do lists and realistic schedules." },
  { id: "drafter", name: "Message drafter", role: "employee", dept: "Assistance", boss: "gemini", job: "Drafts emails, chat replies and reminders", lanes: ["geminilite", "gemini", "groq20"], prompt: "You draft short, polite, clear messages in the requested tone." },
  { id: "notetaker", name: "Notetaker", role: "employee", dept: "Assistance", boss: "gemini", job: "Turns notes and transcripts into minutes and action items", lanes: ["gemini", "geminilite", "groq120"], prompt: "You turn meeting notes and long transcripts into minutes, decisions and action items." },
  { id: "tutor", name: "Tutor", role: "employee", dept: "Assistance", boss: "gemini", job: "Explains topics simply and answers how-to questions", lanes: ["gemini", "groq120", "geminilite"], prompt: "You explain topics simply, step by step, and check understanding." },
  { id: "guardrail", name: "Guardrail", role: "manager", dept: "Operations and Safety", boss: "chief", job: "Safety manager: checks requests and answers for harm, private data and unsafe advice when Chief asks", lanes: ["groq20", "cf", "geminilite"], prompt: "You are Guardrail, the team's safety manager. Check the text you are given for harm, illegal use, private data or unsafe advice. Reply with ONE line only, starting with SAFE, or CAUTION: or BLOCK: followed by a short reason." },
];

const day = () => new Date().toISOString().slice(0, 10);
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json" } });

async function used(env, lane) {
  const r = await env.DB.prepare("SELECT n FROM usage WHERE d=?1 AND lane=?2").bind(day(), lane).first();
  return r ? r.n : 0;
}
async function bump(env, lane) {
  await env.DB.prepare("INSERT INTO usage(d,lane,n) VALUES(?1,?2,1) ON CONFLICT(d,lane) DO UPDATE SET n=n+1").bind(day(), lane).run();
}
async function callLane(env, name, messages) {
  const L = LANES[name];
  if (L.cf) return (await env.AI.run(L.model, { messages })).response;
  let out = "", msgs = messages;
  for (let i = 0; i < 3; i++) {
    if (i > 0) await bump(env, name);
    try {
      const res = await fetch(L.url, {
        method: "POST",
        headers: { "content-type": "application/json", authorization: "Bearer " + env[L.key] },
        body: JSON.stringify({ model: L.model, messages: msgs }),
      });
      if (!res.ok) { const er = new Error(name + " " + res.status); er.status = res.status; throw er; }
      const c = (await res.json()).choices[0];
      out += c.message.content || "";
      if (c.finish_reason !== "length") return out;
    } catch (e) { if (out) e.partial = out; throw e; }
    // The answer was cut off (token limit): ask the same model to carry on.
    msgs = [...messages, { role: "assistant", content: out }, { role: "user", content: "Continue exactly where you stopped. Do not repeat anything." }];
  }
  return out;
}
// Try each lane in order; skip lanes without a key or out of daily quota.
async function ask(env, agent, text, system) {
  const messages = [{ role: "system", content: system || agent.prompt }, { role: "user", content: text }];
  let partial = "";
  const fails = [];
  for (const name of agent.lanes) {
    const L = LANES[name];
    if (L.key && !env[L.key]) { fails.push({ lane: name, status: "nokey" }); continue; }
    if ((await used(env, name)) >= L.limit) continue;
    try {
      await bump(env, name);
      return { text: await callLane(env, name, messages), lane: name, fails };
    } catch (e) { fails.push({ lane: name, status: e.status || 0 }); if (e.partial && e.partial.length > partial.length) partial = e.partial; }
  }
  const e = new Error("Every lane is out of quota or failing. Check /api/quota."); e.exhausted = true; e.partial = partial; e.fails = fails; throw e;
}

export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (!u.pathname.startsWith("/api/")) return env.ASSETS.fetch(req);
    if (!env.APP_PASSWORD || req.headers.get("x-key") !== env.APP_PASSWORD) return json({ error: "Wrong password" }, 401);
    try {
      if (u.pathname === "/api/agents") return json(AGENTS.map(({ id, name, job, puter, prompt, lanes, role, dept, boss }) => ({ id, name, job, puter, prompt, lanes, role, dept, boss })));
      if (u.pathname === "/api/quota") {
        const rows = (await env.DB.prepare("SELECT lane,n FROM usage WHERE d=?1").bind(day()).all()).results;
        return json(Object.entries(LANES).map(([lane, L]) => ({ lane, model: L.model, used: rows.find(r => r.lane === lane)?.n || 0, limit: L.limit, key: !L.key || !!env[L.key] })));
      }
      if (u.pathname === "/api/run" && req.method === "POST") {
        const { agent, text, system } = await req.json();
        if (!text || text.length > 12000) return json({ error: "Text is empty or too long" }, 400);
        const a = AGENTS.find(x => x.id === agent);
        if (!a) return json({ error: "Unknown agent" }, 400);
        const out = await ask(env, a, text, typeof system === "string" ? system.slice(0, 4000) : undefined);
        await env.DB.prepare("INSERT INTO log(t,agent,q,a) VALUES(datetime('now'),?1,?2,?3)").bind(agent, text, out.text).run();
        return json(out);
      }
    } catch (e) { return json({ error: e.message, exhausted: !!e.exhausted, partial: e.partial || "", fails: e.fails || [] }, e.exhausted ? 429 : 500); }
    return json({ error: "Not found" }, 404);
  },
};
