/*
 * Automatic checks: `npm test`
 * Starts the server on a throwaway Excel data folder (never the live Google Sheets),
 * runs the checks for both branches and both bill types, then deletes the folder.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sagarika-test-'));
Object.assign(process.env, {
  SAGARIKA_STORAGE: 'excel',
  SAGARIKA_DATA_DIR: dataDir,
  SAGARIKA_ADMIN_PASSWORD_SAGARA: 'TestSagara#1',
  SAGARIKA_ADMIN_PASSWORD_PAKSHIKERE: 'TestPakshikere#1',
  SAGARIKA_SESSION_SECRET: 'test-secret-'.repeat(6)
});
delete process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
delete process.env.GOOGLE_PRIVATE_KEY;

const app = require('../server.js');

let failures = 0;
function check(name, ok, detail) {
  if (!ok) failures += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok || detail === undefined ? '' : `  ${JSON.stringify(detail)}`}`);
}

const server = app.listen(0, async () => {
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = async (method, url, body, token) => {
    const res = await fetch(base + url, {
      method,
      headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined
    });
    return [res.status, await res.json().catch(() => null)];
  };

  try {
    for (const [username, password] of [
      ['sagaraadmin', 'TestSagara#1'],
      ['pakshikereadmin', 'TestPakshikere#1']
    ]) {
      console.log(`\n${username}`);
      const [, login] = await call('POST', '/api/auth/login', { username, password });
      const token = login && login.token;
      check('login', Boolean(token), login);
      if (!token) continue;

      const items = [{ rowType: 'item', slNo: 1, item: 'Test Chair', quantity: '#1', amount: 2030, isManualAmount: true }];
      const bill = { billDate: '2026-12-02', customerName: 'Test', phoneNumber: '9999999999', items };

      for (const mode of ['with-gst', 'no-gst']) {
        const gst = mode === 'with-gst' ? 18 : 0;
        const find = async (id) => {
          const [, bills] = await call('GET', `/api/bills?billMode=${mode}`, null, token);
          return (bills || []).find((b) => b.billId === id);
        };

        const [s1, r1] = await call('POST', '/api/bills', { ...bill, billMode: mode, gst, discountAmount: 250 }, token);
        const saved = await find(r1 && r1.billId);
        const want = 2030 + (2030 * gst) / 100 - 250;
        check(`${mode}: ₹250 discount saved, payable ${want}`, s1 === 201 && saved && saved.discountAmount === 250 && Math.abs(saved.amountPayable - want) < 0.01, saved);

        const [, r2] = await call('POST', '/api/bills', { ...bill, billMode: mode, gst, discount: 12 }, token);
        check(`${mode}: old page sending 12% becomes ₹243.60`, (await find(r2 && r2.billId))?.discountAmount === 243.6);

        const [, rEvent] = await call('POST', '/api/bills', { ...bill, billMode: mode, gst, event: 'Wedding' }, token);
        check(`${mode}: event name saved with the bill`, (await find(rEvent && rEvent.billId))?.event === 'Wedding');

        const [s3] = await call('POST', '/api/bills', { ...bill, billMode: mode, gst, discountAmount: 999999 }, token);
        check(`${mode}: discount above bill total refused`, s3 === 400);
        const [s4] = await call('POST', '/api/bills', { ...bill, billMode: mode, gst, discountAmount: -5 }, token);
        check(`${mode}: negative discount refused`, s4 === 400);

        const [s5] = await call('PUT', `/api/bills/${encodeURIComponent(r1.billId)}`, { ...bill, billMode: mode, gst, discountAmount: 100 }, token);
        check(`${mode}: edit bill discount to ₹100`, s5 === 200 && (await find(r1.billId))?.discountAmount === 100);

        // Local test mode keeps both branches in one file, so check numbering once.
        if (username !== 'sagaraadmin') continue;
        const suffix = mode === 'no-gst' ? 'S' : '';
        const [s6] = await call('POST', '/api/bills', { ...bill, billMode: mode, gst, billId: `9999${suffix}` }, token);
        const [, next] = await call('GET', `/api/bills/next-bill-number?billMode=${mode}`, null, token);
        check(`${mode}: after bill 9999 the next number is 10000${suffix}`, s6 === 201 && next && next.billId === `10000${suffix}`, next);
        const [s7, r7] = await call('POST', '/api/bills', { ...bill, billMode: mode, gst }, token);
        const [, next2] = await call('GET', `/api/bills/next-bill-number?billMode=${mode}`, null, token);
        check(`${mode}: bill 10000${suffix} saves and the next is 10001${suffix}`, s7 === 201 && r7.billId === `10000${suffix}` && next2.billId === `10001${suffix}`, { r7, next2 });
      }

      // Items page: only this person's changes are applied.
      const [, loaded] = await call('GET', '/api/items', null, token);
      // Meanwhile a bill adds a new item to the list.
      await call('POST', '/api/bills', { ...bill, billMode: 'with-gst', gst: 18, items: [{ ...items[0], item: 'Added By Bill' }] }, token);
      const edited = loaded
        .filter((entry) => entry.item !== 'Test Chair')
        .map((entry) => (entry.item === 'Sugar (1kg)' ? { ...entry, price: 60 } : entry))
        .concat([{ item: 'New Tent', price: 500 }]);
      const [s8] = await call('POST', '/api/items', { items: edited, baseItems: loaded }, token);
      const [, after] = await call('GET', '/api/items', null, token);
      const names = new Set(after.map((entry) => entry.item));
      check('items: save keeps an item a bill added meanwhile', s8 === 200 && names.has('Added By Bill'));
      check('items: removed item is gone, new item added', !names.has('Test Chair') && names.has('New Tent'));
      check('items: price change applied', after.find((entry) => entry.item === 'Sugar (1kg)')?.price === 60);

      // Old bills keep the price they were billed at when the Item List price changes.
      const sugarRow = (qty, extra = {}) => [{ rowType: 'item', slNo: 1, item: 'Sugar (1kg)', quantity: qty, amount: 0, isManualAmount: false, ...extra }];
      const [, oldBill] = await call('POST', '/api/bills', { ...bill, billMode: 'with-gst', gst: 18, items: sugarRow(3) }, token);
      const findBill = async (id) => (await call('GET', '/api/bills?billMode=with-gst', null, token))[1].find((b) => b.billId === id);
      check('old price: bill saved at ₹60 × 3 = ₹180', (await findBill(oldBill.billId))?.total === 180);
      const [, listNow] = await call('GET', '/api/items', null, token);
      await call('POST', '/api/items', { items: listNow.map((e) => (e.item === 'Sugar (1kg)' ? { ...e, price: 75 } : e)), baseItems: listNow }, token);
      check('old price: bill still ₹180 after list price became ₹75', (await findBill(oldBill.billId))?.total === 180);
      await call('PUT', `/api/bills/${encodeURIComponent(oldBill.billId)}`, { ...bill, billMode: 'with-gst', gst: 18, items: sugarRow(4, { lockedUnitPrice: 60 }) }, token);
      check('old price: editing the old bill keeps ₹60 a piece (4 × 60 = ₹240)', (await findBill(oldBill.billId))?.total === 240);
      const [, newBill] = await call('POST', '/api/bills', { ...bill, billMode: 'with-gst', gst: 18, items: sugarRow(4) }, token);
      check('old price: a new bill uses the latest ₹75 (4 × 75 = ₹300)', (await findBill(newBill.billId))?.total === 300);
    }

    console.log('\nsign-up limit');
    const statuses = [];
    for (let i = 0; i < 6; i += 1) {
      const [status] = await call('POST', '/api/auth/register', { username: `tester${i}`, password: 'Str0ng#Passw0rd', billTo: 'SAGARA' });
      statuses.push(status);
    }
    check('5 sign-ups allowed, the 6th refused', statuses.slice(0, 5).every((s) => s === 201) && statuses[5] === 429, statuses);
  } catch (error) {
    failures += 1;
    console.log('ERROR', error);
  }

  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
  console.log(failures ? `\n${failures} check(s) FAILED` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
});
