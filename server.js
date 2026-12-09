const express = require('express');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const XLSX = require('xlsx');

let googleLib = null;
try {
  // Lazy-optional: app still runs with Excel fallback if dependency is not installed.
  googleLib = require('googleapis');
} catch {
  googleLib = null;
}

const app = express();
const PORT = process.env.PORT || 3000;

function resolveDataDir() {
  const configuredDir = String(process.env.SAGARIKA_DATA_DIR || '').trim();
  if (configuredDir) {
    return path.resolve(configuredDir);
  }
  // Vercel's code folder is read-only; the Excel fallback can only use /tmp there.
  if (process.env.VERCEL) {
    return path.join(require('os').tmpdir(), 'sagarika-data');
  }
  return path.join(__dirname, 'data');
}

const dataDir = resolveDataDir();
const excelPath = path.join(dataDir, 'bills.xlsx');

const MASTER_GOOGLE_SHEET_ID =
  process.env.GOOGLE_SHEET_ID || '1mW8betWY7QT4n1kCbIyWyedaNeUFzQGBXOmdc8-0ZkM';
const PAKSHIKERE_GOOGLE_SHEET_ID =
  process.env.PAKSHIKERE_GOOGLE_SHEET_ID || '19Rs--oEDMjZHr3XgmnZLlL8UMlloo853O4mLxB0zkXQ';
const GOOGLE_SERVICE_ACCOUNT_FILE =
  process.env.GOOGLE_SERVICE_ACCOUNT_FILE ||
  path.join(__dirname, 'credentials', 'google-service-account.json');
const GOOGLE_SERVICE_ACCOUNT_JSON = process.env.GOOGLE_SERVICE_ACCOUNT_JSON || '';
const GOOGLE_SERVICE_ACCOUNT_EMAIL = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || '';
const GOOGLE_PRIVATE_KEY = process.env.GOOGLE_PRIVATE_KEY || '';
const GOOGLE_PROJECT_ID = process.env.GOOGLE_PROJECT_ID || '';
// Login tokens are signed with this secret. Set SAGARIKA_SESSION_SECRET on Vercel.
// Without it, a secret is derived from the Google key (never the key itself, never a
// value written in this public code), or, with no key at all, a random one per process.
function resolveSessionSecret() {
  const explicit = String(process.env.SAGARIKA_SESSION_SECRET || process.env.SESSION_SECRET || '').trim();
  if (explicit) {
    return explicit;
  }
  const keyMaterial = GOOGLE_PRIVATE_KEY || GOOGLE_SERVICE_ACCOUNT_JSON;
  if (keyMaterial) {
    console.warn('SAGARIKA_SESSION_SECRET is not set; deriving the session secret from the Google key.');
    return crypto.createHash('sha256').update(`sagarika-session-v2:${keyMaterial}`).digest('hex');
  }
  console.warn('SAGARIKA_SESSION_SECRET is not set; using a random secret (logins reset when the server restarts).');
  return crypto.randomBytes(32).toString('hex');
}
const SESSION_SECRET = resolveSessionSecret();
const BUSINESS_SHEET_NAMES = ['Bills', 'BillItems', 'NoGSTBills', 'NoGSTBillItems', 'Item List', 'BookEvent'];
const MASTER_SHEET_NAMES = [...BUSINESS_SHEET_NAMES, 'Users'];
const PAKSHIKERE_SHEET_NAMES = [...BUSINESS_SHEET_NAMES, 'Users'];
const FIXED_ADMIN_USERS = [
  {
    username: 'sagaraadmin',
    billTo: 'SAGARA',
    passwordEnvVar: 'SAGARIKA_ADMIN_PASSWORD_SAGARA'
  },
  {
    username: 'pakshikereadmin',
    billTo: 'PAKSHIKERE',
    passwordEnvVar: 'SAGARIKA_ADMIN_PASSWORD_PAKSHIKERE'
  }
];
const SESSION_TTL_MS = 1000 * 60 * 60 * 8;

const defaultItemList = [
  { item: 'Rice (5kg)', price: 450 },
  { item: 'Wheat Flour (1kg)', price: 55 },
  { item: 'Sugar (1kg)', price: 48 },
  { item: 'Milk (1L)', price: 62 },
  { item: 'Cooking Oil (1L)', price: 155 },
  { item: 'Tea Powder (250g)', price: 145 },
  { item: 'Coffee (200g)', price: 180 },
  { item: 'Biscuits', price: 30 },
  { item: 'Soap', price: 35 },
  { item: 'Shampoo', price: 120 }
];

// Never let a missing or read-only data folder stop the server from starting:
// with Google Sheets configured, this folder is not used at all.
try {
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
} catch (error) {
  console.warn(`Could not create data folder ${dataDir}: ${error.message}`);
}

// Vercel sits behind a proxy: use the visitor's address for the login limit.
app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));

// Only the app's own sites may call the API from a browser.
// Add more with ALLOWED_ORIGINS="https://a.example,https://b.example".
const ALLOWED_ORIGINS = new Set(
  [
    'https://sagarikabill.vercel.app',
    'https://sagarika-bill.vercel.app',
    'https://shettigarlolith.github.io',
    ...String(process.env.ALLOWED_ORIGINS || '').split(',')
  ]
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean)
);

function isAllowedOrigin(origin, req) {
  if (ALLOWED_ORIGINS.has(origin)) {
    return true;
  }
  try {
    // The app's own pages, whatever domain they are served from.
    if (new URL(origin).host === String(req.headers.host || '')) {
      return true;
    }
  } catch {
    return false;
  }
  try {
    const { protocol, hostname } = new URL(origin);
    return (
      (protocol === 'http:' || protocol === 'https:') &&
      (hostname === 'localhost' || hostname === '127.0.0.1' || hostname.endsWith('.local'))
    );
  } catch {
    return false;
  }
}

app.use((req, res, next) => {
  const origin = String(req.headers.origin || '').replace(/\/+$/, '');
  if (origin) {
    res.setHeader('Vary', 'Origin');
    if (isAllowedOrigin(origin, req)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    } else if (req.path.startsWith('/api/')) {
      return res.status(403).json({ error: 'This website is not allowed to use the Sagarika API.' });
    }
  }

  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  return next();
});

// Server errors: full detail goes to the server log, never to the browser.
function sendServerError(res, message, error) {
  if (error && error.code === 'SHEET_CHANGED') {
    console.warn(`${message} ${error.message}`);
    return res.status(409).json({
      error: 'Someone else saved at the same moment, so nothing was saved. Please press Save again.'
    });
  }
  console.error(`${message}`, error);
  return res.status(500).json({ error: message });
}

// Sign-up is open to anyone, so cap it: 5 new accounts per address per hour.
const REGISTER_WINDOW_MS = 60 * 60 * 1000;
const REGISTER_MAX = 5;
const registerAttempts = new Map();
function registerRateLimit(req, res, next) {
  const now = Date.now();
  for (const [k, entry] of registerAttempts) {
    if (now - entry.first > REGISTER_WINDOW_MS) registerAttempts.delete(k);
  }
  const key = String(req.ip || '');
  const entry = registerAttempts.get(key);
  if (entry && entry.count >= REGISTER_MAX) {
    return res.status(429).json({ error: 'Too many sign-ups from this device. Please try again later.' });
  }
  res.once('finish', () => {
    if (res.statusCode === 201) {
      const current = registerAttempts.get(key) || { count: 0, first: now };
      current.count += 1;
      registerAttempts.set(key, current);
    }
  });
  return next();
}

// Saves read a whole sheet, change it and write it back, so two saves at the same
// moment could overwrite each other or reuse a bill number. Run them one at a time.
let writeQueue = Promise.resolve();
function serializeWrites(req, res, next) {
  const turn = writeQueue.then(
    () =>
      new Promise((resolve) => {
        res.once('finish', resolve);
        res.once('close', resolve);
        next();
      })
  );
  writeQueue = turn.catch(() => {});
}

// Slow down password guessing: 8 wrong attempts per username + address in 15 minutes.
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_FAILURES = 8;
const loginFailures = new Map();
function loginRateLimit(req, res, next) {
  const now = Date.now();
  const key = `${req.ip}|${String(req.body?.username || '').trim().toLowerCase()}`;
  for (const [k, entry] of loginFailures) {
    if (now - entry.first > LOGIN_WINDOW_MS) loginFailures.delete(k);
  }
  const entry = loginFailures.get(key);
  if (entry && entry.count >= LOGIN_MAX_FAILURES) {
    const minutes = Math.ceil((entry.first + LOGIN_WINDOW_MS - now) / 60000);
    return res.status(429).json({ error: `Too many wrong attempts. Try again in ${minutes} minute(s).` });
  }
  res.once('finish', () => {
    if (res.statusCode === 401) {
      const current = loginFailures.get(key) || { count: 0, first: now };
      current.count += 1;
      loginFailures.set(key, current);
    } else if (res.statusCode === 200) {
      loginFailures.delete(key);
    }
  });
  return next();
}

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'splash.html'));
});

app.use(
  express.static(path.join(__dirname, 'public'), {
    etag: false,
    lastModified: false,
    setHeaders: (res) => {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      res.setHeader('Surrogate-Control', 'no-store');
    }
  })
);

function readSheet(workbook, sheetName) {
  const sheet = workbook.Sheets[sheetName];
  if (!sheet) return [];
  return XLSX.utils.sheet_to_json(sheet);
}

function writeSheet(workbook, sheetName, data) {
  const headers = [];
  const headerSet = new Set();

  data.forEach((row) => {
    Object.keys(row || {}).forEach((key) => {
      if (!headerSet.has(key)) {
        headerSet.add(key);
        headers.push(key);
      }
    });
  });

  const sheet = XLSX.utils.json_to_sheet(data, headers.length ? { header: headers } : undefined);
  workbook.Sheets[sheetName] = sheet;
  if (!workbook.SheetNames.includes(sheetName)) {
    workbook.SheetNames.push(sheetName);
  }
}

function normalizeUserRecords(usersRaw) {
  const normalizeStatus = (value) => {
    const status = String(value || '').toLowerCase().trim();
    if (status === 'approved' || status === 'pending' || status === 'disabled') {
      return status;
    }
    return 'pending';
  };

  const normalizeBillTo = (value) => {
    const billTo = String(value || '').trim().toUpperCase();
    if (billTo === 'PEKSHIKERE') {
      return 'PAKSHIKERE';
    }
    if (billTo === 'SAGARA' || billTo === 'PAKSHIKERE') {
      return billTo;
    }
    return 'SAGARA';
  };

  return (Array.isArray(usersRaw) ? usersRaw : [])
    .map((row) => ({
      username: normalizeUsername(row.username),
      passwordHash: String(row.passwordHash || '').trim(),
      salt: String(row.salt || '').trim(),
      billTo: normalizeBillTo(row.billTo),
      role: String(row.role || 'user').toLowerCase() === 'admin' ? 'admin' : 'user',
      status: normalizeStatus(row.status),
      createdAt: String(row.createdAt || ''),
      approvedAt: String(row.approvedAt || ''),
      approvedBy: String(row.approvedBy || '')
    }))
    .filter((row) => row.username && row.passwordHash && row.salt);
}

