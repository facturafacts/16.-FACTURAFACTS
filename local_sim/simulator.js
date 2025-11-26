/**
 * 🔬 SIMULATOR
 * Runs the logic against REAL Data Mirror and prints the result.
 */

const fs = require('fs');
const path = require('path');
const { parse } = require('csv-parse/sync');
const { generateTasks, calculateProjectedExpenses } = require('./logic');

// 1. Load Real Data from Data Mirror
const loadCSV = (filename) => {
    const filePath = path.join(__dirname, '../data_mirror', filename);
    if (!fs.existsSync(filePath)) return [];
    const fileContent = fs.readFileSync(filePath, 'utf8');
    return parse(fileContent, { 
        columns: true, 
        skip_empty_lines: true,
        trim: true
    });
};

console.log("------------------------------------------------");
console.log("📥 LOADING DATA FROM MIRROR...");
const SUBSCRIPTIONS = loadCSV('SUBSCRIPTIONS.csv');
const CLIENTS = loadCSV('CLIENTS.csv');
const FIXED_EXPENSES = loadCSV('FIXED_EXPENSES_SETUP.csv');

console.log(`Loaded ${CLIENTS.length} Clients.`);
console.log(`Loaded ${SUBSCRIPTIONS.length} Subscriptions.`);
console.log(`Loaded ${FIXED_EXPENSES.length} Fixed Expenses.`);

// 2. Setup Context (Simulate "February 2025")
const simDate = new Date(2025, 1, 1); // Feb 1, 2025

console.log("------------------------------------------------");
console.log("🚀 STARTING SIMULATION: " + simDate.toDateString());
console.log("------------------------------------------------");

// 3. Run Logic
const result = generateTasks(SUBSCRIPTIONS, CLIENTS, simDate);
const expenseResult = calculateProjectedExpenses(FIXED_EXPENSES, simDate);

// 4. Output Results Table
console.log(`\n[GENERATED TASKS: ${result.tasks.length}]`);

// Simplify output for table view (First 20 only)
const tableData = result.tasks.slice(0, 20).map(t => ({
  ID: t.ID,
  CLIENT: t.CLIENT.substring(0, 20), // Truncate for view
  TYPE: t.TYPE,
  STEPS: Object.keys(t.STEPS).filter(k => t.STEPS[k]).join(',')
}));

console.table(tableData);

if (result.tasks.length > 20) {
    console.log(`... and ${result.tasks.length - 20} more.`);
}

console.log("\n[PROJECTED EXPENSES]");
console.table(expenseResult.breakdown);
console.log(`TOTAL BURN: $${expenseResult.total.toFixed(2)}`);

console.log("------------------------------------------------");
console.log(`SUMMARY: Generated ${result.tasks.length} tasks. Expenses: $${expenseResult.total}`);
console.log("------------------------------------------------");
