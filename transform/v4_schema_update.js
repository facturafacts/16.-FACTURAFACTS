/**
 * 🛠️ V4 SCHEMA UPDATE SCRIPT (Transformation)
 * 
 * Goal: Align the Data Mirror with the V4 Schema defined in ARCHITECTURE_AND_STATUS.md.
 * Action: Adds CURRENCY, EXCHANGE_RATE, UNDECIDED placeholders to Subscriptions.
 *         Adds PHONE, EMAIL etc to Clients if missing.
 */

const fs = require('fs');
const path = require('path');

const MIRROR_DIR = path.join(__dirname, '../data_mirror');

// Load JSON helper
const load = (name) => {
    const p = path.join(MIRROR_DIR, `${name}.json`);
    if (!fs.existsSync(p)) return [];
    return JSON.parse(fs.readFileSync(p, 'utf8'));
};

// Save JSON helper
const save = (name, data) => {
    const p = path.join(MIRROR_DIR, `${name}.json`);
    fs.writeFileSync(p, JSON.stringify(data, null, 2));
    console.log(`  💾 Updated ${name}.json`);
};

function updateSubscriptions() {
    console.log("Transforming SUBSCRIPTIONS...");
    let data = load('SUBSCRIPTIONS');

    if (data.length === 0) return;

    const updatedData = data.map(row => {
        // Remove the accidentally created empty columns from previous CSV attempts if any exist
        // (JSON usually ignores truly empty keys unless they were "" keys)
        
        // Align with Schema:
        // 'SUB_ID', 'CLIENT_ID', 'SERVICE', 'FEE', 'CURRENCY', 'EXCHANGE_RATE', 'COST', ...
        
        return {
            SUB_ID: row.SUB_ID,
            CLIENT_ID: row.CLIENT_ID,
            SERVICE: row.SERVICE,
            FEE: row.FEE,
            
            // New / Explicit Fields
            CURRENCY: row.CURRENCY || 'MXN', // Default to MXN if missing
            EXCHANGE_RATE: row.EXCHANGE_RATE || '', 
            
            COST: row.COST,
            FREQUENCY: row.FREQUENCY,
            STATUS: row.STATUS,
            NEXT_DUE: row.NEXT_DUE,
            LEAD_STAFF: row.LEAD_STAFF,
            
            // Steps
            INFORMACION: row.INFORMACION,
            DETERMINACION: row.DETERMINACION,
            POLIZAS: row.POLIZAS,
            DRIVE: row.DRIVE,
            FACTURA: row.FACTURA,
            
            // Placeholders
            UNDECIDED_1: '',
            UNDECIDED_2: '',
            UNDECIDED_3: '',
            UNDECIDED_4: ''
        };
    });

    save('SUBSCRIPTIONS', updatedData);
}

function updateClients() {
    console.log("Transforming CLIENTS...");
    let data = load('CLIENTS');
    
    // Based on our previous cleanup, CLIENTS.json should already have keys like LEGAL_NAME, EMAIL, etc.
    // We just ensure they exist for all rows.
    
    const updatedData = data.map(row => ({
        ID: row.ID,
        LEGAL_NAME: row.LEGAL_NAME || row['Legal Name'] || '',
        RFC: row.RFC,
        EMAIL: row.EMAIL || row['Email'] || '',
        PHONE: row.PHONE || row['Phone'] || '',
        FOLDER_URL: row.FOLDER_URL || row['Folder URL'] || ''
    }));

    save('CLIENTS', updatedData);
}

function run() {
    updateSubscriptions();
    updateClients();
    console.log("✅ Transformation Complete.");
}

run();







