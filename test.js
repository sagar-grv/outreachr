const assert = require("assert"), fs = require("fs"), vm = require("vm"), OL = require("./logic.js");
const ctx = { window: {} }; vm.runInNewContext(fs.readFileSync("data.js", "utf8"), ctx); const DB = ctx.window.STARTUPS;
const p = OL.extractProfile(fs.readFileSync("sample.txt", "utf8"));
assert.equal(p.name, "Sagar Gurav"); assert.equal(p.projects.length, 3); assert(p.skills.includes("Python")); assert.equal(p.grad, "2027");
const rows = OL.scoreAll(p, DB); assert(rows.length > 50); assert(rows[0].pct >= rows[rows.length - 1].pct);
assert(["Fintech", "Hiring"].includes(rows[0].s.sector), "top match should be a fintech or hiring company for this profile");
const d = OL.compose(p, rows[0], "warm"); assert(d.body.includes(rows[0].s.name) || d.subject.includes(rows[0].s.name));
assert(OL.check(p, rows[0], d).every(c => c[0]), "default draft should pass its own checks");
p.colleges = ["IIT Madras"]; const r2 = OL.scoreAll(p, DB); assert(["Agnikul Cosmos", "Ather Energy"].includes(r2[0].s.name) || r2.slice(0, 6).some(r => r.f.college === "IIT Madras"), "shared college should boost");
assert.equal(OL.guessEmails("Harshil Mathur", "razorpay.com")[0].addr, "harshil.mathur@razorpay.com");
assert.equal(OL.guessEmails("Harshil Mathur", "x.com", "a.b@x.com")[0].id, "f.last");
for (const s of DB) { assert(s.domain && s.founders.length && s.tags.length, s.id); assert(!JSON.stringify(s).includes("@"), "no emails in seed data"); }
console.log("all tests passed");
