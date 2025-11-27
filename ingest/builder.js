/**
 * 🏗️ THE BUILDER (Export Script) - JSON VERSION
 * Reads all JSONs from 'data_mirror/' and packs them into a single Excel file.
 * 
 * USAGE: node ingest/builder.js [output_filename]
 */

const fs = require('fs');
const path = require('path');
const XLSX = require('xlsx');

const MIRROR_DIR = path.join(__dirname, '../data_mirror');
const OUTPUT_DIR = path.join(__dirname, '../output');

function build() {
    // 1. Setup Output
    if (!fs.existsSync(OUTPUT_DIR)) {
        fs.mkdirSync(OUTPUT_DIR, { recursive: true });
    }
    
    // Default name or from arg
    const args = process.argv.slice(2);
    const filename = args[0] || 'BD_New_Version.xlsx';
    const outputPath = path.join(OUTPUT_DIR, filename);

    console.log(`\n🏗️  BUILDING EXCEL FILE FROM JSON: ${filename}`);

    const workbook = XLSX.utils.book_new();
    const files = fs.readdirSync(MIRROR_DIR).filter(f => f.endsWith('.json'));

    if (files.length === 0) {
        console.error("❌ No JSON files found in data_mirror/ to build from.");
        return;
    }

    // 2. Process Each JSON
    files.forEach(file => {
        const tabName = path.parse(file).name;
        const filePath = path.join(MIRROR_DIR, file);
        
        console.log(`  Packing ${tabName}...`);
        
        const fileContent = fs.readFileSync(filePath, 'utf8');
        const jsonData = JSON.parse(fileContent);

        // Convert JSON to Sheet
        const sheet = XLSX.utils.json_to_sheet(jsonData);
        XLSX.utils.book_append_sheet(workbook, sheet, tabName);
    });

    // 3. Write File
    XLSX.writeFile(workbook, outputPath);
    console.log(`\n✅ DONE. File saved to: ${outputPath}`);
}

build();
