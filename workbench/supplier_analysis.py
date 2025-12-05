import json
import pandas as pd
import re
from collections import Counter

def analyze_suppliers():
    # 1. Load Data
    try:
        with open('data_mirror/BANK_REGISTER.json', 'r', encoding='utf-8') as f:
            data = json.load(f)
    except FileNotFoundError:
        print("❌ Error: BANK_REGISTER.json not found.")
        return

    df = pd.DataFrame(data)
    
    # 2. Extract Descriptions
    if 'DESCRIPTION' not in df.columns:
        print("❌ Error: DESCRIPTION column missing.")
        return
    
    # Filter out empty descriptions
    descriptions = df['DESCRIPTION'].dropna().tolist()
    
    # 3. Cleaning & Normalization
    # Common bank noise to ignore
    noise_patterns = [
        r'SPEI RECIBIDO', r'COMPRA ORDEN DE PAGO', r'RETIRO DE EFECTIVO', 
        r'BCO:\d+', r'RFC:\s?[A-Z0-9]+', r'REFERENCIA', r'CLABE', 
        r'HORA LIQ:', r'CVE RASTREO', r'DE LA CUENTA', r'PAGO REFERENCIADO',
        r'TRASPASO', r'DEPOSITO DE CUENTA', r'IMPUESTO DEPOSITO'
    ]
    
    clean_descs = []
    for desc in descriptions:
        clean_d = desc.upper()
        for pattern in noise_patterns:
            clean_d = re.sub(pattern, '', clean_d)
        # Remove dates/numbers/symbols
        clean_d = re.sub(r'[^A-Z\s]', ' ', clean_d) 
        clean_d = re.sub(r'\s+', ' ', clean_d).strip()
        if len(clean_d) > 3: # Ignore tiny strings
            clean_descs.append(clean_d)

    # 4. Word Frequency (Unigrams & Bigrams)
    # Helps find "UBER" (1 word) vs "MERCADO LIBRE" (2 words)
    
    words = []
    for d in clean_descs:
        words.extend(d.split())
        
    word_counts = Counter(words).most_common(30)
    
    print("\n🔍 TOP 30 FREQUENT TERMS (Potential Suppliers):")
    print("-" * 40)
    for word, count in word_counts:
        print(f"{word}: {count}")
        
    # 5. Smart Grouping Suggestion
    # Let's try to group descriptions by these top keywords
    print("\n💡 SUGGESTED SUPPLIER MAPPING:")
    print("-" * 40)
    
    suggestions = {}
    
    # Defined Keywords to look for (based on common bank patterns)
    known_patterns = {
        'AMAZON': ['AMAZON', 'AMZN'],
        'UBER': ['UBER'],
        'MERCADO PAGO/LIBRE': ['MERPAGO', 'MERCADOLIBRE'],
        'GOOGLE': ['GOOGLE'],
        'PAYPAL': ['PAYPAL'],
        'STRIPE': ['STRIPE'],
        'CFE': ['CFE', 'SUMINISTRO'],
        'GASOLINE': ['GASOL', 'GAS'],
        'RESTAURANT': ['REST', 'TACO', 'FOOD', 'CAFE', 'PIZZA'],
        'OXXO': ['OXXO'],
        'BANORTE': ['BANORTE', 'COMISION'],
        'TRANSFER': ['TRASPASO', 'SPEI', 'TERCEROS', 'BANCA DIGITAL'],
        'CURSOR': ['CURSOR'],
        'OPENROUTER': ['OPENROUTER'],
        'GODADDY': ['GODADDY'],
        'SPOTIFY': ['SPOTIFY'],
        'FRUTERIA': ['FRUTERIA', 'SALGADO']
    }
    
    found_suppliers = Counter()
    
    for desc in df['DESCRIPTION'].dropna():
        desc_upper = desc.upper()
        matched = False
        for supplier, keywords in known_patterns.items():
            if any(k in desc_upper for k in keywords):
                found_suppliers[supplier] += 1
                matched = True
                break
        if not matched:
            # If matched nothing, maybe it's a unique supplier?
            pass

    for supp, count in found_suppliers.most_common():
        print(f"✅ {supp}: found {count} times")

if __name__ == "__main__":
    analyze_suppliers()



