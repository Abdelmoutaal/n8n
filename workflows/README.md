# n8n workflows as code

Each `*.json` file here is one n8n workflow. On every push to `main` that touches this folder, the GitHub Action
`Deploy n8n workflows` pushes them to https://flow.digitalstratify.co through the n8n API:

- a workflow with the same name already in n8n is updated, otherwise it is created;
- it is then activated (set `"active": false` in the file to skip activation);
- workflows that are not in this folder are never touched.

Edit flows here, not in the n8n UI: the next deploy overwrites UI changes to these flows.
Secrets never go in these files. Nodes reference n8n credentials by id:

| Credential | id |
|---|---|
| Notion account | `aYDtv3vwi8UqBg9k` |
| Header Auth account (Twenty API key) | `mBoNWqZv2VAIv3q3` |
| Slack account | `NncS64Erb17RjDPq` |

Setup once: add the repo secret `N8N_API_KEY` (n8n > Settings > n8n API).

## Flows

| File | What it does |
|---|---|
| `ops-sync-twenty-notion-tasks.json` | Every 5 min. Twenty tasks assigned to Anes (or unassigned) get a mirror page in the Notion Backlog (`Lien source` = Twenty task URL). A task closed on one side is closed on the other. |
| `ops-execute-validations.json` | Every 2 min. Backlog rows in `À valider` with a `Décision`: ❌ or 🔕 → Archived; ✅ + Action `Fermer` → Done; ✅ + Action `Archiver` → Archived; ✅ + Action `Claude` is left for the morning routine. |