function ensureWorkbook() {
  let workbook;
  let changed = false;

  if (fs.existsSync(excelPath)) {
    workbook = XLSX.readFile(excelPath);
  } else {
    workbook = XLSX.utils.book_new();
    changed = true;
  }

  if (!workbook.SheetNames.includes('Bills')) {
    writeSheet(workbook, 'Bills', []);
    changed = true;
  }

  if (!workbook.SheetNames.includes('BillItems')) {
    writeSheet(workbook, 'BillItems', []);
    changed = true;
  }

  if (!workbook.SheetNames.includes('NoGSTBills')) {
    writeSheet(workbook, 'NoGSTBills', []);
    changed = true;
  }

  if (!workbook.SheetNames.includes('NoGSTBillItems')) {
    writeSheet(workbook, 'NoGSTBillItems', []);
    changed = true;
  }

  if (!workbook.SheetNames.includes('Item List')) {
    writeSheet(workbook, 'Item List', defaultItemList);
    changed = true;
  }

  if (!workbook.SheetNames.includes('BookEvent')) {
    writeSheet(workbook, 'BookEvent', []);
    changed = true;
  }

  if (!workbook.SheetNames.includes('Users')) {
    writeSheet(workbook, 'Users', []);
    changed = true;
  }

  const existingUsers = normalizeUserRecords(readSheet(workbook, 'Users'));
  const ensuredUsers = ensureDefaultAdminUser(existingUsers);
  if (ensuredUsers.changed) {
    writeSheet(workbook, 'Users', ensuredUsers.users);
    changed = true;
  }

  if (changed) {
    XLSX.writeFile(workbook, excelPath);
  }

  return workbook;
}

function normalizePhoneNumber(value) {
  const raw = String(value ?? '').trim();
  if (!raw) {
    return '';
  }

  const directDigits = raw.replace(/\D/g, '');
  if (directDigits.length === 10) {
    return directDigits;
  }

  // Google Sheets may return large phone numbers in numeric/scientific format.
  const numeric = Number(raw.replace(/,/g, ''));
  if (Number.isFinite(numeric) && Math.abs(numeric) >= 1000000000) {
    const roundedDigits = String(Math.trunc(numeric)).replace(/\D/g, '');
    if (roundedDigits.length >= 10) {
      return roundedDigits.slice(-10);
    }
  }

  return directDigits;
}

function normalizeBillMode(value) {
  const mode = String(value || '').trim().toLowerCase();
  return mode === 'no-gst' ? 'no-gst' : 'with-gst';
}

function getBillSheetNames(billMode) {
  return normalizeBillMode(billMode) === 'no-gst'
    ? { billsSheet: 'NoGSTBills', billItemsSheet: 'NoGSTBillItems' }
    : { billsSheet: 'Bills', billItemsSheet: 'BillItems' };
}

function getNextBillSequence(bills) {
  let maxSeq = 0;

  bills.forEach((bill) => {
    const id = String(bill.billId || '').trim();
    const match = id.match(/^(?:SAG)?(\d{4,})S?$/i);
    if (match) {
      // Old numbers were 8 digits: 4-digit sequence + year (e.g. SAG00122026).
      const digits = match[1];
      const seq = Number(digits.length === 8 ? digits.slice(0, 4) : digits);
      if (!Number.isNaN(seq) && seq > maxSeq) {
        maxSeq = seq;
      }
    }
  });

  return maxSeq + 1;
}

function buildBillId(bills, billMode = 'with-gst') {
  const sequence = getNextBillSequence(bills);
  const base = String(sequence).padStart(4, '0');
  return normalizeBillMode(billMode) === 'no-gst' ? `${base}S` : base;
}

function normalizeBillIdValue(value) {
  const raw = String(value || '').trim().toUpperCase();
  if (!raw) {
    return '';
  }

  const match = raw.match(/^0*(\d+)(S)?$/);
  if (match) {
    const digits = String(Number(match[1] || 0));
    const suffix = match[2] ? 'S' : '';
    return `${digits}${suffix}`;
  }

  return raw;
}

function billIdsMatch(left, right) {
  const leftRaw = String(left || '').trim();
  const rightRaw = String(right || '').trim();
  if (!leftRaw || !rightRaw) {
    return false;
  }

  if (leftRaw === rightRaw) {
    return true;
  }

  return normalizeBillIdValue(leftRaw) === normalizeBillIdValue(rightRaw);
}

function getItemPriceMap(itemList) {
  const priceMap = {};
  itemList.forEach((entry) => {
    const itemName = String(entry.item || '').trim();
    const price = Number(entry.price || 0);
    if (itemName) {
      priceMap[itemName] = price;
    }
  });
  return priceMap;
}

function inferUnitPriceFromBillItem(entry) {
  const quantityRaw = String(entry?.quantity ?? '').trim();
  const amount = Number(entry?.amount || 0);
  const isManualAmount = Boolean(entry?.isManualAmount) || quantityRaw.startsWith('#');
  if (!isManualAmount || !Number.isFinite(amount) || amount <= 0) {
    return null;
  }

  const manualQuantityRaw = quantityRaw.startsWith('#') ? quantityRaw.slice(1).trim() : quantityRaw;
  const quantity = Number(manualQuantityRaw);
  if (!Number.isFinite(quantity) || quantity <= 0) {
    return null;
  }

  const inferredPrice = amount / quantity;
  if (!Number.isFinite(inferredPrice) || inferredPrice <= 0) {
    return null;
  }

  return Number(inferredPrice.toFixed(2));
}

function appendMissingItemsToItemList(itemList, items) {
  const nextItemList = Array.isArray(itemList) ? [...itemList] : [];
  const existingIndexes = new Map();
  nextItemList.forEach((entry, index) => {
    const itemName = String(entry?.item || '').trim();
    if (itemName) {
      existingIndexes.set(itemName, index);
    }
  });
  const addedItems = [];
  const updatedItems = [];

  (Array.isArray(items) ? items : []).forEach((entry) => {
    const itemName = String(entry?.item || '').trim();
    if (!itemName) {
      return;
    }

    const inferredPrice = inferUnitPriceFromBillItem(entry);
    const existingIndex = existingIndexes.get(itemName);

    if (existingIndex === undefined) {
      const newEntry = { item: itemName, price: inferredPrice ?? 0 };
      nextItemList.push(newEntry);
      addedItems.push(newEntry);
      existingIndexes.set(itemName, nextItemList.length - 1);
      return;
    }

    if (inferredPrice === null) {
      return;
    }

    const current = nextItemList[existingIndex] || {};
    const currentPrice = Number(current.price || 0);
    if (currentPrice === inferredPrice) {
      return;
    }

    const nextEntry = { ...current, item: itemName, price: inferredPrice };
    nextItemList[existingIndex] = nextEntry;
    updatedItems.push(nextEntry);
  });

  return { itemList: nextItemList, addedItems, updatedItems };
}

function buildNormalizedBillPayload(body, itemList) {
  const { billId, billDate, eventDay, billMode, customerName, customerDetail, event: eventName, phoneNumber, gstNo, eWay, address, note, items, gst, discount, discountAmount: requestedDiscountAmount } = body || {};

  const rawItems = Array.isArray(items) ? items : [];
  const meaningfulRows = rawItems.filter((item) => {
    if (String(item?.rowType || 'item').trim().toLowerCase() === 'subject') {
      return Boolean(String(item?.subject || '').trim());
    }

    const itemName = String(item?.item || '').trim();
    const quantityRaw = String(item?.quantity ?? '').trim();
    const amount = Number(item?.amount || 0);
    return Boolean(itemName || (quantityRaw && quantityRaw !== '#') || amount > 0);
  });

  const meaningfulItems = meaningfulRows.filter((item) => String(item?.rowType || 'item').trim().toLowerCase() !== 'subject');

  if (meaningfulItems.length === 0) {
    return { error: 'At least one item is required.' };
  }

  const normalizedPhone = normalizePhoneNumber(phoneNumber);
  if (normalizedPhone.length !== 10) {
    return { error: 'Phone number must be a valid 10-digit number.' };
  }

  const priceMap = getItemPriceMap(itemList);

  const normalizedRows = meaningfulRows.map((item, index) => {
    if (String(item?.rowType || 'item').trim().toLowerCase() === 'subject') {
      return {
        rowType: 'subject',
        slNo: Number(item?.slNo ?? index + 1),
        subject: String(item?.subject || '').trim()
      };
    }

    const itemName = String(item.item || '').trim();
    const quantityRaw = String(item.quantity ?? '').trim();
    const isManualAmount = Boolean(item.isManualAmount) || quantityRaw.startsWith('#');
    const manualQuantityRaw = isManualAmount
      ? (quantityRaw.startsWith('#') ? quantityRaw.slice(1).trim() : quantityRaw)
      : '';
    const quantity = isManualAmount ? (manualQuantityRaw ? Number(manualQuantityRaw) : '#') : Number(item.quantity || 0);
    const listedUnitPrice = Number(priceMap[itemName] || 0);
    const requestedAmount = Number(item.amount || 0);
    let unitPrice = listedUnitPrice;
    // A row from an old bill keeps the price it was billed at, even if the
    // Item List price has changed since.
    const lockedUnitPrice = Number(item.lockedUnitPrice);
    if (!isManualAmount && item.lockedUnitPrice !== undefined && item.lockedUnitPrice !== null && item.lockedUnitPrice !== '' &&
      Number.isFinite(lockedUnitPrice) && lockedUnitPrice >= 0) {
      unitPrice = lockedUnitPrice;
    }
    let amount = isManualAmount ? requestedAmount : Number(quantity || 0) * unitPrice;

    if (isManualAmount && Number.isFinite(requestedAmount) && requestedAmount > 0) {
      amount = requestedAmount;
      if (typeof quantity === 'number' && Number.isFinite(quantity) && quantity > 0 && (!Number.isFinite(unitPrice) || unitPrice <= 0)) {
        unitPrice = requestedAmount / quantity;
      }
    }

    return {
      rowType: 'item',
      slNo: Number(item.slNo ?? index + 1),
      item: itemName,
      quantity,
      unitPrice,
      amount,
      isManualAmount
    };
  });

  const normalizedItems = normalizedRows.filter((item) => item.rowType !== 'subject');

  const hasInvalidItem = normalizedItems.some(
    (item) =>
      !item.item ||
      (item.isManualAmount
        ? !(item.quantity === '#' || (Number.isFinite(item.quantity) && item.quantity > 0))
        : Number.isNaN(item.quantity) || item.quantity <= 0) ||
      Number.isNaN(item.unitPrice) ||
      Number.isNaN(item.amount) ||
      (item.isManualAmount && item.amount <= 0)
  );

  if (hasInvalidItem) {
    return { error: 'Enter a valid item name, quantity, and manual amount.' };
  }

  const total = normalizedItems.reduce((sum, item) => sum + item.amount, 0);
  const selectedItems = normalizedItems.map((item) => `${item.item} x${item.quantity}`).join(', ');
  const gstPercent = Number(gst || 0);
  if (!Number.isFinite(gstPercent) || gstPercent < 0 || gstPercent > 100) {
    return { error: 'GST must be between 0 and 100.' };
  }
  const gstAmount = (total * gstPercent) / 100;

  // Discount is a rupee amount. A page that still sends only the old
  // percentage `discount` (an older cached copy of the app) is converted.
  let discountAmount;
  if (requestedDiscountAmount !== undefined && requestedDiscountAmount !== null && String(requestedDiscountAmount).trim() !== '') {
    discountAmount = Number(requestedDiscountAmount);
  } else {
    const legacyPercent = Number(discount || 0);
    if (!Number.isFinite(legacyPercent) || legacyPercent < 0 || legacyPercent > 100) {
      return { error: 'Discount must be between 0 and 100.' };
    }
    discountAmount = (total * legacyPercent) / 100;
  }
  if (!Number.isFinite(discountAmount) || discountAmount < 0) {
    return { error: 'Discount amount cannot be negative.' };
  }
  discountAmount = roundMoney(discountAmount);
  if (discountAmount > roundMoney(total + gstAmount)) {
    return { error: 'Discount amount cannot be more than the bill total.' };
  }
  const amountPayable = total + gstAmount - discountAmount;

  return {
    data: {
      billId: String(billId || '').trim(),
      billDate: billDate || new Date().toISOString().slice(0, 10),
      eventDay: String(eventDay || '').trim(),
      billMode: String(billMode || '').trim().toLowerCase(),
      customerName: customerName || 'Walk-in Customer',
      customerDetail: String(customerDetail || '').trim(),
      event: String(eventName || '').trim(),
      phoneNumber: normalizedPhone,
      gstNo: String(gstNo || '').trim(),
      eWay: String(eWay || '').trim(),
      address: String(address || ''),
      note: String(note || ''),
      selectedItems,
      total,
      gst: gstPercent,
      discount: 0,
      discountAmount,
      amountPayable,
      normalizedItems: normalizedRows
    }
  };
}

