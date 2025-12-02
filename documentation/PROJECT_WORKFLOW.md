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
├── .clasp.json       # Clasp configuration (New)
├── data_mirror/  # Mirrored CSV data
│   ├── ACCT_RECONCILIATION.csv
│   └── ... (other CSVs)
├── documentation/
│   ├── ARCHITECTURE_AND_STATUS .md
│   ├── PROJECT_WORKFLOW.md  # This file
│   └── CLASP_GUIDE.md       # (New: Deployment guide)
├── ingest/  # Drop inputs here (e.g., BD_v3.xlsx for migration)
│   ├── 02. BD_V2.xlsx
│   ├── shredder.js  # Ingestion scripts
│   ├── remote_loader.js # Pull from Google Sheets
│   └── push_mirror.js   # Push to Google Sheets
├── local_sim/  # Simulation logic
│   ├── logic.js
│   ├── MockData.js
│   └── simulator.js
├── output/  # Generated CSV outputs (e.g., CLIENTS.csv)
│   └── CLIENTS.csv  # Example from migration test
├── node_modules/  # Dependencies
├── package.json
├── package-lock.json
└── src/  # Main Google Apps Script Source
    ├── appsscript.json # Manifest
    └── Código.js       # Main Logic (Synced with Google)
```

## 2. Deployment Workflow (Clasp)

We use **Clasp (Command Line Apps Script Projects)** to sync code between this repository and the Google Sheet.

*   **Source of Truth:** The `src/` folder.
*   **Deploy Command:** `clasp push`
*   **Pull Command:** `clasp pull` (Use carefully, overrides local).

### Quick Deploy Guide
1.  Make changes to `src/Código.js`.
2.  Save the file.
3.  Run in terminal:
    ```bash
    clasp push
    ```
4.  The Google Sheet is now updated.

For setup instructions, see `documentation/CLASP_GUIDE.md`.

## 3. Remote Sync & Push (Data)

We use **Node.js scripts** to sync data between the local JSON mirror and the live Google Sheet.

### A. Sync (Pull from Sheet)
This updates your local `data_mirror/` with the latest live data.
```bash
npm run sync
```

### B. Push (Overwrite Sheet)
**⚠️ WARNING:** This overwrites the live Google Sheet with your local JSON data. Use only for initialization or bulk fixes.
```bash
npm run push
```

## 4. Repository Function Catalog

This section documents the Node.js tools available in the repository for data ingestion, transformation, and simulation.

### 📥 Ingestion Tools (`ingest/`)

*   **`shredder.js`**
    *   **`shred()`**: The entry point. Scans the `ingest/` directory for a single `.xlsx` source file.
    *   It reads the file and extracts specific tabs (`CLIENTS`, `SUBSCRIPTIONS`, `BANK_REGISTER`, etc.) defined in the configuration.
    *   It converts these tabs into individual JSON files in `data_mirror/`.
    *   *Use case:* Run this whenever you drop a new Excel file to update the system's "memory".

*   **`builder.js`**
    *   **`build(filename)`**: The reverse of the shredder.
    *   It reads all JSON files from `data_mirror/`.
    *   It combines them into a single Excel file (`.xlsx`) saved in the `output/` directory.
    *   *Use case:* Run this after performing programmatic updates (via `transform/`) to generate the new Master File.

### 🔬 Simulation & Logic (`local_sim/`)

*   **`logic.js`**
    *   **`generateTasks(subscriptions, clients, targetDate)`**:
        *   The "Pure Logic" core. It accepts raw arrays of data (Subscriptions, Clients) and a Javascript Date object.
        *   It applies business rules (Status = Active, Frequency checks) to determine which tasks to create.
        *   Returns a list of Task objects.
    *   **`calculateProjectedExpenses(fixedExpenses, targetDate)`**:
        *   Calculates the monthly burn rate.
        *   Filters expenses based on frequency (Monthly vs Annual) and the target month.

*   **`simulator.js`**
    *   **Script**: Loads data from `data_mirror/` (as CSV/JSON), sets a simulation date (e.g., next month), and runs the `logic.js` functions.
    *   Prints a summary table to the console.
    *   *Use case:* Testing business logic changes without touching the real Google Sheet or Apps Script.

## Version Iteration Process

Goal: Evolve the database/schema (e.g., from v3 to v4) by enforcing the "Target Schema" defined in `ARCHITECTURE_AND_STATUS.md`.

### The "Auto-Align" Protocol

Instead of manually mapping columns, we use a **Schema Enforcer** script that reads the documentation's intent and applies it to the Excel file.

1.  **Update Specs (The Contract):**
    - Update `ARCHITECTURE_AND_STATUS.md` with the new column definitions.
    - *Note: This is the only manual step for defining logic.*

2.  **Ingest & Align (The Mechanism):**
    - Drop the new Excel file (e.g., `BD_v4.xlsx`) into `/ingest`.
    - **CRITICAL:** Ensure it is the *only* `.xlsx` file in that folder.
    - Run `node ingest/migrator.js`.
        - **Action:** Scans the Excel file.
        - **Action:** Compares headers against the "Target Schema" in the script.
        - **Action:** Adds missing columns automatically and saves a `_migrated` copy.
    - Verify the `_migrated` file and rename/replace as the source of truth.

3.  **Shred (The Sync):**
    - Run `node ingest/shredder.js`.
    - **Action:** Finds the single `.xlsx` file automatically (no hardcoded names).
    - **Action:** Updates `/data_mirror` CSVs.

### Tools

- **ingest/migrator.js**: The Schema Enforcer. Contains the `TARGET_SCHEMA` map (must be kept in sync with docs).
- **ingest/shredder.js**: The Dynamic Loader. Automatically finds the source file and extracts data.

### Example

- Drop `BD_v3.xlsx` in `/ingest`.
- Run `node ingest/migrator.js`.
- Check output `BD_v3_migrated.xlsx`.
- Rename to `BD_v3_master.xlsx` (delete old).
- Run `node ingest/shredder.js` to populate `/data_mirror`.

This ensures robustness and simplicity—no scattered scripts.


## Version Iteration Process

Goal: Evolve the database/schema (e.g., from v3 to v4) by enforcing the "Target Schema" defined in `ARCHITECTURE_AND_STATUS.md`.

### The "AI Admin" Protocol

We use a JSON-based Mirror to act as the AI's "Working Memory", allowing for complex transformations without touching the original Excel until the very end.

1.  **Update Specs (The Contract):**
    - Update `ARCHITECTURE_AND_STATUS.md` with the new column definitions.
    - *Note: This is the only manual step for defining logic.*

2.  **Ingest (The Brain Load):**
    - Ensure the current Master File is in `/ingest` (e.g., `BD_v3.xlsx`).
    - Run `node ingest/shredder.js`.
    - **Action:** Converts Excel tabs into JSON files in `/data_mirror`. This is the System State.

3.  **Transform (The "One-Off" Fix):**
    - AI writes a temporary script (e.g., `transform/v4_update.js`) to manipulate the JSON directly.
    - **Actions:** Add columns, clean data, merge fields, apply defaults (e.g., Exchange Rates).
    - AI runs the script to update `/data_mirror`.

4.  **Build (The Candidate):**
    - Run `node ingest/builder.js [Filename]`.
    - **Action:** Packs the updated JSONs back into a single Excel file in `/output` (e.g., `BD_v4.xlsx`).

5.  **Promote (The Cycle Completion):**
    - **CRITICAL STEP:** Verify the new file in `/output`.
    - **Action:** Move `output/BD_v4.xlsx` to `ingest/BD_v4.xlsx`.
    - **Action:** Delete the old version from `/ingest`.
    - The cycle is complete. `BD_v4.xlsx` is now the Source of Truth.

### Tools

- **ingest/shredder.js**: The Loader. Excel -> JSON.
- **ingest/builder.js**: The Builder. JSON -> Excel.
- **transform/*.js**: Bespoke, disposable scripts generated by AI for specific version upgrades.
