# Public readiness

Audit of the repository before it is made public, run on 2026-12-09 against branch `hassanprodeveloper/Development` (609 commits across all refs, 524 tracked files). Secret values are masked or not shown. This file does not change any GitHub setting; the owner runs the commands in section 5.

Verdict: **NO-GO until the three blockers in section 6 are cleared.** Everything else is a recommendation.

## 1. Secrets and personal data

Tools: `gitleaks` and `trufflehog` are not installed. Used `git grep` with regexes over the working tree and over every commit of every ref (`git rev-list --all`): OpenAI/Anthropic `sk-`, `ghp_`/`gho_`/`github_pat_`, `AKIA`, `AIza`, `xox*`, `hf_`, JWTs, PEM private keys, emails, phone-like numbers, `/Users/<name>` and `/home/<name>` paths, sensitive file names in history (`.env`, `.pem`, `.key`, credentials, `.sqlite`, `.DS_Store`).

| Finding                                                                          | Where                                                                                                                                                                             | Verdict                                                                                                                                                                                                                                       |
| -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Regex hit `AIza...` / `sk-...` inside Tailwind CSS custom properties             | `src/main/brand-session/fixtures/sites/tailwind.css` (all commits that contain it)                                                                                                | False positive, minified CSS fixture                                                                                                                                                                                                          |
| `sk-ant-api03-AB...` and `ghp_AB...`                                             | `src/main/diagnostics/collect.test.ts` (all commits since added)                                                                                                                  | Fake strings that test the redaction code                                                                                                                                                                                                     |
| No real keys, tokens, private keys, `.env` files or credentials                  | tree and history                                                                                                                                                                  | None found                                                                                                                                                                                                                                    |
| Developer home path and local prototype names (`/Users/<owner>/Projects/kine-*`) | `docs/HANDOFF.md` in commits before `321ea10`; `specs/features/038-voice-samples-cloning.md` in commits before the commit that introduces this file; `docs/FINAL-VERIFICATION.md` | Removed from the current tree. **Still readable in history** (no rewrite done). Low risk: a username and folder names, no secret                                                                                                              |
| Other `/Users/...` and `/home/...` strings (`jane.doe`, `me`, `u`)               | `*.test.ts`                                                                                                                                                                       | Test fixtures                                                                                                                                                                                                                                 |
| Emails in tracked files                                                          | `NOTICE` (third-party package authors' copyright lines), test fixtures (`me@x.io`, `bob@example.com`)                                                                             | Normal licence text and fixtures                                                                                                                                                                                                              |
| Git author metadata                                                              | 525 commits authored with the owner's personal email address, 84 with the Orca noreply address                                                                                    | **Public once the repo is public** and cannot be removed without a history rewrite. Decide: accept, or rewrite history (not done here). Future commits can use the GitHub noreply address (GitHub, Settings, Emails, "Keep my email private") |
| GitHub login `hassanprodeveloper`                                                | `package.json`, About panel, docs                                                                                                                                                 | Intended (public handle)                                                                                                                                                                                                                      |
| Runtime tokens (`Bearer ${token}`)                                               | `src/main/agent/*`                                                                                                                                                                | Per-turn generated tokens, not stored secrets                                                                                                                                                                                                 |

Not covered: other branches that are only local (`worktree-agent-*`, `brand/...`, `integration/...`) are not pushed and stay private. Remote branches `starter` and `starter-template` ARE in the repository and become public too; they were included in the history scan. Pull request #1, its comments and its CI logs become public as well; review them.

## 2. Large and risky files

- Largest tracked blobs: all 70 files `assets/voices/*.wav` (about 17 MB in total, 0.2 to 0.5 MB each). No tracked file or blob in history is larger than 1 MB except those. Nothing over 5 MB.
- No tracked `.DS_Store`, `node_modules/`, `out/`, `release/`, `.env*` (all in `.gitignore`; a local untracked `.DS_Store` exists in the working directory and is ignored).
- Binary assets: 48 PNG (brand kit and wireframes), 70 WAV, fonts only as a licence file. No installers or model weights.
- **The 70 voice samples** (`assets/voices/*.wav`, described in `assets/voices/details.md`): their names match Google Gemini TTS voice names (for example Achernar, Aoede, Charon, Zephyr), and spec 038 already records that publishing them is unconfirmed. Provenance and the terms under which they may be redistributed are **unknown**. They are tracked in git history, so making the repo public publishes them permanently unless history is rewritten. See blocker B2.

## 3. Licensing and community files

| Item                               | State before this PR                                                     | State after                                                                                                 |
| ---------------------------------- | ------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| `LICENSE`                          | Apache-2.0, present                                                      | unchanged                                                                                                   |
| `package.json`                     | `license: Apache-2.0`, `private: true`, `repository`, `homepage` set     | unchanged (`private: true` only blocks npm publish; keep it)                                                |
| `NOTICE`                           | App line, MIT credit for youtube-agent-skill, generated third-party list | unchanged; no entry for the voice samples, see B2                                                           |
| `README.md`                        | Good outsider README (what, needs, run, privacy, limits)                 | links to conduct and security                                                                               |
| `CONTRIBUTING.md`                  | Present, follows the SDD workflow                                        | updated                                                                                                     |
| `SECURITY.md`                      | missing                                                                  | added (private advisories, no email)                                                                        |
| `CODE_OF_CONDUCT.md`               | missing                                                                  | added                                                                                                       |
| `.github/PULL_REQUEST_TEMPLATE.md` | missing                                                                  | added                                                                                                       |
| `.github/ISSUE_TEMPLATE/`          | `bug.yml`                                                                | adds `feature.yml` and `config.yml` (blank issues off, security link)                                       |
| `.github/CODEOWNERS`               | missing                                                                  | added (`* @hassanprodeveloper`)                                                                             |
| `.github/dependabot.yml`           | missing                                                                  | added, GitHub Actions only (npm left out on purpose: lockfile, NOTICE and THIRD-PARTY must change together) |

Dependency licences (`pnpm licenses list --prod`): permissive, plus LGPL-3.0-or-later for `@img/sharp-libvips-*` (separate dynamic library, documented in ADR 0019 and `docs/RELEASE-CHECKLIST.md`). No GPL/AGPL is linked; GPL pieces (`phonemizer`, espeak NG) live only in the downloaded speech runtime (ADR 0017). This matches ADR 0005. A lawyer has not reviewed it (RELEASE-CHECKLIST items). Other open licence points, not blockers for a source-only public repo but to know about:

- `.claude/skills/` and `skills-lock.json` are copied from `mattpocock/skills`; no licence file for them is in the repo (upstream licence not verified here). Either add its licence or remove the folder from the public tree.
- `docs/brand/` licence is undecided (README says so); `docs/brand/kit/FONT-LICENSE-OFL.txt` covers the fonts.
- The app name "Motionwright" has had no trademark search.
- Compositions load GSAP from a CDN (licence terms unreviewed).

## 4. GitHub settings (read-only checks, 2026-12-09)

Repository `hassanprodeveloper/Motionwright`, user-owned (not an organisation).

| Setting                                                             | Current                                                                                                                   | Concern                                                                                                                                                                                                 |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Visibility                                                          | private                                                                                                                   | by design until go                                                                                                                                                                                      |
| Default branch                                                      | `main` (at `0e3f4e7`, the starter commit; the whole product is in open PR #1)                                             | After merge the default branch holds the product                                                                                                                                                        |
| Branch protection on `main` and on `hassanprodeveloper/Development` | none (404)                                                                                                                | Direct pushes, force pushes and deletion are allowed                                                                                                                                                    |
| Rulesets                                                            | none                                                                                                                      | Private user repos on the Free plan cannot use rulesets or branch protection at all; they work on public repos for free. So protection can only be enabled right after going public (or on a paid plan) |
| Push access                                                         | only `hassanprodeveloper` (admin)                                                                                         | OK                                                                                                                                                                                                      |
| Actions                                                             | enabled, all actions allowed, SHA pinning not required; default `GITHUB_TOKEN` is read-only; workflows cannot approve PRs | OK. Workflows `check` and `package` are `workflow_dispatch` only, no secrets, read-only token. Nothing runs on PRs, so fork PRs cannot run anything today                                               |
| Fork PR approval policy                                             | not available while private (API answers "not allowed for private repositories")                                          | Set it when public (section 5)                                                                                                                                                                          |
| Actions secrets                                                     | 0                                                                                                                         | nothing to leak                                                                                                                                                                                         |
| Secret scanning, push protection, Dependabot alerts                 | `security_and_analysis` not returned, vulnerability alerts off (404)                                                      | Free for public repos; enable at go-live                                                                                                                                                                |
| Private vulnerability reporting                                     | not enabled (404)                                                                                                         | `SECURITY.md` relies on it; enable at go-live                                                                                                                                                           |
| Issues / Projects / Wiki / Discussions                              | on / on / on / off                                                                                                        | Consider turning Wiki and Projects off (docs live in `docs/`)                                                                                                                                           |
| Forking                                                             | allowed                                                                                                                   | forced on for public repos                                                                                                                                                                              |
| Merge methods                                                       | merge, squash, rebase all on; branch auto-delete off                                                                      | Consider squash only plus auto-delete                                                                                                                                                                   |
| Description, topics, licence detection                              | none / none / not detected yet                                                                                            | Add description and topics; GitHub detects `LICENSE`                                                                                                                                                    |
| Open pull requests                                                  | #1 `feat: Motionwright v1 (slices 1-18)` (this branch into `main`)                                                        | Merge before going public                                                                                                                                                                               |

## 5. Commands the owner runs

Run them in this order, from any directory with `gh` logged in as the owner. Section 5.1 can run today; 5.2 onward only after the repo is public (or on a paid plan, where rulesets work for private repos).

```bash
R=hassanprodeveloper/Motionwright
```

### 5.1 Before going public (works while private)

```bash
# repository hygiene: squash merges, delete merged branches, no wiki or projects
gh api -X PATCH repos/$R \
  -f description='Free, open-source motion graphics for creators. Renders and files stay on your computer.' \
  -F has_wiki=false -F has_projects=false \
  -F allow_squash_merge=true -F allow_merge_commit=false -F allow_rebase_merge=false \
  -F delete_branch_on_merge=true
gh api -X PUT repos/$R/topics -f 'names[]=electron' -f 'names[]=motion-graphics' -f 'names[]=video' -f 'names[]=claude-code' -f 'names[]=local-first'
```

### 5.2 Right after making it public

```bash
# visibility (only after the go/no-go checklist below is fully ticked)
gh repo edit $R --visibility public --accept-visibility-change-consequences

# security features
gh api -X PATCH repos/$R --input - <<'JSON'
{"security_and_analysis":{"secret_scanning":{"status":"enabled"},"secret_scanning_push_protection":{"status":"enabled"}}}
JSON
gh api -X PUT repos/$R/private-vulnerability-reporting
gh api -X PUT repos/$R/vulnerability-alerts
gh api -X PUT repos/$R/automated-security-fixes

# outside contributors' first workflow runs need approval; token stays read-only
gh api -X PUT repos/$R/actions/permissions/fork-pr-contributor-approval -f approval_policy=all_external_contributors
gh api -X PUT repos/$R/actions/permissions/workflow -f default_workflow_permissions=read -F can_approve_pull_request_reviews=false
```

### 5.3 Protect `main` (owner-only: PR required, no force push, no deletion)

Only the owner has write access, so outside people must fork and open PRs. Approvals are set to 0 because the owner cannot approve their own PR; raise it to 1 when a second maintainer exists. There is no bypass actor, so the rule also applies to the owner (enforced for admins).

```bash
gh api -X POST repos/$R/rulesets --input - <<'JSON'
{
  "name": "protect-main",
  "target": "branch",
  "enforcement": "active",
  "conditions": { "ref_name": { "include": ["refs/heads/main"], "exclude": [] } },
  "bypass_actors": [],
  "rules": [
    { "type": "deletion" },
    { "type": "non_fast_forward" },
    { "type": "pull_request", "parameters": {
        "required_approving_review_count": 0,
        "dismiss_stale_reviews_on_push": true,
        "require_code_owner_review": false,
        "require_last_push_approval": false,
        "required_review_thread_resolution": true } }
  ]
}
JSON
```

Stricter variant (a second maintainer exists): set `required_approving_review_count` to 1 and `require_code_owner_review` to true, and add `"bypass_actors": [{"actor_id": 5, "actor_type": "RepositoryRole", "bypass_mode": "pull_request"}]` only if the owner must be able to merge their own PRs.

### 5.4 Protect the development branch (no force push, no deletion; direct pushes allowed for the owner)

Direct pushes to the development branch stay possible because only the owner can push to the repo at all. If the branch should also require PRs, add the same `pull_request` rule as above.

```bash
gh api -X POST repos/$R/rulesets --input - <<'JSON'
{
  "name": "protect-development",
  "target": "branch",
  "enforcement": "active",
  "conditions": { "ref_name": { "include": ["refs/heads/hassanprodeveloper/Development"], "exclude": [] } },
  "bypass_actors": [],
  "rules": [ { "type": "deletion" }, { "type": "non_fast_forward" } ]
}
JSON
```

### 5.5 Required status check (only after a PR-triggered workflow exists)

The `check` workflow is `workflow_dispatch` only, so no status check named `check` is ever reported on a PR and requiring it would block every merge. To use it: add `pull_request:` to the `on:` block of `.github/workflows/check.yml` (keep `permissions: contents: read`, no secrets; fork PRs get a read-only token), merge that, let it run once, then add this rule to the `rules` array of `protect-main`:

```json
{
  "type": "required_status_checks",
  "parameters": {
    "strict_required_status_checks_policy": false,
    "required_status_checks": [{ "context": "check" }]
  }
}
```

Update an existing ruleset with `gh api -X PUT repos/$R/rulesets/<id> --input file.json` (list ids with `gh api repos/$R/rulesets --jq '.[] | {id,name}'`).

## 6. Go / no-go checklist

Blockers (do not go public until each is done or accepted in writing):

- [ ] **B1. Git history and author metadata.** No secrets were found. Decide whether the personal email in commit metadata and the old developer path in history are acceptable. If not, rewrite history (for example `git filter-repo --mailmap`) BEFORE going public; after going public it cannot be undone.
- [ ] **B2. The 70 voice samples.** Confirm you have the right to publish and redistribute `assets/voices/*.wav` under Apache-2.0 or state their licence in `NOTICE` (names match Google Gemini TTS voices; provenance unconfirmed). If not confirmed, remove them from the tree AND from history before going public (they are 17 MB of blobs in several commits), and ship the voice pack as spec 038 plans (a GitHub Release zip), only once the licence is clear.
- [ ] **B3. Merge PR #1** (and the readiness PR) into `main`, so the default branch holds the product, then re-run the scan in section 1 on the merged `main`.

Should do:

- [ ] Add or remove the `.claude/skills/` copy of `mattpocock/skills` (licence file missing).
- [ ] Decide the `docs/brand/` licence and the copyright holder line ("Motionwright contributors").
- [ ] Skim PR #1 description and comments, and the `starter` / `starter-template` branches, for anything private.
- [ ] Enable private vulnerability reporting (5.2) so `SECURITY.md` works.
- [ ] Run 5.1, then right after publishing run 5.2, 5.3 and 5.4.
- [ ] Optionally add `pull_request` to `check.yml`, then 5.5.

Could not verify here: the actual provenance and licence of the voice samples; upstream licence of the copied skills; real-machine Windows and Apple Silicon behaviour; whether Dependabot and secret-scanning options exist on the owner's plan (they are free on public repos); `gitleaks`/`trufflehog` results (tools not installed, regex scan used instead).
