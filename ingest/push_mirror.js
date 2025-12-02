const { google } = require('googleapis');
const fs = require('fs');
const path = require('path');

// CONFIGURATION
const SPREADSHEET_ID = '1xc-Y1hTVGpnnRYUX2AdXM0lXPdfwzwWwMQxqyqPB3qY';
const SERVICE_ACCOUNT_FILE = path.join(__dirname, '../service_account.json');
const DATA_MIRROR_DIR = path.join(__dirname, '../data_mirror');

// PUSH ALL FILES in data_mirror
// const TABS_TO_PUSH = ['CLIENTS', 'SUBSCRIPTIONS', 'BANK_REGISTER', 'FIXED_EXPENSES_SETUP', 'CATALOG'];

async function push() {
  console.log('🚀 Connecting to Google Sheets for FORCE PUSH...');
  console.log('⚠️ WARNING: This will OVERWRITE the remote sheet with local data.');
  
  if (!fs.existsSync(SERVICE_ACCOUNT_FILE)) {
    console.error('❌ service_account.json not found!');
    process.exit(1);
  }

  const auth = new google.auth.GoogleAuth({
    keyFile: SERVICE_ACCOUNT_FILE,
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });

  const client = await auth.getClient();
  const sheets = google.sheets({ version: 'v4', auth: client });

  // Get all .json files in data_mirror
  const files = fs.readdirSync(DATA_MIRROR_DIR).filter(f => f.endsWith('.json'));
  const TABS_TO_PUSH = files.map(f => f.replace('.json', ''));

  console.log('📤 Pushing tabs:', TABS_TO_PUSH.join(', '));

  for (const tabName of TABS_TO_PUSH) {
    const filePath = path.join(DATA_MIRROR_DIR, `${tabName}.json`);
    
    if (!fs.existsSync(filePath)) {
      console.log(`⏩ Skipping ${tabName} (Local file not found)`);
      continue;
    }

    try {
      // 1. Read Local JSON
      const rawData = fs.readFileSync(filePath, 'utf-8');
      const jsonData = JSON.parse(rawData);

      if (jsonData.length === 0) {
        console.log(`⏩ Skipping ${tabName} (Local file is empty)`);
        continue;
      }

      // 2. Convert JSON to Arrays (Rows)
      const headers = Object.keys(jsonData[0]);
      const rows = jsonData.map(obj => headers.map(h => obj[h]));
      const values = [headers, ...rows];

      // 3. Clear Remote Sheet
      await sheets.spreadsheets.values.clear({
        spreadsheetId: SPREADSHEET_ID,
        range: tabName,
      });

      // 4. Write New Data
      await sheets.spreadsheets.values.update({
        spreadsheetId: SPREADSHEET_ID,
        range: `${tabName}!A1`,
        valueInputOption: 'RAW', // or USER_ENTERED for auto-formatting
        resource: { values },
      });

      console.log(`✅ Pushed ${tabName} (${values.length} rows)`);

    } catch (error) {
      console.error(`❌ Error pushing ${tabName}:`, error.message);
    }
  }
  
  console.log('🎉 Push Complete.');
}

push();

