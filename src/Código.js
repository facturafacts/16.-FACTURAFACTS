/**
 * ------------------------------------------------------------------
 * FACTURA FACTS - MASTER SCRIPT
 * ------------------------------------------------------------------
 * 
 * SECTIONS:
 * 1. MENU & TRIGGERS
 * 2. OPS ENGINE (Task Generation)
 * 3. UTILITIES (Helper Functions)
 * 4. FORMAT ENGINE (Styling)
 */

// ==========================================
// 1. MENU & TRIGGERS
// ==========================================

/**
 * Creates the "FacturaFacts" menu when the spreadsheet opens.
 */
function onOpen() {
  const ui = SpreadsheetApp.getUi();
  ui.createMenu('FacturaFacts')
    .addItem('Generate Monthly To-Dos', 'generateMonthlyTodos')
    .addItem('Create Ad-Hoc Todo', 'createAdHocTodo')
    .addSeparator()
    .addItem('Re-Apply Header Styles', 'formatAllHeaders')
    .addToUi();
}

/**
 * Wrapper function to trigger the monthly generation process.
 * This is the function mapped to the menu item.
 */
function generateMonthlyTodos() {
  OpsEngine.runMonthlyGeneration();
}

/**
 * Wrapper function to trigger the ad-hoc task creation process.
 * This is the function mapped to the menu item.
 */
function createAdHocTodo() {
  OpsEngine.runAdHocCreation();
}

/**
 * Wrapper function to trigger the global header formatting.
 */
function formatAllHeaders() {
  FormatEngine.applyGlobalStyles();
}


// ==========================================
// 2. OPS ENGINE
// ==========================================

/**
 * Operations Engine Logic
 * Handles the core logic for generating tasks and managing the WORK_TRACKER.
 */