let sheetsClient = null;
let storageMode = null;
const activeSessions = new Map();
const GOOGLE_READ_CACHE_TTL_MS = Math.max(0, Number(process.env.GOOGLE_READ_CACHE_TTL_MS || 3000));
const googleSheetReadCache = new Map();

function normalizeUsername(value) {
  return String(value || '').trim().toLowerCase();
}

function normalizeBillTo(value) {
  const billTo = String(value || '').trim().toUpperCase();
  if (billTo === 'PEKSHIKERE') {
    return 'PAKSHIKERE';
  }
  if (billTo === 'SAGARA' || billTo === 'PAKSHIKERE') {
    return billTo;
  }
  return 'SAGARA';
}

function hashPassword(password, salt) {
  return crypto.pbkdf2Sync(String(password || ''), salt, 100000, 64, 'sha512').toString('hex');
}

function createPasswordRecord(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const passwordHash = hashPassword(password, salt);
  return { salt, passwordHash };
}

function createUserRecord({ username, password, billTo = 'SAGARA', role = 'user', status = 'pending', approvedBy = '' }) {
  const normalizedUsername = normalizeUsername(username);
  const { salt, passwordHash } = createPasswordRecord(password);
  const now = new Date().toISOString();
  return {
    username: normalizedUsername,
    passwordHash,
    salt,
    billTo: normalizeBillTo(billTo),
    role,
    status,
    createdAt: now,
    approvedAt: status === 'approved' ? now : '',
    approvedBy: status === 'approved' ? approvedBy : ''
  };
}

function getFixedAdminBootstrapPassword(config) {
  return String(process.env[config?.passwordEnvVar] || '').trim();
}

function buildFixedAdminUser(config, password) {
  return createUserRecord({
    username: config.username,
    password,
    billTo: config.billTo,
    role: 'admin',
    status: 'approved',
    approvedBy: 'system'
  });
}

function sanitizeUser(user) {
  return {
    username: String(user.username || ''),
    billTo: normalizeBillTo(user.billTo),
    role: String(user.role || 'user'),
    status: String(user.status || 'pending'),
    createdAt: String(user.createdAt || ''),
    approvedAt: String(user.approvedAt || ''),
    approvedBy: String(user.approvedBy || '')
  };
}

function applyPresetUserBillTo(users) {
  let changed = false;
  const presetBillToByUsername = new Map([
    ['sagaraadmin', 'SAGARA'],
    ['pakshikereadmin', 'PAKSHIKERE'],
    ['sagarika', 'SAGARA'],
    ['loli', 'PAKSHIKERE']
  ]);

  users.forEach((user) => {
    const username = normalizeUsername(user.username);
    const presetBillTo = presetBillToByUsername.get(username);
    if (!presetBillTo) {
      return;
    }

    const nextBillTo = normalizeBillTo(presetBillTo);
    if (normalizeBillTo(user.billTo) !== nextBillTo) {
      user.billTo = nextBillTo;
      changed = true;
    }
  });

  return { users, changed };
}

function getFixedAdminBillTo(username) {
  const safeUsername = normalizeUsername(username);
  const config = FIXED_ADMIN_USERS.find((entry) => normalizeUsername(entry.username) === safeUsername);
  return config ? normalizeBillTo(config.billTo) : '';
}

function removeLegacyUsers(users) {
  const blockedUsers = new Set(['lolith']);
  const nextUsers = users.filter((user) => !blockedUsers.has(normalizeUsername(user.username)));
  return {
    users: nextUsers,
    changed: nextUsers.length !== users.length
  };
}

function ensureDefaultAdminUser(users) {
  let changed = false;

  const cleanedUsers = removeLegacyUsers(users);
  users = cleanedUsers.users;
  changed = cleanedUsers.changed;

  FIXED_ADMIN_USERS.forEach((config) => {
    const username = normalizeUsername(config.username);
    const existing = users.find((user) => normalizeUsername(user.username) === username);

    if (!existing) {
      const bootstrapPassword = getFixedAdminBootstrapPassword(config);
      if (!bootstrapPassword) {
        return;
      }
      users.push(buildFixedAdminUser(config, bootstrapPassword));
      changed = true;
      return;
    }

    if (existing.role !== 'admin') {
      existing.role = 'admin';
      changed = true;
    }

    if (existing.status !== 'approved') {
      existing.status = 'approved';
      existing.approvedAt = new Date().toISOString();
      existing.approvedBy = 'system';
      changed = true;
    }

    if (String(existing.approvedBy || '') !== 'system') {
      existing.approvedBy = 'system';
      changed = true;
    }

    const targetBillTo = normalizeBillTo(config.billTo);
    if (normalizeBillTo(existing.billTo) !== targetBillTo) {
      existing.billTo = targetBillTo;
      changed = true;
    }
  });

  const presetUsers = applyPresetUserBillTo(users);
  return { users: presetUsers.users, changed: changed || presetUsers.changed };
}

// Ties a login to the password it was made with: resetting the password ends it.
function passwordFingerprint(user) {
  return crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(`${user?.salt || ''}:${user?.passwordHash || ''}`)
    .digest('base64url')
    .slice(0, 16);
}

function createSession(user) {
  const fixedAdminBillTo = getFixedAdminBillTo(user.username);
  const payload = {
    username: String(user.username || ''),
    role: String(user.role || 'user'),
    billTo: fixedAdminBillTo || normalizeBillTo(user.billTo),
    pv: passwordFingerprint(user),
    createdAt: Date.now()
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto.createHmac('sha256', SESSION_SECRET).update(encodedPayload).digest('base64url');
  const token = `${encodedPayload}.${signature}`;
  activeSessions.set(token, {
    ...payload
  });
  return token;
}

function getSessionFromRequest(req) {
  const authHeader = String(req.headers.authorization || '');
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    return null;
  }

  const token = match[1].trim();
  const cachedSession = activeSessions.get(token);
  if (cachedSession) {
    if (Date.now() - cachedSession.createdAt > SESSION_TTL_MS) {
      activeSessions.delete(token);
      return null;
    }
    return { token, ...cachedSession };
  }

  const parts = token.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return null;
  }

  const [encodedPayload, signature] = parts;
  const expectedSignature = crypto.createHmac('sha256', SESSION_SECRET).update(encodedPayload).digest('base64url');
  const signatureBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expectedSignature);
  if (signatureBuffer.length !== expectedBuffer.length || !crypto.timingSafeEqual(signatureBuffer, expectedBuffer)) {
    return null;
  }

  let payload;
  try {
    payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8'));
  } catch {
    return null;
  }

  const session = {
    username: String(payload?.username || ''),
    role: String(payload?.role || 'user'),
    billTo: normalizeBillTo(payload?.billTo),
    pv: String(payload?.pv || ''),
    createdAt: Number(payload?.createdAt || 0)
  };

  if (!session.username || !session.createdAt) {
    return null;
  }

  if (Date.now() - session.createdAt > SESSION_TTL_MS) {
    return null;
  }

  activeSessions.set(token, session);
  return { token, ...session };
}

// A valid token is not enough: the account must still exist, be approved and have
// the same password, so disabling a user or resetting a password logs them out.
async function loadActiveSession(req) {
  const session = getSessionFromRequest(req);
  if (!session) {
    return null;
  }
  const users = await getUsers();
  const user = users.find((row) => normalizeUsername(row.username) === normalizeUsername(session.username));
  if (!user || user.status !== 'approved' || !session.pv || session.pv !== passwordFingerprint(user)) {
    activeSessions.delete(session.token);
    return null;
  }
  return { ...session, role: String(user.role || 'user') };
}

async function requireAdmin(req, res, next) {
  try {
    const session = await loadActiveSession(req);
    if (!session) {
      return res.status(401).json({ error: 'Unauthorized.' });
    }

    if (session.role !== 'admin') {
      return res.status(403).json({ error: 'Admin permission required.' });
    }

    req.session = session;
    return next();
  } catch (error) {
    return sendServerError(res, 'Failed to check login.', error);
  }
}

async function requireAuth(req, res, next) {
  try {
    const session = await loadActiveSession(req);
    if (!session) {
      return res.status(401).json({ error: 'Unauthorized.' });
    }

    req.session = session;
    return next();
  } catch (error) {
    return sendServerError(res, 'Failed to check login.', error);
  }
}

function revokeUserSessions(username) {
  const safeUsername = normalizeUsername(username);
  for (const [token, session] of activeSessions.entries()) {
    if (normalizeUsername(session.username) === safeUsername) {
      activeSessions.delete(token);
    }
  }
}

function getBusinessSheetIdForBillTo(billTo) {
  return normalizeBillTo(billTo) === 'PAKSHIKERE' ? PAKSHIKERE_GOOGLE_SHEET_ID : MASTER_GOOGLE_SHEET_ID;
}

function getBusinessSheetIdForSession(session) {
  return getBusinessSheetIdForBillTo(session?.billTo);
}

function isSameBillToScope(session, user) {
  const fixedAdminBillTo = getFixedAdminBillTo(session?.username);
  const sessionBillTo = fixedAdminBillTo || normalizeBillTo(session?.billTo);
  return sessionBillTo === normalizeBillTo(user?.billTo);
}

function canAdminManageUser(session, user) {
  if (!session || !user) {
    return false;
  }
  if (String(user.role || 'user') === 'admin') {
    return false;
  }
  return isSameBillToScope(session, user);
}

function validatePasswordStrength(password) {
  if (password.length < 8 || password.length > 128) {
    return 'Password must be 8-128 characters long.';
  }
  return '';
}

function isGoogleConfigured() {
  // `npm run local` sets this so local testing can never touch the live sheets.
  if (String(process.env.SAGARIKA_STORAGE || '').toLowerCase() === 'excel') {
    return false;
  }
  const hasJson = Boolean(GOOGLE_SERVICE_ACCOUNT_JSON);
  const hasPair = Boolean(GOOGLE_SERVICE_ACCOUNT_EMAIL && GOOGLE_PRIVATE_KEY);
  const hasFile = fs.existsSync(GOOGLE_SERVICE_ACCOUNT_FILE);
  return Boolean(googleLib && MASTER_GOOGLE_SHEET_ID && PAKSHIKERE_GOOGLE_SHEET_ID && (hasJson || hasPair || hasFile));
}

