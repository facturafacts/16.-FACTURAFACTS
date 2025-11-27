/**
 * 🗑️ THE SHREDDER (Ingestion Script) - JSON VERSION
 * Scans 'ingest/' for a single .xlsx file and shreds specific tabs into JSON files.
 * 
 * USAGE: node ingest/shredder.js
 */

const fs = require('fs');
const path = require('path');
const XLSX = require('xlsx');

// CONFIGURATION
const INGEST_DIR = __dirname; // Current directory (ingest/)
const OUTPUT_DIR = path.join(__dirname, '../data_mirror');
const TABS_TO_EXTRACT = [
    'CLIENTS', 
    'SUBSCRIPTIONS', 
    'BANK_REGISTER',
    'ACCT_RECONCILIATION',
    'FIXED_EXPENSES_SETUP',
    'CATALOG',
    'WORK_TRACKER'
];

// HELPER: Find the single .xlsx file
function findSourceFile() {
    const files = fs.readdirSync(INGEST_DIR).filter(file => file.endsWith('.xlsx') && !file.startsWith('~$'));
    
    if (files.length === 0) {
        throw new Error(`❌ NO SOURCE FILE: No .xlsx file found in ${INGEST_DIR}`);
    }
    if (files.length > 1) {
        throw new Error(`❌ AMBIGUOUS SOURCE: Multiple .xlsx files found (${files.join(', ')}). Please keep only one source file.`);
    }
    return path.join(INGEST_DIR, files[0]);
}

// EXECUTION
function shred() {
    try {
        const sourcePath = findSourceFile();
        const sourceFileName = path.basename(sourcePath);
        console.log(`\n🚜 STARTING INGESTION (JSON): ${sourceFileName}`);

        // Ensure output directory exists
        if (!fs.existsSync(OUTPUT_DIR)) {
            fs.mkdirSync(OUTPUT_DIR, { recursive: true });
        }

        const workbook = XLSX.readFile(sourcePath);
        const sheetNames = workbook.SheetNames;
        
        let stats = [];
        let missingCriticalTabs = [];

        TABS_TO_EXTRACT.forEach(tabName => {
            if (sheetNames.includes(tabName)) {
                console.log(`Processing ${tabName}...`);
                
                // Read Sheet
                const sheet = workbook.Sheets[tabName];
                // raw: false ensures dates and numbers are formatted, but raw: true is better for type safety if we handle it.
                // For JSON mirror, let's use raw values to preserve types (numbers as numbers).
                const jsonData = XLSX.utils.sheet_to_json(sheet, { defval: null });

                if (jsonData.length === 0) {
                    console.log(`  ⚠️  Empty Tab: ${tabName}`);
                    stats.push({ tab: tabName, rows: 0, status: 'Empty' });
                    return;
                }

                // Save to JSON
                const outputPath = path.join(OUTPUT_DIR, `${tabName}.json`);
                fs.writeFileSync(outputPath, JSON.stringify(jsonData, null, 2));
                console.log(`  ✅ Saved to ${outputPath} (${jsonData.length} rows)`);
                
                stats.push({ tab: tabName, rows: jsonData.length, status: 'Extracted' });
            } else {
                console.log(`  ⏭️  Skipping ${tabName} (Not found in Excel)`);
                stats.push({ tab: tabName, rows: 0, status: 'Missing' });
                missingCriticalTabs.push(tabName);
            }
        });

        console.log('\n📊 INGESTION SUMMARY:');
        console.table(stats);

        if (missingCriticalTabs.length > 0) {
            console.warn(`\n⚠️ WARNING: The following expected tabs were missing: ${missingCriticalTabs.join(', ')}`);
        }

    } catch (error) {
        console.error(error.message);
    }
}

shred();
