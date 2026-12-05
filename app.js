(function () {
  const $ = (s, r = document) => r.querySelector(s), esc = (s) => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const KEY = "outreachr.v1", STEPS = ["Background", "Find people", "Review & send", "Track"];
  const STATUS = ["Drafted", "Test sent", "Sent", "Replied", "Meeting", "No reply"];
  let S = JSON.parse(localStorage.getItem(KEY) || "null") || { step: 0, text: "", profile: null, drafts: {}, track: {}, filters: { q: "", sector: "", city: "" }, sel: null, testMode: true };
  const save = () => localStorage.setItem(KEY, JSON.stringify(S));
  const toast = (m) => { const t = $("#toast"); t.textContent = m; t.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(() => t.hidden = true, 2600); };
  const go = (n) => { S.step = n; save(); render(); window.scrollTo(0, 0); };
  let rows = [];
  const rescore = () => { rows = S.profile ? OL.scoreAll(S.profile, window.STARTUPS) : []; };

  function stepper() {
    $("#stepper").innerHTML = STEPS.map((n, i) => `<button class="${i === S.step ? "on" : i < S.step ? "done" : ""}" data-s="${i}"><b>${i < S.step ? "&#10003;" : i + 1}</b>${n}</button>`).join("");
    $("#stepper").onclick = e => { const b = e.target.closest("button"); if (!b) return; const n = +b.dataset.s; if (n > 0 && !S.profile) return toast("Add your background first"); go(n); };
  }
  function chips(list, kind, tone = "") { return `<div class="chips">${list.map((x, i) => `<span class="chip ${tone}">${esc(x)}<i data-rm="${kind}:${i}" title="remove">&times;</i></span>`).join("")}<input data-add="${kind}" placeholder="+ add" style="width:90px;padding:3px 8px;border-radius:99px"></div>`; }

  function viewBackground() {
    const p = S.profile;
    $("#view").innerHTML = `<h1>Add your background</h1><p class="sub">Paste your CV text, upload a PDF or text file, or load the sample. Everything stays in your browser. The tool extracts the facts it is allowed to use in emails.</p>
    <div class="grid2"><div class="card"><h2>Your CV</h2><textarea id="cv" placeholder="Paste CV text here">${esc(S.text)}</textarea>
      <div class="row" style="margin-top:10px"><label class="btn line sm" style="margin:0;text-transform:none;letter-spacing:0;color:var(--ink)">Upload PDF / .txt<input id="file" type="file" accept=".pdf,.txt,.md" hidden></label><button class="btn line sm" id="sample">Load sample</button><span class="sp"></span><button class="btn" id="extract">Extract facts</button></div><div id="msg" class="small mut" style="margin-top:8px"></div></div>
    <div class="card"><h2>What the tool will use</h2>${p ? `
      <label>Name</label><input data-f="name" value="${esc(p.name)}"><label>Email (for test sends to yourself)</label><input data-f="email" value="${esc(p.email)}">
      <label>College</label><input data-f="college" value="${esc(p.college)}"><label>Degree</label><input data-f="degree" value="${esc(p.degree)}">
      <label>Role you want</label><input data-f="role" value="${esc(p.role)}"><label>Your city (optional, small boost for same-city founders)</label><input data-f="city" value="${esc(p.city)}">
      <label>Skills</label>${chips(p.skills, "skills")}<label>Interests (drives matching)</label>${chips(p.interests, "interests", "g")}
      <label>Projects (the only things emails may cite)</label>${p.projects.map((pr, i) => `<div class="small"><b>${esc(pr.name)}</b> <span class="mut">${esc(pr.desc)}</span> <i data-rm="projects:${i}" style="cursor:pointer;color:var(--mut)">&times;</i></div>`).join("") || '<span class="mut small">None found. Add a line like "Name | what it does" under a PROJECTS heading.</span>'}
      <div class="row" style="margin-top:14px"><span class="sp"></span><button class="btn" id="next">Find people &rarr;</button></div>` : `<p class="mut">Nothing extracted yet.</p>`}</div></div>`;
    const cv = $("#cv"); cv.oninput = () => { S.text = cv.value; save(); };
    $("#sample").onclick = async () => { const t = await (await fetch("sample.txt")).text(); S.text = t; cv.value = t; doExtract(); };
    $("#extract").onclick = doExtract;
    $("#file").onchange = async e => { const f = e.target.files[0]; if (!f) return; $("#msg").textContent = "Reading " + f.name + "..."; try { S.text = /pdf$/i.test(f.name) ? await readPdf(f) : await f.text(); cv.value = S.text; doExtract(); } catch (er) { $("#msg").textContent = "Could not read that file. Paste the text instead. (" + er.message + ")"; } };
    if (p) { document.querySelectorAll("[data-f]").forEach(i => i.oninput = () => { p[i.dataset.f] = i.value; save(); rescore(); }); const n = $("#next"); if (n) n.onclick = () => { rescore(); go(1); }; bindChips(p); }
  }
  function bindChips(p) {
    document.querySelectorAll("[data-rm]").forEach(el => el.onclick = () => { const [k, i] = el.dataset.rm.split(":"); p[k].splice(+i, 1); save(); rescore(); viewBackground(); });
    document.querySelectorAll("[data-add]").forEach(el => el.onkeydown = e => { if (e.key === "Enter" && el.value.trim()) { p[el.dataset.add].push(el.value.trim()); save(); rescore(); viewBackground(); } });
  }
  function doExtract() {
    if (!S.text.trim()) return ($("#msg").textContent = "Paste or upload a CV first.");
    S.profile = OL.extractProfile(S.text); S.drafts = {}; rescore(); save(); viewBackground(); $("#msg").textContent = `Found ${S.profile.skills.length} skills, ${S.profile.projects.length} projects, ${S.profile.interests.length} interests. Edit anything that is wrong.`;
  }
  async function readPdf(file) {
    if (!window.pdfjsLib) await new Promise((ok, no) => { const s = document.createElement("script"); s.src = "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js"; s.onload = ok; s.onerror = () => no(new Error("pdf.js did not load")); document.head.appendChild(s); });
    pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js";
    const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise; let out = [];
    for (let i = 1; i <= pdf.numPages; i++) { const c = await (await pdf.getPage(i)).getTextContent(); let line = "", y = null; c.items.forEach(it => { const ny = it.transform[5]; if (y !== null && Math.abs(ny - y) > 3) { out.push(line); line = ""; } line += it.str + " "; y = ny; }); out.push(line); }
    return out.map(s => s.trim()).filter(Boolean).join("\n");
  }

  function viewPeople() {
    const f = S.filters, sectors = [...new Set(window.STARTUPS.map(s => s.sector))].sort(), cities = [...new Set(window.STARTUPS.map(s => s.city))].sort();
    const list = rows.filter(r => (!f.sector || r.s.sector === f.sector) && (!f.city || r.s.city === f.city) && (!f.q || (r.s.name + r.f.n + r.s.sector).toLowerCase().includes(f.q.toLowerCase())));
    $("#view").innerHTML = `<h1>People worth writing to</h1><p class="sub">${rows.length} founders across ${window.STARTUPS.length} Indian startups, ranked by what you have in common. Click a person for the profile.</p>
    <div class="card row"><input id="q" placeholder="Search company, founder or sector" value="${esc(f.q)}" style="flex:2;min-width:180px"><select id="sec" style="flex:1"><option value="">All sectors</option>${sectors.map(x => `<option ${f.sector === x ? "selected" : ""}>${x}</option>`).join("")}</select><select id="cty" style="flex:1"><option value="">All cities</option>${cities.map(x => `<option ${f.city === x ? "selected" : ""}>${x}</option>`).join("")}</select></div>
    ${list.map(r => `<div class="card person" data-k="${r.key}"><div class="av">${esc(r.f.n.split(" ").map(x => x[0]).slice(0, 2).join(""))}</div><div><b>${esc(r.f.n)}</b> <span class="mut">${esc(r.f.r)}, ${esc(r.s.name)}</span> <span class="pill">${esc(r.s.sector)}</span> <span class="pill">${esc(r.s.city)}</span><ul class="why">${(r.reasons.length ? r.reasons : ["No strong overlap with your current profile"]).map(x => `<li>${esc(x)}</li>`).join("")}</ul></div><div class="score"><b>${r.pct}</b><span class="mut small">/100 fit</span><div class="bar"><i style="width:${r.pct}%"></i></div>${S.track[r.key] ? `<span class="pill">${esc(S.track[r.key].status)}</span>` : ""}</div></div>`).join("") || '<div class="card mut">No matches for these filters.</div>'}`;
    $("#q").oninput = e => { f.q = e.target.value; save(); const pos = e.target.selectionStart; viewPeople(); const q = $("#q"); q.focus(); q.setSelectionRange(pos, pos); };
    $("#sec").onchange = e => { f.sector = e.target.value; save(); viewPeople(); }; $("#cty").onchange = e => { f.city = e.target.value; save(); viewPeople(); };
    document.querySelectorAll(".person").forEach(el => el.onclick = () => openProfile(el.dataset.k));
  }

  function openProfile(key) {
    const r = rows.find(x => x.key === key), d = $("#drawer"), others = r.s.founders.filter(x => x !== r.f);
    const g = OL.guessEmails(r.f.n, r.s.domain);
    d.hidden = false; d.innerHTML = `<div class="row"><h2 style="margin:0">${esc(r.f.n)}</h2><span class="sp"></span><button class="btn line sm" id="x">Close</button></div>
    <p class="mut" style="margin-top:2px">${esc(r.f.r)} at <b>${esc(r.s.name)}</b> &middot; ${esc(r.s.city)} &middot; ${esc(r.s.stage)}</p>
    <div class="card"><b>Why they fit you</b><ul class="why">${(r.reasons.length ? r.reasons : ["No strong overlap yet"]).map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>
    <div class="card"><b>Company</b><p class="small" style="margin:6px 0">Sector: ${esc(r.s.sector)}. Website: <a href="https://${esc(r.s.domain)}" target="_blank" rel="noopener">${esc(r.s.domain)}</a></p><div class="chips">${r.s.tags.map(t => `<span class="chip n">${esc(OL.LABEL[t] || t)}</span>`).join("")}</div>
    <p class="small mut" style="margin:10px 0 0">Education: ${r.f.college ? esc(r.f.college) : "not in the seed data (left blank rather than guessed)"}.${others.length ? " Other founders here: " + others.map(o => esc(o.n)).join(", ") + "." : ""}</p></div>
    <div class="card"><b>Email candidates</b> <span class="pill">guesses, not verified</span><div class="small mut" style="margin:6px 0">No email is stored in the database. These are pattern guesses. Step 1 checks that the domain accepts mail; step 2 (SMTP check) needs a server, see the methodology doc.</div>
      <div id="mx" class="small" style="margin-bottom:8px">Checking MX for ${esc(r.s.domain)}...</div>
      <table id="cand">${g.map(x => `<tr><td>${x.rank}.</td><td><code>${esc(x.addr)}</code></td><td class="mut small">${x.id}</td></tr>`).join("")}</table>
      <label>Know a real address at ${esc(r.s.domain)}? Paste it to re-rank the patterns</label><input id="known" placeholder="name@${esc(r.s.domain)}"></div>
    <div class="row"><button class="btn" id="draft">Write email &rarr;</button></div>`;
    $("#x").onclick = () => d.hidden = true;
    $("#draft").onclick = () => { S.sel = key; if (!S.track[key]) S.track[key] = { status: "Drafted", added: Date.now(), notes: "" }; d.hidden = true; go(2); };
    $("#known").oninput = e => { const v = e.target.value.trim(); const gg = /^[^@\s]+@[^@\s]+$/.test(v) ? OL.guessEmails(r.f.n, r.s.domain, v) : OL.guessEmails(r.f.n, r.s.domain); $("#cand").innerHTML = gg.map(x => `<tr><td>${x.rank}.</td><td><code>${esc(x.addr)}</code></td><td class="mut small">${x.id}</td></tr>`).join(""); };
    fetch(`https://dns.google/resolve?name=${encodeURIComponent(r.s.domain)}&type=MX`).then(x => x.json()).then(j => { const mx = (j.Answer || []).filter(a => a.type === 15).map(a => a.data.split(" ").pop()); $("#mx").innerHTML = mx.length ? `<span class="ok">&#10003; ${esc(r.s.domain)} accepts mail</span> <span class="mut">MX: ${esc(mx.slice(0, 2).join(", "))}</span>` : `<span class="bad">No MX records found for ${esc(r.s.domain)}. Guesses will bounce.</span>`; }).catch(() => { $("#mx").innerHTML = '<span class="warn">MX lookup unavailable (offline or blocked).</span>'; });
  }

  function viewEmail() {
    const r = rows.find(x => x.key === S.sel);
    if (!r) { $("#view").innerHTML = `<h1>Review & send</h1><p class="sub">Pick a person first.</p><button class="btn" id="b">Find people</button>`; $("#b").onclick = () => go(1); return; }
    const tone = (S.drafts[r.key] && S.drafts[r.key].tone) || "warm"; const dr = S.drafts[r.key] || (S.drafts[r.key] = Object.assign({ tone }, OL.compose(S.profile, r, tone))); save();
    const g = OL.guessEmails(r.f.n, r.s.domain);
    $("#view").innerHTML = `<h1>Review & send</h1><p class="sub">Draft for <b>${esc(r.f.n)}</b>, ${esc(r.f.r)} at ${esc(r.s.name)}. Built only from facts in your profile and the company data. Edit freely.</p>
    <div class="grid2"><div class="card"><div class="row"><label style="margin:0">Tone</label>${["warm", "short", "direct"].map(t => `<button class="btn sm ${dr.tone === t ? "" : "line"}" data-t="${t}">${t}</button>`).join("")}</div>
      <label>To</label><select id="to">${g.map(x => `<option>${x.addr}</option>`).join("")}</select><div class="small mut" id="mode"></div>
      <label>Subject</label><input id="sub" value="${esc(dr.subject)}"><label>Body</label><textarea class="email" id="body">${esc(dr.body)}</textarea>
      <div class="row" style="margin-top:10px"><button class="btn" id="send"></button><button class="btn line" id="copy">Copy</button><button class="btn line" id="done">Mark as sent</button><span class="sp"></span><label style="margin:0;text-transform:none;letter-spacing:0"><input type="checkbox" id="tm" style="width:auto" ${S.testMode ? "checked" : ""}> Test mode</label></div></div>
    <div><div class="card"><b>Why this person</b><ul class="why">${r.reasons.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div><div class="card"><b>Checks</b><div id="checks"></div></div>
      <div class="card small mut">Test mode opens a compose window addressed to <b>you</b> (${esc(S.profile.email || "add your email in step 1")}). Nothing is sent from this page. Turning test mode off addresses the guessed founder email, still unsent until you press send in your mail client.</div></div></div>`;
    const upd = () => { dr.subject = $("#sub").value; dr.body = $("#body").value; save(); $("#checks").innerHTML = OL.check(S.profile, r, dr).map(([ok, m]) => `<div class="check"><span class="${ok ? "ok" : "bad"}">${ok ? "&#10003;" : "&#10007;"}</span>${esc(m)}</div>`).join(""); };
    const mode = () => { $("#send").textContent = S.testMode ? "Test send to myself" : "Open compose to founder"; $("#mode").textContent = S.testMode ? "Test mode is on: recipient will be your own address." : "Test mode is off: the address above is a guess."; };
    upd(); mode(); $("#sub").oninput = upd; $("#body").oninput = upd;
    document.querySelectorAll("[data-t]").forEach(b => b.onclick = () => { S.drafts[r.key] = Object.assign({ tone: b.dataset.t }, OL.compose(S.profile, r, b.dataset.t)); save(); viewEmail(); });
    $("#tm").onchange = e => { if (!e.target.checked && !confirm("Turn off test mode? The address is a pattern guess and not verified.")) { e.target.checked = true; return; } S.testMode = e.target.checked; save(); mode(); };
    $("#send").onclick = () => { upd(); const to = S.testMode ? S.profile.email : $("#to").value; if (!to) return toast("Add your email in step 1 first"); const su = encodeURIComponent((S.testMode ? "[TEST] " : "") + dr.subject), bo = encodeURIComponent(dr.body);
      window.open(`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(to)}&su=${su}&body=${bo}`, "_blank", "noopener"); S.track[r.key] = Object.assign(S.track[r.key] || { added: Date.now(), notes: "" }, { status: S.testMode ? "Test sent" : (S.track[r.key] || {}).status || "Drafted", testAt: Date.now() }); save(); toast(S.testMode ? "Compose opened to yourself. Marked Test sent." : "Compose opened. Press send there."); };
    $("#copy").onclick = () => { navigator.clipboard.writeText(`Subject: ${dr.subject}\n\n${dr.body}`).then(() => toast("Copied")); };
    $("#done").onclick = () => { S.track[r.key] = Object.assign(S.track[r.key] || { added: Date.now(), notes: "" }, { status: "Sent", sentAt: Date.now() }); save(); toast("Marked as sent. Follow-up due in 7 days."); go(3); };
  }

  function viewTrack() {
    const keys = Object.keys(S.track), c = (s) => keys.filter(k => S.track[k].status === s).length, now = Date.now(), day = 864e5;
    const due = keys.filter(k => S.track[k].status === "Sent" && now - S.track[k].sentAt > 7 * day).length;
    $("#view").innerHTML = `<h1>Track outreach</h1><p class="sub">Who you wrote to and what happened next. A sent email with no reply after 7 days is flagged for a follow-up.</p>
    <div class="stat"><div><b>${keys.length}</b>drafted</div><div><b>${c("Sent") + c("Replied") + c("Meeting") + c("No reply")}</b>sent</div><div><b>${c("Replied") + c("Meeting")}</b>replies</div><div><b>${due}</b>follow-ups due</div></div>
    <div class="card" style="padding:6px 12px">${keys.length ? `<table><tr><th>Person</th><th>Status</th><th>Sent</th><th>Follow-up</th><th>Notes</th><th></th></tr>${keys.map(k => { const t = S.track[k], r = rows.find(x => x.key === k); if (!r) return ""; const fu = t.sentAt && t.status === "Sent" ? new Date(t.sentAt + 7 * day) : null; return `<tr><td><b>${esc(r.f.n)}</b><br><span class="mut small">${esc(r.s.name)}</span></td><td><select data-st="${k}">${STATUS.map(s => `<option ${s === t.status ? "selected" : ""}>${s}</option>`).join("")}</select></td><td class="small">${t.sentAt ? new Date(t.sentAt).toLocaleDateString() : "-"}</td><td class="small ${fu && fu < now ? "bad" : ""}">${fu ? fu.toLocaleDateString() + (fu < now ? " (due)" : "") : "-"}</td><td><input data-nt="${k}" value="${esc(t.notes)}" placeholder="note"></td><td><button class="btn line sm" data-open="${k}">Open</button></td></tr>`; }).join("")}</table>` : '<p class="mut" style="padding:12px">Nothing yet. Draft an email in step 3.</p>'}</div>
    <div class="row"><button class="btn line" id="csv">Export CSV</button><button class="btn line" id="reset">Reset all data</button></div>`;
    document.querySelectorAll("[data-st]").forEach(el => el.onchange = () => { const t = S.track[el.dataset.st]; t.status = el.value; if (el.value === "Sent" && !t.sentAt) t.sentAt = Date.now(); save(); viewTrack(); });
    document.querySelectorAll("[data-nt]").forEach(el => el.oninput = () => { S.track[el.dataset.nt].notes = el.value; save(); });
    document.querySelectorAll("[data-open]").forEach(el => el.onclick = () => { S.sel = el.dataset.open; go(2); });
    $("#csv").onclick = () => { const L = [["person", "company", "status", "sent", "notes"]].concat(keys.map(k => { const r = rows.find(x => x.key === k), t = S.track[k]; return [r.f.n, r.s.name, t.status, t.sentAt ? new Date(t.sentAt).toISOString().slice(0, 10) : "", t.notes]; })); const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([L.map(l => l.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(",")).join("\n")], { type: "text/csv" })); a.download = "outreach.csv"; a.click(); };
    $("#reset").onclick = () => { if (confirm("Delete your profile, drafts and tracking from this browser?")) { localStorage.removeItem(KEY); location.reload(); } };
  }

  function render() { stepper(); $("#drawer").hidden = true; if (S.profile && !rows.length) rescore(); [viewBackground, viewPeople, viewEmail, viewTrack][S.step](); }
  window.__OL_STATE = () => S;
  render();
})();