async function getSheetsClient() {
  if (!isGoogleConfigured()) {
    throw new Error('Google Sheets not configured.');
  }

  if (sheetsClient) {
    return sheetsClient;
  }

  const { google } = googleLib;
  let credentials;

  if (GOOGLE_SERVICE_ACCOUNT_JSON) {
    credentials = JSON.parse(GOOGLE_SERVICE_ACCOUNT_JSON);
  } else if (GOOGLE_SERVICE_ACCOUNT_EMAIL && GOOGLE_PRIVATE_KEY) {
    credentials = {
      type: 'service_account',
      project_id: GOOGLE_PROJECT_ID || undefined,
      client_email: GOOGLE_SERVICE_ACCOUNT_EMAIL,
      private_key: GOOGLE_PRIVATE_KEY.replace(/\\n/g, '\n')
    };
  } else {
    credentials = JSON.parse(fs.readFileSync(GOOGLE_SERVICE_ACCOUNT_FILE, 'utf8'));
  }

  const auth = new google.auth.GoogleAuth({
    credentials,
    scopes: ['https://www.googleapis.com/auth/spreadsheets']
  });

  const authClient = await auth.getClient();
  sheetsClient = google.sheets({ version: 'v4', auth: authClient });
  return sheetsClient;
}

function rowsToValueMatrix(rows) {
  const headers = [];
  const seen = new Set();

  rows.forEach((row) => {
    Object.keys(row || {}).forEach((k) => {
      if (!seen.has(k)) {
        seen.add(k);
        headers.push(k);
      }
    });
  });

  if (headers.length === 0) {
    return [['empty']];
  }

  const values = [headers];
  rows.forEach((row) => {
    values.push(headers.map((h) => (row[h] ?? '').toString()));
  });

  return values;
}

function valueMatrixToRows(values) {
  if (!Array.isArray(values) || values.length === 0) {
    return [];
  }

  const headers = (values[0] || []).map((h) => String(h || '').trim());
  const rows = [];

  for (let i = 1; i < values.length; i += 1) {
    const rowVals = values[i] || [];
    const obj = {};
    let hasAny = false;

    headers.forEach((h, idx) => {
      if (!h) return;
      const raw = rowVals[idx] ?? '';
      const val = typeof raw === 'string' ? raw.trim() : raw;
      if (val !== '') {
        hasAny = true;
      }
      obj[h] = val;
    });

    if (hasAny) {
      rows.push(obj);
    }
  }

  return rows;
}

function normalizeNumericFields(rows, numericFields) {
  return rows.map((row) => {
    const next = { ...row };
    numericFields.forEach((field) => {
      if (field in next) {
        next[field] = Number(next[field] || 0);
      }
    });
    return next;
  });
}

function roundMoney(value) {
  return Math.round(Number(value || 0) * 100) / 100;
}

// Bills saved before 2 Dec 2026 hold the discount as a percentage in `discount`
// and have no `discountAmount`. Work out the rupee amount for those, so old
// bills (and restored backups) keep their totals. Once a bill row carries
// `discountAmount`, that value is the discount.
function resolveBillDiscountAmount(row) {
  const raw = row?.discountAmount;
  if (raw !== undefined && raw !== null && String(raw).trim() !== '') {
    const amount = Number(raw);
    return Number.isFinite(amount) ? amount : 0;
  }
  const total = Number(row?.total || 0) || 0;
  const percent = Number(row?.discount || 0) || 0;
  return roundMoney((total * percent) / 100);
}

function normalizeBillRows(rows) {
  return normalizeNumericFields(rows, ['total', 'gst', 'discount', 'amountPayable']).map((row) => ({
    ...row,
    discountAmount: resolveBillDiscountAmount(row)
  }));
}

function parseBillItemsJson(value) {
  const raw = String(value || '').trim();
  if (!raw) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed
      .map((entry, index) => ({
        rowType: String(entry?.rowType || 'item').trim().toLowerCase() === 'subject' ? 'subject' : 'item',
        slNo: Number(entry?.slNo ?? index + 1),
        item: String(entry?.item || '').trim(),
        subject: String(entry?.subject || '').trim(),
        quantity: String(entry?.quantity ?? '').trim() === '#' ? '#' : Number(entry?.quantity || 0),
        unitPrice: Number(entry?.unitPrice || 0),
        amount: Number(entry?.amount || 0),
        isManualAmount: Boolean(entry?.isManualAmount)
      }))
      .filter(
        (entry) =>
          entry.rowType === 'subject'
            ? entry.subject
            : entry.item &&
              Number.isFinite(entry.slNo) &&
              (entry.quantity === '#' || Number.isFinite(entry.quantity)) &&
              Number.isFinite(entry.unitPrice) &&
              Number.isFinite(entry.amount)
      );
  } catch {
    return [];
  }
}

function extractBillItemsFromRow(row) {
  const fromJson = parseBillItemsJson(row.itemsJson);
  if (fromJson.length > 0) {
    return fromJson;
  }

  const itemName = String(row.item || '').trim();
  if (!itemName) {
    return [];
  }

  const quantityRaw = String(row.quantity ?? '').trim();
  const isManualAmount = Boolean(row.isManualAmount);
  const quantity = quantityRaw === '#' ? '#' : Number(row.quantity || 0);
  const unitPrice = Number(row.unitPrice || 0);
  const amount = Number(row.amount || quantity * unitPrice);
  const slNo = Number(row.slNo || 1);

  if (
    !(quantity === '#' || Number.isFinite(quantity)) ||
    !Number.isFinite(unitPrice) ||
    !Number.isFinite(amount) ||
    !Number.isFinite(slNo)
  ) {
    return [];
  }

  return [{ rowType: 'item', slNo, item: itemName, quantity, unitPrice, amount, isManualAmount }];
}

function getBillItemsForBillId(billItems, billId) {
  const rows = billItems.filter((entry) => billIdsMatch(entry.billId, billId));
  const flatItems = rows.flatMap((row) => extractBillItemsFromRow(row));
  flatItems.sort((a, b) => Number(a.slNo || 0) - Number(b.slNo || 0));
  return flatItems;
}

function compactBillItemsRows(billItems) {
  const grouped = new Map();

  (Array.isArray(billItems) ? billItems : []).forEach((row) => {
    const billId = String(row.billId || '').trim();
    if (!billId) {
      return;
    }

    const items = extractBillItemsFromRow(row);
    if (!grouped.has(billId)) {
      grouped.set(billId, []);
    }
    grouped.get(billId).push(...items);
  });

  return [...grouped.entries()]
    .map(([billId, items]) => {
      const sortedItems = items
        .filter((item) => (item.rowType === 'subject' ? item.subject : item.item))
        .map((item, index) =>
          item.rowType === 'subject'
            ? {
                rowType: 'subject',
                slNo: Number(item.slNo || index + 1),
                subject: String(item.subject || '').trim()
              }
            : {
                rowType: 'item',
                slNo: Number(item.slNo || index + 1),
                item: String(item.item || '').trim(),
                quantity: item.quantity === '#' ? '#' : Number(item.quantity || 0),
                unitPrice: Number(item.unitPrice || 0),
                amount: Number(item.amount || 0),
                isManualAmount: Boolean(item.isManualAmount)
              }
        );

      return {
        billId,
        itemCount: sortedItems.length,
        itemsJson: JSON.stringify(sortedItems),
        updatedAt: new Date().toISOString()
      };
    })
    .sort((a, b) => a.billId.localeCompare(b.billId, undefined, { numeric: true, sensitivity: 'base' }));
}

async function ensureGoogleSheetsWorkbookFor(spreadsheetId, requiredSheets) {
  const sheets = await getSheetsClient();
  const meta = await sheets.spreadsheets.get({
    spreadsheetId,
    fields: 'sheets.properties.title'
  });

  const existing = new Set((meta.data.sheets || []).map((s) => s.properties?.title).filter(Boolean));
  const requests = (Array.isArray(requiredSheets) ? requiredSheets : [])
    .filter((title) => !existing.has(title))
    .map((title) => ({ addSheet: { properties: { title } } }));

  if (requests.length > 0) {
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: { requests }
    });
  }
}

async function syncPakshikereUsersSheet(users) {
  const filteredUsers = (Array.isArray(users) ? users : []).filter(
    (user) => normalizeBillTo(user?.billTo) === 'PAKSHIKERE'
  );
  await writeGoogleRows('Users', filteredUsers, { spreadsheetId: PAKSHIKERE_GOOGLE_SHEET_ID });
}

async function syncGoogleUserSheets(users) {
  const allUsers = Array.isArray(users) ? users : [];
  const sagaraUsers = allUsers.filter((user) => normalizeBillTo(user?.billTo) !== 'PAKSHIKERE');
  await writeGoogleRows('Users', sagaraUsers, { spreadsheetId: MASTER_GOOGLE_SHEET_ID });
  await syncPakshikereUsersSheet(allUsers);
}

function dedupeUsersByUsername(users) {
  const byUsername = new Map();
  (Array.isArray(users) ? users : []).forEach((user) => {
    const username = normalizeUsername(user?.username);
    if (!username) {
      return;
    }
    byUsername.set(username, user);
  });
  return [...byUsername.values()];
}

async function ensureGoogleSheetsWorkbook() {
  await ensureGoogleSheetsWorkbookFor(MASTER_GOOGLE_SHEET_ID, MASTER_SHEET_NAMES);
  await ensureGoogleSheetsWorkbookFor(PAKSHIKERE_GOOGLE_SHEET_ID, PAKSHIKERE_SHEET_NAMES);

  const itemList = await readGoogleRows('Item List', { spreadsheetId: MASTER_GOOGLE_SHEET_ID });
  if (itemList.length === 0) {
    await writeGoogleRows('Item List', defaultItemList, { spreadsheetId: MASTER_GOOGLE_SHEET_ID });
  }

  const pakshikereItemList = await readGoogleRows('Item List', { spreadsheetId: PAKSHIKERE_GOOGLE_SHEET_ID });
  if (pakshikereItemList.length === 0) {
    await writeGoogleRows('Item List', defaultItemList, { spreadsheetId: PAKSHIKERE_GOOGLE_SHEET_ID });
  }

  const usersRaw = await readGoogleRows('Users', { spreadsheetId: MASTER_GOOGLE_SHEET_ID });
  const pakshikereUsersRaw = await readGoogleRows('Users', { spreadsheetId: PAKSHIKERE_GOOGLE_SHEET_ID });
  const users = dedupeUsersByUsername(normalizeUserRecords([...usersRaw, ...pakshikereUsersRaw]));
  const ensuredUsers = ensureDefaultAdminUser(users);
  // Only rewrite the Users sheets when something needs fixing, not on every start.
  if (ensuredUsers.changed || usersNeedResync(ensuredUsers.users, usersRaw, pakshikereUsersRaw)) {
    await syncGoogleUserSheets(ensuredUsers.users);
  }
}

