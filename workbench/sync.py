import gspread
import os
import json
import pandas as pd

# CONFIGURATION
SPREADSHEET_ID = '1xc-Y1hTVGpnnRYUX2AdXM0lXPdfwzwWwMQxqyqPB3qY'
SERVICE_ACCOUNT_FILE = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'service_account.json')
DATA_MIRROR_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'data_mirror')

def sync():
    print('🤖 Connecting to Google Sheets (Python/gspread)...')
    
    if not os.path.exists(SERVICE_ACCOUNT_FILE):
        print('❌ service_account.json not found!')
        return

    try:
        gc = gspread.service_account(filename=SERVICE_ACCOUNT_FILE)
        sh = gc.open_by_key(SPREADSHEET_ID)
        
        # Get all worksheets
        worksheets = sh.worksheets()
        print(f"📥 Found {len(worksheets)} sheets.")

        for ws in worksheets:
            title = ws.title
            if title == 'RAW_IMPORT': continue
            
            print(f"   - Fetching {title}...", end='')
            
            try:
                # Get all records as a list of dictionaries
                records = ws.get_all_records()
                
                if not records:
                    print(" ⚠️ Empty.")
                    continue

                # Save to JSON
                file_path = os.path.join(DATA_MIRROR_DIR, f"{title}.json")
                with open(file_path, 'w', encoding='utf-8') as f:
                    json.dump(records, f, indent=2, ensure_ascii=False)
                
                print(f" ✅ Saved ({len(records)} rows).")
                
            except Exception as e:
                print(f" ❌ Error: {e}")

        print('🎉 Sync Complete.')

    except Exception as e:
        print(f"❌ Fatal Error: {e}")

if __name__ == '__main__':
    sync()

