/**
 * Cedar NFC Card — backend
 * Google Sheet + Apps Script. Paste into Extensions → Apps Script of a new Google Sheet.
 *
 *  - GET  <web app URL>            → your profile as JSON (read by the card page)
 *  - GET  <web app URL>?admin=1    → PIN-protected admin page (edit details, see leads)
 *  - POST <web app URL>            → saves a visitor's enquiry to the "Leads" tab + emails you
 */

// ====== SETTINGS ======
// Admin PIN is NOT stored in code. Set it in Apps Script:
//   Project Settings (gear) → Script Properties → Add → Property: ADMIN_PIN, Value: your PIN
const NOTIFY_EMAIL = '';         // where new-lead emails go; empty = your Google account
// ======================
const adminPin_ = () => String(PropertiesService.getScriptProperties().getProperty('ADMIN_PIN') || '');

const FIELDS = [
  // key,                 label shown in admin,                default value
  ['photo',              'My photo',                           ''],
  ['first',              'First name',                         'D Chethan'],
  ['last',               'Surname',                            'Kumar'],
  ['title',              'Title',                              'Chairman'],
  ['company',            'Company / group',                    'Cedar Group'],
  ['phone',              'Phone',                              '+91 90000 00000'],
  ['whatsapp',           'WhatsApp number (digits only, with 91)', '919000000000'],
  ['email',              'Email',                              'chethan@cedarhouse.in'],
  ['linkedin',           'LinkedIn profile link',              ''],
  ['place',              'Location text',                      'Marsur, Bangalore'],
  ['maps',               'Google Maps link',                   'https://maps.google.com/?q=Cedar+House+Marsur+Karnataka'],
  ['house_tag',          'Cedar House · tagline',              'Private luxury villas with pools, on a sprawling farm near Bangalore'],
  ['house_website',      'Cedar House · website',              'https://cedarhouse.in'],
  ['house_instagram',    'Cedar House · Instagram link',       ''],
  ['house_brochure',     'Cedar House · brochure link (PDF/Drive)', ''],
  ['house_listing',      'Cedar House · Airbnb link',          'https://www.airbnb.com/rooms/53963425'],
  ['pavilion_tag',       'Cedar Pavilion · tagline',           'Weddings and celebrations across lawns, amphitheatre and pavilion'],
  ['pavilion_website',   'Cedar Pavilion · website',           'https://cedarhouse.in'],
  ['pavilion_instagram', 'Cedar Pavilion · Instagram link',    ''],
  ['pavilion_brochure',  'Cedar Pavilion · brochure link (PDF/Drive)', ''],
  ['pavilion_listing',   'Cedar Pavilion · WedMeGood link',    'https://www.wedmegood.com/wedding-venues/Cedar-Pavilion-26320570'],
  ['theme',              'Card theme (classic, noir, champagne, bni)', 'classic'],
  ['house_phone',        'Cedar House · phone (calls & WhatsApp)', ''],
  ['pavilion_phone',     'Cedar Pavilion · phone (calls & WhatsApp)', ''],
  ['house_photos',       'Cedar House · photos', ''],
  ['pavilion_photos',    'Cedar Pavilion · photos', ''],
  ['bni_chapter',        'BNI · chapter name', 'BNI IKON'],
  ['bni_logo',           'BNI · Proud BNI Member logo', ''],
  ['bni_chapter_logo',   'BNI · chapter logo', ''],
  ['show_phone',         'Show my personal number', 'yes'],
  ['show_house_phone',   'Show Cedar House number', 'yes'],
  ['show_pavilion_phone','Show Cedar Pavilion number', 'yes']
];
const THEMES = ['classic', 'noir', 'champagne', 'bni'];
const URL_KEYS = /(^linkedin$|^maps$|_website$|_instagram$|_brochure$|_listing$)/;
const LEAD_HEADERS = ['Received', 'Name', 'Phone', 'Email', 'Interested in', 'Date', 'Guests', 'Message', 'Status'];

