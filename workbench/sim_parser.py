import pandas as pd
import re

# The raw text provided by the user
raw_text = """
30 de noviembre
Disponible
$
0
,
31
Transferencia enviada
Yasser Yussif nU
-
$
355
,
00
19:42
Acreditación Préstamo Personal
Línea de Crédito
$
355
,
00
19:42
Transferencia enviada
Yasser Yussif nU
-
$
1,090
,
00
13:15
Acreditación de Dinero Plus
Créditos
$
1,090
,
00
13:13
26 de noviembre
Saldo del día
$
0
,
31
Transferencia enviada
Yasser Yussif nU
-
$
1,800
,
00
19:46
Transferencia recibida
DANTE GABRIEL AVILES AVILES
$
1,800
,
00
19:21
25 de noviembre
Saldo del día
$
0
,
31
Transferencia enviada
Yasser Yussif nU
-
$
558
,
00
17:12
Transferencia enviada
Gabriela
-
$
950
,
00
07:05
Transferencia recibida
YASSER YUSSIF GONZALEZ
$
1,500
,
00
07:04
24 de noviembre
Saldo del día
$
8
,
31
Transferencia enviada
Yasser Yussif nU
-
$
3,500
,
00
17:51
Transferencia recibida
YASSER Yussif Gonzalez
$
3,500
,
00
17:51
22 de noviembre
Saldo del día
$
8
,
31
Transferencia enviada
Eufelia Barreras Nava
-
$
3,000
,
00
16:12
Transferencia recibida
YASSER Yussif Gonzalez
$
3,000
,
00
14:09
21 de noviembre
Saldo del día
$
8
,
31
Transferencia enviada
Yasser Yussif nU
-
$
2,900
,
00
10:03
Transferencia enviada
Valle Hermanos
-
$
13,782
,
62
08:39
20 de noviembre
Saldo del día
$
16,690
,
93
Transferencia enviada
Brian Eloy Denami Trillo
-
$
250
,
00
22:49
Transferencia enviada
Yasser Yussif nU
-
$
3,000
,
00
19:40
18 de noviembre
Saldo del día
$
19,940
,
93
Liberación de dinero
$
2,437
,
84
22:50
Liberación de dinero
$
67
,
16
22:35
Liberación de dinero
$
67
,
16
21:57
"""

