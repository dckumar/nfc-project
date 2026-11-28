# Setup guide

## 1. Backend (Google Sheet + Apps Script) — once

1. Create a new Google Sheet, e.g. **"Cedar NFC Card"**.
2. **Extensions → Apps Script**. Replace the default code with `backend/Code.gs`.
3. **Project Settings (gear icon) → Script Properties → Add script property**: `ADMIN_PIN` = your PIN (4+ characters). It stays out of the code and out of GitHub. Optionally set `NOTIFY_EMAIL` in `Code.gs` (blank = your Google account).
4. Click **+ → HTML**, name it exactly `Admin`, paste `backend/Admin.html`. Save.
5. **Services (+) → People API → Add** (needed for "Save to Google Contacts").
6. Pick the `setup` function in the toolbar and **Run**. Approve permissions — Google shows "app isn't verified": click **Advanced → Go to (project)**. This creates the **Profile** and **Leads** tabs. Then run `authorizeContacts` once and approve Contacts access.
7. **Deploy → New deployment → Select type: Web app**
   - Execute as: **Me**
   - Who has access: **Anyone**
   - Copy the **Web app URL** (ends in `/exec`).
8. Admin page = that URL + `?admin=1`. Bookmark it on your phone.

> Changed `Code.gs` later? **Deploy → Manage deployments → ✏️ Edit → Version: New version → Deploy.** The URL stays the same.

## 2. Card page

1. Open `web/src/template.html`, set:
   ```js
   const API_URL = "https://script.google.com/macros/s/XXXX/exec";
   ```
2. Run `python3 web/build.py` → produces `web/index.html` (logos embedded).
3. Host `web/index.html` — any one of:
   - **Netlify Drop** (easiest): go to app.netlify.com/drop, drag the `web` folder. Rename the site, e.g. `cedar-chethan.netlify.app`. Later add custom domain `card.cedarhouse.in`.
   - **GitHub Pages**: repo Settings → Pages → deploy from branch `main`, folder `/web`… (Pages needs a public repo on the free plan.)
   - **cedarhouse.in**: upload as `cedarhouse.in/chethan/index.html`.

## 3. Fill in your details

Open the admin page (or the **Profile** tab in the Sheet) and fill everything marked in [`details.md`](details.md): phone, WhatsApp, email, LinkedIn, both Instagram links, both brochure links, Google Maps link.

Brochures: upload PDFs to Google Drive → Share → "Anyone with the link" → paste that link.

## 4. Write the NFC tag

1. Install **NFC Tools** (Android / iPhone).
2. Write → Add a record → **URL/URI** → your hosted page URL (not the Apps Script URL).
3. Write → hold the tag to the phone.
4. Test with an iPhone (tap near the top edge) and an Android (middle of the back).
5. **Don't lock the tag** unless you're sure — you can't rewrite it after locking.

Also print a **QR code** of the same URL on the card back for phones without NFC.

## 5. Test checklist

- [ ] Page opens on iPhone and Android by tap
- [ ] Save contact adds you with phone, email, links
- [ ] Both WhatsApp enquiry buttons open your chat with the message
- [ ] Lead form → row appears in Leads tab + email arrives
- [ ] Change a link in admin → page shows it on next open
