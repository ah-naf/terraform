# verify-B: ref-blocks fact-check (all URLs rendered v1.12.x docs; latest shown is v1.17.x)

## Errors / omissions
- import: "to, id (required)" | `to` is the only required argument. `id` (string) and `identity` (map, new in 1.12) are mutually exclusive; one of them is supplied. `for_each` and `provider` optional | https://developer.hashicorp.com/terraform/language/v1.12.x/block/import | high
- output: "ephemeral" listed with no caveat | `ephemeral` is NOT allowed on root-module outputs, only child-module outputs; value must come from an ephemeral context; available since v1.10 | https://developer.hashicorp.com/terraform/language/v1.12.x/block/output | high
- variable: "ephemeral" listed with no version | ephemeral variables need Terraform 1.10+ | https://developer.hashicorp.com/terraform/language/v1.12.x/block/variable | high
- cloud: "token" listed as a cloud argument | The cloud settings page lists organization, hostname, workspaces{name|tags|project}. It says a token can be given via the `token` attribute and describes it as an alternative to `terraform login`, but it does not list it as a cloud-block argument. Reword as "token (optional; usually via terraform login / credentials file)". `tags` may be a map or a legacy list of strings; `name` and `tags` are mutually exclusive | https://developer.hashicorp.com/terraform/cli/v1.12.x/cloud/settings | medium
- removed: "optional provisioner blocks" | Only destroy-time (`when = destroy`) local-exec and remote-exec are supported. `lifecycle` supports only `destroy`. Also takes an optional `connection` block | https://developer.hashicorp.com/terraform/language/v1.12.x/block/removed | high (omission, minor)

## Verified OK
- resource and data meta-arguments (count, for_each, depends_on, provider, lifecycle).
- lifecycle args: create_before_destroy, prevent_destroy, ignore_changes, replace_triggered_by, precondition, postcondition. Lifecycle values must be literals.
- check: assert is required; a nested scoped `data` block is allowed; failures are warnings.
- module: source (required), version (registry only), count, for_each, depends_on, providers. No lifecycle on module.
- s3 backend: bucket, key, region required; use_lockfile optional (default false); dynamodb_table deprecated.
- HCL examples are syntactically valid. The one-line `required_providers` object and the one-line `data` block inside `check` are fine.

## Could NOT verify (pages do not state)
- Versions introduced: removed block 1.7, import block 1.5, check block 1.5, use_lockfile (1.10). The v1.12 pages omit introduction versions. I believe these are correct from memory.
- Whether cloud and backend cannot be combined. The page does not say this explicitly, but it is well known and consistent with the page's migration text.
- terraform block args (required_version, experiments, "only constants allowed"). I did not fetch the block/terraform page.
- provider block, locals block and the dynamic block callout. I did not fetch these pages.
