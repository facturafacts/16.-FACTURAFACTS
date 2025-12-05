import pandas as pd
import json
import os

# Path to the data_mirror directory
MIRROR_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'data_mirror')

def load(table_name):
    """
    Loads a JSON file from data_mirror into a Pandas DataFrame.
    Usage: df = load('SUBSCRIPTIONS')
    """
    file_path = os.path.join(MIRROR_DIR, f"{table_name}.json")
    if not os.path.exists(file_path):
        print(f"❌ File not found: {file_path}")
        return None
    
    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            data = json.load(f)
        
        if not data:
            print(f"⚠️  File is empty: {table_name}")
            return pd.DataFrame()

        df = pd.DataFrame(data)
        print(f"✅ Loaded {table_name} ({len(df)} rows)")
        return df
    except Exception as e:
        print(f"❌ Error loading {table_name}: {e}")
        return None

def save(table_name, df):
    """
    Saves a Pandas DataFrame back to the data_mirror JSON file.
    Usage: save('SUBSCRIPTIONS', df)
    """
    file_path = os.path.join(MIRROR_DIR, f"{table_name}.json")
    
    try:
        # Convert DataFrame to list of dicts
        data = df.to_dict(orient='records')
        
        with open(file_path, 'w', encoding='utf-8') as f:
            json.dump(data, f, indent=2, ensure_ascii=False)
            
        print(f"💾 Saved {table_name} to {file_path}")
    except Exception as e:
        print(f"❌ Error saving {table_name}: {e}")

def list_tables():
    """Lists available tables in data_mirror."""
    if not os.path.exists(MIRROR_DIR): return []
    files = [f.replace('.json', '') for f in os.listdir(MIRROR_DIR) if f.endswith('.json')]
    return files









