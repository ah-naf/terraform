# Terraform Associate 004 study guide — plan

Output: `terraform-associate-004-notes.html` (single file, offline). Built by `build.py` from `content/*.json` + `template.html` (+ `style.css`, `app.js`).

## Files
- content/01-iac.json … 08-hcp.json — one per objective (written by one agent each)
- content/09-reference.json — cheatsheet, block ref, functions, vars precedence/env, state files, final-week sheet
- style.css, app.js, template.html, build.py, validate.mjs
- coverage.md — final report

## Sub-objectives (exact official wording) and doc pages
1 Infrastructure as Code (IaC) with Terraform
- 1a Explain what IaC is — intro/v1.12.x ; tutorials/aws-get-started/infrastructure-as-code
- 1b Describe the advantages of IaC patterns — intro#why-terraform
- 1c Explain how Terraform manages multi-cloud, hybrid cloud, and service-agnostic workflows — intro/v1.12.x/use-cases#multi-cloud-deployment
2 Terraform fundamentals
- 2a Install and version Terraform providers — language/v1.12.x/providers, providers/requirements, files/dependency-lock, block/provider
- 2b Describe how Terraform uses providers — block/provider, providers, providers/requirements, plugin/how-terraform-works
- 2c Write Terraform configuration using multiple providers — block/provider, providers/requirements
- 2d Explain how Terraform uses and manages state — state/purpose
3 Core Terraform workflow
- 3a Describe the Terraform workflow — intro/v1.12.x/core-workflow
- 3b Initialize a Terraform working directory — files/dependency-lock, cli/v1.12.x/commands/init
- 3c Validate a Terraform configuration — commands/validate
- 3d Generate and review an execution plan for Terraform — internals/v1.12.x/graph, commands/plan
- 3e Apply changes to infrastructure with Terraform — commands/apply
- 3f Destroy Terraform-managed infrastructure — commands/destroy
- 3g Apply formatting and style adjustments to a configuration — commands/fmt
4 Terraform configuration
- 4a Use and differentiate resource and data blocks — resources, data-sources
- 4b Refer to resource attributes and create cross-resource references — cli/v1.12.x/state/resource-addressing, expressions/references
- 4c Use variables and outputs — values, block/output, block/variable
- 4d Understand and use complex types — expressions/type-constraints#complex-types
- 4e Write dynamic configuration using expressions and functions — functions
- 4f Define resource dependencies in configuration [NEW] — internals/v1.12.x/graph
- 4g Validate configuration using custom conditions [NEW] — language/v1.12.x/validate
- 4h Understand best practices for managing sensitive data, including secrets management with Vault [NEW] — manage-sensitive-data, vault provider
5 Terraform modules
- 5a Explain how Terraform sources modules — registry/modules/use
- 5b Describe variable scope within modules — block/module, values
- 5c Use modules in configuration — modules/develop/composition, block/output, values
- 5d Manage module versions — block/module#version
6 Terraform state management
- 6a Describe the local backend — backend, backend/local
- 6b Describe state locking — state/backends, state/locking
- 6c Configure remote state using the backend block — state/backends, backend
- 6d Manage resource drift and Terraform state — state, state/refactor, refresh-only mode, block/removed, block/moved
7 Maintain infrastructure with Terraform
- 7a Import existing infrastructure into your Terraform workspace — commands/import, import/usage
- 7b Use the CLI to inspect state — commands/state
- 7c Describe when and how to use verbose logging — internals/v1.12.x/debugging
8 HCP Terraform
- 8a Use HCP Terraform to create infrastructure — cloud-docs/workspaces, overview, run/remote-operations
- 8b Describe HCP Terraform collaboration and governance features — explorer, registry, change-requests, policy-enforcement, projects, health, teams
- 8c Describe how to organize and use HCP Terraform workspaces and projects [NEW] — run-triggers, variable sets, projects
- 8d Configure and use HCP Terraform integration — cli/cloud, cloud block, migrate, remote-operations, login

Base URL: https://developer.hashicorp.com/terraform/ (full per-link list in task report; agents re-fetch).
NEW IN 004: 4f, 4g, 4h, 8c — extra depth.
Note: pasted brief called 4h "ephemeral values and write-only arguments"; official wording is the Vault/sensitive-data one. Ephemeral values + write-only args covered inside 4h.
