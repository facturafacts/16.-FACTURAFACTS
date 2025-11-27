/**
 * 🛠️ V4 DATA ENRICHMENT (One-Off)
 * 
 * Actions:
 * 1. Set Exchange Rate for today (Approx 20.50 MXN/USD).
 * 2. Fill missing Phones with 'n/a'.
 */

const fs = require('fs');
const path = require('path');

const MIRROR_DIR = path.join(__dirname, '../data_mirror');

// CONSTANTS
const TODAY_EXCHANGE_RATE = 20.50; // Fallback/Approximate for Nov 2025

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
    console.log("Enriching SUBSCRIPTIONS...");
    let data = load('SUBSCRIPTIONS');

    if (data.length === 0) return;

    const updatedData = data.map(row => {
        let rate = row.EXCHANGE_RATE;
        
        // Logic: If USD, use rate. If MXN, use 1.
        if (row.CURRENCY === 'USD') {
            rate = TODAY_EXCHANGE_RATE;
        } else if (row.CURRENCY === 'MXN') {
            rate = 1;
        }

        return {
            ...row,
            EXCHANGE_RATE: rate
        };
    });

    save('SUBSCRIPTIONS', updatedData);
}

function updateClients() {
    console.log("Enriching CLIENTS...");
    let data = load('CLIENTS');
    
    const updatedData = data.map(row => {
        let phone = row.PHONE;
        
        // Check for various "empty" states
        if (phone === undefined || phone === null || phone === '' || String(phone).trim() === '') {
            phone = 'n/a';
        }

        return {
            ...row,
            PHONE: phone
        };
    });

    save('CLIENTS', updatedData);
}

function run() {
    updateSubscriptions();
    updateClients();
    console.log("✅ Enrichment Complete.");
}

run();




