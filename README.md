# Barcode Scanner

Simple camera barcode scanner. Scan, enter product name, shelf qty, stock qty, order qty and comment, then Save. Each save adds a timestamped row (newest on top) to a Google Sheet through an Apps Script web app (`Code.gs`).

Open `index.html` in Chrome/Edge, or the GitHub Pages link, and allow the camera. Cashiers can open `training.html` from the **Help** button in the top bar of the start page and the count screen, or from the Help button on the first page. The first page asks which Varsa Group store you are counting for: **Thomasville Chevron** or **Thomasville Outrun**. After you pick a store, a small red line at the top says which store you are counting for. `outrun.html` redirects to `./?store=outrun` and that link selects Thomasville Outrun.

When a barcode is scanned or typed, the page looks up `products.json` and fills in the product name. It also shows the retail price for the selected store, such as `Retail: $7.49`. If that store has no price, the page says `No price at this store` and does not show the other store's price. The match tries the exact code, then the same code with or without leading zeros, with or without the check digit, and UPC-E expanded to UPC-A. The name stays editable. The mic button uses the phone's speech-to-text to replace the name. If the code is not in the list, the name box stays empty, a name is required, and the row is marked **NEW ITEM** so a manager can add it to Modisoft. A photo is optional for a new item. Product names come only from `products.json` and, if that list has no match, from the last saved count on the Google Sheet. The page does not call a public UPC name service. `products.json` is loaded once and cached in the browser.

The camera accepts UPC-A, UPC-E, EAN-13, and EAN-8 only. Each camera read must have a valid GTIN check digit, the same code must appear on three frames in a row, and the code must match `products.json` before the page locks it. Partial reads, Code 128, bad check digits, and camera reads that are not in the store list are ignored. If a pack will not scan, or the item is new, tap **Type UPC instead** and type the digits under the barcode. Typed codes still work even when the check digit cannot be verified, and a typed code that is not in the list is marked **NEW ITEM**.

If a product has no barcode, or the digits are too damaged to read, tap **No barcode**. Take one photo of the product, then enter the count. The product name is optional. The photo is required. The manager will make a barcode for that item later. These rows are listed on the **No Barcode** tab in the **Barcode Scanner Inventory** spreadsheet, with the date, photo link, name if given, shelf/stock/order count, store, and cashier. The same save also writes a count-sheet row flagged **NO BARCODE**, with the photo link.

### Rebuild products.json

Export a new Modisoft price book for each store. Each file needs a `Data` sheet with **Scan Code**, **Item Description**, and **Unit Retail**. Then run:

```
python3 -m pip install openpyxl
python3 tools/build-products.py --chevron Chevron_Price_Book.xlsx --outrun OutRun_Price_Book.xlsx -o products.json
```

Only scan codes with 4 to 14 digits are kept. If both books have the same code with different names, the longer name is kept. Each store keeps its own Unit Retail.

If that barcode was already saved for the **same store**, the page fills Shelf Qty, Stock Qty, and Order Qty with the latest saved numbers and shows a line such as `Last count: Maya, 12/29 1:45 PM`. The cashier edits those numbers to the correct current quantities and saves. The new row stores the full quantities, not an addition. The latest row for a barcode and store is the current count. A **Current Count** tab keeps one row per barcode and store. The same barcode at the other store is a separate count.

The count sheet columns after a fresh start are: Timestamp, Barcode, Product, Shelf Qty, Stock Qty, Order Qty, Comment, Store, Cashier, Flag, Photo Link. The **Current Count** tab columns are: Barcode, Product, Store, Shelf Qty, Stock Qty, Order Qty, Last Cashier, Last Updated. The **No Barcode** tab columns are: Timestamp, Photo Link, Product, Shelf Qty, Stock Qty, Order Qty, Store, Cashier, Entry ID, Flag.

GitHub Pages publishes the phone page when `main` updates. The Google Sheet only changes after `Code.gs` is pasted into the Apps Script project and the **same** web app deployment is updated. Until that deploy, the new page still saves scans. If the old script cannot return the last count, the quantity boxes stay empty and the cashier can still save. No-barcode photos and the **No Barcode** tab need the new script. After you deploy, open the spreadsheet and use the **No Barcode** tab as the list of items that still need a barcode.

### Back up the count sheet and start fresh (one time)

Do this from the Apps Script editor. Do not add a call to `backupAndReset` in `doGet` or `doPost`.

