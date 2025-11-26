/**
 * Google Apps Script Entry Point
 * Handles menu creation and global triggers.
 */

/**
 * Creates the "FacturaFacts" menu when the spreadsheet opens.
 */
function onOpen() {
  const ui = SpreadsheetApp.getUi();
  ui.createMenu('FacturaFacts')
    .addItem('Generate Monthly To-Dos', 'generateMonthlyTodos')
    .addItem('Create Ad-Hoc Todo', 'createAdHocTodo')
    .addSeparator()
    .addItem('Refresh Exchange Rates', 'refreshExchangeRates')
    .addToUi();
}

/**
 * Wrapper function to trigger the monthly generation process.
 * This is the function mapped to the menu item.
 */
function generateMonthlyTodos() {
  // Call the logic in OpsEngine.js
  OpsEngine.runMonthlyGeneration();
}

/**
 * Wrapper function to trigger the ad-hoc task creation process.
 * This is the function mapped to the menu item.
 */
function createAdHocTodo() {
  // Call the logic in OpsEngine.js
  OpsEngine.runAdHocCreation();
}

/**
 * Wrapper function to trigger the exchange rate refresh.
 * This is the function mapped to the menu item.
 */
function refreshExchangeRates() {
  // Call the logic in OpsEngine.js (or Finance.js if we separate it later)
  OpsEngine.refreshRates();
}