const OpsEngine = {
  
  /**
   * Main function to generate monthly to-dos based on active subscriptions.
   */
  runMonthlyGeneration: function() {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const ui = SpreadsheetApp.getUi();
    
    try {
      // 1. Read Subscriptions
      const subSheet = ss.getSheetByName('SUBSCRIPTIONS');
      if (!subSheet) throw new Error('SUBSCRIPTIONS sheet not found.');
      
      const subsData = Utils.getSheetDataAsObj(subSheet);

      // 1b. Read Clients
      const clientSheet = ss.getSheetByName('CLIENTS');
      const clientMap = {};
      if (clientSheet) {
        const clients = Utils.getSheetDataAsObj(clientSheet);
        clients.forEach(c => {
          clientMap[c['ID']] = c['LEGAL_NAME'] || c['ID'];
        });
      }
      
      // 2. Filter for Active and Due
      const tasksToCreate = subsData.filter(sub => {
        return sub['STATUS'] === 'Active' && this.isDue(sub);
      });
      
      if (tasksToCreate.length === 0) {
        ui.alert('No tasks due for generation.');
        return;
      }
      
      // 3. Prepare WORK_TRACKER (Create/Validate Headers + Protection + Format)
      let trackerSheet = ss.getSheetByName('WORK_TRACKER');
      if (!trackerSheet) {
        trackerSheet = ss.insertSheet('WORK_TRACKER');
      }
      
      // Ensure headers and structure exist
      this.ensureStructure(trackerSheet);
      
      // 4. Write to WORK_TRACKER
      tasksToCreate.forEach(task => {
        this.appendTaskRow(trackerSheet, task, clientMap);
      });

      // 5. Re-apply protection after writing
      this.protectTracker(trackerSheet);
      
      ui.alert(`Generated ${tasksToCreate.length} tasks.`);
      
    } catch (e) {
      console.error(e);
      ui.alert('Error generating tasks: ' + e.message);
    }
  },

  /**
   * Logic for creating a single ad-hoc task via user prompt.
   */
  runAdHocCreation: function() {
    const ui = SpreadsheetApp.getUi();
    const response = ui.prompt('Create Ad-Hoc Task', 'Enter Client Name:', ui.ButtonSet.OK_CANCEL);
    
    if (response.getSelectedButton() == ui.Button.OK) {
      const clientName = response.getResponseText();
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      
      let trackerSheet = ss.getSheetByName('WORK_TRACKER');
      if (!trackerSheet) {
        trackerSheet = ss.insertSheet('WORK_TRACKER');
        this.ensureStructure(trackerSheet);
      }

      const today = new Date();
      trackerSheet.appendRow([
        `AD-HOC-${today.getTime()}`,      // ID
        'Ad-Hoc',                         // Type
        clientName,                       // Client
        today.getMonth() + 1,             // Month
        today.getFullYear(),              // Year
        // DEADLINE, DELEGATE left blank
        '', '', 
        // Steps default to N/A or blank? Let's leave blank for ad-hoc
        '', '', '', '', '', '', '', '', '' 
      ]);
    }
  },

  /**
   * Ensures the WORK_TRACKER sheet has the correct headers and formatting.
   */
  ensureStructure: function(sheet) {
    const headers = [
      'ID', 'TYPE', 'CLIENT', 'MONTH', 'YEAR', 'DEADLINE', 'DELEGATE',
      'INFORMACION', 'DETERMINACION', 'POLIZAS', 'DRIVE', 'FACTURA', 
      'UNDECIDED_1', 'UNDECIDED_2', 'UNDECIDED_3', 'UNDECIDED_4'
    ];

    const currentHeaders = sheet.getRange(1, 1, 1, headers.length).getValues()[0];
    const headersMatch = headers.every((h, i) => currentHeaders[i] === h);

    if (!headersMatch) {
      // Set Headers
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    }
    
    // Apply Style (Always, to ensure consistency)
    FormatEngine.applyHeaderStyle(sheet);
    FormatEngine.setColumnWidths(sheet);
    FormatEngine.applyCheckboxes(sheet);
    sheet.setFrozenRows(1);
  },

  /**
   * Protects the sheet structure while allowing edits to checklist columns.
   */
  protectTracker: function(sheet) {
    const protection = sheet.getProtections(SpreadsheetApp.ProtectionType.SHEET)[0] || sheet.protect();
    protection.setDescription('Protected System Sheet');
    
    // Define editable ranges (Checklist columns H onwards)
    // Columns 8 to 16 (H to P) are the steps.
    const lastRow = sheet.getMaxRows();
    if (lastRow > 1) {
      const checklistRange = sheet.getRange(2, 8, lastRow - 1, 9); // Rows 2+, Cols 8-16
      protection.setUnprotectedRanges([checklistRange]);
    }
    
    // Ensure only owner can edit the rest
    const me = Session.getEffectiveUser();
    protection.addEditor(me);
    if (protection.canDomainEdit()) {
      protection.setDomainEdit(false);
    }
  },

  // --- Helpers ---

  /**
   * Determines if a subscription is due for the current month.
   */
  isDue: function(sub) {
    const freq = sub['FREQUENCY'];
    if (freq === 'Monthly') return true;
    if (freq === 'Yearly') {
      // Check if NEXT_DUE month matches current month
      const nextDue = new Date(sub['NEXT_DUE']);
      const today = new Date();
      return nextDue.getMonth() === today.getMonth() && nextDue.getFullYear() === today.getFullYear();
    }
    return false;
  },

  /**
   * Appends a formatted row to the tracker sheet based on the subscription object.
   */
  appendTaskRow: function(sheet, sub, clientMap) {
    const today = new Date();
    const clientName = clientMap && clientMap[sub['CLIENT_ID']] ? clientMap[sub['CLIENT_ID']] : sub['CLIENT_ID'];

    const rowData = [
      `D-${today.getMonth()+1}-${sub['SUB_ID']}`, // ID
      'Monthly',                                   // Type
      clientName,                                  // Client
      today.getMonth() + 1,                        // Month
      today.getFullYear(),                         // Year
      // ... Map other columns from sub to tracker structure
    ];
    sheet.appendRow(rowData);
  }
};

// ==========================================
// 3. UTILITIES
// ==========================================

/**
 * Utility Functions
 * Helpers for column mapping, logging, and data transformation.
 */
const Utils = {
  
  /**
   * Reads a sheet's data and returns an array of objects keyed by header names.
   * This enables column robustness (order doesn't matter).
   * @param {GoogleAppsScript.Spreadsheet.Sheet} sheet 
   * @returns {Object[]} Array of row objects
   */
  getSheetDataAsObj: function(sheet) {
    const data = sheet.getDataRange().getValues();
    if (data.length < 2) return []; // Empty or header only
    
    const headers = data[0];
    const rows = data.slice(1);
    
    return rows.map(row => {
      let obj = {};
      headers.forEach((header, index) => {
        obj[header] = row[index];
      });
      return obj;
    });
  },

  /**
   * Finds a column index (1-based) by its header name.
   */
  getColumnIndex: function(sheet, headerName) {
    const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
    const index = headers.indexOf(headerName);
    return index >= 0 ? index + 1 : -1;
  }
};