def parse_raw_dump(text, year="2025"):
    lines = [line.strip() for line in text.split('\n') if line.strip()]
    
    data = []
    current_date = None
    
    # Mapping Spanish months to numbers
    months = {
        "enero": "01", "febrero": "02", "marzo": "03", "abril": "04", "mayo": "05", "junio": "06",
        "julio": "07", "agosto": "08", "septiembre": "09", "octubre": "10", "noviembre": "11", "diciembre": "12"
    }
    
    # Regex to identify date lines: "DD de month"
    date_pattern = r"^(\d{1,2}) de (enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)$"
    
    i = 0
    while i < len(lines):
        line = lines[i]
        
        # 1. DATE DETECTION
        date_match = re.match(date_pattern, line.lower())
        if date_match:
            day, month_name = date_match.groups()
            month_num = months[month_name]
            # Format: DD/MMM/YYYY (using standard abbreviations or numbers)
            # Let's stick to DD/MM/YYYY for consistency with typical pandas parsing or the sheet
            # The sheet seems to use "28/nov/2025" or "01/dic/2025". 
            # Let's try to match the sheet format roughly: "DD/Mon/YYYY" or just store as proper string.
            # We'll use DD/MM/YYYY for simplicity in simulation.
            current_date = f"{day.zfill(2)}/{month_num}/{year}"
            i += 1
            continue
            
        # 2. IGNORE BALANCE LINES
        # Usually "Disponible" or "Saldo del día" followed by an amount structure
        if line in ["Disponible", "Saldo del día"]:
            i += 1
            # Consume everything that looks like money until we hit a new block or date
            while i < len(lines):
                curr = lines[i]
                # Stop if we see a date
                if re.match(date_pattern, curr.lower()):
                    break
                # Stop if we see a known transaction start keyword
                if curr in ["Transferencia enviada", "Transferencia recibida", "Acreditación Préstamo Personal", "Acreditación de Dinero Plus", "Liberación de dinero"]:
                    break
                
                # Otherwise, if it looks like money parts, consume it
                # Money parts: $, -, ,, numbers, time (XX:XX)
                if curr in ["$", "-", ","] or re.match(r"^[\d,\.]+$", curr) or ":" in curr:
                    i += 1
                else:
                    # Found something unknown? Safe to stop consumption?
                    # If it's text like "Yasser...", we should stop.
                    break
            continue

        # 3. TRANSACTION PARSING
        # We are at the start of a transaction block.
        # Common starts: "Transferencia enviada", "Transferencia recibida", "Liberación de dinero", "Acreditación..."
        
        trans_type_desc = line
        description = trans_type_desc
        
        # Check if next line is a "Subject" (Who) or part of amount
        # If next line is "-", "$", or digit, it's likely no subject (e.g. Liberación de dinero)
        # If next line is text, it's the subject.
        
        subject = ""
        next_idx = i + 1
        if next_idx < len(lines):
            next_line = lines[next_idx]
            # If NOT amount part (looser check for amount start)
            # Amount start can be "-", "$", or a number (even with comma)
            is_amount_start = (next_line in ["-", "$", ","] or 
                             re.match(r"^[\d,\.]+$", next_line))
            
            if not is_amount_start:
                subject = next_line
                description = f"{trans_type_desc} - {subject}"
                next_idx += 1
            
        # Now find amount starting at next_idx
        is_negative = False
        amount_val = 0.0
        amount_str_parts = []
        
        # Consume amount lines
        j = next_idx
        while j < len(lines):
            val = lines[j]
            if re.match(date_pattern, val.lower()): # Safety break
                break
            
            # Stop if we hit a clear new transaction start
            if val in ["Transferencia enviada", "Transferencia recibida", "Acreditación Préstamo Personal", "Acreditación de Dinero Plus", "Liberación de dinero", "Saldo del día", "Disponible"]:
                break

            if val == "-":
                is_negative = True
            elif val == "$":
                pass
            elif val == ",":
                amount_str_parts.append(".")
            elif re.match(r"^[\d,\.]+$", val): # Numbers (allow commas)
                # Remove existing commas from the number string itself to clean it up
                amount_str_parts.append(val.replace(",", ""))
            elif ":" in val: # Time stamp usually ends the block
                j += 1 # consume time and stop
                break
            else:
                # If it's just random text we didn't expect, break?
                # But be careful not to break on split numbers
                break
            j += 1
            
        # Update main index
        i = j
        
        # Construct Amount
        if amount_str_parts:
            try:
                raw_amount = "".join(amount_str_parts) # e.g. 355.00 or 1090.00
                amount_val = float(raw_amount)
            except:
                amount_val = 0.0
        
        # Determine In/Out
        # Logic: "Transferencia enviada" -> Out
        #        "Transferencia recibida" -> In
        #        "Liberación de dinero" -> In (usually positive in statement)
        #        "Acreditación..." -> In
        #        Explicit "-" sign -> Out
        
        # Default based on sign found
        if is_negative:
            final_amount = -amount_val
            trans_type = "Expense"
        else:
            # Check keywords if sign was missing
            lower_desc = trans_type_desc.lower()
            if "enviada" in lower_desc:
                final_amount = -amount_val
                trans_type = "Expense"
            else:
                final_amount = amount_val
                trans_type = "Income"

        data.append({
            "DATE": current_date,
            "DESCRIPTION": description,
            "AMOUNT": final_amount,
            "TYPE": trans_type,
            "RAW_DESC": trans_type_desc,
            "SUBJECT": subject
        })

    return pd.DataFrame(data)

# Run Simulation
df = parse_raw_dump(raw_text)

# Formatting for display
pd.set_option('display.max_columns', None)
pd.set_option('display.width', 1000)

print("--- SIMULATION RESULT ---")
print(f"Found {len(df)} transactions.")
print("\nPREVIEW:")
print(df[['DATE', 'DESCRIPTION', 'AMOUNT', 'TYPE']])

print("\nTOTALS:")
print(df.groupby('TYPE')['AMOUNT'].sum())