/** Run once from the editor: creates the Profile and Leads tabs. */
function setup() {
  const ss = SpreadsheetApp.getActive();
  let p = ss.getSheetByName('Profile') || ss.insertSheet('Profile');
  if (p.getLastRow() < 2) {
    p.getRange(1, 1, 1, 3).setValues([['key (don\'t edit)', 'Field', 'Value']]).setFontWeight('bold');
    p.getRange(2, 1, FIELDS.length, 3).setNumberFormat('@').setValues(FIELDS.map(f => [f[0], f[1], f[2]]));
    p.setFrozenRows(1);
    p.setColumnWidth(1, 150); p.setColumnWidth(2, 300); p.setColumnWidth(3, 420);
  }
  let l = ss.getSheetByName('Leads') || ss.insertSheet('Leads');
  if (l.getLastRow() < 1) {
    l.getRange(1, 1, 1, LEAD_HEADERS.length).setValues([LEAD_HEADERS]).setFontWeight('bold');
    l.setFrozenRows(1);
    l.getRange('C:C').setNumberFormat('@');
  }
  const s1 = ss.getSheetByName('Sheet1');
  if (s1 && ss.getSheets().length > 2 && s1.getLastRow() === 0) ss.deleteSheet(s1);
  return 'Setup done';
}

/* ---------- public endpoints ---------- */

function doGet(e) {
  if (e && e.parameter && e.parameter.admin) {
    return HtmlService.createHtmlOutputFromFile('Admin')
      .setTitle('Cedar card · Admin')
      .addMetaTag('viewport', 'width=device-width, initial-scale=1')
      // lets card.cedarhouse.in/admin (the installable admin app) show this page full-screen
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  }
  return json_({ ok: true, profile: getProfile_() });
}

function doPost(e) {
  try {
    const d = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (d.company) return json_({ ok: true });            // spam trap field
    const cache = CacheService.getScriptCache();
    const n = Number(cache.get('posts') || 0);
    if (n > 40) return json_({ ok: false, error: 'Busy, try again shortly' });
    cache.put('posts', String(n + 1), 60);

    const lead = {
      name: clean_(d.name, 100), phone: clean_(d.phone, 30), email: clean_(d.email, 120),
      interest: clean_(d.interest, 150), date: clean_(d.date, 20), guests: clean_(d.guests, 10),
      message: clean_(d.message, 1000)
    };
    if (!lead.name || !(lead.phone || lead.email)) return json_({ ok: false, error: 'Name and phone or email needed' });

    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      const sh = SpreadsheetApp.getActive().getSheetByName('Leads') || (setup(), SpreadsheetApp.getActive().getSheetByName('Leads'));
      sh.appendRow([new Date(), lead.name, lead.phone, lead.email, lead.interest, lead.date, lead.guests, lead.message, 'New']);
    } finally { lock.releaseLock(); }

    notify_(lead);
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: 'Could not save' });
  }
}

/* ---------- admin (called from Admin.html) ---------- */

function adminLoad(pin) {
  checkPin_(pin);
  ensureProfileRows_();
  const sh = profileSheet_();
  const rows = sh.getRange(2, 1, Math.max(sh.getLastRow() - 1, 1), 3).getDisplayValues();
  return { rows: rows.filter(r => r[0]), sheetUrl: SpreadsheetApp.getActive().getUrl() };
}

