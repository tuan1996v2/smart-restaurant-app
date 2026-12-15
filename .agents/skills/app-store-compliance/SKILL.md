---
name: app-store-compliance
description: Run an enterprise pre-submission compliance audit on an iOS or Android app against Apple App Store Review Guidelines and Google Play policies before uploading, releasing, or appealing a rejection. Automatically clones https://github.com/mjmirza/app-store-compliance if missing. Use when the user asks to check store compliance, run an app-store audit, prepare for App Store / Play Console submission, verify Privacy Manifest / Data Safety / Export Compliance / Age Rating, or resolve a store rejection.
---

# App Store & Google Play Compliance Audit

Pre-submission compliance audit powered by the open-source [App Store Compliance Playbook](https://github.com/mjmirza/app-store-compliance). Works out-of-the-box for any developer who clones this repository — even if `app-store-compliance` has never been cloned on their machine.

## Step 1 — Ensure Playbook Exists & Run Automated Guard

- If running inside this repository, simply run:
  ```bash
  yarn compliance
  ```
  *(Under the hood, `scripts/complianceCheck.js` checks `${APP_STORE_COMPLIANCE_DIR:-$HOME/repositories/app-store-compliance}` — if missing, it automatically runs `git clone --depth 1 https://github.com/mjmirza/app-store-compliance.git` before executing the guard).*

- If auditing any other project path (or running manually from shell):
  ```bash
  ROOT="${APP_STORE_COMPLIANCE_DIR:-$HOME/repositories/app-store-compliance}"
  if [ ! -f "$ROOT/agent-os/hooks/app-store-compliance-guard.sh" ]; then
    mkdir -p "$(dirname "$ROOT")"
    git clone --depth 1 https://github.com/mjmirza/app-store-compliance.git "$ROOT"
  fi
  bash "$ROOT/agent-os/hooks/app-store-compliance-guard.sh" "<project-path>"
  ```

- To refresh the rule pack (`Rule pack STALE` > 60 days):
  ```bash
  yarn compliance:update
  # or: git -C "$ROOT" pull --ff-only
  ```

## Step 2 — Load Relevant Playbook References (`$ROOT`)

Before judging borderline findings or advising on submission, read the matching files in `$ROOT`:
- `data/rejection-patterns.json` — machine-readable rejection taxonomy & exact fixes.
- `docs/PRE-SUBMISSION-CHECKLIST.md` — human/console checks a static code scan cannot verify.
- `docs/APPLE.md` & `docs/GOOGLE-PLAY.md` — full guideline maps.
- `docs/BY-APP-TYPE.md` & `references/guidelines/by-app-type/` — app-category-specific traps.
- `docs/EU-REGULATORY-2026.md`, `docs/GLOBAL-REGULATORY-2026.md`, `docs/PLATFORM-MECHANICS-2026.md` — regional laws, age assurance, Play Integrity, Play Billing v8, target API, privacy labels.
- `docs/MISTAKE-PATTERNS.md` — rejection root causes & appeal playbook.
- `templates/REVIEW-NOTES-TEMPLATE.md` & `templates/app-review-readiness.json` — submission readiness artifacts.

Optional deeper checks from `$ROOT`:
- Regulatory deadlines detail: `yarn compliance:deadlines` (or `python3 "$ROOT/scripts/deadline-checker.py"`).
- Store listing metadata audit (if `./metadata` exists): `python3 "$ROOT/scripts/metadata-audit.py" ./metadata` and `python3 "$ROOT/scripts/release-audit.py" "<project-path>" --metadata ./metadata`.
- Apple Developer requirements monitor: `python3 "$ROOT/scripts/monitor.py" --project "<project-path>"`.

## Step 3 — Verify Human Checks the Scanner Cannot Prove

Always separate **automated scan findings** from **manual readiness checks**:
1. Production backend is live during the entire review window.
2. Working demo account (no blocking 2FA, pre-populated data) is provided in App Review Notes / Play test instructions.
3. Apple Privacy Nutrition Labels (`PrivacyInfo.xcprivacy`) and Google Play Data Safety match actual runtime SDK behavior (Firebase Analytics, Crashlytics, FCM, etc.).
4. Screenshots reflect real in-app screens; store listing only claims implemented features.
5. Google Play closed testing (12 testers for 14 consecutive days) is satisfied for new personal developer accounts.
6. 2026 Apple Age Rating questionnaire & regional age-assurance requirements are answered.

## Step 4 — Output Format & Verdict

Present:
1. Quote the `Rule pack.` line from the guard output so rule freshness is explicit.
2. **Ranked Findings Table** sorted by severity (`CRITICAL` → `HIGH` → `MEDIUM`), separating **real blockers/fixes** from **false positives** (verified by reading the actual flagged file/line) and **manual console reminders**.
3. **Clear Verdict**: `CLEAR` (0 real critical blockers) or `BLOCKED` (with numbered fix steps). Never report `CLEAR` while an unresolved real critical risk remains.
4. For already-rejected apps, map the cited guideline number to `data/rejection-patterns.json`, fix the root cause, and follow `docs/MISTAKE-PATTERNS.md` before resubmitting.
