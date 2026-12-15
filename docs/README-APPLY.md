# Apply Stayse documentation updates

This bundle contains the five manually maintained documents only:
- CHANGELOG.md
- DEVELOPMENT_GUIDE.md
- GIT_HISTORY.md
- PROJECT_CONTEXT.md
- TECHNICAL_DECISIONS.md

Copy these five files into `~/stayse/docs/`, replacing the corresponding documents after reviewing the diffs.

Do NOT replace or manually edit `PROJECT_SNAPSHOT.md`. Keep the existing `scripts/update-project-reference.sh` script unchanged. After copying the five files, run:

```bash
cd ~/stayse
./scripts/update-project-reference.sh
git status --short
git diff -- docs/
```

The script regenerates `docs/PROJECT_SNAPSHOT.md` using the actual current repository state. Do not stage or commit automatically. Preserve the untracked `property-schema-backend.txt` and `property-workflow-files.txt`.

This update does not implement booking/payment and does not claim builds/tests passed.