// Reads the whole sheet (no row limit) and a fingerprint of its contents. A save
// checks the fingerprint again just before writing: if another server instance
// changed the sheet in between, the save stops instead of overwriting that change.
async function fetchSheetValues(spreadsheetId, sheetName) {
  const sheets = await getSheetsClient();
  const result = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: sheetRange(sheetName, 'A1:ZZ')
  });
  const values = result.data.values || [];
  const version = crypto.createHash('sha1').update(JSON.stringify(values)).digest('hex');
  return { values, version };
}

async function readGoogleRowsVersioned(sheetName, options = {}) {
  const spreadsheetId = String(options.spreadsheetId || MASTER_GOOGLE_SHEET_ID).trim();
  const cacheKey = `${spreadsheetId}::${String(sheetName || '').trim()}`;
  const ttlMs = options.ttlMs ?? GOOGLE_READ_CACHE_TTL_MS;
  const now = Date.now();
  const cached = googleSheetReadCache.get(cacheKey);
  if (!options.fresh && cached && now - cached.readAt < ttlMs) {
    return { rows: cached.rows.map((row) => ({ ...row })), version: cached.version };
  }

  const { values, version } = await fetchSheetValues(spreadsheetId, sheetName);
  const rows = valueMatrixToRows(values);
  googleSheetReadCache.set(cacheKey, { readAt: now, rows, version });
  return { rows: rows.map((row) => ({ ...row })), version };
}

async function readGoogleRows(sheetName, options = {}) {
  return (await readGoogleRowsVersioned(sheetName, options)).rows;
}

function sheetChangedError(sheetName) {
  const error = new Error(`Sheet "${sheetName}" changed since it was read.`);
  error.code = 'SHEET_CHANGED';
  return error;
}

async function assertSheetUnchanged(sheetName, spreadsheetId, expectedVersion) {
  if (!expectedVersion) {
    return;
  }
  const { version } = await fetchSheetValues(spreadsheetId, sheetName);
  if (version !== expectedVersion) {
    googleSheetReadCache.delete(`${spreadsheetId}::${String(sheetName || '').trim()}`);
    throw sheetChangedError(sheetName);
  }
}

function sheetRange(sheetName, cells) {
  return `'${String(sheetName).replace(/'/g, "''")}'!${cells}`;
}

function columnLetter(index) {
  let letters = '';
  let n = index;
  while (n > 0) {
    const rem = (n - 1) % 26;
    letters = String.fromCharCode(65 + rem) + letters;
    n = Math.floor((n - 1) / 26);
  }
  return letters;
}

async function writeGoogleRows(sheetName, rows, options = {}) {
  const spreadsheetId = String(options.spreadsheetId || MASTER_GOOGLE_SHEET_ID).trim();
  await assertSheetUnchanged(sheetName, spreadsheetId, options.expectedVersion);
  const sheets = await getSheetsClient();
  const values = rowsToValueMatrix(rows);
  const width = Math.max(1, ...values.map((row) => row.length));

  // Write the new rows first, then clear only what is left over below and to the
  // right. If a write fails, the sheet keeps its old rows instead of being empty.
  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: sheetRange(sheetName, 'A1'),
    valueInputOption: 'RAW',
    requestBody: { values }
  });

  const leftovers = [sheetRange(sheetName, `A${values.length + 1}:ZZ`)];
  if (width < 702) {
    leftovers.push(sheetRange(sheetName, `${columnLetter(width + 1)}1:ZZ${values.length}`));
  }
  await sheets.spreadsheets.values.batchClear({
    spreadsheetId,
    requestBody: { ranges: leftovers }
  });

  googleSheetReadCache.delete(`${spreadsheetId}::${String(sheetName || '').trim()}`);
}

// Adds rows at the end of a sheet. Google applies appends one after another, so two
// saves at the same moment both land (a whole-sheet rewrite could drop one of them).
// Returns null when the sheet's header row lacks a needed column; the caller then
// rewrites the sheet instead, which also adds the column.
// Adds any missing column names to the right end of the header row, in place.
// Returns the full header, or null for a sheet with no header at all.
async function ensureGoogleHeader(sheetName, spreadsheetId, header, keys) {
  if (header.length === 0) {
    return null;
  }
  const missing = keys.filter((key) => !header.includes(key));
  if (missing.length === 0) {
    return header;
  }
  const sheets = await getSheetsClient();
  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: sheetRange(sheetName, `${columnLetter(header.length + 1)}1`),
    valueInputOption: 'RAW',
    requestBody: { values: [missing] }
  });
  googleSheetReadCache.delete(`${spreadsheetId}::${String(sheetName || '').trim()}`);
  return [...header, ...missing];
}

async function appendGoogleRows(sheetName, rows, options = {}) {
  const spreadsheetId = String(options.spreadsheetId || MASTER_GOOGLE_SHEET_ID).trim();
  const sheets = await getSheetsClient();
  const headerResult = await sheets.spreadsheets.values.get({ spreadsheetId, range: sheetRange(sheetName, '1:1') });
  const keys = [...new Set(rows.flatMap((row) => Object.keys(row || {})))];
  const header = await ensureGoogleHeader(
    sheetName,
    spreadsheetId,
    ((headerResult.data.values || [])[0] || []).map((h) => String(h || '').trim()),
    keys
  );
  if (!header) {
    return null;
  }
  const result = await sheets.spreadsheets.values.append({
    spreadsheetId,
    range: sheetRange(sheetName, 'A1'),
    valueInputOption: 'RAW',
    insertDataOption: 'INSERT_ROWS',
    requestBody: { values: rows.map((row) => header.map((h) => (row[h] ?? '').toString())) }
  });
  googleSheetReadCache.delete(`${spreadsheetId}::${String(sheetName || '').trim()}`);
  const match = String(result.data?.updates?.updatedRange || '').match(/![A-Z]+(\d+)/);
  return { header, firstRow: match ? Number(match[1]) : 0 };
}

async function updateGoogleCell(sheetName, spreadsheetId, header, column, rowNumber, value) {
  const index = header.indexOf(column);
  if (index < 0 || !rowNumber) {
    return;
  }
  const sheets = await getSheetsClient();
  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: sheetRange(sheetName, `${columnLetter(index + 1)}${rowNumber}`),
    valueInputOption: 'RAW',
    requestBody: { values: [[String(value)]] }
  });
  googleSheetReadCache.delete(`${spreadsheetId}::${String(sheetName || '').trim()}`);
}

// Saves a new bill (with an automatic number) by appending its rows. If another save
// at the same moment took the same number, the later bill moves to the next free one.
// Returns the final bill number, or null when the sheet needs a full rewrite instead.
async function appendNewBillGoogle(billRow, billItemsRow, session, billMode) {
  const spreadsheetId = getBusinessSheetIdForSession(session);
  const { billsSheet, billItemsSheet } = getBillSheetNames(billMode);
  const billAppend = await appendGoogleRows(billsSheet, [billRow], { spreadsheetId });
  if (!billAppend) {
    return null;
  }
  let itemsAppend = await appendGoogleRows(billItemsSheet, [billItemsRow], { spreadsheetId });
  if (!itemsAppend) {
    const current = await readGoogleRowsVersioned(billItemsSheet, { spreadsheetId, fresh: true });
    await writeGoogleRows(billItemsSheet, compactBillItemsRows([...current.rows, billItemsRow]), {
      spreadsheetId,
      expectedVersion: current.version
    });
    itemsAppend = null;
  }

  let billId = billRow.billId;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const { values } = await fetchSheetValues(spreadsheetId, billsSheet);
    const idIndex = (values[0] || []).indexOf('billId');
    const sameNumberRows = [];
    values.forEach((row, index) => {
      if (index > 0 && billIdsMatch(row[idIndex], billId)) sameNumberRows.push(index + 1);
    });
    if (sameNumberRows.length <= 1 || sameNumberRows[0] === billAppend.firstRow) {
      return billId;
    }
    const otherBills = values.slice(1).map((row) => ({ billId: row[idIndex] }));
    billId = buildBillId(otherBills, billMode);
    await updateGoogleCell(billsSheet, spreadsheetId, billAppend.header, 'billId', billAppend.firstRow, billId);
    if (itemsAppend) {
      await updateGoogleCell(billItemsSheet, spreadsheetId, itemsAppend.header, 'billId', itemsAppend.firstRow, billId);
    }
  }
  return billId;
}

// Writes one existing row in place (rows never move, since new rows are only appended).
// Returns false when the row cannot be found exactly once or a column is missing.
async function updateGoogleRowInPlace(sheetName, spreadsheetId, matchRow, row) {
  const { values } = await fetchSheetValues(spreadsheetId, sheetName);
  const header = await ensureGoogleHeader(
    sheetName,
    spreadsheetId,
    (values[0] || []).map((h) => String(h || '').trim()),
    Object.keys(row)
  );
  const idIndex = header ? header.indexOf('billId') : -1;
  if (idIndex < 0) {
    return false;
  }
  const matches = [];
  values.forEach((cells, index) => {
    if (index > 0 && matchRow(cells[idIndex])) matches.push(index + 1);
  });
  if (matches.length !== 1) {
    return false;
  }
  const sheets = await getSheetsClient();
  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: sheetRange(sheetName, `A${matches[0]}:${columnLetter(header.length)}${matches[0]}`),
    valueInputOption: 'RAW',
    requestBody: { values: [header.map((h) => (row[h] ?? (values[matches[0] - 1][header.indexOf(h)] ?? '')).toString())] }
  });
  googleSheetReadCache.delete(`${spreadsheetId}::${String(sheetName || '').trim()}`);
  return true;
}

async function updateBillGoogle(billRow, billItemsRow, session, billMode) {
  const spreadsheetId = getBusinessSheetIdForSession(session);
  const { billsSheet, billItemsSheet } = getBillSheetNames(billMode);
  const same = (value) => billIdsMatch(value, billRow.billId);
  // Check the items row can be written in place before touching the bill row.
  const { values: itemValues } = await fetchSheetValues(spreadsheetId, billItemsSheet);
  const itemIdIndex = (itemValues[0] || []).indexOf('billId');
  const itemMatches = itemValues.filter((cells, index) => index > 0 && same(cells[itemIdIndex])).length;
  if (itemIdIndex < 0 || itemMatches > 1) {
    return false;
  }
  if (!(await updateGoogleRowInPlace(billsSheet, spreadsheetId, same, billRow))) {
    return false;
  }
  if (itemMatches === 0) {
    if (await appendGoogleRows(billItemsSheet, [billItemsRow], { spreadsheetId })) return true;
  } else if (await updateGoogleRowInPlace(billItemsSheet, spreadsheetId, same, billItemsRow)) {
    return true;
  }
  // Rare (items sheet changed shape meanwhile): rewrite the items sheet, checked.
  const current = await readGoogleRowsVersioned(billItemsSheet, { spreadsheetId, fresh: true });
  const others = current.rows.filter((row) => !same(row.billId));
  await writeGoogleRows(billItemsSheet, compactBillItemsRows([...others, billItemsRow]), {
    spreadsheetId,
    expectedVersion: current.version
  });
  return true;
}

