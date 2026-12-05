// Pure logic: profile extraction, matching, email composition, checks. No DOM, no network, no keys.
(function (root) {
  const DOMAIN = new Set(["fintech","payments","upi","trading","ai","llm","nlp","ml","devtools","edtech","hiring","space","ev","commerce","logistics","mobility","security","compliance","communication","hardware","indic"]);
  const LABEL = {fintech:"fintech",payments:"payments",upi:"UPI",trading:"trading",ai:"AI",llm:"LLMs",nlp:"NLP",ml:"machine learning",devtools:"developer tools",edtech:"edtech",hiring:"hiring",space:"space tech",ev:"EVs",commerce:"commerce",logistics:"logistics",mobility:"mobility",security:"security",compliance:"compliance",data:"data",communication:"messaging",hardware:"hardware",saas:"SaaS"};
  // pattern -> [display label, tags]
  const SKILLS = [
    [/\bpython\b/i,"Python",["python"]],[/\bfastapi\b/i,"FastAPI",["python","api","backend"]],[/\bdjango|flask\b/i,"Python web",["python","backend"]],
    [/\breact\b/i,"React",["react","frontend","javascript"]],[/\btypescript\b/i,"TypeScript",["typescript","frontend","javascript"]],[/\bjavascript|node\.?js\b/i,"JavaScript",["javascript"]],
    [/\bpostgres(ql)?\b/i,"PostgreSQL",["postgres","data","backend"]],[/\bsql\b/i,"SQL",["data","backend"]],[/\bmongodb\b/i,"MongoDB",["data","backend"]],
    [/\bllms?\b|\brag\b|langgraph|langchain|prompt engineering|ollama|groq|openai|gemini/i,"LLM apps",["ai","llm"]],
    [/machine learning|deep learning|\bml\b|tensorflow|pytorch|scikit/i,"Machine learning",["ml","ai"]],[/\bnlp\b|natural language/i,"NLP",["nlp","ai"]],
    [/rest(ful)? api|\bapis?\b|webhook/i,"APIs",["api","backend"]],[/webhook|upi|paytm|npci|payment|ledger|reconcil/i,"Payments",["payments","fintech"]],
    [/\bupi\b|npci/i,"UPI",["upi","payments","fintech"]],[/docker|kubernetes|\baws\b|gcp|google cloud|\bci\b|terraform/i,"Cloud & infra",["infra"]],
    [/pytest|testing|unit test|\bqa\b|test-mode|schema validation/i,"Testing",["testing"]],[/\bgraphql\b/i,"GraphQL",["graphql"]],[/\bgolang\b|\bgo\b(?= (lang|service|backend))/i,"Go",["go"]],
    [/\bjava\b/i,"Java",["java"]],[/\bhaskell\b/i,"Haskell",["haskell"]],[/embedded|arduino|\biot\b/i,"Embedded",["embedded","hardware"]],
    [/placement|recruit|hiring/i,"Hiring ops",["hiring"]],[/\bopen[- ]source\b/i,"Open source",["opensource"]],[/\bgit(hub)?\b/i,"Git",["devtools"]],
    [/mobile|android|flutter|react native|kotlin|swift/i,"Mobile",["mobile"]],[/security|cyber|owasp/i,"Security",["security"]],[/satellite|aerospace|rocket|space/i,"Space",["space"]],
    [/edtech|e-learning|tutoring/i,"Education",["edtech"]]
  ];
  const GENERIC = new Set(["backend","frontend","api","data","infra","saas","mobile","javascript","devtools"]);
  const TECH = {python:"Python",react:"React",typescript:"TypeScript",postgres:"PostgreSQL",graphql:"GraphQL",go:"Go",java:"Java",haskell:"Haskell",testing:"testing",javascript:"JavaScript",embedded:"embedded systems",opensource:"open source",api:"APIs",backend:"backend",frontend:"frontend",infra:"cloud infra",mobile:"mobile"};
  const w = (t) => DOMAIN.has(t) ? 2 : GENERIC.has(t) ? 0.4 : 1;
  const tagsOf = (text) => { const t = new Set(); SKILLS.forEach(([re, , tg]) => { if (re.test(text)) tg.forEach(x => t.add(x)); }); return t; };
  const isHeading = (l) => /^[A-Z][A-Z &\/,\-]{3,60}$/.test(l.trim());
  const first = (s) => (s || "").trim().split(/\s+/)[0] || "";

  function sections(text) {
    const out = {}; let cur = "HEAD"; out[cur] = [];
    text.split(/\r?\n/).forEach(raw => { const l = raw.replace(/\s+$/, ""); if (!l.trim()) return;
      if (isHeading(l)) { cur = l.trim(); out[cur] = out[cur] || []; } else out[cur].push(l.trim()); });
    return out;
  }
  const sec = (S, re) => { const k = Object.keys(S).find(k => re.test(k)); return k ? S[k] : []; };

  function extractProfile(text) {
    const S = sections(text), lines = text.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    const email = (text.match(/[\w.+-]+@[\w-]+\.[\w.-]+/) || [""])[0];
    const links = {}; (text.match(/(?:https?:\/\/)?(?:www\.)?(?:github\.com|linkedin\.com\/in|[\w-]+\.vercel\.app)\/[\w\-./]+/gi) || []).forEach(u => {
      const k = /github/i.test(u) ? "github" : /linkedin/i.test(u) ? "linkedin" : "portfolio"; links[k] = links[k] || u.replace(/[.,|]+$/, ""); });
    const name = (lines[0] && lines[0].length < 40 && !/[@|:]/.test(lines[0])) ? lines[0] : "";
    // education
    const ed = sec(S, /EDUCATION/); let college = "", degree = "", grad = "";
    if (ed[0]) { const p = ed[0].split("|").map(s => s.trim()); college = p[0] || ""; degree = (p[1] || "").replace(/,?\s*(Jul|Aug|Sep|Jan|Jun)\w*\s*20\d\d.*$/i, ""); }
    const gy = (ed.join(" ").match(/(20\d\d)\s*\(Expected\)/i) || [])[1]; if (gy) grad = gy;
    if (!degree) { const d = text.match(/(B\.?Tech|B\.?E\.?|M\.?Tech|BCA|MCA|MBA|B\.?Sc)[^|\n]{0,60}/i); degree = d ? d[0].trim() : ""; }
    // projects: "Name | description" lines in a PROJECTS section, bullets attach to the last project
    const projects = []; sec(S, /PROJECT/).forEach(l => {
      if (/^[•\-*·]/.test(l)) { if (projects.length) projects[projects.length - 1].detail += " " + l.replace(/^[•\-*·]\s*/, ""); }
      else if (l.includes("|")) { const p = l.split("|").map(s => s.trim()); projects.push({ name: p[0], desc: p[1] || "", detail: "" }); } });
    projects.forEach(p => { p.tags = [...tagsOf(p.name + " " + p.desc + " " + p.detail)]; });
    const experience = sec(S, /EXPERIENCE/).filter(l => l.includes("|") && !/^[•\-*]/.test(l)).slice(0, 5).map(l => { const p = l.split("|").map(s => s.trim()); return { role: p[0], org: p[1] || "" }; });
    // skills = detected labels (editable), interests = domain tags found anywhere
    const skills = []; SKILLS.forEach(([re, label, tg]) => { if (re.test(text) && !skills.includes(label) && !tg.every(x => DOMAIN.has(x) && x !== "ai")) skills.push(label); });
    const all = tagsOf(text); const interests = [...all].filter(t => DOMAIN.has(t) && LABEL[t] && !["upi","nlp","llm","data","ml","saas","hardware"].includes(t)).map(t => LABEL[t]);
    return { name, email, links, college, degree, grad, projects, experience, skills: skills.slice(0, 14), interests: interests.slice(0, 8), colleges: college ? [college] : [], city: "", role: "software engineering intern", summary: (sec(S, /SUMMARY/)[0] || "") };
  }

  function userTags(p) { const t = new Set(); (p.skills || []).forEach(s => { const m = SKILLS.find(x => x[1] === s); if (m) m[2].forEach(x => t.add(x)); });
    (p.interests || []).forEach(i => { const k = Object.keys(LABEL).find(k => LABEL[k].toLowerCase() === i.toLowerCase() || k === i.toLowerCase()); t.add(k || i.toLowerCase()); });
    (p.projects || []).forEach(pr => (pr.tags || []).forEach(x => t.add(x))); return t; }

  const collegeMatch = (p, f) => f.college && (p.colleges || []).some(c => c.toLowerCase().includes(f.college.toLowerCase()) || f.college.toLowerCase().includes(c.toLowerCase()));

  function bestProject(p, s) { let best = null, bs = -1; (p.projects || []).forEach(pr => { const sc = (pr.tags || []).filter(t => s.tags.includes(t)).length; if (sc > bs) { bs = sc; best = pr; } }); return bs > 0 ? best : ((p.projects || [])[0] || null); }

  function scoreAll(p, db) {
    const ut = userTags(p), interestSet = new Set((p.interests || []).map(i => (Object.keys(LABEL).find(k => LABEL[k].toLowerCase() === i.toLowerCase()) || i).toLowerCase()));
    const rows = [];
    db.forEach(s => { s.founders.forEach((f, idx) => {
      const shared = s.tags.filter(t => ut.has(t)); let raw = 0; const reasons = [];
      shared.forEach(t => { raw += w(t); if (interestSet.has(t)) raw += 1; });
      const dom = shared.filter(t => DOMAIN.has(t)), tech = shared.filter(t => !DOMAIN.has(t) && !GENERIC.has(t));
      const pr = bestProject(p, s);
      if (collegeMatch(p, f)) { raw += 7; reasons.push(`${f.n.split(" ")[0]} also came through ${f.college}`); }
      if (dom.length) { const ev = pr && pr.tags.some(t => dom.includes(t)); reasons.push(`${s.name} works in ${dom.slice(0, 2).map(t => LABEL[t] || t).join(" and ")}` + (ev ? `; you built ${pr.name} in the same area` : "")); }
      if (tech.length) reasons.push(`Your stack overlaps: ${tech.slice(0, 4).map(t => TECH[t] || t).join(", ")}`);
      if (p.city && p.city.toLowerCase() === s.city.toLowerCase()) { raw += 1; reasons.push(`Both in ${s.city}`); }
      if (/CEO|Founder/i.test(f.r)) raw += 0.3; if (/CTO/i.test(f.r) && (p.role || "").match(/engineer|developer|software/i)) raw += 0.7;
      if (idx === 0) raw += 0.1;
      rows.push({ key: s.id + ":" + idx, s, f, raw, reasons, shared });
    }); });
    const mx = Math.max(1, ...rows.map(r => r.raw)); rows.forEach(r => r.pct = r.raw > 0 ? Math.round(95 * r.raw / mx) : 0);
    return rows.sort((a, b) => b.raw - a.raw || a.s.name.localeCompare(b.s.name));
  }

  const lc = (s) => s && !/^[A-Z]{2}/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s;
  function compose(p, row, tone) {
    const { s, f } = row, fn = first(f.n), pr = bestProject(p, s), ts = row.shared.filter(t => !DOMAIN.has(t) && !GENERIC.has(t)).slice(0, 2).map(t => TECH[t] || t);
    const who = [p.degree ? "a " + p.degree.replace(/^B\.?Tech,?\s*/i, "B.Tech ") + " student" : "a student", p.college ? "at " + p.college.replace(/,.*$/, "") : ""].filter(Boolean).join(" ").replace(/\s+/g, " ");
    const proj = pr ? `${pr.name}${pr.desc ? " (" + lc(pr.desc.replace(/\.$/, "")) + ")" : ""}` : "";
    let common = collegeMatch(p, f) ? `I noticed we both came through ${f.college}.` : ts.length ? `I mostly work with ${ts.join(" and ")}, which is close to what ${s.name} builds.` : "";
    const hookLine = tone === "short" ? `I like ${s.hook}.` : `I have been following ${s.hook}, and that lines up with work I have done.`;
    const projLine = proj ? (tone === "short" ? `Recent work: ${proj}.` : `The closest thing I have built is ${proj}.`) : "";
    const ask = tone === "short" ? `Could you point me to whoever handles intern hiring?` : tone === "direct" ? `Is there an open intern or fresher role in engineering? I can share a short work sample.` : `Would you be open to a 15-minute chat, or could you point me to the right person for internships?`;
    const links = ["portfolio", "github", "linkedin"].map(k => p.links && p.links[k]).filter(Boolean).slice(0, 2).join(" | ");
    const body = [`Hi ${fn},`, "", [`I'm ${p.name || "a student"}, ${who}.`, hookLine, projLine, common].filter(Boolean).join(" "), "", `I am looking for a ${p.role || "internship"} where I can ship real work. ${ask}`, "", "Thanks,", p.name || "", links].filter((x, i, a) => x !== undefined && !(x === "" && a[i - 1] === "")).join("\n").replace(/\n{3,}/g, "\n\n").replace(/ +\n/g, "\n").trim();
    const hookWord = pr ? pr.name : (p.skills || [])[0] || "student";
    const subject = tone === "short" ? `Intern interest at ${s.name}` : `${p.role ? p.role.replace(/^./, c => c.toUpperCase()) : "Intern"} interest at ${s.name}: ${hookWord}`;
    return { subject: subject.slice(0, 80), body };
  }

  function check(p, row, d) {
    const words = d.body.trim().split(/\s+/).length, out = [];
    const mentionsFact = (p.projects || []).some(pr => pr.name && d.body.includes(pr.name)) || (row.f.college && d.body.includes(row.f.college));
    out.push([words <= 130, `Length: ${words} words (aim for 130 or fewer)`]);
    out.push([d.body.includes(row.s.name) || d.subject.includes(row.s.name), `Names the company (${row.s.name})`]);
    out.push([mentionsFact, "Cites one specific thing about you that is true (a project or shared college)"]);
    out.push([(d.body.match(/\?/g) || []).length === 1, "One clear ask (exactly one question)"]);
    out.push([!/huge fan|love what you|big fan|passionate about|world-class|revolutionary/i.test(d.body), "No empty flattery"]);
    out.push([!/[{}]|\bTODO\b|\[.*\]/.test(d.body), "No leftover placeholders"]);
    out.push([d.subject.length <= 70, `Subject length ${d.subject.length} (aim for 70 or fewer)`]);
    return out;
  }

  // Email guessing: ranked patterns. Ranking is a prior, not data; see the methodology doc.
  const PATTERNS = [["first.last", (a, b) => `${a}.${b}`], ["first", (a) => a], ["flast", (a, b) => a[0] + b], ["firstlast", (a, b) => a + b], ["f.last", (a, b) => `${a[0]}.${b}`], ["first_last", (a, b) => `${a}_${b}`]];
  function guessEmails(name, domain, known) {
    const parts = name.toLowerCase().normalize("NFD").replace(/[^a-z\s]/g, "").trim().split(/\s+/), a = parts[0], b = parts[parts.length - 1];
    let order = PATTERNS.map(x => x[0]);
    if (known) { const kl = known.split("@")[0].toLowerCase(); const hit = kl.includes(".") ? (kl.split(".")[0].length === 1 ? "f.last" : "first.last") : kl.includes("_") ? "first_last" : "first"; order = [hit].concat(order.filter(x => x !== hit)); }
    return order.map((id, i) => ({ id, addr: `${PATTERNS.find(x => x[0] === id)[1](a, b)}@${domain}`, rank: i + 1 }));
  }

  const api = { extractProfile, scoreAll, compose, check, guessEmails, userTags, tagsOf, LABEL, DOMAIN };
  if (typeof module !== "undefined") module.exports = api; else root.OL = api;
})(typeof window !== "undefined" ? window : globalThis);
