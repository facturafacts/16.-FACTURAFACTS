# 🏗️ FACTURAFACTS 2.0: MASTER DOCUMENTATION

**Last Updated:** November 26, 2025

**Status:** 🚧 IN PROGRESS

**Version:** 2.1.0 (Consolidated)

---

## 📚 1. PROJECT OVERVIEW & USER GUIDE

### 🎯 The Goal

The goal is for this document to be the lite version or an accounting practice ERP.

- The user should be able to track clients, their details, subscriptions and their renewals,
  understand the monthly cashflow from multiple accounts, making projections, and track Sales KPIs over time.

### 🧠 Core Concepts

1. **Decoupling:** We separate "WHO" (Clients) from "WHAT" (Subscriptions).
2. **The Engine:** will be a set of logical and workflow functions that when triggered manually allow the user to run his business.
3. **Finance Source of Truth:** We rely on a `BANK_REGISTER` (Raw Transactions) to drive all financial reporting.

### 🔄 Data Ingestion Protocol (The Shredder)

**Crucial:** The User works in Excel (`.xlsx`) and drops the file into the system.

-**The Rule:** We treat the `.xlsx` file as a Read-Only Source.

-**The Mechanism:** The "Shredder Script" extracts *only* the mapped tabs (`CLIENTS`, `SUBSCRIPTIONS`, `BANK_REGISTER`) and ignores everything else.

-**Safety:** Unknown tabs are left untouched. This allows the User to keep scratchpads or extra data in their Excel file without breaking the system.

---

## 🏗️ 2. SYSTEM ARCHITECTURE & SPECS

### 📂 File Structure & Intentions

The system lives in a single Google Sheet backed by Google Apps Script (Deployable via Clasp), fed by local Excel files.

| Tab Name | Type | Description & Intention |
| :--- | :--- | :--- |
| `CLIENTS` | DB Table | **Directory.** The "Who". Static list of legal entities. Used for lookups. |
| `SUBSCRIPTIONS` | DB Table | **Rules Engine.** The "What/When". Defines recurring revenue and work. Driving force of the Ops Engine. |
| `WORK_TRACKER` | Output | **Checklist.** The "Now". Generated manually by menu trigger. The team lives here. |
| `BANK_REGISTER` | Data Dump | **Truth.** Raw transactions. Source for all historical financial reporting. |
| `FIXED_EXPENSES`| DB Table | **Burn Rate.** Defines recurring costs to project future cash flow. |
| `ACCT_RECON` | Report | **Audit.** Ensures Bank Register matches Reality. |
| `CATALOG` | Support | **Options.** Ensures options for the whole sheet are aviable for edit here. |

### 🧠 Logic Map (The Flow)

#### A. Operations Flow (Monthly)

1. **Trigger:** User selects from menu: "Generate Monthly To-Dos" (automated from subscriptions) or "Create Ad-Hoc Todo" (manual one-off task). This ensures no direct edits to avoid overwrites.
2. **Input:** Reads `SUBSCRIPTIONS` (for monthly) or user prompts (for ad-hoc).
3. **Logic:**
   - Is `STATUS` == 'Active'?
   - Is `FREQ` == 'Monthly' OR (`FREQ` == 'Annual' AND `NEXT_DUE` == Current Month)?
   - For ad-hoc: Append new row without overwriting; conditionally trigger steps based on user input.
4. **Output:** Writes new rows to `WORK_TRACKER`. Auto-fills MONTH and YEAR via script on trigger.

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

#### Tab 3: WORK_TRACKER (Ops)

*The output of the engine. IMPORTANT: Do not edit directly—use menu options ("Generate Monthly To-Dos" or "Create Ad-Hoc Todo") to insert rows and avoid overwrites. Suggest protecting the sheet (via Sheets tools) and freezing headers to limit edits to checkboxes/notes only. For ad-hoc tasks (e.g., client-requested work): Appends new rows; reuses step columns as N/A if not applicable, with conditional triggering based on specified conditions. Impact: Minimal to spreadsheet; enhances flexibility without breaking automation.*

