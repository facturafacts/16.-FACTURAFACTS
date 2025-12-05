import sys
import os
import pandas as pd
import json

# Setup Paths
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MIRROR_DIR = os.path.join(BASE_DIR, 'data_mirror')

def load_json(name):
    path = os.path.join(MIRROR_DIR, f"{name}.json")
    if not os.path.exists(path): return None
    with open(path, 'r', encoding='utf-8') as f:
        return pd.DataFrame(json.load(f))

def save_json(name, df):
    path = os.path.join(MIRROR_DIR, f"{name}.json")
    data = df.to_dict(orient='records')
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
    print(f"💾 Saved {name} to {path}")

def run_categorization():
    print("🚀 Starting Auto-Categorizer...")
    
    # Load Data
    df_bank = load_json('BANK_REGISTER')
    df_suppliers = load_json('SUPPLIERS')
    
    if df_bank is None or df_suppliers is None:
        print("❌ Error: Missing BANK_REGISTER or SUPPLIERS data.")
        return

    # Initialize Columns if missing
    if 'SUPPLIER' not in df_bank.columns: df_bank['SUPPLIER'] = ''
    if 'CATEGORY' not in df_bank.columns: df_bank['CATEGORY'] = ''
    if 'TYPE' not in df_bank.columns: df_bank['TYPE'] = ''
    if 'NOTES' not in df_bank.columns: df_bank['NOTES'] = ''

    # Build Rules from SUPPLIERS table
    # We assume the NAME in Suppliers table is the keyword we want to match
    # In a real system, we might want a separate 'MATCH_STRING' column, but let's start simple.
    
    # Hardcoded System Rules (High Priority)
    system_rules = [
        {'keyword': 'PAGO DE TARJETA', 'cat': 'Credit Card Payment', 'sup': 'Internal Transfer', 'type': 'TRANSFER'},
        {'keyword': 'TRASPASO', 'cat': 'Transfer', 'sup': 'Internal Transfer', 'type': 'TRANSFER'},
        {'keyword': 'STRIPE', 'cat': 'Sales', 'sup': 'Stripe', 'type': 'INCOME'}
    ]

    count = 0
    
    # Iterate through rows
    for i, row in df_bank.iterrows():
        # Skip if already categorized (Safety)
        if row['CATEGORY'] and row['CATEGORY'] != 'Uncategorized':
            continue
            
        desc = str(row['DESCRIPTION']).upper()
        
        match_found = False
        
        # 1. Check System Rules
        for rule in system_rules:
            if rule['keyword'] in desc:
                df_bank.at[i, 'CATEGORY'] = rule['cat']
                df_bank.at[i, 'SUPPLIER'] = rule['sup']
                df_bank.at[i, 'TYPE'] = rule['type']
                match_found = True
                break
        
        if match_found:
            count += 1
            continue

        # 2. Check Supplier List
        if df_suppliers is not None:
            for _, s_row in df_suppliers.iterrows():
                sup_name = str(s_row['NAME'])
                if sup_name.upper() in desc:
                    df_bank.at[i, 'SUPPLIER'] = sup_name
                    df_bank.at[i, 'CATEGORY'] = s_row['DEFAULT_CATEGORY']
                    df_bank.at[i, 'TYPE'] = 'EXPENSE' # Default
                    match_found = True
                    count += 1
                    break
    
    print(f"✅ Auto-Categorized {count} transactions.")
    
    # Save Result
    save_json('BANK_REGISTER', df_bank)

if __name__ == "__main__":
    run_categorization()









