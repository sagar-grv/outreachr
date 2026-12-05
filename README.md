# Outreachr

A cold-email tool for students and early-career engineers who want to write to founders of Indian startups.
It runs entirely in the browser: no backend, no API keys, no paid services. Your CV never leaves your machine.

Built as a response to the Proofr full-stack internship brief. Reference tool: mpped.com (investment banking).
This version targets Indian startups and uses its own hand-curated database.

## The flow

1. **Background**: paste CV text, upload a PDF or `.txt`, or load the sample. The tool extracts skills, projects, education and interests. Every extracted item is editable.
2. **Find people**: 36 Indian startups, 62 founders, ranked by overlap with your profile. Each row says why.
3. **Profile**: founder and company view, plus email candidates with a live MX check (DNS over HTTPS).
4. **Review & send**: a short personalised draft in three tones, with live checks. Test mode (default) only opens a compose window addressed to yourself.
5. **Track**: status per person (Drafted, Test sent, Sent, Replied, Meeting, No reply), 7-day follow-up flag, CSV export.

## How emails stay true

Drafts are composed only from (a) facts extracted from your own CV and (b) fields in the company dataset. The only projects an email can cite are ones in your profile. A checklist flags missing specifics, more than one ask, flattery, placeholders and long text.

## Run it

It is a static site. Open `index.html` through any static server:

    python3 -m http.server 8000

then visit http://localhost:8000. Tests for the pure logic: `node test.js`.

## Files

- `logic.js`: extraction, scoring, email composition, checks, email guessing (pure functions)
- `app.js`: UI and state (localStorage)
- `data.js`: the startup and founder seed data
- `sample.txt`: sample CV used by "Load sample"

## Data notes

`data.js` was written by hand from public information. It holds no email addresses. Founder education is filled only where it is widely documented and left blank otherwise. Treat roles and company details as a snapshot to verify before use.

## Limits

No SMTP verification (needs a server and open port 25), no real sending, keyword-based matching (no embeddings), PDF parsing depends on pdf.js loading from a CDN. See the methodology doc for what each would take.
