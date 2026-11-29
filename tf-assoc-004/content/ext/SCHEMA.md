# Extension file schema (additive; do NOT edit the original content/NN-*.json)
File: content/ext/NN-<same-name>.json  ->  {"subs": { "<id>": {
  "breakdowns": [ {
      "title": "short name of the example",
      "block": 0,            // 0-based index of the <pre> code block in that sub's existing "syntax" HTML that this explains (use -1 if it explains a block you add yourself via "code")
      "code": "",            // optional: ONLY if no existing block fits; raw code text (no HTML), lang in "lang": "hcl"|"sh"|"out"
      "lang": "hcl",
      "items": [ {"part": "exact token/line/flag from the code, e.g. count = 3", "does": "plain-language: what it does, what happens if omitted/changed, and any trap"} ]
  } ],
  "options": [ {            // COMPLETE option reference for the topic: every argument / flag / value / setting the exam could ask about
      "title": "e.g. terraform init: all flags",
      "headers": ["Option","What it does","Values / default","Exam note"],
      "rows": [["-upgrade","...","...","..."]]
  } ],
  "diagrams": [ {"index": 0, "steps": ["Box/arrow label -> what it represents and what happens at this stage", "..."], "legend": "colors/shapes meaning (optional)"} ],
  "gaps": ""                // things you could not verify in the 1.12 docs
}}}
Rules: items["part"] and options cells are HTML-escaped plain text or simple <code> (escape < > &). Every claim must match Terraform 1.12 docs (fetch the doc pages listed for the sub-objective in plan.md / the official review page https://developer.hashicorp.com/terraform/tutorials/certification-004/associate-review-004). Label other-version features (e.g. "1.10+"). Never invent; put unverifiable things in "gaps" and mark the cell "(unverified)".
Coverage rule: cover ALL options: for command topics -> every flag; for block topics -> every argument and meta-argument; for settings topics -> every setting/value; for conceptual topics (IaC, HCP features) -> every variant/feature/mode/level the docs enumerate. Every code block in the sub's "syntax" gets a breakdown (every meaningful line/argument explained). Every diagram gets steps explaining each box and arrow.