async function getStorageMode() {
  if (storageMode) {
    return storageMode;
  }

  if (isGoogleConfigured()) {
    try {
      await ensureGoogleSheetsWorkbook();
      storageMode = 'google';
      console.log('Storage mode: Google Sheets');
      return storageMode;
    } catch (error) {
      // On Vercel the Excel file lives in a temporary folder that is thrown away, so
      // falling back there would report bills as saved and then lose them. Fail this
      // request instead; the next request tries Google Sheets again.
      if (process.env.VERCEL) {
        console.error(`Google Sheets unavailable: ${error.message}`);
        throw error;
      }
      console.warn(`Google Sheets unavailable, falling back to Excel: ${error.message}`);
    }
  }

  ensureWorkbook();
  storageMode = 'excel';
  console.log('Storage mode: Excel');
  return storageMode;
}

async function getAllData(options = {}, session = null) {
  const {
    includeBills = true,
    includeBillItems = true,
    includeItemList = true,
    includeBookEvents = true,
    billMode = 'with-gst'
  } = options;
  const mode = await getStorageMode();
  const { billsSheet, billItemsSheet } = getBillSheetNames(billMode);

  if (mode === 'google') {
    const spreadsheetId = getBusinessSheetIdForSession(session);
    const googleOptions = { spreadsheetId };
    const empty = { rows: [], version: '' };
    const billsRead = includeBills ? await readGoogleRowsVersioned(billsSheet, googleOptions) : empty;
    const itemListRead = includeItemList ? await readGoogleRowsVersioned('Item List', googleOptions) : empty;
    const billItemsRead = includeBillItems ? await readGoogleRowsVersioned(billItemsSheet, googleOptions) : empty;
    const bookEventsRead = includeBookEvents ? await readGoogleRowsVersioned('BookEvent', googleOptions) : empty;
    const billsRaw = billsRead.rows;
    const itemListRaw = itemListRead.rows;
    const billItemsRaw = billItemsRead.rows;
    const bookEventsRaw = bookEventsRead.rows;
    const versions = {
      bills: billsRead.version,
      billItems: billItemsRead.version,
      itemList: itemListRead.version,
      bookEvents: bookEventsRead.version
    };

    const bills = includeBills ? normalizeBillRows(billsRaw) : [];
    const billItems = includeBillItems
      ? normalizeNumericFields(billItemsRaw, ['slNo', 'quantity', 'unitPrice', 'amount'])
      : [];
    const itemList = includeItemList ? normalizeNumericFields(itemListRaw, ['price']) : [];
    const bookEvents = includeBookEvents ? normalizeNumericFields(bookEventsRaw, ['quantity']) : [];

    return { mode, bills, billItems, itemList, bookEvents, versions };
  }

  const workbook = ensureWorkbook();
  const bills = includeBills
    ? normalizeBillRows(readSheet(workbook, billsSheet))
    : [];
  const billItems = includeBillItems
    ? normalizeNumericFields(readSheet(workbook, billItemsSheet), ['slNo', 'quantity', 'unitPrice', 'amount'])
    : [];
  const itemList = includeItemList ? normalizeNumericFields(readSheet(workbook, 'Item List'), ['price']) : [];
  const bookEvents = includeBookEvents ? normalizeNumericFields(readSheet(workbook, 'BookEvent'), ['quantity']) : [];
  return { mode, bills, billItems, itemList, bookEvents, versions: {} };
}

async function saveItemList(itemList, session = null, expectedVersion = '') {
  const mode = await getStorageMode();
  if (mode === 'google') {
    await writeGoogleRows('Item List', itemList, { spreadsheetId: getBusinessSheetIdForSession(session), expectedVersion });
    return;
  }

  const workbook = ensureWorkbook();
  writeSheet(workbook, 'Item List', itemList);
  XLSX.writeFile(workbook, excelPath);
}

async function saveBillsAndItems(bills, billItems, session = null, billMode = 'with-gst', versions = {}) {
  const compactedBillItems = compactBillItemsRows(billItems);
  const { billsSheet, billItemsSheet } = getBillSheetNames(billMode);

  const mode = await getStorageMode();
  if (mode === 'google') {
    const spreadsheetId = getBusinessSheetIdForSession(session);
    // Check both sheets before writing either, so a bill is never saved without its items.
    await assertSheetUnchanged(billsSheet, spreadsheetId, versions.bills);
    await assertSheetUnchanged(billItemsSheet, spreadsheetId, versions.billItems);
    await writeGoogleRows(billsSheet, bills, { spreadsheetId });
    await writeGoogleRows(billItemsSheet, compactedBillItems, { spreadsheetId });
    return;
  }

  const workbook = ensureWorkbook();
  writeSheet(workbook, billsSheet, bills);
  writeSheet(workbook, billItemsSheet, compactedBillItems);
  XLSX.writeFile(workbook, excelPath);
}

async function saveBookEvents(bookEvents, session = null, expectedVersion = '') {
  const mode = await getStorageMode();
  if (mode === 'google') {
    await writeGoogleRows('BookEvent', bookEvents, { spreadsheetId: getBusinessSheetIdForSession(session), expectedVersion });
    return;
  }

  const workbook = ensureWorkbook();
  writeSheet(workbook, 'BookEvent', bookEvents);
  XLSX.writeFile(workbook, excelPath);
}

function usersNeedResync(users, masterRaw, pakshikereRaw) {
  const names = (rows) => normalizeUserRecords(rows).map((user) => normalizeUsername(user.username)).sort().join('|');
  const expectedPakshikere = users.filter((user) => normalizeBillTo(user.billTo) === 'PAKSHIKERE');
  const expectedSagara = users.filter((user) => normalizeBillTo(user.billTo) !== 'PAKSHIKERE');
  return names(masterRaw) !== names(expectedSagara) || names(pakshikereRaw) !== names(expectedPakshikere);
}

// Every request checks the login against the Users sheets, so those reads are cached
// for a short while. Anything that changes users reads them fresh ({ fresh: true }).
const USERS_CACHE_TTL_MS = 20 * 1000;

async function getUsers(options = {}) {
  const mode = await getStorageMode();
  if (mode === 'google') {
    const readOptions = { ttlMs: USERS_CACHE_TTL_MS, fresh: Boolean(options.fresh) };
    const masterUsersRaw = await readGoogleRows('Users', { ...readOptions, spreadsheetId: MASTER_GOOGLE_SHEET_ID });
    const pakshikereUsersRaw = await readGoogleRows('Users', { ...readOptions, spreadsheetId: PAKSHIKERE_GOOGLE_SHEET_ID });
    const users = dedupeUsersByUsername(normalizeUserRecords([...masterUsersRaw, ...pakshikereUsersRaw]));
    const ensuredUsers = ensureDefaultAdminUser(users);
    // Only rewrite the Users sheets when something actually needs fixing; this used
    // to rewrite both sheets on every login and admin page load.
    if (ensuredUsers.changed || usersNeedResync(ensuredUsers.users, masterUsersRaw, pakshikereUsersRaw)) {
      await syncGoogleUserSheets(ensuredUsers.users);
    }
    return ensuredUsers.users;
  }

  const workbook = ensureWorkbook();
  const users = normalizeUserRecords(readSheet(workbook, 'Users'));
  const ensuredUsers = ensureDefaultAdminUser(users);
  if (ensuredUsers.changed) {
    writeSheet(workbook, 'Users', ensuredUsers.users);
    XLSX.writeFile(workbook, excelPath);
  }
  return ensuredUsers.users;
}

async function saveUsers(users) {
  const mode = await getStorageMode();
  if (mode === 'google') {
    await syncGoogleUserSheets(users);
    return;
  }

  const workbook = ensureWorkbook();
  writeSheet(workbook, 'Users', users);
  XLSX.writeFile(workbook, excelPath);
}

function getNextBookEventSequence(bookEvents) {
  let maxSeq = 0;

  bookEvents.forEach((row) => {
    const id = String(row.bookingId || '');
    const match = id.match(/^BE(\d{4,})$/);
    if (match) {
      const seq = Number(match[1]);
      if (!Number.isNaN(seq) && seq > maxSeq) {
        maxSeq = seq;
      }
    }
  });

  return maxSeq + 1;
}

function parseBookEventItemsFromRow(row) {
  const selectedItemsRaw = String(row.selectedItems || '').trim();
  const itemRaw = String(row.item || '').trim();
  const qtyRaw = Number(row.quantity || 0);

  const parseCombined = (text) =>
    text
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => {
        const match = part.match(/^(.*)\sx([0-9]+(?:\.[0-9]+)?)$/i);
        if (!match) {
          return { item: part, quantity: 1 };
        }

        return {
          item: String(match[1] || '').trim(),
          quantity: Number(match[2] || 0)
        };
      });

  if (selectedItemsRaw) {
    return parseCombined(selectedItemsRaw);
  }

  if (itemRaw && Number.isFinite(qtyRaw) && qtyRaw > 0) {
    return [{ item: itemRaw, quantity: qtyRaw }];
  }

  if (itemRaw && itemRaw.includes('x')) {
    return parseCombined(itemRaw);
  }

  return [];
}

app.post('/api/auth/login', loginRateLimit, async (req, res) => {
  try {
    const username = normalizeUsername(req.body?.username);
    const password = String(req.body?.password || '');

    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required.' });
    }

    const users = await getUsers({ fresh: true });
    const user = users.find((row) => normalizeUsername(row.username) === username);
    if (!user) {
      return res.status(401).json({ error: 'Invalid username or password.' });
    }

    const expectedHash = hashPassword(password, user.salt);
    if (expectedHash !== user.passwordHash) {
      return res.status(401).json({ error: 'Invalid username or password.' });
    }

    if (user.status === 'disabled') {
      return res.status(403).json({ error: 'User is disabled. Contact admin.' });
    }

    if (user.status !== 'approved') {
      return res.status(403).json({ error: 'User is pending admin approval.' });
    }

    const token = createSession(user);
    return res.json({
      message: 'Login successful.',
      token,
      user: sanitizeUser(user)
    });
  } catch (error) {
    return sendServerError(res, 'Failed to login.', error);
  }
});

app.post('/api/auth/register', registerRateLimit, serializeWrites, async (req, res) => {
  try {
    const username = normalizeUsername(req.body?.username);
    const password = String(req.body?.password || '');
    const billTo = normalizeBillTo(req.body?.billTo);

    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required.' });
    }

    if (!/^[a-z0-9._-]{3,40}$/.test(username)) {
      return res.status(400).json({
        error: 'Username must be 3-40 chars and can only include letters, numbers, dot, underscore, hyphen.'
      });
    }

    const passwordError = validatePasswordStrength(password);
    if (passwordError) {
      return res.status(400).json({ error: passwordError });
    }

    const users = await getUsers({ fresh: true });
    const existing = users.find((row) => normalizeUsername(row.username) === username);
    if (existing) {
      if (existing.status === 'pending') {
        return res.status(409).json({ error: 'User already exists and is pending admin approval.' });
      }
      return res.status(409).json({ error: 'Username already exists.' });
    }

    users.push(createUserRecord({ username, password, billTo, role: 'user', status: 'pending' }));
    await saveUsers(users);

    return res.status(201).json({
      message: 'User created and waiting for admin approval.'
    });
  } catch (error) {
    return sendServerError(res, 'Failed to register user.', error);
  }
});

app.get('/api/auth/pending-users', requireAdmin, async (req, res) => {
  try {
    const users = await getUsers();
    const pendingUsers = users
      .filter((user) => canAdminManageUser(req.session, user) && user.status === 'pending')
      .map((user) => sanitizeUser(user));

    return res.json(pendingUsers);
  } catch (error) {
    return sendServerError(res, 'Failed to read pending users.', error);
  }
});

