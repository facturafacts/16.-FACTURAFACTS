# 🏗️ FACTURAFACTS 2.0: MASTER DOCUMENTATION

**Last Updated:** December 05, 2025

**Status:** 🚧 IN PROGRESS

**Version:** 2.2.0 (Financial Engine)

---

## 📚 1. PROJECT OVERVIEW & USER GUIDE

### 🎯 The Goal

The goal is for this document to be the lite version or an accounting practice ERP.

- The user should be able to track clients, their details, subscriptions and their renewals,
  understand the monthly cashflow from multiple accounts, making projections, and track Sales KPIs over time.

### 🧠 Core Concepts

1. **Decoupling:** We separate "WHO" (Clients) from "WHAT" (Subscriptions).
2. **The Engine:** will be a set of logical and workflow functions that when triggered manually allow the user to run his business.
3. **Finance Source of Truth:** We rely on XMLs (Invoices) as the source of truth for Tax Compliance and Expense Tracking, and `BANK_REGISTER` for Cash Flow.

### 🔄 Data Ingestion Protocol (The Shredder)

**Crucial:** The User works in Excel (`.xlsx`) and drops the file into the system.

-**The Rule:** We treat the `.xlsx` file as a Read-Only Source.

-**The Mechanism:** The "Shredder Script" extracts *only* the mapped tabs (`CLIENTS`, `SUBSCRIPTIONS`, `BANK_REGISTER`) and ignores everything else.

-**Safety:** Unknown tabs are left untouched. This allows the User to keep scratchpads or extra data in their Excel file without breaking the system.

### 🐍 Local Workbench (Python/Pandas)

**The Control Plane:** For complex data analysis, visualization, and bulk editing during development, we use a local Python environment.

- **Data Source:** Reads directly from the `data_mirror` JSON files (the local database).
- **Tooling:** Pandas DataFrames for tabular visualization and bulk operations.
- **Workflow:**
  1. Load JSON -> DataFrame.
  2. Visualize/Analyze/Edit in Python.
  3. Save DataFrame -> JSON.
  4. Push changes to Google Sheets via `python workbench/push.py`.

---

## 🏗️ 2. SYSTEM ARCHITECTURE & SPECS

### 📂 File Structure & Intentions

The system lives in a single Google Sheet backed by Google Apps Script (Deployable via Clasp), fed by local Excel files.

| Tab Name | Type | Description & Intention |
| :--- | :--- | :--- |
| `INVOICES` | Data Dump | **NEW: XML Truth.** Processed CFDI data from Google Drive. Source of truth for Taxes. |
| `CLIENTS` | DB Table | **Directory.** The "Who". Static list of legal entities. Used for lookups. |
| `SUBSCRIPTIONS` | DB Table | **Rules Engine.** The "What/When". Defines recurring revenue and work. |
| `BANK_REGISTER` | Data Dump | **Truth.** Raw transactions. Source for all financial reporting. |
| `FIXED_EXPENSES`| DB Table | **Burn Rate.** Defines recurring costs to project future cash flow. |
| `ACCT_RECON` | Report | **Audit.** Ensures Bank Register matches Reality. |
| `CATALOG` | Support | **Options.** Ensures options for the whole sheet are aviable for edit here. |

### 🧠 Logic Map (The Flow)

#### A. XML Ingestion Flow (The "Truth" Engine)
1. **Trigger:** User drops a month's folder (e.g., `NOV_2025`) into the configured Google Drive Drop Box.
2. **Action:** Menu > "Process XMLs from Drive".
3. **Logic (Smart Upsert):**
   - **Scan:** Recursively finds every `.xml` file in subfolders.
   - **Status:** Checks if file is in a `CANCELADOS` subfolder.
   - **Upsert:**
     - If New UUID -> Adds row.
     - If Existing UUID -> Updates Status if changed (Active -> Cancelled).
     - If Duplicate -> Skips.
4. **Output:** Populates `INVOICES` tab with clean, deduplicated data.

#### B. Finance Flow (Projected)

1. **Trigger:** "Calculate Projection".
2. **Revenue:** Sums `FEE` from all Active `SUBSCRIPTIONS`.
3. **Expenses:** Reads `FIXED_EXPENSES_SETUP`.
   - **Logic:** If `STATUS` == 'Active' and (`FREQUENCY` == 'Monthly' or (`FREQUENCY` == 'Annual' and `NEXT_DUE` in current period)), include. Use conditional formatting/validation for NEXT_DUE as noted.
4. **Output:** Updates Dashboard / Cash Flow View.

---

## 📐 3. DATABASE SCHEMA SPECIFICATIONS

#### Tab 1: CLIENTS (Directory)

*The single source of truth for contact info.*

| Column | Key? | Type | Validation / Rules |
| :--- | :--- | :--- | :--- |
| **ID** | 🔑 PK | String | Auto-generated (e.g., `C-001`). Never changes. |
| **LEGAL_NAME** | | String | The Official Entity Name. Used for Invoicing. |
| **RFC** | | String | MX Tax ID. Format: `[A-Z0-9]{12,13}`. |
| **EMAIL** | | String | Primary contact. |
| **PHONE** | | String | Stored as text (prepend `'`). |
| **FOLDER_URL** | | URL | Link to G-Drive folder. |

#### Tab 2: SUBSCRIPTIONS (Rules)

*Defines what work creates what tasks.*

