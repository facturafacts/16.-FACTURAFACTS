# 📋 Project Workflow & Version Management

This file documents development workflows for FACTURAFACTS. For system specs, see ARCHITECTURE_AND_STATUS .md.

## Visual Folder Structure

```
FACTURAFACTS/
├── .cursor/
│   └── rules/
│       ├── AGENTCONSTITUTION.MDC
│       └── PROJECT_WORKFLOW_RULE.md
├── .clasp.json       # Clasp configuration
├── data_mirror/      # Local JSON Database (Synced)
│   ├── CLIENTS.json
│   ├── SUBSCRIPTIONS.json
│   └── ...
├── documentation/
│   ├── ARCHITECTURE_AND_STATUS .md
│   ├── PROJECT_WORKFLOW.md
│   └── CLASP_GUIDE.md
├── workbench/        # The Python Control Plane
│   ├── analysis.ipynb     # Main Control Center (Jupyter)
│   ├── manager.py         # Data Loading/Saving Logic
│   ├── scanner.py         # Code Dependency Scanner
│   ├── sync.py            # Pull from Google Sheets
│   ├── push.py            # Push to Google Sheets
│   └── ...
├── src/              # Main Google Apps Script Source
│   ├── appsscript.json
│   └── Código.js
├── package.json      # NPM Scripts (Shortcuts)
└── requirements.txt  # Python Dependencies
```

## 1. The "Live Sync" Workflow (Data)

We no longer use Excel file drops. We sync directly with the Google Sheet.

### A. Sync Down (Pull)
Gets the latest data from the Google Sheet into your local `data_mirror/`.
```bash
npm run sync
# OR
python workbench/sync.py
```

### B. Sync Up (Push)
**⚠️ WARNING:** This overwrites the remote Google Sheet with your local JSON data.
```bash
npm run push
# OR
python workbench/push.py
```

## 2. The "Simulation" Workflow (Development)

We use a Jupyter Notebook to simulate changes and check for code implications before committing.

### A. The Workbench
1.  Open `workbench/analysis.ipynb`.
2.  Run the initialization cell to load `db['SUBSCRIPTIONS']`, etc.
3.  **Visualizing:** Use Pandas to view data.
4.  **Simulating:** Create copies of dataframes (`df.copy()`) and apply transformations.
5.  **Checking:** Run `scan_for_dependencies('COLUMN_NAME')` to see if your changes break `src/Código.js`.

### B. Committing Changes
Once a simulation is verified:
1.  Save the DataFrame in the notebook: `save('SUBSCRIPTIONS', df)`.
2.  Run `npm run push` to update the live system.

## 3. Deployment Workflow (Code)

We use **Clasp** to sync Apps Script code (`src/`).

*   **Deploy:** `clasp push`
*   **Pull:** `clasp pull`

## 4. Legacy / Deprecated
*   `ingest/` directory (Node.js shredders/builders) is deprecated in favor of direct Python sync.
*   Excel file drops are no longer the source of truth.