function adminSave(pin, values) {
  checkPin_(pin);
  ensureProfileRows_();
  const sh = profileSheet_();
  const range = sh.getRange(2, 1, sh.getLastRow() - 1, 3);
  const rows = range.getValues();
  const valid = new Set(FIELDS.map(f => f[0]));
  rows.forEach(r => {
    const k = r[0];
    if (!valid.has(k) || !(k in values)) return;
    let v = String(values[k] || '').trim().slice(0, /_photos$/.test(k) ? 5000 : 500);
    if (/_photos$/.test(k)) v = v.split(/\s+/).filter(u => /^https:\/\//.test(u)).join('\n');
    if (v && URL_KEYS.test(k) && !/^https?:\/\//i.test(v)) v = 'https://' + v;
    if ((k === 'photo' || /_logo$/.test(k)) && v && !/^https:\/\//.test(v)) v = '';
    if (k === 'whatsapp') v = v.replace(/\D/g, '');
    if (k === 'theme' && THEMES.indexOf(v) < 0) v = 'classic';
    if (/^show_/.test(k)) v = v === 'no' ? 'no' : 'yes';
    r[2] = v;
  });
  sh.getRange(2, 3, rows.length, 1).setNumberFormat('@').setValues(rows.map(r => [r[2]]));
  return 'Saved';
}

function adminLeads(pin) {
  checkPin_(pin);
  const sh = SpreadsheetApp.getActive().getSheetByName('Leads');
  if (!sh || sh.getLastRow() < 2) return [];
  const start = Math.max(2, sh.getLastRow() - 49);
  return sh.getRange(start, 1, sh.getLastRow() - start + 1, LEAD_HEADERS.length).getDisplayValues()
    .map((r, i) => r.concat(start + i))            // last element = sheet row number
    .reverse();
}

/**
 * Saves a lead to Google Contacts using the fields the owner filled in on the admin page.
 * Always creates a new contact (re-adding after a delete works). Needs the People API service.
 * data: { givenName, familyName, phone, email, company, jobTitle, website, address, birthday, notes, label }
 */
function adminSaveContact(pin, row, data) {
  checkPin_(pin);
  row = Number(row);
  const sh = SpreadsheetApp.getActive().getSheetByName('Leads');
  if (!sh || !(row >= 2) || row > sh.getLastRow()) throw new Error('Lead not found');
  data = data || {};
  const v = (k, max) => String(data[k] == null ? '' : data[k]).trim().slice(0, max || 200);
  const contact = {};
  const given = v('givenName', 100), family = v('familyName', 100);
  if (given || family) contact.names = [{ givenName: given, familyName: family }];
  const phone = v('phone', 40);
  if (phone) {
    const d = phone.replace(/\D/g, '');
    contact.phoneNumbers = [{ value: phone.startsWith('+') ? phone : (d.length === 10 ? '+91' + d : phone), type: 'mobile' }];
  }
  if (v('email', 120)) contact.emailAddresses = [{ value: v('email', 120), type: 'home' }];
  if (v('company') || v('jobTitle')) contact.organizations = [{ name: v('company'), title: v('jobTitle') }];
  if (v('website', 300)) contact.urls = [{ value: v('website', 300) }];
  if (v('address', 300)) contact.addresses = [{ formattedValue: v('address', 300), streetAddress: v('address', 300), type: 'home' }];
  const bd = v('birthday', 10).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (bd) contact.birthdays = [{ date: { year: +bd[1], month: +bd[2], day: +bd[3] } }];
  if (v('notes', 2000)) contact.biographies = [{ value: v('notes', 2000), contentType: 'TEXT_PLAIN' }];
  if (v('label', 60)) contact.memberships = [{ contactGroupMembership: { contactGroupResourceName: contactGroup_(v('label', 60)) } }];
  if (!contact.names && !contact.phoneNumbers && !contact.emailAddresses) throw new Error('Add at least a name, phone or email');
  const created = People.People.createContact(contact);
  sh.getRange(row, LEAD_HEADERS.indexOf('Status') + 1).setValue('In Contacts');
  return { status: 'created', resourceName: created.resourceName };
}

/**
 * Uploads a photo for a brand (house | pavilion) to Drive folder "Cedar NFC Card Photos",
 * shares it view-only by link, and adds it to that brand's photo list. Returns the new list.
 */
function adminUploadPhoto(pin, brand, base64, mime, name) {
  checkPin_(pin);
  const single = ['photo', 'bni_logo', 'bni_chapter_logo'].indexOf(brand) >= 0;   // one image, replaces the old one
  if (!single && ['house', 'pavilion'].indexOf(brand) < 0) throw new Error('Unknown section');
  if (!/^image\/(jpeg|png|webp)$/.test(String(mime))) throw new Error('Only JPG, PNG or WebP photos');
  const bytes = Utilities.base64Decode(String(base64));
  if (bytes.length > 8 * 1024 * 1024) throw new Error('Photo too large (max 8 MB)');
  const it = DriveApp.getFoldersByName('Cedar NFC Card Photos');
  const folder = it.hasNext() ? it.next() : DriveApp.createFolder('Cedar NFC Card Photos');
  const file = folder.createFile(Utilities.newBlob(bytes, mime, String(name || 'photo').slice(0, 80)));
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  const url = 'https://lh3.googleusercontent.com/d/' + file.getId() + '=w1600';
  ensureProfileRows_();
  const sh = profileSheet_();
  const keys = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().map(r => r[0]);
  const row = keys.indexOf(single ? brand : brand + '_photos') + 2;
  const cell = sh.getRange(row, 3);
  if (single) { cell.setNumberFormat('@').setValue(url); return [url]; }
  const list = String(cell.getDisplayValue() || '').split(/\s+/).filter(Boolean);
  if (list.length >= 12) throw new Error('Up to 12 photos per section');
  list.push(url);
  cell.setNumberFormat('@').setValue(list.join('\n'));
  return list;
}

/** Run once from the editor to grant Drive permission for photo uploads. */
function authorizeDrive() {
  DriveApp.getRootFolder();
  return 'Drive access OK';
}

/** Run once from the editor to grant Contacts permission. */
function authorizeContacts() {
  leadsGroup_();
  return 'Contacts access OK';
}

function leadsGroup_() { return contactGroup_('Cedar Leads'); }

function contactGroup_(name) {
  const res = People.ContactGroups.list({ pageSize: 1000 });
  const g = (res.contactGroups || []).find(x => (x.formattedName || x.name) === name);
  if (g) return g.resourceName;
  return People.ContactGroups.create({ contactGroup: { name: name } }).resourceName;
}

/* ---------- helpers ---------- */

function getProfile_() {
  const sh = profileSheet_();
  const out = {};
  FIELDS.forEach(f => out[f[0]] = f[2]);
  if (sh.getLastRow() > 1) {
    sh.getRange(2, 1, sh.getLastRow() - 1, 3).getDisplayValues().forEach(r => {
      if (r[0] in out) out[r[0]] = r[2];
    });
  }
  // Hidden numbers never leave the server.
  if (out.show_phone === 'no') { out.phone = ''; out.whatsapp = ''; }
  if (out.show_house_phone === 'no') out.house_phone = '';
  if (out.show_pavilion_phone === 'no') out.pavilion_phone = '';
  // BNI chapter details only travel with the BNI theme.
  if (out.theme !== 'bni') { out.bni_chapter = ''; out.bni_logo = ''; out.bni_chapter_logo = ''; }
  return out;
}

/** Adds any Profile rows that newer versions introduced (e.g. theme). */
function ensureProfileRows_() {
  const sh = profileSheet_();
  const have = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().map(r => r[0]) : [];
  FIELDS.filter(f => have.indexOf(f[0]) < 0).forEach(f => sh.appendRow([f[0], f[1], f[2]]));
}

function profileSheet_() {
  return SpreadsheetApp.getActive().getSheetByName('Profile') || (setup(), SpreadsheetApp.getActive().getSheetByName('Profile'));
}

function checkPin_(pin) {
  const ADMIN_PIN = adminPin_();
  if (ADMIN_PIN.length < 4) throw new Error('Admin PIN not set: add ADMIN_PIN in Project Settings → Script Properties');
  const c = CacheService.getScriptCache();
  const fails = Number(c.get('pinfails') || 0);
  if (fails >= 5) throw new Error('Too many wrong attempts. Try again in 15 minutes.');
  if (String(pin) !== ADMIN_PIN) { c.put('pinfails', String(fails + 1), 900); throw new Error('Wrong PIN'); }
  c.remove('pinfails');
}

function clean_(v, max) {
  v = String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);
  return /^[=+\-@]/.test(v) ? "'" + v : v;   // stops spreadsheet formula injection
}

function notify_(l) {
  const to = NOTIFY_EMAIL || Session.getEffectiveUser().getEmail();
  if (!to) return;
  const strip = s => String(s).replace(/^'/, '');
  const digits = strip(l.phone).replace(/\D/g, '');
  const wa = digits ? 'https://wa.me/' + (digits.length === 10 ? '91' + digits : digits) : '';
  const body = [
    'New enquiry from your NFC card',
    '',
    'Name: ' + strip(l.name),
    'Phone: ' + strip(l.phone),
    'Email: ' + strip(l.email),
    'Interested in: ' + strip(l.interest),
    'Date: ' + strip(l.date),
    'Guests: ' + strip(l.guests),
    'Message: ' + strip(l.message),
    '',
    wa ? 'Reply on WhatsApp: ' + wa : '',
    'Save to Google Contacts / all leads: https://card.cedarhouse.in/admin/?tab=leads',
    'Sheet: ' + SpreadsheetApp.getActive().getUrl()
  ].join('\n');
  MailApp.sendEmail({ to: to, subject: 'New lead: ' + strip(l.name) + (l.interest ? ' · ' + strip(l.interest) : ''), body: body,
    replyTo: /@/.test(l.email) ? strip(l.email) : to });
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
