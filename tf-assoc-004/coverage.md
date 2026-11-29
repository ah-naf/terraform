# Coverage report

| Sub | Words (concept+syntax) | Questions | Doc links | Diagrams | Source gaps | Title |
|---|---|---|---|---|---|---|
| 1a | 340 | 4 | 2 | 1 | yes | Explain what IaC is |
| 1b | 266 | 4 | 1 | 1 | yes | Describe the advantages of IaC patterns |
| 1c | 344 | 5 | 2 | 1 | yes | Explain how Terraform manages multi-cloud, hybrid cloud, and service-agnostic workflows |
| 2a | 616 | 5 | 5 | 1 | yes | Install and version Terraform providers |
| 2b | 594 | 5 | 5 | 1 | yes | Describe how Terraform uses providers |
| 2c | 542 | 5 | 3 | 1 | yes | Write Terraform configuration using multiple providers |
| 2d | 468 | 5 | 2 | 1 | yes | Explain how Terraform uses and manages state |
| 3a | 275 | 4 | 5 | 1 | yes | Describe the Terraform workflow |
| 3b | 379 | 5 | 3 | 0 | yes | Initialize a Terraform working directory |
| 3c | 187 | 4 | 2 | 0 | yes | Validate a Terraform configuration |
| 3d | 394 | 5 | 3 | 1 | yes | Generate and review an execution plan for Terraform |
| 3e | 245 | 5 | 2 | 0 | yes | Apply changes to infrastructure with Terraform |
| 3f | 163 | 4 | 2 | 0 | yes | Destroy Terraform-managed infrastructure |
| 3g | 119 | 4 | 2 | 0 | yes | Apply formatting and style adjustments to a configuration |
| 4a | 322 | 5 | 3 | 0 | yes | Use and differentiate resource and data blocks |
| 4b | 302 | 5 | 3 | 0 | yes | Refer to resource attributes and create cross-resource references |
| 4c | 403 | 5 | 5 | 0 | yes | Use variables and outputs |
| 4d | 287 | 5 | 2 | 0 | no | Understand and use complex types |
| 4e | 560 | 5 | 10 | 0 | yes | Write dynamic configuration using expressions and functions |
| 4f | 556 | 5 | 4 | 1 | yes | Define resource dependencies in configuration |
| 4g | 507 | 5 | 4 | 1 | yes | Validate configuration using custom conditions |
| 4h | 703 | 5 | 5 | 1 | yes | Understand best practices for managing sensitive data, including secrets management with Vault |
| 5a | 344 | 5 | 4 | 1 | yes | Explain how Terraform sources modules |
| 5b | 245 | 4 | 3 | 1 | yes | Describe variable scope within modules |
| 5c | 265 | 5 | 5 | 1 | yes | Use modules in configuration |
| 5d | 222 | 5 | 4 | 1 | yes | Manage module versions |
| 6a | 246 | 5 | 3 | 1 | yes | Describe the local backend |
| 6b | 265 | 5 | 3 | 1 | yes | Describe state locking |
| 6c | 373 | 5 | 6 | 0 | yes | Configure remote state using the backend block |
| 6d | 298 | 5 | 7 | 1 | yes | Manage resource drift and Terraform state |
| 7a | 454 | 5 | 4 | 1 | yes | Import existing infrastructure into your Terraform workspace |
| 7b | 458 | 5 | 10 | 0 | yes | Use the CLI to inspect state |
| 7c | 175 | 4 | 1 | 1 | yes | Describe when and how to use verbose logging |
| 8a | 489 | 4 | 6 | 1 | no | Use HCP Terraform to create infrastructure |
| 8b | 438 | 4 | 9 | 1 | yes | Describe HCP Terraform collaboration and governance features |
| 8c | 566 | 5 | 7 | 2 | yes | Describe how to organize and use HCP Terraform workspaces and projects |
| 8d | 387 | 4 | 6 | 0 | yes | Configure and use HCP Terraform integration |

Totals: 37 sub-objectives, 174 questions.

