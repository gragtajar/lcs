# Branch protection on `main`

## What is configured (since 2026-12-12)

GitHub settings can't be set in code. These are the live settings of
`gragtajar/lcs`; the commands below show and re-apply them.

- **Require a pull request before merging**, with no required approvals (one
  owner, who merges their own PRs).
- **Require status checks to pass before merging**, all seven jobs of the CI
  workflow, from GitHub Actions:
  - `Lint, typecheck, build`
  - `Content lint`
  - `Feedback endpoint (PHP)`
  - `E2E (desktop + mobile, light + dark)`
  - `Lighthouse (desktop)`
  - `Lighthouse (mobile)`
  - `Size limit`
- **Branches need not be up to date** (`strict: false`): auto-merge does not
  update a branch by itself, and a PR whose base moved still deploys only
  after the whole CI runs again on `main` (Deploy production).
- **Allow auto-merge** (repo setting). Open a PR, then
  `gh pr merge N --auto --merge --delete-branch`: GitHub merges it with a merge
  commit once every required check is green, and deletes the branch.
- Force pushes and deletion of `main` are blocked. Administrators are not
  held to the rule (`enforce_admins: false`); don't use the override.

Every CI job runs on every pull request (no path filters), so a required check
can never wait for a job that doesn't run. A new CI job must be added here too,
or it won't block a merge.

## Why each setting matters

| Setting                      | Why                                                                       |
| ---------------------------- | ------------------------------------------------------------------------- |
| Require PR                   | Every change goes through CI before it reaches `main`, and so production  |
| Required checks (all seven)  | A red check can't merge; without them, auto-merge would merge immediately |
| Auto-merge                   | The PR merges itself the moment it is green, with no one watching the run |
| Not strict                   | No forced rebases; `main` is tested again in full before every deploy     |
| No force pushes or deletions | History on `main` can't be rewritten or lost                              |

## Verifying the settings

```bash
gh api repos/gragtajar/lcs --jq '{allow_auto_merge}'
gh api repos/gragtajar/lcs/branches/main/protection \
  --jq '{checks: [.required_status_checks.checks[].context], strict: .required_status_checks.strict}'
```

To re-apply the required checks (as gragtajar):

```bash
gh api -X PATCH repos/gragtajar/lcs -F allow_auto_merge=true
gh api -X PATCH repos/gragtajar/lcs/branches/main/protection/required_status_checks --input - <<'JSON'
{"strict": false, "checks": [
  {"context": "Lint, typecheck, build", "app_id": 15368},
  {"context": "Content lint", "app_id": 15368},
  {"context": "Feedback endpoint (PHP)", "app_id": 15368},
  {"context": "E2E (desktop + mobile, light + dark)", "app_id": 15368},
  {"context": "Lighthouse (desktop)", "app_id": 15368},
  {"context": "Lighthouse (mobile)", "app_id": 15368},
  {"context": "Size limit", "app_id": 15368}
]}
JSON
```

(`15368` is GitHub Actions' app id, so only Actions can satisfy the checks.)

## When CI is red and you must merge

You shouldn't. If you genuinely must (e.g. CI is broken not the code):

1. Use the admin override checkbox on the PR page (logged in the audit log).
2. Open a `chore` issue immediately to restore the green gate.
3. Don't make it a habit — every override is a small erosion of trust in the gate.
