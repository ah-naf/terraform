# verify-A: ref-commands, ref-vars, ref-files, ref-final

All versioned URLs (v1.12.x) rendered 1.12.x (page notes 1.17 latest). Fetched via summarizing tool, so quotes are paraphrase-level.

## Errors / omissions

section id | wrong text | correct text | source | confidence
---|---|---|---|---
ref-commands (callout) | "Docs index for 1.12 does not mark any command as deprecated ... but taint and refresh are documented as superseded" | Index page indeed doesn't mark them, BUT the individual pages say "This command is deprecated." (taint -> use `apply -replace`; refresh -> use `plan/apply -refresh-only`). State this plainly; exam answer = both deprecated. | .../cli/v1.12.x/commands/taint , .../commands/refresh | high
ref-commands (graph row) | "-type=plan\|apply\|plan-destroy" | `-type` values: plan, plan-refresh-only, plan-destroy, apply. Also `-plan=FILE` (implies -type=apply) and `-draw-cycles`. | .../commands/graph | high
ref-commands (console row) | Key flags "-" | `-plan` (evaluate against planned state, not current state) exists; `-state` legacy local-backend only | .../commands/console | high
ref-commands (test row) | "-filter=, -verbose, -var, -json" | Documented: -filter=testfile, -verbose, -json, -junit-xml=FILE, -test-directory=DIR (default `tests`), -cloud-run=SOURCE, -parallelism=n (default 10). `-var` not listed on test page (unverified; likely still accepted). | .../commands/test | high (omissions), low (-var)
ref-commands (modules row) | "Listed in 1.12 command index; shows module declarations (per docs index)" | Shows every module declared in the current config (key, source, version); requires Terraform >= 1.10.0; `-json` output has format_version "1.0". Vague wording could be firmed up. | .../commands/modules | high
ref-commands (init row) | flag list omits | Also `-from-module=SOURCE`, `-force-copy`, `-json`, `-lock`, `-lock-timeout`; `-lockfile=MODE` (readonly) conflicts with `-upgrade`. Listed flags are all valid. | .../commands/init | high (omission, low exam weight)
ref-commands (state rows) | state subcommands list | `terraform state identities` also exists in 1.12 (omitted). state push also has `-ignore-remote-version`; state mv/rm also -lock/-lock-timeout. Listed flags are valid. | .../commands/state | medium
ref-commands (providers lock) | flags | also `-enable-plugin-cache` (off by default). Listed flags valid. | .../commands/providers/lock | high (minor)
ref-commands (import row) | flags | `-provider` is explicitly deprecated; also -lock, -lock-timeout, -parallelism, -state*. Listed flags valid. | .../commands/import | high (minor)
ref-vars (TF_LOG_CORE / TF_LOG_PROVIDER row) | "not on the env-var page I fetched; from debugging docs, verify" | Confirmed real: debugging page says logging can be enabled separately for core vs providers via TF_LOG_CORE / TF_LOG_PROVIDER, same levels as TF_LOG (TRACE, DEBUG, INFO, WARN, ERROR), "only activate a subset of the logs". Not on the 1.12 env-var page (verified absent). Also TF_LOG=JSON outputs JSON logs at TRACE level (omitted; encoding not stable). Remove the "verify" hedge. | https://developer.hashicorp.com/terraform/internals/debugging | high
ref-vars (TF_TOKEN_hostname row) | "from CLI config docs, not the env page" | Confirmed (not on env page; on config-file page). Add: needs Terraform >= 1.2.0; hyphens in hostname written as `__` (double underscore) or punycode; env-var credentials take priority over CLI-config credentials. | .../cli/v1.12.x/config/config-file | high
ref-vars (TF_LOG row) | "levels TRACE, DEBUG, INFO, WARN, ERROR ... (confirmed in 1.12 docs)" | The 1.12 env-var page itself only shows `trace` and `off`; the level list is from the debugging page. Content correct. Heading "confirmed in 1.12 docs" slightly overstated for that row. | env-var page / debugging page | medium
ref-final | no mention of S3 locking change | (Omission) S3 backend: `dynamodb_table` is Deprecated ("DynamoDB-based locking is deprecated and will be removed in a future minor version"); use `use_lockfile = true` (S3-native locking, default false); both can be set during migration. 09-reference.json elsewhere says only "deprecated in newer releases" - fine but add use_lockfile. | https://developer.hashicorp.com/terraform/language/v1.12.x/backend/s3 | high

## Verified correct (no action)
- Variable precedence list and order in ref-vars and ref-final (default < TF_VAR < terraform.tfvars < terraform.tfvars.json < *.auto.tfvars(.json) lexical < -var/-var-file, HCP vars same top tier). Matches official page.
- All other env vars in ref-vars table (TF_INPUT false/0, TF_IN_AUTOMATION, TF_REGISTRY_CLIENT_TIMEOUT default 10s, TF_STATE_PERSIST_INTERVAL, TERRAFORM_CONFIG deprecated alias, TF_PLUGIN_CACHE_*, TF_WORKSPACE, TF_DATA_DIR, TF_CLI_ARGS[_name], TF_LOG_PATH needs TF_LOG).
- Flags: plan (-out, -replace, -refresh-only, -refresh=false, -destroy, -detailed-exitcode 0/1/2, -generate-config-out, -lock=false, -parallelism, -target), apply, destroy (alias for apply -destroy), fmt (-check -diff -recursive -write=false -list=false), validate (-json, no remote calls, needs init; `init -backend=false` to skip backend), output (-json -raw), show, state list -id, state mv/rm -dry-run, state push -force, force-unlock -force, workspace new -state / delete -force, providers subcommands lock|mirror|schema, get -update, login default app.terraform.io + credentials.tfrc.json, import CLI flags.
- Lock file: commit it; `init -upgrade` disregards existing selections; `providers lock -platform` pre-populates multi-platform checksums.
- .gitignore sample and Commit? column: consistent with official guidance (HashiCorp .gitignore ignores .terraform/, *.tfstate*, crash.log, *.tfvars, override files); lock file committed. (State doc page itself has no .gitignore advice; sourced from general HashiCorp practice.)

## Could NOT verify
- `terraform metadata functions` page: versioned URL (.../commands/metadata/functions) returned 404; index confirms `metadata` command exists; "-json" flag and behavior unverified.
- `terraform version -json`, `terraform logout`, `state pull`, `state show`, `state replace-provider` flag details (not fetched).
- `terraform test -var` / `-var-file`.
- "default workspace cannot be deleted": workspace delete page doesn't state it (true per general docs/workspaces page, not fetched here).
- Exact path `~/.terraform.d/credentials.tfrc.json` (login page gives file name only; config-file page doesn't mention it).
- `.terraform.lock.hcl` lockfile page doesn't mention `-lockfile=readonly` (init page does).
- `terraform.tfstate.backup` description and "state may hold secrets in plaintext regardless of sensitive": state overview page doesn't cover; not checked on sensitive-data page.
- ref-final non-command claims (lifecycle, moved/removed, ephemeral, HCP, module sources) are outside assigned scope and were not checked.