app.post('/api/auth/approve-user', requireAdmin, serializeWrites, async (req, res) => {
  try {
    const username = normalizeUsername(req.body?.username);
    if (!username) {
      return res.status(400).json({ error: 'Username is required.' });
    }

    const users = await getUsers({ fresh: true });
    const user = users.find((row) => normalizeUsername(row.username) === username);
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    if (user.role === 'admin') {
      return res.status(400).json({ error: 'Admin user does not require approval.' });
    }

    if (!canAdminManageUser(req.session, user)) {
      return res.status(403).json({ error: 'You can only manage users in your own Bill To group.' });
    }

    if (user.status === 'approved') {
      return res.json({ message: 'User already approved.', user: sanitizeUser(user) });
    }

    user.status = 'approved';
    user.approvedAt = new Date().toISOString();
    user.approvedBy = String(req.session.username || '');

    await saveUsers(users);
    return res.json({ message: 'User approved successfully.', user: sanitizeUser(user) });
  } catch (error) {
    return sendServerError(res, 'Failed to approve user.', error);
  }
});

app.get('/api/auth/users', requireAdmin, async (req, res) => {
  try {
    const users = await getUsers();
    const result = users
      .filter((user) => canAdminManageUser(req.session, user))
      .map((user) => sanitizeUser(user))
      .sort((a, b) => a.username.localeCompare(b.username));
    return res.json(result);
  } catch (error) {
    return sendServerError(res, 'Failed to read users.', error);
  }
});

app.post('/api/auth/reset-password', requireAdmin, serializeWrites, async (req, res) => {
  try {
    const username = normalizeUsername(req.body?.username);
    const newPassword = String(req.body?.newPassword || '');

    if (!username || !newPassword) {
      return res.status(400).json({ error: 'Username and newPassword are required.' });
    }

    const passwordError = validatePasswordStrength(newPassword);
    if (passwordError) {
      return res.status(400).json({ error: passwordError });
    }

    const users = await getUsers({ fresh: true });
    const user = users.find((row) => normalizeUsername(row.username) === username);
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    if (user.role === 'admin') {
      return res.status(400).json({ error: 'Admin password cannot be reset from this action.' });
    }

    if (!canAdminManageUser(req.session, user)) {
      return res.status(403).json({ error: 'You can only manage users in your own Bill To group.' });
    }

    const { salt, passwordHash } = createPasswordRecord(newPassword);
    user.salt = salt;
    user.passwordHash = passwordHash;
    await saveUsers(users);
    revokeUserSessions(username);
    return res.json({ message: 'Password reset successfully.', user: sanitizeUser(user) });
  } catch (error) {
    return sendServerError(res, 'Failed to reset password.', error);
  }
});

app.post('/api/auth/disable-user', requireAdmin, serializeWrites, async (req, res) => {
  try {
    const username = normalizeUsername(req.body?.username);
    if (!username) {
      return res.status(400).json({ error: 'Username is required.' });
    }

    const users = await getUsers({ fresh: true });
    const user = users.find((row) => normalizeUsername(row.username) === username);
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    if (user.role === 'admin') {
      return res.status(400).json({ error: 'Admin user cannot be disabled.' });
    }

    if (!canAdminManageUser(req.session, user)) {
      return res.status(403).json({ error: 'You can only manage users in your own Bill To group.' });
    }

    if (user.status === 'disabled') {
      return res.json({ message: 'User already disabled.', user: sanitizeUser(user) });
    }

    user.status = 'disabled';
    await saveUsers(users);
    revokeUserSessions(username);
    return res.json({ message: 'User disabled successfully.', user: sanitizeUser(user) });
  } catch (error) {
    return sendServerError(res, 'Failed to disable user.', error);
  }
});

app.post('/api/auth/enable-user', requireAdmin, serializeWrites, async (req, res) => {
  try {
    const username = normalizeUsername(req.body?.username);
    if (!username) {
      return res.status(400).json({ error: 'Username is required.' });
    }

    const users = await getUsers({ fresh: true });
    const user = users.find((row) => normalizeUsername(row.username) === username);
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    if (user.role === 'admin') {
      return res.status(400).json({ error: 'Admin user is always enabled.' });
    }

    if (!canAdminManageUser(req.session, user)) {
      return res.status(403).json({ error: 'You can only manage users in your own Bill To group.' });
    }

    if (user.status === 'approved') {
      return res.json({ message: 'User already enabled.', user: sanitizeUser(user) });
    }

    user.status = 'approved';
    if (!user.approvedAt) {
      user.approvedAt = new Date().toISOString();
    }
    if (!user.approvedBy) {
      user.approvedBy = String(req.session.username || '');
    }

    await saveUsers(users);
    return res.json({ message: 'User enabled successfully.', user: sanitizeUser(user) });
  } catch (error) {
    return sendServerError(res, 'Failed to enable user.', error);
  }
});

app.post('/api/auth/delete-user', requireAdmin, serializeWrites, async (req, res) => {
  try {
    const username = normalizeUsername(req.body?.username);
    if (!username) {
      return res.status(400).json({ error: 'Username is required.' });
    }

    const users = await getUsers({ fresh: true });
    const idx = users.findIndex((row) => normalizeUsername(row.username) === username);
    if (idx < 0) {
      return res.status(404).json({ error: 'User not found.' });
    }

    if (users[idx].role === 'admin') {
      return res.status(400).json({ error: 'Admin user cannot be deleted.' });
    }

    if (!canAdminManageUser(req.session, users[idx])) {
      return res.status(403).json({ error: 'You can only manage users in your own Bill To group.' });
    }

    const deleted = users[idx];
    users.splice(idx, 1);
    await saveUsers(users);
    revokeUserSessions(username);
    return res.json({ message: 'User deleted successfully.', user: sanitizeUser(deleted) });
  } catch (error) {
    return sendServerError(res, 'Failed to delete user.', error);
  }
});

app.get('/api/items', requireAuth, async (req, res) => {
  try {
    const { itemList } = await getAllData({
      includeBills: false,
      includeBillItems: false,
      includeItemList: true,
      includeBookEvents: false
    }, req.session);
    const result = itemList
      .map((entry) => ({ item: String(entry.item || '').trim(), price: Number(entry.price || 0) }))
      .filter((entry) => entry.item)
      .sort((a, b) => a.item.localeCompare(b.item));

    res.json(result);
  } catch (error) {
    sendServerError(res, 'Failed to read item list.', error);
  }
});

function mergeItemListChanges(currentList, baseItems, editedItems) {
  const keyOf = (name) => String(name || '').trim();
  const basePrices = new Map();
  (Array.isArray(baseItems) ? baseItems : []).forEach((entry) => {
    const name = keyOf(entry?.item);
    if (name) basePrices.set(name, Number(entry?.price || 0));
  });
  const edited = new Map();
  editedItems.forEach((entry) => edited.set(keyOf(entry.item), entry));

  const removed = new Set([...basePrices.keys()].filter((name) => !edited.has(name)));
  const changed = editedItems.filter(
    (entry) => !basePrices.has(keyOf(entry.item)) || basePrices.get(keyOf(entry.item)) !== entry.price
  );

  const result = (Array.isArray(currentList) ? currentList : [])
    .map((entry) => ({ item: keyOf(entry.item), price: Number(entry.price || 0) }))
    .filter((entry) => entry.item && !removed.has(entry.item));
  const indexByName = new Map(result.map((entry, index) => [entry.item, index]));
  changed.forEach((entry) => {
    const name = keyOf(entry.item);
    if (indexByName.has(name)) {
      result[indexByName.get(name)] = { item: name, price: entry.price };
    } else {
      indexByName.set(name, result.length);
      result.push({ item: name, price: entry.price });
    }
  });
  return result;
}

app.post('/api/items', requireAuth, serializeWrites, async (req, res) => {
  try {
    const items = Array.isArray(req.body.items) ? req.body.items : [];

    if (items.length === 0) {
      return res.status(400).json({ error: 'At least one item is required.' });
    }

    const normalized = items
      .map((entry) => ({
        item: String(entry.item || '').trim(),
        price: Number(entry.price || 0)
      }))
      .filter((entry) => entry.item);

    const hasInvalid = normalized.some((entry) => Number.isNaN(entry.price) || entry.price < 0);
    if (hasInvalid) {
      return res.status(400).json({ error: 'Invalid item price found.' });
    }

    // The Items page sends the list it loaded (baseItems) with the edited list, so only
    // the user's own changes are applied to the current sheet: items added meanwhile
    // by a bill or by another person are kept. Older pages send no baseItems and
    // replace the whole list, as before.
    if (!Array.isArray(req.body.baseItems)) {
      await saveItemList(normalized, req.session);
      return res.json({ message: 'Item List saved successfully.', count: normalized.length });
    }

    const { itemList: currentList, versions } = await getAllData({
      includeBills: false,
      includeBillItems: false,
      includeItemList: true,
      includeBookEvents: false
    }, req.session);
    const merged = mergeItemListChanges(currentList, req.body.baseItems, normalized);
    await saveItemList(merged, req.session, versions.itemList);
    res.json({ message: 'Item List saved successfully.', count: merged.length });
  } catch (error) {
    sendServerError(res, 'Failed to save item list.', error);
  }
});

app.post('/api/bills', requireAuth, serializeWrites, async (req, res) => {
  try {
    const billMode = normalizeBillMode(req.body?.billMode);
    const { bills, billItems, itemList, versions } = await getAllData({
      includeBills: true,
      includeBillItems: true,
      includeItemList: true,
      includeBookEvents: false,
      billMode
    }, req.session);
    const { itemList: nextItemList, addedItems, updatedItems } = appendMissingItemsToItemList(itemList, req.body?.items);
    const normalizedPayload = buildNormalizedBillPayload(req.body, nextItemList);
    if (normalizedPayload.error) {
      return res.status(400).json({ error: normalizedPayload.error });
    }
    const payload = normalizedPayload.data;

    if (addedItems.length > 0 || updatedItems.length > 0) {
      await saveItemList(nextItemList, req.session, versions.itemList);
    }

    const requestedBillId = String(payload.billId || '').trim();
    let billId = requestedBillId || buildBillId(bills, billMode);
    const billExists = bills.some((bill) => billIdsMatch(bill.billId, billId));
    if (billExists) {
      return res.status(409).json({ error: `Bill number already exists: ${billId}` });
    }

    const newBillRow = {
      billId,
      billDate: payload.billDate,
      eventDay: payload.eventDay,
      billMode: payload.billMode,
      customerName: payload.customerName,
      customerDetail: payload.customerDetail,
      event: payload.event,
      phoneNumber: payload.phoneNumber,
      gstNo: payload.gstNo,
      eWay: payload.eWay,
      address: payload.address,
      note: payload.note,
      selectedItems: payload.selectedItems,
      total: payload.total,
      gst: payload.gst,
      discount: payload.discount,
      discountAmount: payload.discountAmount,
      amountPayable: payload.amountPayable,
      createdAt: new Date().toISOString()
    };
    const newBillItemsRow = {
      billId,
      itemCount: payload.normalizedItems.length,
      itemsJson: JSON.stringify(payload.normalizedItems),
      updatedAt: new Date().toISOString()
    };

    // A new bill with an automatic number is appended, so saves at the same moment
    // cannot overwrite each other. Manual numbers and the Excel file use a full write.
    let appendedBillId = null;
    if (!requestedBillId && (await getStorageMode()) === 'google') {
      appendedBillId = await appendNewBillGoogle(newBillRow, newBillItemsRow, req.session, billMode);
    }
    if (appendedBillId) {
      billId = appendedBillId;
    } else {
      bills.push(newBillRow);
      billItems.push(newBillItemsRow);
      await saveBillsAndItems(bills, billItems, req.session, billMode, versions);
    }
    res.status(201).json({ message: 'Bill saved successfully.', billId, addedItems, updatedItems });
  } catch (error) {
    sendServerError(res, 'Failed to save bill.', error);
  }
});

