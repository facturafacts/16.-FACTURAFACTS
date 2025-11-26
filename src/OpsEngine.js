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
      
      // 2. Filter for Active and Due
      const tasksToCreate = subsData.filter(sub => {
        return sub['STATUS'] === 'Active' && this.isDue(sub);
      });
      
      if (tasksToCreate.length === 0) {
        ui.alert('No tasks due for generation.');
        return;
      }
      
      // 3. Write to WORK_TRACKER
      const trackerSheet = ss.getSheetByName('WORK_TRACKER');
      if (!trackerSheet) throw new Error('WORK_TRACKER sheet not found.');
      
      tasksToCreate.forEach(task => {
        this.appendTaskRow(trackerSheet, task);
      });
      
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
      // Implementation to append a blank/custom row to WORK_TRACKER
      // This would ideally look up the client ID first.
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      const trackerSheet = ss.getSheetByName('WORK_TRACKER');
      trackerSheet.appendRow([
        `AD-HOC-${new Date().getTime()}`, // ID
        'Ad-Hoc',                         // Type
        clientName,                       // Client
        new Date(),                       // Created Date (Month/Year autofill handled by sheet or Utils)
        // ... other columns empty or default
      ]);
    }
  },

  /**
   * Refreshes exchange rates (placeholder for future logic).
   */
  refreshRates: function() {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    // Force recalculation of GOOGLEFINANCE formulas or fetch external API
    SpreadsheetApp.flush(); 
    SpreadsheetApp.getUi().alert('Exchange rates refreshed.');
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
  appendTaskRow: function(sheet, sub) {
    const today = new Date();
    const rowData = [
      `D-${today.getMonth()+1}-${sub['SUB_ID']}`, // ID
      'Monthly',                                   // Type
      sub['CLIENT_ID'],                            // Client (should ideally look up Name)
      today.getMonth() + 1,                        // Month
      today.getFullYear(),                         // Year
      // ... Map other columns from sub to tracker structure
    ];
    sheet.appendRow(rowData);
  }
};