1. Open the **Barcode Scanner Inventory** spreadsheet.
2. Open **Extensions → Apps Script**.
3. Replace the contents of `Code.gs` with the full file `Code.gs` from this repo. Save.
4. In the editor toolbar, choose the function **backupAndReset** and click **Run**. Authorize if Google asks. This copies the current first tab (the count sheet) to a new tab named like `Backup 2026-12-29`, with every row and header copied exactly. It then clears the count sheet and writes the new headers, including **Order Qty**, **Flag**, and **Photo Link**. It also clears the **Current Count** tab. It does not change the **Item Photos** tab or the **No Barcode** tab. If **Current Count** ever drifts from the count sheet, run **rebuildCurrentCount** once from the editor.
5. **Deploy → Manage deployments**. Edit the existing web app deployment (the one whose URL is already in `app.js`: `AKfycbzBJ1M9Cu3l9e_PhcxyTLBwOdkX5-cwsnXQ-Z8P-ZX9c_gDtYJ0LoM-pIS6VtvDzL0`). Choose **New version**. Do not create a second deployment, or the scanner URL will change.
   - Execute as: **Me**
   - Who has access: **Anyone**
6. Open the `/exec` URL once. It should say `Barcode Scanner Inventory endpoint is running.`
7. Scan one item, then scan the same barcode again for that store. The second scan should show the earlier cashier and quantities, and ask for additional amounts.

If `backupAndReset` is skipped and the new script is deployed on the old sheet, existing rows stay where they are and **Order Qty**, **Flag**, and **Photo Link** are appended after the last used header so Comment, Store, and Cashier do not shift.

## Item photos

`item-photo.html` is a phone page for store workers:

https://aqua2lab.github.io/barcode-scanner/item-photo.html

The page uses the same look and first-screen-then-Next flow as the counting pages. Page 1 asks for the store, Counted by, and an optional location. Page 2 asks for photos of the item, the item name, the quantity, and an optional comment. Quantity `0` is valid when the item is completely out of stock. The form says: Completely out of stock? Take the photo/details from the BTC catalog and enter 0 count. A large Back button, and the phone back gesture, return to page 1 with those values filled in. If photos have not been saved, the page asks before discarding them. There is no barcode scan on this page. A worker can add up to 6 photos. Each photo is shrunk on the phone and saved in a Google Drive folder named `Item Photos`. One row goes on an `Item Photos` tab in the same **Barcode Scanner Inventory** spreadsheet, with every photo link in the Photo Link cell. Comment is stored in column I. Scanner counts stay on the first tab.

Save writes the item to the phone first. If the store has no signal, or the upload fails, the item stays queued and the page shows how many are waiting to sync. It retries when the phone comes back online, retries again on a timer, and **Sync now** retries immediately. An item leaves the phone only after the sheet confirms that entry id, so a retry does not add a second row. After the page has been opened once, it can open again with no signal.

The Chevron, Outrun, and Hot Spot counting pages link here. The photo page uses the same Apps Script web app URL as the Chevron and Outrun counters. A link can also pass `?counter=` to prefill Counted by, and that value wins over the name remembered on the phone.

### Update the inventory Apps Script (one time)

The live scanner script must be updated before queued photos can reach the sheet. Until then the photo page still opens, and saved items stay on the phone waiting to sync.

1. Open the **Barcode Scanner Inventory** spreadsheet.
2. Open **Extensions → Apps Script**.
3. Replace the contents of `Code.gs` with the full file `Code.gs` from this repo. Save.
4. **Deploy → Manage deployments**. Edit the existing web app deployment (the one whose URL is already in `app.js`). Choose **New version**. Do not create a second deployment, or the scanner URL will change.
   - Execute as: **Me**
   - Who has access: **Anyone**
5. Authorize the script when Google asks. It now needs Google Drive as well as the spreadsheet, so it can save photos in the `Item Photos` folder.
6. Open the `/exec` URL once. It should say `Barcode Scanner Inventory endpoint is running.`
7. Save one test from the photo page. Confirm the row is on the **Item Photos** tab only, and the picture is in the Drive folder. Scanner saves must still land on the first tab.
8. After this Comment column change, deploy a new Apps Script version. The first photo save adds the **Comment** header in column I if it is missing. Columns A–H stay in the same order. Quantity `0` is accepted.

The script ignores a second Save with the same entry id, so a retry after a dropped connection does not add a second row.

## ACH payment setup

`ach.html` is a separate page for Varsa Group LLC payees:

https://aqua2lab.github.io/barcode-scanner/ach.html

