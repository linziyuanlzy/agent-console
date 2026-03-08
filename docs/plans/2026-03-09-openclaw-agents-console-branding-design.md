# OpenClaw Agents Console Branding & Showcase Design

Date: 2026-03-09

## Goal

Upgrade the public presentation of the project by:
1. Renaming the project to `openclaw-agents-console`
2. Keeping local startup and macOS launchd autostart working after the rename
3. Making the README bilingual (Chinese + English)
4. Adding screenshots and lightweight GIF demos for GitHub presentation

## Constraints

- Local production startup must keep working after the rename
- Existing launchd autostart must not break
- Public repo must remain free of runtime secrets and local-only artifacts
- README should work as a GitHub landing page, not just an internal deployment note

## Options Considered

### Option A — Presentation-only rename
Rename GitHub repo + README title, keep local folder unchanged.
- Pros: lowest risk
- Cons: naming inconsistency between local path and public repo

### Option B — Full rename with local path migration (recommended)
Rename GitHub repo, local directory, README, metadata, and path references.
- Pros: fully consistent branding
- Cons: requires careful launchd/script/path migration

### Option C — Full rename + complete open-source packaging
Option B plus LICENSE, repo topics, polished About, and richer demos.
- Pros: best public presentation
- Cons: largest scope

Recommended path: **Option B with a light subset of Option C**.

## Approved Design

### 1. Naming
- Public repo name: `openclaw-agents-console`
- Local directory name: `agent-console` -> `openclaw-agents-console`
- Root package name updated to match branding
- UI title/metadata updated from “Agent Console” to “OpenClaw Agents Console”

### 2. Local compatibility
- Keep launchd labels stable if possible to reduce migration risk
- Update launchd plist script paths and working directory to the new folder path
- Update local scripts, README path examples, and git remote after repo rename
- Validate production startup after migration

### 3. README structure
README becomes bilingual in a single file with:
- top language navigation
- Chinese section
- English section
- shared screenshots/GIF assets
- clear value proposition, feature highlights, quick start, security notes, and Docker project explanation

### 4. Visual assets
Add:
- 4 screenshots:
  - overview/home
  - agents page
  - services/docker projects page
  - config or files page
- 2 GIF demos:
  - Docker project restart/start flow
  - Agent context/model operation flow

Asset layout:
- `docs/assets/screenshots/`
- `docs/assets/demo/`

### 5. Validation
Before final push:
- confirm launchd still starts both api/web successfully
- confirm web and api health endpoints respond
- confirm git remote points to renamed repo
- confirm README renders correctly on GitHub
- confirm no secrets in tracked files

## Success Criteria

- Project is publicly branded as `openclaw-agents-console`
- Local startup and autostart still function
- README is clear in both Chinese and English
- GitHub page includes screenshots and demos
- Public repo stays clean of sensitive runtime data
