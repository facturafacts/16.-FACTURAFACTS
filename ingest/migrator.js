const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');

// Enhanced migration: Add multiple new columns and output each sheet as a separate CSV file.
function migrateSchema(inputPath, outputDir, newColumns, sheetNames) {
  const workbook = XLSX.readFile(inputPath);

  // Ensure output directory exists
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  sheetNames.forEach(sheetName => {
    const sheet = workbook.Sheets[sheetName];
    if (!sheet) {
      console.error(`Sheet "${sheetName}" not found in ${inputPath}. Available sheets: ${Object.keys(workbook.Sheets).join(', ')}`);
      return;
    }
    const data = XLSX.utils.sheet_to_json(sheet, { header: 1 });

    if (data.length === 0) {
      // If sheet is empty, create a header row with the new columns
      data.push(newColumns);
    } else {
      // Add new columns to the existing header
      newColumns.forEach(col => data[0].push(col));
      // Add empty values for the new columns in all data rows
      for (let i = 1; i < data.length; i++) {
        newColumns.forEach(() => data[i].push(''));
      }
    }

    // Create a new sheet from the modified data and convert it to CSV
    const newSheet = XLSX.utils.aoa_to_sheet(data);
    const csvOutput = XLSX.utils.sheet_to_csv(newSheet);
    
    // Define the output path and write the file
    const outputFilePath = path.join(outputDir, `${sheetName}.csv`);
    fs.writeFileSync(outputFilePath, csvOutput);
    console.log(`Successfully migrated sheet "${sheetName}" to ${outputFilePath}`);
  });
}

// Usage: node migrator.js <input_file> <output_directory> "<col1>,<col2>" "<sheet1>,<sheet2>"
const args = process.argv.slice(2);
const newColumns = args[2] ? args[2].split(',') : ['NEW_COLUMN'];
const sheetNames = args[3] ? args[3].split(',') : ['Sheet1'];
migrateSchema(args[0], args[1], newColumns, sheetNames);
