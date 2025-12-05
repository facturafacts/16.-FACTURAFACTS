import json
import os
import pandas as pd

# PATHS
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_MIRROR = os.path.join(BASE_DIR, 'data_mirror')

def load_json(filename):
    path = os.path.join(DATA_MIRROR, filename)
    if not os.path.exists(path):
        print(f"⚠️ Missing {filename}")
        return []
    with open(path, 'r', encoding='utf-8') as f:
        return json.load(f)

def parse_money(val):
    if pd.isna(val) or val == '': return 0.0
    if isinstance(val, (int, float)): return float(val)
    clean = str(val).replace('$', '').replace(',', '').replace(' ', '')
    try:
        return float(clean)
    except:
        return 0.0

def run_simulation():
    # 1. Load Data
    bank_register = load_json('BANK_REGISTER.json')
    rules = load_json('RULES.json')
    accounts = load_json('ACCOUNTS.json') # Not strictly needed if we hardcode map, but good for reference

    if not bank_register: return

    df = pd.DataFrame(bank_register)
    
    # 2. Setup Account Map (Mirroring Apps Script)
    ACCOUNT_MAP = {
        "BANORTE 3073": {"type": "DEBIT", "currency": "MXN"},
        "BANORTE 0068": {"type": "DEBIT", "currency": "MXN"},
        "BANORTE 7717": {"type": "DEBIT", "currency": "MXN"},
        "BANORTE 2351": {"type": "DEBIT", "currency": "USD"},
        "BANORTE 9534": {"type": "CREDIT", "currency": "MXN"},
        "MERCADO PAGO": {"type": "DEBIT", "currency": "MXN"},
        "NU":           {"type": "DEBIT", "currency": "MXN"}
    }

    uncategorized_inflow = []
    uncategorized_outflow = []
    
    print(f"🔍 Analyzing {len(df)} transactions...")

    # 3. Iterate
    for index, row in df.iterrows():
        desc = str(row.get('DESCRIPTION', '')).upper()
        account_name = str(row.get('Account', '')).upper().strip()
        cargo = parse_money(row.get('Cargo', 0))
        abono = parse_money(row.get('Abono', 0))
        
        # Direction
        is_inflow = abono > 0
        is_outflow = cargo < 0 or (cargo > 0 and abono == 0)

        # Account Info
        # Fuzzy match logic from script
        acc_info = {"type": "DEBIT", "currency": "MXN"}
        for key, val in ACCOUNT_MAP.items():
            if key in account_name:
                acc_info = val
                break
        
        match = None

        # --- LEVEL 1: STRUCTURAL ---
        if acc_info['type'] == 'CREDIT' and is_inflow:
            match = "Credit Card Payment"
        elif acc_info['currency'] == 'USD' and is_inflow:
            match = "Export Client"
        
        # --- LEVEL 2: RULES ---
        if desc:
            for rule in rules:
                keyword = str(rule.get('KEYWORD', '')).upper()
                if keyword and keyword in desc:
                    match = f"Rule: {rule.get('SUPPLIER_NAME')} ({rule.get('CATEGORY')})"
                    break
        
        # --- RESULT ---
        if not match:
            if is_inflow:
                uncategorized_inflow.append({
                    "Date": row.get('DATE'),
                    "Account": account_name,
                    "Amount": abono,
                    "Description": desc
                })
            elif is_outflow:
                uncategorized_outflow.append({
                    "Date": row.get('DATE'),
                    "Account": account_name,
                    "Amount": cargo,
                    "Description": desc
                })

    # 4. Report Results
    print("\n---------------------------------------------------")
    print(f"🔴 UNCATEGORIZED OUTFLOWS (Expenses): {len(uncategorized_outflow)}")
    print("---------------------------------------------------")
    
    # Group by Description to find patterns
    out_df = pd.DataFrame(uncategorized_outflow)
    if not out_df.empty:
        # Simple frequency count of description prefixes (first 15 chars)
        out_df['ShortDesc'] = out_df['Description'].str[:20]
        summary = out_df['ShortDesc'].value_counts().head(10)
        print(summary)
        print("\n--- Top 5 Examples ---")
        print(out_df[['Date', 'Account', 'Amount', 'Description']].head(5).to_string(index=False))

    print("\n---------------------------------------------------")
    print(f"🟢 UNCATEGORIZED INFLOWS (Income): {len(uncategorized_inflow)}")
    print("---------------------------------------------------")
    
    in_df = pd.DataFrame(uncategorized_inflow)
    if not in_df.empty:
        in_df['ShortDesc'] = in_df['Description'].str[:20]
        summary = in_df['ShortDesc'].value_counts().head(10)
        print(summary)
        print("\n--- Top 5 Examples ---")
        print(in_df[['Date', 'Account', 'Amount', 'Description']].head(5).to_string(index=False))

if __name__ == "__main__":
    run_simulation()


