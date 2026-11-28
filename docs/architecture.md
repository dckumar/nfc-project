# Architecture & workflow

## Components

```mermaid
flowchart TB
  subgraph Front["Public"]
    P[Guest's phone<br/>taps ring or card] --> C[Card page<br/>web/index.html, static hosting]
  end
  subgraph Owner["You"]
    M[Admin page<br/>web-app URL ?admin=1, PIN]
    E[Your inbox<br/>email per new lead]
  end
  C <-->|GET profile JSON<br/>POST lead| A[Apps Script backend<br/>backend/Code.gs]
  M <-->|google.script.run| A
  A <--> S[(Google Sheet)]
  S --- T1[Profile tab<br/>phone, links, brochures]
  S --- T2[Leads tab<br/>every enquiry]
  A -->|MailApp| E
```

| Component | Lives where | Role |
|---|---|---|
| NFC tag (ring, card, sticker, keychain) | With you / at the property | Stores only the page URL (NTAG213/215/216). |
| Card page | Static host (Netlify / GitHub Pages / cedarhouse.in) | Shows your details, saves vCard, WhatsApp enquiries, lead form. Caches the last profile so it loads instantly. Falls back to built-in details if the backend is unreachable. |
| Apps Script backend | Bound to your Google Sheet, deployed as a web app | `GET` → profile JSON · `POST` → save lead + email · `?admin=1` → admin page. |
| Google Sheet | Your Google Drive | `Profile` tab = card content. `Leads` tab = enquiries (Received, Name, Phone, Email, Interested in, Date, Guests, Message, Status). |
| Admin page | Served by Apps Script | Edit details, view latest 50 leads with Call / WhatsApp / Email buttons and **Save to Google Contacts**: opens an editable contact form pre-filled from the lead, with a field chooser (first/last name, phone, email, company, job title, website, address, birthday, notes, label; choice remembered); always creates a new contact, so re-adding after a delete works; marks the lead "In Contacts". PIN with lockout after 5 wrong tries (15 min). |

## Tap-to-lead workflow

```mermaid
flowchart TB
  T[They tap your ring<br/>top of iPhone, back of Android] --> O[Your page opens<br/>no app needed]
  O --> V[Save contact<br/>you're in their phone]
  O --> W[WhatsApp enquiry<br/>pre-filled per brand]
  O --> L[Leave details<br/>date, guests, message]
  L --> R[Row in Leads tab + email to you<br/>within seconds]
  R --> F[You call or WhatsApp<br/>from admin Leads tab or the email]
  R --> G[Save to Google Contacts<br/>one click in admin, group Cedar Leads]
```

## Updating details

```mermaid
sequenceDiagram
  participant You
  participant Admin as Admin page
  participant Sheet as Google Sheet
  participant Card as Card page
  You->>Admin: open ?admin=1, enter PIN
  You->>Admin: change Instagram / brochure / phone, Save
  Admin->>Sheet: write Profile tab
  Card->>Sheet: next visit fetches profile (via Apps Script)
  Card-->>Card: shows new details (ring untouched)
```

## Security notes

- Admin functions require the PIN stored in Apps Script Script Properties (`ADMIN_PIN`, never in code); the public API only returns Profile fields.
- Lead inputs are length-limited, control characters stripped, and values starting with `= + - @` are escaped to prevent spreadsheet formula injection.
- Hidden "company" field traps bots; max ~40 lead posts per minute.
- The web app runs as you; the Sheet stays private in your Drive.
