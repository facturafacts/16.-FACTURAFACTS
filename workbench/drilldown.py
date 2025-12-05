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

def run_drilldown():
    bank_register = load_json('BANK_REGISTER.json')
    if not bank_register: return

    print("🔍 Drilling down on 'COMPRA ORDEN DE PAGO'...")
    
    count = 0
    for row in bank_register:
        desc = str(row.get('DESCRIPTION', '')).upper()
        
        if 'COMPRA ORDEN DE PAGO' in desc:
            count += 1
            print(f"\n[{count}] Date: {row.get('DATE')}, Amount: {row.get('Cargo')}")
            print(f"    Desc: {desc}")

if __name__ == "__main__":
    run_drilldown()


