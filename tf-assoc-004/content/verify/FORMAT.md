# Verification findings format
Write ONE JSON file (path given in your task): a list of findings. READ-ONLY on content/ext/*.json and content/0*.json: never edit them.
[
 {"type":"replace","file":"content/ext/05-ext.json","sub":"5a","old":"exact substring of ONE string value in the ext file (copy it verbatim from the file; avoid text containing double quotes or backslashes)","new":"corrected text","reason":"short","source":"https://developer.hashicorp.com/terraform/...","confidence":"high|medium"},
 {"type":"add_row","file":"...","sub":"5a","table":"exact title of the options table","row":["col1","col2","col3","col4"],"reason":"omitted option","source":"url","confidence":"high"},
 {"type":"remove_row","file":"...","sub":"5a","table":"title","first_cell":"exact first cell text","reason":"wrong/nonexistent","source":"url","confidence":"high"},
 {"type":"verified","file":"...","sub":"5a","old":"(unverified) text exactly as in file","new":"same text without the (unverified) marker","source":"url","confidence":"high"},
 {"type":"unresolved","file":"...","sub":"5a","note":"claim you could not confirm in the 1.12 docs"}
]
Rules: verify against Terraform 1.12 docs (URLs with /v1.12.x/ ; if a page renders another version say so in reason). Only real errors, real omissions of exam-relevant options, and cells marked "(unverified)" you can now confirm or fix. No style nits. Cells use plain text or <code>..</code>; escape < > & elsewhere. For each sub check: every row of every options table, every breakdown item ("part"/"does"), every diagram step, and the "gaps" text. Prioritize rows marked (unverified), plus anything that looks version-dependent. Valid JSON (check with python3 json.load). Final reply: 3 lines max: counts of replace/add_row/remove_row/verified/unresolved.
