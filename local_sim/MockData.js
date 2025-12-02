/**
 * 🧪 MOCK DATA - "The Digital Twin"
 * This file simulates the Google Sheets data for local testing.
 */

const CLIENTS = [
  { ID: "C-001", LEGAL_NAME: "Daniel Payro", STATUS: "Active" },
  { ID: "C-002", LEGAL_NAME: "Yasser Yussif", STATUS: "Active" },
  { ID: "C-005", LEGAL_NAME: "Jason Alton", STATUS: "Inactive" } // Should be skipped
];

const SUBSCRIPTIONS = [
  { 
    SUB_ID: "S-101", 
    CLIENT_ID: "C-001", 
    SERVICE: "Resico MX", 
    FREQ: "Monthly", 
    STAT: "Active",
    FEE: 1000,
    LEAD_STAFF: "Tere",
    STEPS: { INF: true, CAL: true, LIN: false, ACC: false, FIN: true }
  },
  { 
    SUB_ID: "S-102", 
    CLIENT_ID: "C-002", 
    SERVICE: "Resico MX", 
    FREQ: "Monthly", 
    STAT: "Active", 
    FEE: 1200,
    LEAD_STAFF: "Tere",
    STEPS: { INF: true, CAL: true, LIN: true, ACC: true, FIN: true }
  },
  { 
    SUB_ID: "S-105", 
    CLIENT_ID: "C-005", 
    SERVICE: "Advisory", 
    FREQ: "Monthly", 
    STAT: "Inactive", // Should not generate
    FEE: 0,
    LEAD_STAFF: "N/A",
    STEPS: { INF: false, CAL: false }
  },
  {
    SUB_ID: "S-200",
    CLIENT_ID: "C-001",
    SERVICE: "Annual Decl",
    FREQ: "Yearly",
    STAT: "Active",
    NEXT_DUE: "Mar 2025", // Should only generate if current month is March
    STEPS: { INF: false, CAL: true }
  }
];

module.exports = { CLIENTS, SUBSCRIPTIONS };