| Column | Key? | Type | Validation / Rules |
| :--- | :--- | :--- | :--- |
| **SUB_ID** | 🔑 PK | String | Auto-generated (e.g., `S-101`). |
| **CLIENT_ID** | 🔗 FK | String | Must match `CLIENTS.ID`. |
| **SERVICE** | | Enum | From `CATALOG`. e.g., "Resico MX". |
| **FEE** | | Money | Amount to bill client. |
| **CURRENCY** | | Enum | Dropdown: e.g., USD / MXN. (New: For multi-currency support.) |
| **COST** | | Money | Internal cost (Contractors). |
| **FREQUENCY** | | Enum | `Monthly` or `Yearly`. |
| **STATUS** | | Enum | `Active` (Generates tasks) or `Inactive`. |
| **NEXT_DUE** | | Date | Required if FREQ = `Yearly`. |
| **LEAD_STAFF** | | String | The delegate. |
| **INFORMACION** | | Bool | Step 1. |
| **DETERMINACION**| | Bool | Step 2. |
| **POLIZAS** | | Bool | Step 3. |
| **DRIVE** | | Bool | Step 4. |
| **FACTURA** | | Bool | Step 5. |
| **UNDECIDED** | | Bool | Step 6. (Placeholder for future expansion; conditional in workflow.) |
| **UNDECIDED** | | Bool | Step 7. (Placeholder for future expansion.) |
| **UNDECIDED** | | Bool | Step 8. (Placeholder for future expansion.) |
| **UNDECIDED** | | Bool | Step 9. (Placeholder for future expansion.) |

#### Tab 3: INVOICES (New)

*Source of truth for tax compliance and expense tracking.*

| Column | Description |
| :--- | :--- |
| **UUID** | Unique Fiscal ID (Key). |
| **FILENAME** | Source file name. |
| **DATE** | Issue Date. |
| **TYPE** | `I` (Ingreso), `E` (Egreso), `P` (Pago). |
| **ISSUER_RFC** | Tax ID of the vendor. |
| **TOTAL** | Final amount. |
| **STATUS** | `Active` (Default) or `Cancelled` (Folder-based). |
| **RELATED_UUID** | Links Payments (`P`) to Invoices (`I`). |

#### Tab 4: FIXED_EXPENSES_SETUP

*The Burn Rate Calculator.*

| Column | Type | Logic / Notes |
| :--- | :--- | :--- |
| **DESC** | String | Name of expense (e.g., "Rent"). |
| **STATUS** | Enum | `Active` (Included in projections) or `Inactive`. (New: Controls if expense is considered.) |
| **AMOUNT** | Money | Cost in local currency. |
| **FREQUENCY** | Enum | Dropdown: MONTHLY / ANNUAL. (New: Defines recurrence.) |
| **NEXT_DUE** | Date | **CRITICAL LOGIC**: For MONTHLY, defaults to end of next month (e.g., via formula =EOMONTH(TODAY(),1)). For ANNUAL, mandatory. Suggestion: Use conditional formatting to color red if row is filled (e.g., DESC/AMOUNT present) but NEXT_DUE is empty—ensures data integrity without full rigidity. |

#### Tab 5: CATALOG (Columnar)

*The Source of Truth for Dropdowns.*

- **Layout:** Column Headers are Categories (e.g., `FREQUENCY`, `STATUS`). Rows below are the options.
- **Usage:** The script reads this tab dynamically to generate dropdowns in other sheets.
- **Management:** Add a new column to add a new category. Add a row to add a new option.

| FREQUENCY | STATUS | CURRENCY | SERVICE |
| :--- | :--- | :--- | :--- |
| Monthly | Active | MXN | Resico MX |
| Annually | Inactive | USD | ... |

---

## 💻 4. SCRIPT FUNCTION CATALOG

*(Updated for Clasp Deployment Workflow)*

### 🟢 Global Triggers

- **`onOpen()`**: Creates the 'FacturaFacts' menu. (Verified)

### 🟡 [REMOVED] Operations Engine

*(The Task Generation Logic has been removed to focus on Financial Reporting)*

### 🔵 Format Engine (UI & UX)

- **`FormatEngine.applyHeaderStyle(sheet)`**: Applies standard style (Navy #0D202F, White, Bold, Montserrat) to the first row.
- **`FormatEngine.applyGlobalStyles()`**: Iterates through ALL sheets and applies the header style. Triggered via Menu.

### 🟣 XML Engine (New)

- **`processPendingXmls()`**: Main orchestrator.
- **`scanFolderRecursively()`**: Deep scan of Drive folders. Implements "Folder Name = Status" logic.
- **`parseCfdi()`**: Extracts critical data points from raw XML content.

### 🔴 Finance Hub Functions (Planned)

- **`setupBankRegister()`**: Creates `BANK_REGISTER` tab and defines categories. *TODO.*
- **`implementReconciliation()`**: Implements SUMIF formulas in `ACCT_RECONCILIATION` from Register. *TODO.*

---

## 📜 5. MAINTENANCE & SCALING

### Adding New Service Types

1. Add the name to `CATALOG` tab.
2. (Optional) If it requires a new specific "Step" column (e.g., `[PAYROLL_CHECK]`), add that column to `SUBSCRIPTIONS` and update `Code.gs` configuration map.

### Changing Column Order

- The script uses **Header Name Matching**. You can drag/drop columns in `SUBSCRIPTIONS` freely *as long as you do not rename the Header text*.

### Troubleshooting

-**"Script didn't generate tasks":** Check the Logs. Common causes:

    - Status is not "Active".

    - Frequency is "Yearly" but "Next Due" date doesn't match current month.

    - Task already exists (ID prevents duplicates).

### Version and Workflow Note

For project version iteration, folder structure, and development workflow, see documentation/PROJECT_WORKFLOW.md.