app.put('/api/bills/:billId', requireAuth, serializeWrites, async (req, res) => {
  try {
    const billId = String(req.params.billId || '').trim();
    if (!billId) {
      return res.status(400).json({ error: 'Bill ID is required.' });
    }

    const requestedBillMode = normalizeBillMode(req.body?.billMode);

    let activeBillMode = requestedBillMode;
    let { bills, billItems, itemList, versions } = await getAllData({
      includeBills: true,
      includeBillItems: true,
      includeItemList: true,
      includeBookEvents: false,
      billMode: activeBillMode
    }, req.session);

    let billIndex = bills.findIndex((bill) => billIdsMatch(bill.billId, billId));
    if (billIndex < 0) {
      const fallbackBillMode = activeBillMode === 'no-gst' ? 'with-gst' : 'no-gst';
      const fallbackData = await getAllData({
        includeBills: true,
        includeBillItems: true,
        includeItemList: true,
        includeBookEvents: false,
        billMode: fallbackBillMode
      }, req.session);
      const fallbackIndex = fallbackData.bills.findIndex((bill) => billIdsMatch(bill.billId, billId));
      if (fallbackIndex >= 0) {
        activeBillMode = fallbackBillMode;
        bills = fallbackData.bills;
        billItems = fallbackData.billItems;
        itemList = fallbackData.itemList;
        versions = fallbackData.versions;
        billIndex = fallbackIndex;
      } else {
        return res.status(404).json({ error: 'Bill not found.' });
      }
    }

    const { itemList: nextItemList, addedItems, updatedItems } = appendMissingItemsToItemList(itemList, req.body?.items);
    const normalizedPayload = buildNormalizedBillPayload(req.body, nextItemList);
    if (normalizedPayload.error) {
      return res.status(400).json({ error: normalizedPayload.error });
    }
    const payload = normalizedPayload.data;

    if (addedItems.length > 0 || updatedItems.length > 0) {
      await saveItemList(nextItemList, req.session, versions.itemList);
    }

    const existing = bills[billIndex] || {};
    const persistedBillMode = normalizeBillMode(existing.billMode || activeBillMode);
    bills[billIndex] = {
      ...existing,
      billId,
      billDate: payload.billDate,
      eventDay: payload.eventDay,
      // Preserve the sheet-backed bill mode on update so cross-mode lookup fallback
      // does not relabel a No-GST bill as with-gst (or vice versa).
      billMode: persistedBillMode,
      customerName: payload.customerName,
      customerDetail: payload.customerDetail,
      event: payload.event,
      phoneNumber: payload.phoneNumber,
      gstNo: payload.gstNo,
      eWay: payload.eWay,
      address: payload.address,
      note: payload.note,
      selectedItems: payload.selectedItems,
      total: payload.total,
      gst: payload.gst,
      discount: payload.discount,
      discountAmount: payload.discountAmount,
      amountPayable: payload.amountPayable,
      createdAt: String(existing.createdAt || new Date().toISOString()),
      updatedAt: new Date().toISOString()
    };

    const updatedBillItemsRow = {
      billId,
      itemCount: payload.normalizedItems.length,
      itemsJson: JSON.stringify(payload.normalizedItems),
      updatedAt: new Date().toISOString()
    };

    // In Google Sheets, write just this bill's rows, so a bill someone else adds at
    // the same moment is never overwritten. Otherwise, a checked full write.
    const updatedInPlace =
      (await getStorageMode()) === 'google' &&
      (await updateBillGoogle(bills[billIndex], updatedBillItemsRow, req.session, activeBillMode));
    if (!updatedInPlace) {
      const nextBillItems = billItems.filter((row) => !billIdsMatch(row.billId, billId));
      nextBillItems.push(updatedBillItemsRow);
      await saveBillsAndItems(bills, nextBillItems, req.session, activeBillMode, versions);
    }
    res.json({ message: 'Bill updated successfully.', billId, addedItems, updatedItems });
  } catch (error) {
    sendServerError(res, 'Failed to update bill.', error);
  }
});

app.post('/api/book-events', requireAuth, serializeWrites, async (req, res) => {
  try {
    const { eventDay, eventName, customerName, phoneNumber, address, note, items, saveMode, bookingId: requestedBookingIdRaw } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'At least one item is required.' });
    }

    const normalizedPhone = normalizePhoneNumber(phoneNumber);
    if (normalizedPhone.length !== 10) {
      return res.status(400).json({ error: 'Phone number must be a valid 10-digit number.' });
    }

    const { itemList, bookEvents, versions } = await getAllData({
      includeBills: false,
      includeBillItems: false,
      includeItemList: true,
      includeBookEvents: true
    }, req.session);
    const { itemList: nextItemList, addedItems } = appendMissingItemsToItemList(itemList, items);
    const priceMap = getItemPriceMap(nextItemList);

    const normalizedItems = items.map((entry) => ({
      item: String(entry.item || '').trim(),
      quantity: Number(entry.quantity || 0)
    }));

    const hasInvalidItem = normalizedItems.some(
      (entry) =>
        !entry.item ||
        !Object.prototype.hasOwnProperty.call(priceMap, entry.item) ||
        Number.isNaN(entry.quantity) ||
        entry.quantity <= 0
    );

    if (hasInvalidItem) {
      return res.status(400).json({ error: 'Enter a valid item name and quantity.' });
    }

    if (addedItems.length > 0) {
      await saveItemList(nextItemList, req.session, versions.itemList);
    }

    const requestedBookingId = String(requestedBookingIdRaw || '').trim();
    const normalizedSaveMode = String(saveMode || '').toLowerCase();
    let bookingId = `BE${String(getNextBookEventSequence(bookEvents)).padStart(4, '0')}`;

    if (normalizedSaveMode === 'overwrite' && requestedBookingId) {
      bookingId = requestedBookingId;
      for (let i = bookEvents.length - 1; i >= 0; i -= 1) {
        if (String(bookEvents[i].bookingId || '').trim() === bookingId) {
          bookEvents.splice(i, 1);
        }
      }
    }
    const createdAt = new Date().toISOString();
    const safeEventDay = eventDay || new Date().toISOString().slice(0, 10);
    const safeEventName = String(eventName || '').trim();
    const safeCustomerName = String(customerName || '').trim() || 'Walk-in Customer';
    const safeAddress = String(address || '').trim();
    const safeNote = String(note || '').trim();

    const selectedItems = normalizedItems.map((entry) => `${entry.item} x${entry.quantity}`).join(', ');

    bookEvents.push({
      bookingId,
      eventDay: safeEventDay,
      event: safeEventName,
      name: safeCustomerName,
      phoneNumber: normalizedPhone,
      address: safeAddress,
      note: safeNote,
      item: selectedItems,
      quantity: '',
      selectedItems,
      createdAt
    });

    await saveBookEvents(bookEvents, req.session, versions.bookEvents);
    res.status(201).json({ message: 'Book event saved successfully.', bookingId, addedItems });
  } catch (error) {
    sendServerError(res, 'Failed to save book event.', error);
  }
});

app.get('/api/book-events/next-booking-number', requireAuth, async (req, res) => {
  try {
    const { bookEvents } = await getAllData({
      includeBills: false,
      includeBillItems: false,
      includeItemList: false,
      includeBookEvents: true
    }, req.session);
    const nextBookingId = `BE${String(getNextBookEventSequence(bookEvents)).padStart(4, '0')}`;
    res.json({ bookingId: nextBookingId });
  } catch (error) {
    sendServerError(res, 'Failed to get next booking number.', error);
  }
});

app.get('/api/bills/next-bill-number', requireAuth, async (req, res) => {
  try {
    const billMode = normalizeBillMode(req.query.billMode || 'with-gst');
    const { bills } = await getAllData({
      includeBills: true,
      includeBillItems: false,
      includeItemList: false,
      includeBookEvents: false,
      billMode
    }, req.session);
    const billId = buildBillId(bills, billMode);
    res.json({ billId });
  } catch (error) {
    sendServerError(res, 'Failed to get next bill number.', error);
  }
});

app.get('/api/book-events', requireAuth, async (req, res) => {
  try {
    const { bookEvents } = await getAllData({
      includeBills: false,
      includeBillItems: false,
      includeItemList: false,
      includeBookEvents: true
    }, req.session);
    const phoneFilter = normalizePhoneNumber(req.query.phoneNumber || '');

    const grouped = new Map();

    bookEvents.forEach((row) => {
      const bookingId = String(row.bookingId || '').trim();
      if (!bookingId) {
        return;
      }

      const phoneNumber = normalizePhoneNumber(row.phoneNumber || '');
      if (phoneFilter && !phoneNumber.includes(phoneFilter)) {
        return;
      }

      if (!grouped.has(bookingId)) {
        grouped.set(bookingId, {
          bookingId,
          eventDay: String(row.eventDay || ''),
          event: String(row.event || ''),
          name: String(row.name || ''),
          phoneNumber,
          address: String(row.address || ''),
          note: String(row.note || ''),
          createdAt: String(row.createdAt || ''),
          items: []
        });
      }

      const entry = grouped.get(bookingId);
      const parsedItems = parseBookEventItemsFromRow(row);
      parsedItems.forEach((item) => {
        entry.items.push(item);
      });
    });

    const result = [...grouped.values()]
      .map((entry) => ({
        ...entry,
        items: entry.items.filter((item) => item.item && Number.isFinite(item.quantity) && item.quantity > 0)
      }))
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

    res.json(result);
  } catch (error) {
    sendServerError(res, 'Failed to read book events.', error);
  }
});

app.get('/api/bills', requireAuth, async (req, res) => {
  try {
    const requestedBillMode = normalizeBillMode(req.query.billMode || 'with-gst');
    const { bills, billItems } = await getAllData({
      includeBills: true,
      includeBillItems: true,
      includeItemList: false,
      includeBookEvents: false,
      billMode: requestedBillMode
    }, req.session);
    const phoneFilter = normalizePhoneNumber(req.query.phoneNumber || '');

    const result = bills
      .filter((bill) => {
        if (!phoneFilter) {
          return true;
        }

        const billPhone = normalizePhoneNumber(bill.phoneNumber || '');
        return billPhone.includes(phoneFilter);
      })
      .map((bill) => ({
        ...bill,
        items: getBillItemsForBillId(billItems, bill.billId)
      }))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    res.json(result);
  } catch (error) {
    sendServerError(res, 'Failed to read bills.', error);
  }
});

function startServer(port = PORT) {
  return app.listen(port, async () => {
    const mode = await getStorageMode();
    console.log(`Server running at http://localhost:${port} (${mode})`);
  });
}

if (require.main === module) {
  startServer();
}

app.startServer = startServer;
module.exports = app;