| Column | Logic Source |
| :--- | :--- |
| **ID** | Generated: `D-{PERIOD}-{SUB_ID}`. Prevents duplicates. |
| **TYPE** | "Monthly" (Auto) or "Ad-Hoc" (Manual). |
| **CLIENT** | Lookup from `CLIENTS`. |
| **MONTH** | Auto-fills given the month it was triggered in (via script, e.g., new Date().getMonth() + 1). Protected/read-only. |
| **YEAR** | Auto-fills given the year it was triggered in (via script, e.g., new Date().getFullYear()). Protected/read-only. |
| **DEADLINE** | Date with calendar picker option (enabled via Google Sheets Data Validation). Auto-set to 17th of current month. |
| **DELEGATE** | Pulled from `SUBSCRIPTIONS.LEAD_STAFF`. |
| **[STEPS]** | If Sub has `[x]`, creates empty `[ ]`. If Sub has `[ ]`, creates `N/A`. |

#### Tab 4: FIXED_EXPENSES_SETUP

*The Burn Rate Calculator.*

| Column | Type | Logic / Notes |
| :--- | :--- | :--- |
| **DESC** | String | Name of expense (e.g., "Rent"). |
| **STATUS** | Enum | `Active` (Included in projections) or `Inactive`. (New: Controls if expense is considered.) |
| **AMOUNT** | Money | Cost in local currency. |
| **FREQUENCY** | Enum | Dropdown: MONTHLY / ANNUAL. (New: Defines recurrence.) |
| **NEXT_DUE** | Date | **CRITICAL LOGIC**: For MONTHLY, defaults to end of next month (e.g., via formula =EOMONTH(TODAY(),1)). For ANNUAL, mandatory. Suggestion: Use conditional formatting to color red if row is filled (e.g., DESC/AMOUNT present) but NEXT_DUE is empty—ensures data integrity without full rigidity. |

#### Tab 5: CATALOG - ADDED

PLEASE ENSURE THAT GIVEN OUR COLUMNS IN THE WHOLE SHEET, WE HAVE OPTIONS FOR ALL THE ONES THAT NEED (DIFFERENT COLUMS CAN SHARE THE SAME OPTIONS LIKE YES / NO TYPES ACTIVE / INACTIVE)



---

## 💻 4. SCRIPT FUNCTION CATALOG

*(Updated for Clasp Deployment Workflow)*

### 🟢 Global Triggers

- **`onOpen()`**: Creates the 'FacturaFacts' menu. (Verified)

### 🟡 Operations Engine (The Controller)

cOMMENT, WHEN THE MONTHLY GENERATION RUNS, THERE IS NO FORMAT APPLIED TO THE SHEET
COMMENT - IT WOULD BE GOOD TO APPLY THE SAME FORMAT TO ALL THE HEADERS OF THE SHEETS. DEEP SILVERISH BLUE WITH WHITE BOLD MONSERRAT LETTERS. (A FUNCTION WITH AN OPTION TO APPLY FORMAT TO HEADERS WOULD BE GOOD JUST TO BE ABLE TO APPLY AT ANY TIME)

- **`OpsEngine.runMonthlyGeneration()`**: Orchestrator. Checks sheet structure -> Fetch Data -> Filter Active/Due -> Write to Tracker.
- **`OpsEngine.runAdHocCreation()`**: Handles manual one-off task creation via UI prompts.
- **`OpsEngine.ensureStructure(sheet)`**: Verifies `WORK_TRACKER` exists and has correct headers. Creates them if missing.
- **`OpsEngine.protectTracker(sheet)`**: Freezes top row, protects the sheet structure, but whitelists "Step" columns for user editing.
- **`Utils.getSheetDataAsObj(sheet)`**: Robustness helper that reads columns by name, not index.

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
