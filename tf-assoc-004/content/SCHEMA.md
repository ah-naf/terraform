# Content file schema (one JSON file per objective, valid JSON, UTF-8)
{
 "objective": 3,
 "title": "Core Terraform workflow",
 "subs": [ {
  "id": "3b",
  "title": "<EXACT official sub-objective wording>",
  "new": false,                     // true for 4f 4g 4h 8c
  "docs": [{"title":"...","url":"https://developer.hashicorp.com/terraform/..."}],
  "concept": "<HTML>",              // thorough, dense, own words. allowed tags: p ul ol li strong em code h4 table thead tbody tr th td div.callout(.warn/.tip) a pre
  "terms": [{"term":"...","def":"..."}],        // 4-10
  "syntax": "<HTML>",               // examples. code blocks: <pre><code class="lang-hcl">..</code></pre> or class="lang-sh". HTML-escape < > & inside code. Expected-output blocks: class="lang-out"
  "commands": [{"cmd":"terraform plan -out=tfplan","desc":"..."}],   // may be [] only if none relevant
  "tips": ["<HTML string>", ...],   // exam tips + common traps, 4-8
  "tables": [{"caption":"count vs for_each","headers":["A","B"],"rows":[["..","..."]]}],  // >=1 where confusable pairs exist
  "diagrams": [{"caption":"...","svg":"<svg viewBox=... role=img aria-label=...>...</svg>"}],  // >=1 for core topics; theme-safe: use ONLY fill/stroke values var(--ink) var(--muted) var(--line) var(--accent) var(--surface) var(--ok) var(--warn) var(--bad); text fill var(--ink); font-family inherit; no fixed width/height attrs; viewBox only
  "questions": [ {"type":"single|multi|tf","q":"...","options":["..",".."],"answer":[1],"explain":"..."} ],
        // 3-5 per sub. single: 4 options, answer=[idx]. multi: 5 options, answer=[idx,idx,...], q ends with "(Select all that apply — choose N)". tf: options ["True","False"], answer [0] or [1]. Exactly one defensible answer. Original, not copied from HashiCorp.
  "flashcards": [{"front":"...","back":"..."}]   // 3-6 key terms/commands
 } ]
}
Rules: Terraform 1.12 only; label other-version behavior (e.g. "(1.10+)", "removed in 1.x"). Paraphrase docs. Never invent facts; if a doc fetch fails say so in a "gaps" string field on the sub. Include "gaps": "" otherwise.

# Scenario questions (content/scenario/0N.json, one per objective)
{ "objective": 3, "subs": { "3b": [ <question objects, same shape as "questions" above> ] } }
Scenario-first stems (team / situation / snippet / error, then the ask), 3-4 per sub. The app appends them to each sub's
questions with ids "<sub>-s<n>" and scenario: true, so the quiz can filter them ("Scenario only").
