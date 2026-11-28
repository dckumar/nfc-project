# NFC Project — D Chethan Kumar · Cedar House & Cedar Pavilion

A tap-to-connect digital business card. Someone taps your NFC ring, card, keychain or sticker with their phone → your page opens → they save your contact, enquire on WhatsApp, or leave their details. Leads land in a Google Sheet and your email.

<p align="center"><img src="docs/screenshot.png" width="300" alt="Card page on a phone"></p>

## What's in this repo

| Path | What it is |
|---|---|
| `web/index.html` | **The card page** — the one file you host. Logos are embedded. |
| `web/src/template.html` | Source of the page (logos as placeholders). Edit this, then run `python3 web/build.py`. |
| `web/assets/` | Logos (cropped for the page + your originals) and the gold flourish. |
| `backend/Code.gs` | Google Apps Script backend: profile API, lead intake, email alerts, admin functions. |
| `backend/Admin.html` | PIN-protected admin page (edit your details, see leads). |
| `docs/architecture.md` | How the parts connect, and the tap-to-lead workflow (diagrams). |
| `docs/setup.md` | Step-by-step setup: Google Sheet, deploy, hosting, writing the NFC tag. |
| `docs/buying-guide.md` | Which NFC card / ring / sticker / keychain to buy and what to check. |
| `docs/details.md` | All business details used on the card and what's still to fill in. |

## Features

- **Save contact** — one tap downloads a vCard: name, phone, email, LinkedIn, both brands' websites and Instagram, brochure links.
- **Two brands** — Cedar House (villas) and Cedar Pavilion (weddings & events), each with logo, WhatsApp enquiry (pre-written message), website, Instagram, brochure, Airbnb / WedMeGood.
- **Lead form** — name, phone, email, interest, date, guests, message. Saved to the sheet + emailed to you. One click in admin saves a lead to Google Contacts ("Cedar Leads" group). Spam trap and rate limit built in. Works via WhatsApp even before the backend is connected.
- **No-code updates** — change phone, links, brochures from the admin page or straight in the Google Sheet; the ring never needs rewriting.
- Share / copy link, Google Maps directions, works on iPhone and Android, no app needed.

## Quick start

1. Set up the backend — see [`docs/setup.md`](docs/setup.md) (≈15 min, once).
2. Paste your Apps Script web app URL into `API_URL` in `web/src/template.html`, run `python3 web/build.py`.
3. Host `web/index.html` (Netlify Drop, GitHub Pages, or cedarhouse.in).
4. Write the page URL to your NFC tag with the **NFC Tools** app.

## Architecture (short)

```mermaid
flowchart LR
  P[Guest's phone] -- taps NFC --> C[Card page<br/>web/index.html]
  C <-- profile JSON / lead POST --> A[Apps Script backend]
  M[Admin page<br/>?admin=1 + PIN] <--> A
  A <--> S[(Google Sheet<br/>Profile + Leads)]
  A -- new lead --> E[Your email]
```

Full diagrams: [`docs/architecture.md`](docs/architecture.md).
