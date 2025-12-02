# 🚀 Clasp Setup Guide for FACTURAFACTS

## 1. Login
You have successfully installed Clasp. Now, authorize it to access your Google account:
```bash
clasp login
```
*   This will open your web browser.
*   Log in with the account that owns the Spreadsheet.
*   Accept the permissions.

## 2. Get Your Script ID
1.  Open your Google Sheet.
2.  Go to **Extensions** > **Apps Script**.
3.  In the Apps Script window, click the **Project Settings** (Gear icon ⚙️) on the left sidebar.
4.  Copy the **Script ID**.

## 3. Clone the Project
Once you have the ID, run this command in your terminal (replace `YOUR_SCRIPT_ID_HERE`):
```bash
clasp clone YOUR_SCRIPT_ID_HERE --rootDir src
```
*   *Note:* We use `--rootDir src` to make sure `src/Code.js` is the file that gets linked.

## 4. Push Code
To update the sheet with your local code:
```bash
clasp push
```


