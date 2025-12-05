import sys
import os
import json
import pandas as pd
import numpy as np

# -- MINI MANAGER --
MIRROR_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'data_mirror')

def load(table_name):
    path = os.path.join(MIRROR_DIR, f"{table_name}.json")
    if not os.path.exists(path): return None
    try:
        with open(path, 'r', encoding='utf-8') as f:
            return pd.DataFrame(json.load(f))
    except:
        return None
# ------------------

def excel_date_to_datetime(serial):
    if pd.isnull(serial) or serial == '': return None
    try:
        return pd.to_datetime('1899-12-30') + pd.to_timedelta(serial, unit='D')
    except:
        return None

def run():
    print("🚀 Loading Data Mirror (Direct Mode)...")
    
    df_bank = load('BANK_REGISTER')

    if df_bank is None:
        print("❌ BANK_REGISTER.json not found!")
        return

    print(f"📥 Loaded {len(df_bank)} transactions.")

    # --- 1. PRE-PROCESSING ---
    df_bank['DATE_OBJ'] = df_bank['DATE'].apply(excel_date_to_datetime)
    df_bank['withdrawal'] = pd.to_numeric(df_bank['withdrawal'], errors='coerce').fillna(0)
    df_bank['deposit'] = pd.to_numeric(df_bank['deposit'], errors='coerce').fillna(0)
    df_bank['saldo'] = pd.to_numeric(df_bank['saldo'], errors='coerce').fillna(0)
    
    # Net Amount
    df_bank['AMOUNT'] = df_bank['deposit'] + df_bank['withdrawal']

    # Initialize Columns
    if 'CATEGORY' not in df_bank.columns: df_bank['CATEGORY'] = 'Uncategorized'
    if 'SUPPLIER' not in df_bank.columns: df_bank['SUPPLIER'] = 'Unknown'
    if 'TYPE' not in df_bank.columns: df_bank['TYPE'] = 'Expense'

    # --- 2. AUTO-CATEGORIZER ---
    print("\n🤖 Running Auto-Categorizer...")
    
    rules = [
        {'keyword': 'UBER', 'cat': 'Travel', 'sup': 'Uber', 'type': 'Expense'},
        {'keyword': 'AMAZON', 'cat': 'Office Supplies', 'sup': 'Amazon', 'type': 'Expense'},
        {'keyword': 'GAS', 'cat': 'Fuel', 'sup': 'Gas Station', 'type': 'Expense'},
        {'keyword': 'CFE', 'cat': 'Utilities', 'sup': 'CFE', 'type': 'Expense'},
        {'keyword': 'STRIPE', 'cat': 'Sales', 'sup': 'Stripe', 'type': 'Income'}, 
        {'keyword': 'PAGO DE TARJETA', 'cat': 'Credit Card Payment', 'sup': 'Internal', 'type': 'TRANSFER'},
        {'keyword': 'TRASPASO', 'cat': 'Transfer', 'sup': 'Internal', 'type': 'TRANSFER'}
    ]

    count = 0
    for i, row in df_bank.iterrows():
        desc = str(row['DESCRIPTION']).upper()
        amount = row['AMOUNT']
        
        for rule in rules:
            if rule['keyword'] in desc:
                df_bank.at[i, 'CATEGORY'] = rule['cat']
                df_bank.at[i, 'SUPPLIER'] = rule['sup']
                
                if rule['type'] == 'Income' and amount > 0:
                    df_bank.at[i, 'TYPE'] = 'INCOME'
                elif rule['type'] == 'TRANSFER':
                     df_bank.at[i, 'TYPE'] = 'TRANSFER'
                else:
                     df_bank.at[i, 'TYPE'] = 'EXPENSE'
                
                count += 1
                break

    print(f"✅ Categorized {count} transactions.")
    
    # --- 3. P&L REPORT ---
    print("\n💰 Profit & Loss (Snapshot):")
    
    # Filter Transfers
    pl_df = df_bank[df_bank['TYPE'] != 'TRANSFER']
    
    # Group by Category
    summary = pl_df.groupby('CATEGORY')['AMOUNT'].sum().sort_values()
    print(summary.to_markdown())

    total_income = pl_df[pl_df['AMOUNT'] > 0]['AMOUNT'].sum()
    total_expense = pl_df[pl_df['AMOUNT'] < 0]['AMOUNT'].sum()
    
    print(f"\nTotal Income:  ${total_income:,.2f}")
    print(f"Total Expense: ${total_expense:,.2f}")
    print(f"Net Flow:      ${total_income + total_expense:,.2f}")

    # --- 4. RECONCILIATION ---
    target_acc = 3073
    print(f"\n🏦 Account {target_acc} Check:")
    acc_df = df_bank[df_bank['Account'] == target_acc].sort_values('DATE_OBJ')
    
    if not acc_df.empty:
        last_row = acc_df.iloc[-1]
        final_saldo = last_row['saldo']
        total_activity = acc_df['AMOUNT'].sum()
        implied_start = final_saldo - total_activity
        
        print(f"   Final Balance:  ${final_saldo:,.2f}")
        print(f"   Total Activity: ${total_activity:,.2f}")
        print(f"   Implied Start:  ${implied_start:,.2f}")
    else:
        print("   No data found for this account.")

if __name__ == "__main__":
    run()
