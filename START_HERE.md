# START HERE

**Just want to run it?** See [docs/RUN_LOCALLY.md](docs/RUN_LOCALLY.md) (no Google Cloud needed). To deploy on Google Cloud, see [docs/GCP_DEPLOY_GUIDE.md](docs/GCP_DEPLOY_GUIDE.md).

The steps below are how this project was built with Claude Code.

1. Add screenshots to /reference (see reference/README.md).
2. Fill in docs/REQUIREMENTS.md.
3. Copy web/.env.example to web/.env.local. Keep PROVIDER=mock while building; PROVIDER=dialogflow is for the Google Cloud agent (see the deploy guide). Never paste keys into chat.
4. Open this folder in Claude desktop / Claude Code.
5. Type: "Read CLAUDE.md and begin."
6. Approve DESIGN_NOTES.md and PLAN.md before any code is written.
7. Go one phase at a time; check the running app yourself after each phase.
8. Commit to git after each working phase.

Long session? Start a new one with: "Read CLAUDE.md and PLAN.md, continue from the first unchecked item."
