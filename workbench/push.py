import gspread
import os
import json
import pandas as pd

# CONFIGURATION
# Your Spreadsheet ID (Updated from previous turn context if available, otherwise using the one from sync.py)
SPREADSHEET_ID = '1IFl4oBFhPpIvzXwZiq7P1Za5cqeoXcBo' # This was the ID you used for the Drop Folder, wait. 
# The user provided '1IFl4oBFhPpIvzXwZiq7P1Za5cqeoXcBo' as the DROP FOLDER ID.
# The Spreadsheet ID is usually different. 
# Let me check sync.py again: '1xc-Y1hTVGpnnRYUX2AdXM0lXPdfwzwWwMQxqyqPB3qY'
# I'll use the one from sync.py as it's likely the sheet ID.

SPREADSHEET_ID = '1xc-Y1hTVGpnnRYUX2AdXM0lXPdfwzwWwMQxqyqPB3qY'

SERVICE_ACCOUNT_FILE = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'service_account.json')
DATA_MIRROR_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'data_mirror')

def connect():
    if not os.path.exists(SERVICE_ACCOUNT_FILE):
        print('❌ service_account.json not found!')
        return None
    try:
        gc = gspread.service_account(filename=SERVICE_ACCOUNT_FILE)
        return gc.open_by_key(SPREADSHEET_ID)
    except Exception as e:
        print(f"❌ Connection Error: {e}")
        return None

def push_to_sheet(sheet_name, json_filename):
    sh = connect()
    if not sh: return

    print(f"🚀 Pushing {json_filename} to Tab '{sheet_name}'...")
    
    # 1. Load JSON
    file_path = os.path.join(DATA_MIRROR_DIR, json_filename)
    if not os.path.exists(file_path):
        print(f"❌ File not found: {file_path}")
        return

    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            data = json.load(f)
    except Exception as e:
        print(f"❌ Error reading JSON: {e}")
        return

    if not data:
        print("⚠️ JSON is empty. Skipping.")
        return

    # 2. Prepare Data for Sheets
    df = pd.DataFrame(data)
    # Replace NaN with empty string
    df = df.fillna('')
    
    # Headers
    headers = df.columns.tolist()
    # Values
    values = df.values.tolist()
    
    # Combine
    all_data = [headers] + values

    # 3. Get or Create Worksheet
    try:
        ws = sh.worksheet(sheet_name)
        # Clear existing
        ws.clear()
    except gspread.WorksheetNotFound:
        print(f"   - Creating new sheet: {sheet_name}")
        ws = sh.add_worksheet(title=sheet_name, rows=len(all_data)+10, cols=len(headers))

    # 4. Write Data
    try:
        ws.update(range_name='A1', values=all_data)
        print(f"✅ Success! Wrote {len(values)} rows to {sheet_name}.")
        
        # Optional: Format Header
        ws.format("A1:Z1", {"textFormat": {"bold": True}, "backgroundColor": {"red": 0.05, "green": 0.12, "blue": 0.18}, "horizontalAlignment": "CENTER", "foregroundColor": {"red": 1, "green": 1, "blue": 1}})
        
    except Exception as e:
        print(f"❌ Write Error: {e}")

def main():
    # Push CATALOG
    push_to_sheet('CATALOG', 'CATALOG.json')
    
    # Push RULES (formerly SUPPLIERS)
    push_to_sheet('RULES', 'RULES.json')

if __name__ == '__main__':
    main()
