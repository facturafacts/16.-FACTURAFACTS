# 📋 Project Workflow & Version Management

This file documents development workflows for FACTURAFACTS, including version iteration. For system specs, see ARCHITECTURE_AND_STATUS .md.

## Visual Folder Structure

Use this tree for quick reference. Drop inputs (e.g., Excel files) in /ingest; processed results go to /output as CSV files.

```
FACTURAFACTS/
├── .cursor/
│   └── rules/
│       ├── AGENTCONSTITUTION.MDC
│       └── PROJECT_WORKFLOW_RULE.md  # (New: Lightweight rule)
├── data_mirror/  # Mirrored CSV data
│   ├── ACCT_RECONCILIATION.csv
│   └── ... (other CSVs)
├── documentation/
│   ├── ARCHITECTURE_AND_STATUS .md
│   └── PROJECT_WORKFLOW.md  # This file
├── ingest/  # Drop inputs here (e.g., BD_v3.xlsx for migration)
│   ├── 02. BD_V2.xlsx
│   └── shredder.js  # Ingestion scripts
├── local_sim/  # Simulation logic
│   ├── logic.js
│   ├── MockData.js
│   └── simulator.js
├── output/  # Generated CSV outputs (e.g., CLIENTS.csv)
│   └── CLIENTS.csv  # Example from migration test
├── node_modules/  # Dependencies
├── package.json
├── package-lock.json
└── src/  # Main source (if needed)
```

## Version Iteration Process

Goal: Evolve the database/schema (e.g., from v3 to v4) without touching existing data. Use repo workflow (Git) for tracking, with a central migration script.

### Steps

1. **Propose Changes:**

   - Update ARCHITECTURE_AND_STATUS .md with comments (e.g., "For v4: Add COLUMN_X to FIXED_EXPENSES_SETUP").
   - Commit to a feature branch: `git checkout -b feature/v4-updates` then `git commit -m "Propose v4 schema"`.
2. **Implement & Validate (No Data Changes):**

   - Run migration script (e.g., `npm run migrate --from=BD_v3.xlsx --to=sim_v4.xlsx`).
     - Script adds columns, copies data unchanged, applies defaults (e.g., formulas for NEXT_DUE).
     - Validate in "sim" file (test for errors, no overwrites).
   - Test: Load sim into Google Sheets, run engine functions.
3. **Output New Version:**

   - Script generates one `.csv` file per migrated sheet in the `/output` directory.
   - Merge branch, tag release: `git tag v4.0`.
   - Deploy: Upload the generated `.csv` files to Google Drive to create new Google Sheets.

### Tools

- **Migration Script:** Centralized in /ingest/migrator.js (uses xlsx lib). Example: Adds columns based on doc specs.
- **Git Commands:** Branch for features, tag for versions.
- **Safety:** Always use copies; script is read-only on inputs.

### Example

- Drop BD_v3.xlsx in /ingest.
- Run `npm run migrate` (central script).
- Get `CLIENTS.csv` and `SUBSCRIPTIONS.csv` in /output.

This ensures robustness and simplicity—no scattered scripts.
