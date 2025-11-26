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