// ==========================================
// 4. FORMAT ENGINE
// ==========================================

/**
 * Handles all visual styling and formatting logic.
 */
const FormatEngine = {
  
  /**
   * The Official Header Style Definition.
   */
  STYLE: {
    BACKGROUND: '#546E7A', // Deep Silverish Blue (Blue-Grey 600)
    FONT_COLOR: '#FFFFFF', // White
    FONT_FAMILY: 'Montserrat',
    FONT_WEIGHT: 'bold',
    VALIGN: 'middle'
  },

  /**
   * Applies the standard header style to a specific sheet.
   * @param {GoogleAppsScript.Spreadsheet.Sheet} sheet 
   */
  applyHeaderStyle: function(sheet) {
    const lastCol = sheet.getLastColumn();
    if (lastCol === 0) return;

    const headerRange = sheet.getRange(1, 1, 1, lastCol);
    
    headerRange
      .setBackground(this.STYLE.BACKGROUND)
      .setFontColor(this.STYLE.FONT_COLOR)
      .setFontFamily(this.STYLE.FONT_FAMILY)
      .setFontWeight(this.STYLE.FONT_WEIGHT)
      .setVerticalAlignment(this.STYLE.VALIGN);
  },

  /**
   * Sets standard column widths for the WORK_TRACKER sheet.
   * @param {GoogleAppsScript.Spreadsheet.Sheet} sheet
   */
  setColumnWidths: function(sheet) {
    // Only apply to WORK_TRACKER for now to avoid messing up other tables
    if (sheet.getName() !== 'WORK_TRACKER') return;

    sheet.setColumnWidth(1, 120); // ID
    sheet.setColumnWidth(2, 80);  // TYPE
    sheet.setColumnWidth(3, 300); // CLIENT (Wide)
    sheet.setColumnWidth(4, 50);  // MONTH
    sheet.setColumnWidth(5, 60);  // YEAR
    sheet.setColumnWidth(6, 100); // DEADLINE
    sheet.setColumnWidth(7, 100); // DELEGATE
    // Steps (H to P -> 8 to 16)
    for (let i = 8; i <= 16; i++) {
      sheet.setColumnWidth(i, 40); // Narrow for checkbox
    }
  },

  /**
   * Applies checkbox validation to the step columns (8-16).
   * @param {GoogleAppsScript.Spreadsheet.Sheet} sheet
   */
  applyCheckboxes: function(sheet) {
    if (sheet.getName() !== 'WORK_TRACKER') return;

    const lastRow = sheet.getMaxRows();
    if (lastRow < 2) return; // No data

    // Columns 8 to 16 are the steps
    const range = sheet.getRange(2, 8, lastRow - 1, 9);
    
    // Create Checkbox Validation
    const rule = SpreadsheetApp.newDataValidation()
      .requireCheckbox()
      .setAllowInvalid(false)
      .build();
      
    range.setDataValidation(rule);
    
    // Optional: Center align the checkboxes
    range.setHorizontalAlignment("center");
  },

  /**
   * Applies dropdown validation to the SUBSCRIPTIONS sheet for Frequency.
   * @param {GoogleAppsScript.Spreadsheet.Sheet} sheet
   */
  applySubscriptionValidation: function(sheet) {
    if (sheet.getName() !== 'SUBSCRIPTIONS') return;

    const lastRow = sheet.getMaxRows();
    if (lastRow < 2) return; // No data

    // Column H (8) is FREQUENCY
    const range = sheet.getRange(2, 8, lastRow - 1, 1);

    // Create Dropdown Validation
    const rule = SpreadsheetApp.newDataValidation()
      .requireValueInList(['Monthly', 'Yearly'], true) // true = show dropdown arrow
      .setAllowInvalid(false)
      .build();

    range.setDataValidation(rule);
  },

  /**
   * Iterates through ALL sheets in the spreadsheet and applies the header style.
   */
  applyGlobalStyles: function() {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheets = ss.getSheets();
    const ui = SpreadsheetApp.getUi();
    let count = 0;

    sheets.forEach(sheet => {
      this.applyHeaderStyle(sheet);
      
      // Apply specific validations based on sheet name
      if (sheet.getName() === 'WORK_TRACKER') {
        this.setColumnWidths(sheet);
        this.applyCheckboxes(sheet);
      }
      if (sheet.getName() === 'SUBSCRIPTIONS') {
        this.applySubscriptionValidation(sheet);
      }

      count++;
    });

    ui.alert(`Applied styles and validations to ${count} sheets.`);
  }
};
