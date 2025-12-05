/**
 * ------------------------------------------------------------------
 * FACTURA FACTS - FINANCIAL ENGINE
 * ------------------------------------------------------------------
 * 
 * SECTIONS:
 * 1. MENU & TRIGGERS
 * 2. UTILITIES (Helper Functions)
 * 3. FORMAT ENGINE (Styling & Validation)
 * 4. XML ENGINE (Invoice Processing)
 * 5. RULES ENGINE (Auto-Categorization)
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
    .addItem('📄 Process XMLs from Drive', 'runXmlProcessor')
    .addItem('🏷️ Auto-Categorize', 'runAutoCategorize')
    .addSeparator()
    .addItem('🎨 Apply Header Styles', 'applyStylesOnly')
    .addItem('🔄 Refresh Dropdowns', 'applyValidationsOnly')
    .addSeparator()
    .addItem('❌ Remove Validation', 'removeValidationPrompt')
    .addToUi();
}

/**
 * Wrapper: Apply Only Styles
 */
function applyStylesOnly() {
  FormatEngine.applyGlobalStyles(true, false);
}

/**
 * Wrapper: Apply Only Validations
 */
function applyValidationsOnly() {
  FormatEngine.applyGlobalStyles(false, true);
}

/**
 * Wrapper: Remove Validation Prompt
 */
function removeValidationPrompt() {
  const ui = SpreadsheetApp.getUi();
  const sheet = SpreadsheetApp.getActiveSheet();
  
  const result = ui.prompt(
      'Remove Validation',
      'Enter Column Letter (e.g., E) or Index (e.g., 5):',
      ui.ButtonSet.OK_CANCEL
  );
  
  if (result.getSelectedButton() == ui.Button.OK) {
      const input = result.getResponseText().toUpperCase().trim();
      let colIndex = 0;
      
      if (!input) return;

      // Handle Letter vs Number
      if (isNaN(input)) {
          let column = 0, length = input.length;
          for (let i = 0; i < length; i++) {
              column += (input.charCodeAt(i) - 64) * Math.pow(26, length - i - 1);
          }
          colIndex = column;
      } else {
          colIndex = parseInt(input);
      }
      
      if (colIndex > 0 && colIndex <= sheet.getMaxColumns()) {
          const lastRow = sheet.getMaxRows();
          if (lastRow > 1) {
              // Clear validation from Row 2 downwards
              sheet.getRange(2, colIndex, lastRow - 1).clearDataValidations();
              ui.alert(`✅ Validation removed from Column ${input}.`);
          }
      } else {
          ui.alert('❌ Invalid column.');
      }
  }
}

/**
 * Wrapper: Process XMLs
 */
function runXmlProcessor() {
  XmlEngine.processPendingXmls();
}

/**
 * Wrapper: Auto-Categorize
 */
function runAutoCategorize() {
  RulesEngine.autoCategorize();
}

// ==========================================
// 2. UTILITIES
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
  },

  /**
   * Reads the CATALOG sheet (Columnar Layout) and returns a map of options.
   * Row 1 = Category Name (e.g., FREQUENCY)
   * Rows 2+ = Options
   * Returns: { 'FREQUENCY': ['Monthly', 'Annually'], 'STATUS': ['Active', ...] }
   */
  getCatalogOptions: function(ss) {
    const catSheet = ss.getSheetByName('CATALOG');
    if (!catSheet) return {};
    
    const lastCol = catSheet.getLastColumn();
    const lastRow = catSheet.getLastRow();
    if (lastCol < 1 || lastRow < 2) return {};

    // Get all values: Headers (Row 1) + Data
    const values = catSheet.getRange(1, 1, lastRow, lastCol).getValues();
    const headers = values[0]; // Row 1
    
    const options = {};
    
    headers.forEach((header, colIndex) => {
      if (!header) return;
      
      // Get all values in this column, filter out empty ones and duplicates
      // Using Set to remove duplicates if user typed same option twice
      const colValues = values.slice(1).map(row => row[colIndex]).filter(cell => cell !== "" && cell != null);
      const uniqueValues = [...new Set(colValues)];
      
      if (uniqueValues.length > 0) {
        options[header.toUpperCase()] = uniqueValues;
      }
    });
    
    return options;
  },

  /**
   * Reads the RULES sheet and returns a list of unique Supplier Names.
   */
  getSupplierList: function(ss) {
    const sheet = ss.getSheetByName('RULES');
    if (!sheet) return [];
    
    const data = this.getSheetDataAsObj(sheet);
    if (data.length === 0) return [];

    // Extract SUPPLIER_NAME, filter empty, unique
    const names = data.map(r => r['SUPPLIER_NAME']).filter(n => n);
    return [...new Set(names)].sort();
  }
};

