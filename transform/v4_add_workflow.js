/**
 * 🛠️ V4 WORKFLOW ADDITION (One-Off)
 * 
 * Action: Ensures WORK_TRACKER exists in the mirror so it gets built into the Excel file.
 */

const fs = require('fs');
const path = require('path');

const MIRROR_DIR = path.join(__dirname, '../data_mirror');
const WORK_TRACKER_PATH = path.join(MIRROR_DIR, 'WORK_TRACKER.json');

function ensureWorkTracker() {
    if (fs.existsSync(WORK_TRACKER_PATH)) {
        console.log("✅ WORK_TRACKER.json already exists.");
        return;
    }

    console.log("⚠️ WORK_TRACKER.json missing. Creating empty placeholder...");
    
    // Create a basic structure with headers but no data, or just an empty array if handled by builder
    // Based on Docs: ID, TYPE, CLIENT, MONTH, YEAR, DEADLINE, DELEGATE, [STEPS]...
    // We'll populate it with one dummy row or just empty structure if we want headers.
    // However, for now, an empty array is safe to start.
    
    const placeholder = []; 
    
    fs.writeFileSync(WORK_TRACKER_PATH, JSON.stringify(placeholder, null, 2));
    console.log("💾 Created WORK_TRACKER.json");
}

ensureWorkTracker();