## Honest gaps (from agent reports)
- Sub-objective count is **37**, not 34 (1:3, 2:4, 3:7, 4:8, 5:4, 6:4, 7:3, 8:4). All 37 present, official wording used.
- 4h: official wording is the sensitive-data/Vault one. Ephemeral values (1.10) and write-only arguments (1.11) are covered inside it. Vault provider registry page returned no body; Vault notes come from the secrets-vault tutorial.
- Reference sections: first drafted from memory, then fact-checked by 3 agents against 1.12 docs (reports in content/verify-A/B/C.md). Corrected: taint/refresh now stated as deprecated; graph/console/test/init flags; import `to` only required (`id` xor `identity`, 1.12); ephemeral outputs child-module only (1.10+); removed-block provisioner limits; cloud `token` wording; S3 `use_lockfile`; try/can category; deleted a non-function row; lookup default wording; added issensitive, ephemeralasnull, templatestring, timecmp, sha1/sha512 variants. Confirmed correct: variable precedence, TF_LOG_CORE/PROVIDER, TF_TOKEN_*, S3 dynamodb deprecation, listed flags.
- Still unverified in reference: `terraform metadata functions` (docs page 404), `version/logout/state pull/state show/replace-provider` flag details, `test -var`, default-workspace delete rule, credentials file path, introduction versions of removed/import/check blocks (docs omit them), terraform/provider/locals block text, ~80 of 92 function rows (examples reasoned, pages not each fetched), `cidrcontains` in 1.12, `provider::terraform::*` functions not added.
- 1a-1c: v1.12.x pages not fetched (unversioned pages used); hybrid cloud / service-agnostic points reasoned, not from docs.
- 2a-2d: fetched pages rendered as v1.17.x; state-purpose details (locking, secrets) partly from general knowledge.
- 3: tutorial pages not fetched; `<=` plan symbol and `-concise` not on the plan doc page.
- 5: `.terraform/modules` not in docs; S3/GCS source URLs are typical forms.
- 6: no default workspace dir / backup filename in docs; `-lock-timeout` not on locking page.
- 7: import-block `for_each` unconfirmed; sensitive data in logs is general guidance.
- 8: workspace permission levels, SSO, TF_CLOUD_* vars not covered by fetched docs; `tfe_run_trigger` argument names in 8c from memory; docs conflict on teams in Free tier.
- Thin concept text (<300 words concept+syntax): see table; mostly small topics (3g fmt, 3f destroy).
- Automated checks run with jsdom (no real browser): structure, anchors, search, quiz, flashcards, progress, JS errors. Visual layout, mobile menu and print not visually verified.

## Examples / Visuals enrichment (content/ext/*.json)
Added: 75 line-by-line "What each part does" breakdowns (every code block), 127 option tables with 854 rows (filterable on the page), 146 diagram "How to read" steps (every diagram). Every sub-objective 1a-8d has ext content.
Verification pass (5 agents vs 1.12 docs, findings in content/verify/ext-*.json): applied 18 corrections, 14 "(unverified)" markers confirmed/resolved, 6 wrong option rows removed, 23 claims not confirmable in the 1.12 docs moved into each sub's "Source gap" note; 6 "(unverified)" markers remain in cells.
Main corrections: 3a speculative-plan wording; 4c HCP variables share precedence with -var; 4e function categories (ephemeralasnull/issensitive under Type conversion, provider::terraform::* functions, filebase64sha512), for_each ordering, dynamic-block validity; 4f graph (-module-depth wrong, default graph, build steps); 4h Vault ephemeral resource vs data source (state); 5a GitHub SSH form; 7b `-var`/`-var-file` are not documented for state subcommands in 1.12 (rows removed), `state show -json` not in 1.12; 7c TF_LOG wording; 8b change-requests description.
Still not confirmable in 1.12 docs (kept, labelled): plan symbols `<=`, `+/-`; exit codes other than -detailed-exitcode / fmt -check; validate exit codes; "local and Consul support locking"; most 5a source-type syntax beyond registry/git/local (S3, GCS, hg, HTTP archives, Bitbucket); version labels 0.13/1.2/1.5 for validation/conditions/check; cross-variable validation 1.9+ confirmed only via changelog; unchecked HCP pages (teams/permissions, explorer, login, migrate, registry).