It does not use the inventory scanner. Bank details are not sent to the inventory sheet. The page checks the form in the browser, then posts to the web app URL in `ACH_SHEET_URL` at the top of `ach.js`. That constant is empty until you deploy `ach-apps-script.gs`. Until then, the page tells the payee the form is not connected yet.

### Connect the Google Sheet (one time)

1. Create a **new** Google Sheet named `Varsa Group ACH`. Do not use the inventory spreadsheet. Keep this sheet private to you.
2. Open **Extensions → Apps Script**. Delete the sample `Code.gs` contents and paste in the full file `ach-apps-script.gs`. Save.
3. **Deploy → New deployment → gear icon → Web app**.
   - Execute as: **Me**
   - Who has access: **Anyone**
4. Authorize the script. Copy the web app URL. It ends in `/exec`.
5. Paste that URL between the quotes of `ACH_SHEET_URL` in `ach.js`. Do not paste the inventory scanner URL.
6. Merge that one-line change to `main`. GitHub Pages publishes this repo from `main`.

The script creates a tab named `ACH` and inserts each submission at the top. The timestamp uses the spreadsheet's timezone. Account, routing, and phone are stored as text so leading zeros stay put. A blank `Sheet1` in that new spreadsheet is renamed to `ACH`. Any other existing tab is left alone.

Open the `/exec` URL once after deploying. It should say `Varsa Group ACH endpoint is running.` Then submit one test from the page and confirm the row is on the ACH tab only. The thank-you message means the browser sent the form. It does not repeat the bank details.

## Employee onboarding

`onboarding.html` is a separate page for new hires at Varsa Group LLC (Thomasville Chevron and Thomasville Outrun):

https://aqua2lab.github.io/barcode-scanner/onboarding.html

It does not use the inventory scanner or the ACH page. Social Security numbers, Form W-4 answers, Form I-9 Section 1, and document photos are not sent to those sheets. The page checks the form in the browser, fills the official 2026 Form W-4 and USCIS Form I-9 (Edition 01/20/25) for the employee to download, then posts to the web app URL in `ONBOARDING_SHEET_URL` at the top of `onboarding.js`. That constant is empty until you deploy `onboarding-apps-script.gs`. Until then, the page tells the employee the form is not connected yet.

The bundled forms are `forms/fw4-2026.pdf` (from irs.gov) and `forms/i-9.pdf` (from uscis.gov). See `forms/SOURCE.txt`.

### Connect the Google Sheet (one time)

1. Create a **new** Google Sheet named `Varsa Group Onboarding`. Do not use the inventory spreadsheet or the ACH spreadsheet. Keep this sheet private to you.
2. Open **Extensions → Apps Script**. Confirm the runtime is V8. Delete the sample `Code.gs` contents and paste in the full file `onboarding-apps-script.gs`. Save.
3. **Deploy → New deployment → gear icon → Web app**.
   - Execute as: **Me**
   - Who has access: **Anyone**
4. Authorize the script. It needs the spreadsheet and Google Drive (document photos are saved in a private Drive folder named `Varsa Group Onboarding`). Copy the web app URL. It ends in `/exec`.
5. Paste that URL between the quotes of `ONBOARDING_SHEET_URL` in `onboarding.js`. Do not paste the inventory scanner URL or the ACH URL.
6. Merge that one-line change to `main`. GitHub Pages publishes this repo from `main`.

"Anyone" lets the public page submit. It does not share the spreadsheet or the Drive folder. Leave both private. Do not turn on Apps Script logging that records the request body.

The script creates a tab named `Onboarding` and inserts each submission at the top. A blank `Sheet1` in that new spreadsheet is renamed to `Onboarding`. Any other existing tab is left alone. Social Security numbers, phone numbers, and ZIP codes are stored as text. Each hire gets a subfolder of photos inside `Varsa Group Onboarding`. The folder name is the date and the legal name, not the Social Security number.

Open the `/exec` URL once after deploying. It should say `Varsa Group onboarding endpoint is running.` Then submit one test from the page and confirm the row is on the Onboarding tab only, and the photos are in that Drive folder. The thank-you page does not repeat the Social Security number. Download the filled W-4 and I-9 from that page and check the boxes.

The page is the electronic Form W-4: it shows the same steps as the 2026 paper form, including the perjury statement, and the typed name is the last entry. USCIS says the official fillable Form I-9 is not itself an electronic I-9 system, so a manager may also need a handwritten signature on a printed copy. The typed name is still stored and placed on the downloaded copy. Serve the page only over HTTPS. GitHub Pages already does.
