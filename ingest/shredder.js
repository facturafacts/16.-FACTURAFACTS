/**
 * 🗑️ THE SHREDDER (Ingestion Script)
 * Reads the Master Excel file and shreds specific tabs into raw CSVs.
 * 
 * USAGE: node ingest/shredder.js
 */

const fs = require('fs');
const path = require('path');
const XLSX = require('xlsx');
const { stringify } = require('csv-stringify/sync');

// CONFIGURATION
const SOURCE_FILE = '02. BD_V2.xlsx';
const OUTPUT_DIR = 'data_mirror';
const TABS_TO_EXTRACT = [
    'CLIENTS', 
    'SUBSCRIPTIONS', 
    'BANK_REGISTER',
    'ACCT_RECONCILIATION',
    'FIXED_EXPENSES_SETUP', // Added new tab
    'CATALOG'
];

// EXECUTION
function shred() {
    console.log(`\n🚜 STARTING INGESTION: ${SOURCE_FILE}`);

    if (!fs.existsSync(SOURCE_FILE)) {
        console.error(`❌ ERROR: Source file '${SOURCE_FILE}' not found.`);
        return;
    }

    const workbook = XLSX.readFile(SOURCE_FILE);
    const sheetNames = workbook.SheetNames;
    console.log(`Found Tabs: [${sheetNames.join(', ')}]`);

    let stats = [];

    TABS_TO_EXTRACT.forEach(tabName => {
        if (sheetNames.includes(tabName)) {
            console.log(`Processing ${tabName}...`);
            
            // Read Sheet
            const sheet = workbook.Sheets[tabName];
            const jsonData = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });

            if (jsonData.length === 0) {
                console.log(`  ⚠️  Empty Tab: ${tabName}`);
                return;
            }

            // Convert to CSV
            const csvContent = stringify(jsonData);
            const outputPath = path.join(OUTPUT_DIR, `${tabName}.csv`);
            
            fs.writeFileSync(outputPath, csvContent);
            console.log(`  ✅ Saved to ${outputPath} (${jsonData.length} rows)`);
            
            stats.push({ tab: tabName, rows: jsonData.length, status: 'Extracted' });
        } else {
            console.log(`  ⏭️  Skipping ${tabName} (Not found in Excel)`);
            stats.push({ tab: tabName, rows: 0, status: 'Missing' });
        }
    });

    console.log('\n📊 INGESTION SUMMARY:');
    console.table(stats);
}

shred();