// ==========================================
// 3. FORMAT ENGINE
// ==========================================

/**
 * Handles all visual styling and formatting logic.
 */
const FormatEngine = {
  
  /**
   * The Official Header Style Definition.
   */
  STYLE: {
    BACKGROUND: '#0D202F', // Navy (Primary Brand Color)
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
   * Helper to apply validation to a specific column based on a list.
   * Now allows invalid input (Open-Ended).
   */
  applyDropdown: function(sheet, colIndex, list) {
    const lastRow = sheet.getMaxRows();
    if (lastRow < 2) return;
    
    const range = sheet.getRange(2, colIndex, lastRow - 1, 1);
    const rule = SpreadsheetApp.newDataValidation()
      .requireValueInList(list, true)
      .setAllowInvalid(true) // Allow custom values
      .build();
    range.setDataValidation(rule);
  },

  /**
   * Iterates through ALL sheets in the spreadsheet and applies the header style.
   * @param {boolean} doStyles - Whether to apply colors/fonts
   * @param {boolean} doValidation - Whether to apply dropdowns
   */
  applyGlobalStyles: function(doStyles = true, doValidation = true) {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const catalog = Utils.getCatalogOptions(ss); // Fetch Catalog Options dynamically
    
    const sheets = ss.getSheets();
    const ui = SpreadsheetApp.getUi();
    let count = 0;

    sheets.forEach(sheet => {
      
      // 1. Apply Styles
      if (doStyles) {
        this.applyHeaderStyle(sheet);
      }
      
      // 2. Apply Validations
      if (doValidation) {
          
          if (sheet.getName() === 'SUBSCRIPTIONS') {
            // Apply Dynamic Validations from Catalog if available
            
            // FREQUENCY
            if (catalog['FREQUENCY']) {
                const colIdx = Utils.getColumnIndex(sheet, 'FREQUENCY');
                if (colIdx > 0) this.applyDropdown(sheet, colIdx, catalog['FREQUENCY']);
            }
            
            // STATUS
            if (catalog['STATUS']) {
                const colIdx = Utils.getColumnIndex(sheet, 'STATUS');
                if (colIdx > 0) this.applyDropdown(sheet, colIdx, catalog['STATUS']);
            }
          }
          
          // --- BANK REGISTER VALIDATION ---
          if (sheet.getName() === 'BANK_REGISTER') {
             // 1. Supplier Dropdown
             const supplierList = Utils.getSupplierList(ss);
             const supCol = Utils.getColumnIndex(sheet, 'SUPPLIER');
             if (supCol > 0 && supplierList.length > 0) {
                 this.applyDropdown(sheet, supCol, supplierList);
             }
             
             // 2. Category Dropdown (Consolidated Expense + Income + Transfer)
             const expenseCats = catalog['EXPENSE_CATEGORIES'] || [];
             const incomeCats = catalog['INCOME_CATEGORIES'] || [];
             
             const allCats = [...expenseCats, ...incomeCats, 'Transfer', 'Uncategorized'];
             
             const catCol = Utils.getColumnIndex(sheet, 'CATEGORY');
             if (catCol > 0) {
                 this.applyDropdown(sheet, catCol, allCats);
             }
             
             const typeCol = Utils.getColumnIndex(sheet, 'TYPE');
             if (typeCol > 0) {
                 this.applyDropdown(sheet, typeCol, ['Expense', 'Income', 'Transfer']);
             }
          }
      }

      count++;
    });

    let message = "Done.";
    if (doStyles && doValidation) message = `Applied styles & validations to ${count} sheets.`;
    else if (doStyles) message = `Applied header styles to ${count} sheets.`;
    else if (doValidation) message = `Refreshed dropdowns for ${count} sheets.`;

    ui.alert(message);
  }
};

// ==========================================
// 4. XML ENGINE
// ==========================================

const XmlEngine = {
  
  // ⚙️ CONFIGURATION: PASTE YOUR FOLDER ID HERE
  DROP_FOLDER_ID: '1IFl4oBFhPpIvzXwZiq7P1Za5cqeoXcBo', 

  /**
   * Main function to scan Drive folder and ingest XMLs.
   * Recursively scans subfolders.
   * Detects "CANCELAD" in folder names.
   */
  processPendingXmls: function() {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const ui = SpreadsheetApp.getUi();
    
    // 1. Setup INVOICES sheet (Headers)
    let invSheet = ss.getSheetByName('INVOICES');
    const headers = [
      'UUID', 'FILENAME', 'DATE', 'TYPE', 'ISSUER_RFC', 'ISSUER_NAME', 
      'RECEIVER_RFC', 'RECEIVER_NAME', 'SUBTOTAL', 'IVA_TRAS', 'IVA_RET', 'ISR_RET', 
      'TOTAL', 'CURRENCY', 'EXCHANGE_RATE', 'RELATED_UUID', 'PAYMENT_DATE', 'STATUS'
    ];

    if (!invSheet) {
      invSheet = ss.insertSheet('INVOICES');
      invSheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      FormatEngine.applyHeaderStyle(invSheet);
      invSheet.setFrozenRows(1);
    } else if (invSheet.getLastRow() === 0) {
      // Sheet exists but is empty -> Write Headers
      invSheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      FormatEngine.applyHeaderStyle(invSheet);
      invSheet.setFrozenRows(1);
    }

    // 2. Setup INVOICE_ITEMS sheet (Details)
    let itemSheet = ss.getSheetByName('INVOICE_ITEMS');
    const itemHeaders = [
      'UUID', 'LINE_NUM', 'CLAVE_PROD', 'DESCRIPTION', 'UNIT', 
      'QUANTITY', 'UNIT_PRICE', 'AMOUNT', 'DISCOUNT'
    ];

    if (!itemSheet) {
      itemSheet = ss.insertSheet('INVOICE_ITEMS');
      itemSheet.getRange(1, 1, 1, itemHeaders.length).setValues([itemHeaders]);
      FormatEngine.applyHeaderStyle(itemSheet);
      itemSheet.setFrozenRows(1);
    } else if (itemSheet.getLastRow() === 0) {
      itemSheet.getRange(1, 1, 1, itemHeaders.length).setValues([itemHeaders]);
      FormatEngine.applyHeaderStyle(itemSheet);
      itemSheet.setFrozenRows(1);
    }

    // 3. Build Index of Existing UUIDs (To prevent header duplicates)
    const lastRow = invSheet.getLastRow();
    const uuidMap = new Map(); // Key: UUID, Value: Row Index
    if (lastRow > 1) {
      const uuidData = invSheet.getRange(2, 1, lastRow - 1, 1).getValues();
      uuidData.forEach((r, i) => {
        if(r[0]) uuidMap.set(r[0], i + 2); // Store 1-based row index
      });
    }
    
    // We also track existing items to avoid partial duplicates? 
    // For simplicity, if the header exists, we assume items exist too.
    // If we update Status, we don't touch items.

    // 4. Get Configured Folders
    if (!this.DROP_FOLDER_ID || this.DROP_FOLDER_ID.includes('PASTE')) {
      ui.alert('⚠️ Configuration Missing: Please add your XML Folder IDs in the Script.');
      return;
    }

    try {
      const dropFolder = DriveApp.getFolderById(this.DROP_FOLDER_ID);
      
      // 5. Recursive Scan
      let stats = { count: 0, duplicates: 0, updated: 0, items: 0 };
      const newHeaders = [];
      const newItems = [];

      // Pass uuidMap instead of existingUuids set
      this.scanFolderRecursively(dropFolder, newHeaders, newItems, uuidMap, stats, invSheet);
      
      // 6. Sort Headers by Date (Column 3)
      newHeaders.sort((a, b) => {
        const dateA = new Date(a[2]);
        const dateB = new Date(b[2]);
        return dateA - dateB;
      });

      // 7. Bulk Write
      if (newHeaders.length > 0) {
        invSheet.getRange(lastRow + 1, 1, newHeaders.length, newHeaders[0].length).setValues(newHeaders);
      }
      
      if (newItems.length > 0) {
         const lastItemRow = itemSheet.getLastRow();
         itemSheet.getRange(lastItemRow + 1, 1, newItems.length, newItems[0].length).setValues(newItems);
      }
      
      let msg = `✅ Processed ${stats.count} new XMLs (${stats.items} items).`;
      if (stats.updated > 0) msg += ` (Updated ${stats.updated} status changes).`;
      if (stats.duplicates > 0) msg += ` (Skipped ${stats.duplicates} duplicates).`;
      ui.alert(msg);
      
    } catch (e) {
      console.error(e);
      ui.alert('Error accessing Drive: ' + e.message);
    }
  },

  /**
   * Helper to scan folders recursively.
   */
  scanFolderRecursively: function(folder, rows, itemRows, uuidMap, stats, sheet) {
    // A. Process Files in this folder
    const files = folder.getFiles(); 
    const isCancelledFolder = folder.getName().toUpperCase().includes("CANCELAD");

    while (files.hasNext()) {
      const file = files.next();
      
      if (!file.getName().toLowerCase().endsWith('.xml')) continue;

      const xmlContent = file.getBlob().getDataAsString();
      const record = this.parseCfdi(xmlContent, file.getName());
      
      if (record && record.header && record.header.uuid) {
        
        const h = record.header;
        
        // Determine Status from Folder
        let statusFromFolder = isCancelledFolder ? 'Cancelled' : 'Active';

        if (uuidMap.has(h.uuid)) {
          // === UPSERT LOGIC ===
          const rowIndex = uuidMap.get(h.uuid);
          // Check Status (Column R is index 18 now, was 13)
          // Optimization: Hardcoding column index is risky if schema changes, but fast.
          // Let's be safe and read the 18th column or the LAST column.
          const currentStatus = sheet.getRange(rowIndex, 18).getValue();

          if (statusFromFolder === 'Cancelled' && currentStatus !== 'Cancelled') {
             sheet.getRange(rowIndex, 18).setValue('Cancelled');
             stats.updated++;
          } else {
             stats.duplicates++;
          }
          continue; 
        }
        
        // === INSERT NEW ===
        rows.push([
          h.uuid, h.filename, h.date, h.type, 
          h.issuerRfc, h.issuerName, h.receiverRfc, h.receiverName, 
          h.subtotal, h.ivaTras, h.ivaRet, h.isrRet,
          h.total, h.currency, h.exchangeRate, h.relatedUuid || '', h.paymentDate || '', 
          statusFromFolder
        ]);
        
        // Add Items
        if (record.items && record.items.length > 0) {
            record.items.forEach(item => {
                itemRows.push([
                    h.uuid, item.line, item.clave, item.desc, item.unit, 
                    item.qty, item.price, item.amount, item.discount
                ]);
            });
            stats.items += record.items.length;
        }
        
        uuidMap.set(h.uuid, -1); 
        stats.count++;
      }
    }

    // B. Process Subfolders
    const subfolders = folder.getFolders();
    while (subfolders.hasNext()) {
      this.scanFolderRecursively(subfolders.next(), rows, itemRows, uuidMap, stats, sheet);
    }
  },

  /**
   * Parses a single CFDI XML string.
   */
  parseCfdi: function(xmlText, filename) {
    try {
      const doc = XmlService.parse(xmlText);
      const root = doc.getRootElement();
      const ns = root.getNamespace(); 
      const getAttr = (elem, name) => elem ? (elem.getAttribute(name) ? elem.getAttribute(name).getValue() : '') : '';
      
      // 1. HEADER INFO
      const date = getAttr(root, 'Fecha');
      const type = getAttr(root, 'TipoDeComprobante'); 
      let total = getAttr(root, 'Total');
      let subtotal = getAttr(root, 'SubTotal');
      const currency = getAttr(root, 'Moneda');
      const exchangeRate = getAttr(root, 'TipoCambio') || '1';
      
      const emisor = root.getChild('Emisor', ns);
      const receptor = root.getChild('Receptor', ns);
      const issuerRfc = getAttr(emisor, 'Rfc');
      const issuerName = getAttr(emisor, 'Nombre');
      const receiverRfc = getAttr(receptor, 'Rfc');
      const receiverName = getAttr(receptor, 'Nombre');

      // 2. TAXES (Global)
      // Try to get Global Totals. If missing, we might need to sum them up (simplified here)
      const impuestos = root.getChild('Impuestos', ns);
      let ivaTras = 0;
      let ivaRet = 0;
      let isrRet = 0;

      if (impuestos) {
         const traslados = impuestos.getChild('Traslados', ns);
         const retenciones = impuestos.getChild('Retenciones', ns);
         
         if (traslados) {
             traslados.getChildren('Traslado', ns).forEach(t => {
                 // Usually 002 is IVA
                 if (getAttr(t, 'Impuesto') === '002') ivaTras += parseFloat(getAttr(t, 'Importe') || 0);
             });
         }
         if (retenciones) {
             retenciones.getChildren('Retencion', ns).forEach(r => {
                 const imp = getAttr(r, 'Impuesto');
                 if (imp === '002') ivaRet += parseFloat(getAttr(r, 'Importe') || 0); // IVA Ret
                 if (imp === '001') isrRet += parseFloat(getAttr(r, 'Importe') || 0); // ISR Ret
             });
         }
         // Also check attributes on Impuestos tag itself (CFDI 3.3 style sometimes)
         if (getAttr(impuestos, 'TotalImpuestosTrasladados')) ivaTras = parseFloat(getAttr(impuestos, 'TotalImpuestosTrasladados'));
         if (getAttr(impuestos, 'TotalImpuestosRetenidos')) {
             // This is a lump sum of Retentions. Hard to split without children. 
             // But CFDI 4.0 usually has children. We trust the loop above more if present.
         }
      }

      // 3. UUID
      let uuid = '';
      const complemento = root.getChild('Complemento', ns);
      if (complemento) {
        const children = complemento.getChildren();
        for (let i = 0; i < children.length; i++) {
            if (children[i].getName() === 'TimbreFiscalDigital') {
                uuid = getAttr(children[i], 'UUID');
            }
        }
      }

      // 4. PAYMENT LOGIC (unchanged)
      let relatedUuid = '';
      let paymentDate = '';
      if (type === 'P' && complemento) {
          const children = complemento.getChildren();
          for (let i = 0; i < children.length; i++) {
              if (children[i].getName() === 'Pagos') {
                  const pago = children[i].getChildren('Pago', children[i].getNamespace())[0];
                  if (pago) {
                      paymentDate = getAttr(pago, 'FechaPago');
                      const monto = getAttr(pago, 'Monto');
                      if (parseFloat(total) === 0 && monto) total = monto;
                      const docRel = pago.getChild('DoctoRelacionado', children[i].getNamespace());
                      if (docRel) relatedUuid = getAttr(docRel, 'IdDocumento');
                  }
              }
          }
      }

      // 5. ITEMS (Conceptos)
      const items = [];
      const conceptos = root.getChild('Conceptos', ns);
      if (conceptos) {
          let lineNum = 1;
          conceptos.getChildren('Concepto', ns).forEach(c => {
              items.push({
                  line: lineNum++,
                  clave: getAttr(c, 'ClaveProdServ'),
                  desc: getAttr(c, 'Descripcion'),
                  unit: getAttr(c, 'ClaveUnidad'),
                  qty: getAttr(c, 'Cantidad'),
                  price: getAttr(c, 'ValorUnitario'),
                  amount: getAttr(c, 'Importe'),
                  discount: getAttr(c, 'Descuento') || '0'
              });
          });
      }

      return {
        header: {
            filename, uuid, date, type, issuerRfc, issuerName, 
            receiverRfc, receiverName, total, subtotal, currency, exchangeRate,
            ivaTras, ivaRet, isrRet,
            relatedUuid, paymentDate
        },
        items: items
      };

    } catch (e) {
      console.error('Error parsing ' + filename + ': ' + e.message);
      return null;
    }
  }
};

// ==========================================
// 5. RULES ENGINE (Auto-Categorization)
// ==========================================

const RulesEngine = {
  
  // ⚙️ ACCOUNT CONFIGURATION (Update if you add new accounts)
  ACCOUNT_MAP: {
    "BANORTE 3073": { type: "DEBIT", currency: "MXN" },  // Fiscal
    "BANORTE 0068": { type: "DEBIT", currency: "MXN" },  // Ops
    "BANORTE 7717": { type: "DEBIT", currency: "MXN" },  // Personal
    "BANORTE 2351": { type: "DEBIT", currency: "USD" },  // USD
    "BANORTE 9534": { type: "CREDIT", currency: "MXN" }, // CC
    "MERCADO PAGO": { type: "DEBIT", currency: "MXN" },
    "NU":           { type: "DEBIT", currency: "MXN" }
  },

  /**
   * Auto-categorizes the BANK_REGISTER sheet based on RULES and Logic.
   */
  autoCategorize: function() {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName('BANK_REGISTER');
    const rulesSheet = ss.getSheetByName('RULES');
    const ui = SpreadsheetApp.getUi();
    
    if (!sheet || !rulesSheet) {
      ui.alert('⚠️ Missing BANK_REGISTER or RULES sheet.');
      return;
    }

    // 1. Get Rules & Data
    const rulesData = Utils.getSheetDataAsObj(rulesSheet);
    const lastRow = sheet.getLastRow();
    if (lastRow < 2) {
      ui.alert('Bank Register is empty.');
      return;
    }
    
    const range = sheet.getRange(2, 1, lastRow - 1, sheet.getLastColumn());
    const values = range.getValues();
    const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
    
    // 2. Map Columns
    const idx = {
      desc: headers.indexOf('DESCRIPTION'),
      cargo: headers.indexOf('Cargo'),   // Money Out
      abono: headers.indexOf('Abono'),   // Money In
      account: headers.indexOf('Account'),
      supplier: headers.indexOf('SUPPLIER'),
      category: headers.indexOf('CATEGORY'),
      type: headers.indexOf('TYPE')
    };

    if (idx.desc === -1) {
      ui.alert('❌ Error: Could not find DESCRIPTION column.');
      return;
    }

    let updates = 0;
    
    // 3. Iterate Rows
    const newValues = values.map(row => {
      // Skip if fully categorized (Optimization)
      if (row[idx.supplier] && row[idx.category] && row[idx.type]) return row;
      
      const desc = String(row[idx.desc] || '').toUpperCase();
      const accountName = String(row[idx.account] || '').trim().toUpperCase();
      const cargoVal = this.parseMoney(row[idx.cargo]);
      const abonoVal = this.parseMoney(row[idx.abono]);
      
      // Determine Direction
      const isInflow = abonoVal > 0;
      const isOutflow = cargoVal < 0 || (cargoVal > 0 && abonoVal === 0); // Cargo can be positive string
      
      // Get Account Info (Default to Debit/MXN if unknown)
      // Normalize key to match Map keys or simple lookup
      let accountInfo = { type: "DEBIT", currency: "MXN" };
      // Find matching key in map (fuzzy match or exact)
      const mapKey = Object.keys(this.ACCOUNT_MAP).find(k => accountName.includes(k));
      if (mapKey) accountInfo = this.ACCOUNT_MAP[mapKey];

      let match = null;

      // --- LOGIC LEVEL 1: STRUCTURAL RULES ---
      
      // A. Credit Card Payment Received (Inflow to Credit Card)
      // Logic: Money entering a Credit Card is a payment to reduce debt (Transfer).
      if (accountInfo.type === 'CREDIT' && isInflow) {
        match = {
          SUPPLIER_NAME: 'Credit Card Payment',
          CATEGORY: 'Credit Card Payment',
          TYPE: 'Transfer'
        };
      }
      
      // B. USD Income (Inflow to USD Account)
      // Logic: Money entering a USD account is assumed to be Export Sales.
      else if (accountInfo.currency === 'USD' && isInflow) {
         match = {
           SUPPLIER_NAME: 'Export Client', 
           CATEGORY: 'Sales 0% IVA',
           TYPE: 'Income'
         };
      }

      // --- LOGIC LEVEL 2: KEYWORD RULES (Overrides Level 1 if specific match found) ---
      if (desc) {
        const rule = rulesData.find(r => {
          const keyword = String(r.KEYWORD || '').toUpperCase();
          return keyword && desc.includes(keyword);
        });
        
        if (rule) {
           match = rule; // Rule takes precedence
        }
      }
      
      // --- LOGIC LEVEL 3: DEFAULTS (If still no match) ---
      if (!match && isInflow) {
         // If it's a deposit/SPEI and we don't know what it is -> Flag it.
         if (desc.includes('SPEI') || desc.includes('DEPOSITO') || desc.includes('ABONO')) {
             match = {
                 SUPPLIER_NAME: 'Uncategorized Inflow',
                 CATEGORY: 'Uncategorized Inflow',
                 TYPE: 'Income'
             };
         }
      }

      // Apply Match
      if (match) {
        let changed = false;
        // Only fill if empty
        if (!row[idx.supplier] && match.SUPPLIER_NAME) { row[idx.supplier] = match.SUPPLIER_NAME; changed = true; }
        if (!row[idx.category] && match.CATEGORY) { row[idx.category] = match.CATEGORY; changed = true; }
        if (!row[idx.type] && match.TYPE) { row[idx.type] = match.TYPE; changed = true; }
        if (changed) updates++;
      }

      return row;
    });

    // 4. Write Back
    if (updates > 0) {
      range.setValues(newValues);
      ui.alert(`✅ Enhanced Auto-Categorize: Updated ${updates} transactions.`);
    } else {
      ui.alert('No new categories applied.');
    }
  },

  /**
   * Helper to parse currency strings "$1,234.56" or "-$500" to floats.
   */
  parseMoney: function(val) {
    if (typeof val === 'number') return val;
    if (!val) return 0;
    // Remove '$', ',', and spaces
    const clean = String(val).replace(/[$, ]/g, '');
    return parseFloat(clean) || 0;
  }
};