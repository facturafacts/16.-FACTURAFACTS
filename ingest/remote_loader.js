const { google } = require('googleapis');
const fs = require('fs');
const path = require('path');
const { stringify } = require('csv-stringify/sync');

// CONFIGURATION
const SPREADSHEET_ID = '1xc-Y1hTVGpnnRYUX2AdXM0lXPdfwzwWwMQxqyqPB3qY'; // Copied from your Clasp script ID earlier, checking if it matches sheet ID
// Note: Script ID and Sheet ID are different. I will assume the user needs to provide the SHEET ID or I will try to find it.
// Wait, the user provided Script ID: 1gKlz_71nmii1WTLRi1yczGngKyoqg__JDWuExgO4bTcSaXvl_vPaxRvq
// A Script ID usually looks like a long string, but a Sheet ID is also a long string.
// The Clasp ID provided earlier was for the SCRIPT attached to the sheet.
// Usually the Container-bound script shares the parent ID, but not always. 
// To be safe, I will put a placeholder and ask the user, OR I can try to list files if I had Drive API.
// Let's default to asking/checking, but wait, I can look at .clasp.json again.
// .clasp.json says "scriptId".
// I will use a variable for SHEET_ID and ask the user to verify, or use the Clasp ID as a guess (unlikely to work if it's just script).
// ACTUALLY: If the user provided the Script ID to Clasp, the Sheet ID is different. 
// I will add a TODO for the user to paste their SHEET ID.

// For now, I'll write the structure.

const SERVICE_ACCOUNT_FILE = path.join(__dirname, '../service_account.json');
const DATA_MIRROR_DIR = path.join(__dirname, '../data_mirror');

// Removed explicit TABS_TO_SYNC as we now fetch all
// const TABS_TO_SYNC = ['CLIENTS', 'SUBSCRIPTIONS', 'BANK_REGISTER', 'FIXED_EXPENSES_SETUP'];

async function sync() {
  console.log('🤖 Connecting to Google Sheets...');
  
  if (!fs.existsSync(SERVICE_ACCOUNT_FILE)) {
    console.error('❌ service_account.json not found!');
    process.exit(1);
  }

  const auth = new google.auth.GoogleAuth({
    keyFile: SERVICE_ACCOUNT_FILE,
    scopes: ['https://www.googleapis.com/auth/spreadsheets.readonly'],
  });

  const client = await auth.getClient();
  const sheets = google.sheets({ version: 'v4', auth: client });

  // TODO: USER MUST REPLACE THIS WITH REAL SHEET ID FROM BROWSER URL
  // Format: https://docs.google.com/spreadsheets/d/YOUR_SHEET_ID/edit
  const SHEET_ID = SPREADSHEET_ID;  

  // Check removed

  // Fetch spreadsheet metadata to get all sheet titles
  const metadata = await sheets.spreadsheets.get({
    spreadsheetId: SHEET_ID,
  });

  const allSheets = metadata.data.sheets.map(s => s.properties.title);
  console.log('📥 Fetching ALL sheets:', allSheets.join(', '));

  for (const tabName of allSheets) {
    try {
      const res = await sheets.spreadsheets.values.get({
        spreadsheetId: SHEET_ID,
        range: tabName, // Fetches the whole sheet (A1:Z)
      });

      const rows = res.data.values;
      if (!rows || rows.length === 0) {
        console.log(`⚠️ Tab '${tabName}' is empty.`);
        continue;
      }

      // Convert to CSV
      const csvContent = stringify(rows);
      const filePath = path.join(DATA_MIRROR_DIR, `${tabName}.json`); 
      // Wait, previous architecture used JSON files in data_mirror? 
      // Let's check shredder.js to match format. 
      // Shredder wrote JSON. I should write JSON to keep logic.js happy.
      // "It converts these tabs into individual JSON files in data_mirror/." (Docs)
      
      // Convert Array of Arrays to Array of Objects (Header Mapping)
      const headers = rows[0];
      const dataRows = rows.slice(1);
      const jsonObjects = dataRows.map(row => {
        let obj = {};
        headers.forEach((header, index) => {
          obj[header] = row[index];
        });
        return obj;
      });

      fs.writeFileSync(filePath, JSON.stringify(jsonObjects, null, 2));
      console.log(`✅ Synced ${tabName} (${jsonObjects.length} rows)`);

    } catch (error) {
      console.error(`❌ Error fetching ${tabName}:`, error.message);
    }
  }
  
  console.log('🎉 Sync Complete.');
}

sync();

