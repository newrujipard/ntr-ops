/**
 * DayOps · ระบบขาย-ซื้อ-สต็อก (หลังบ้าน Google Apps Script)
 * ใช้คู่กับ dayops-stock/index.html (ตั้งค่า const API = URL ของ Web App นี้)
 *
 * ตั้งค่าครั้งแรก
 * 1. สร้าง Google Sheet ใหม่ของลูกค้า → ส่วนขยาย → Apps Script → วางไฟล์นี้
 * 2. รัน aSetup() หนึ่งครั้ง (สร้างแท็บ + หัวคอลัมน์)
 * 3. Project Settings → Script Properties ใส่
 *      KEY_<ชื่อ> = รหัสสุ่มของแต่ละคน   (เช่น KEY_owner, KEY_sale1, KEY_acct)
 *      GEMINI_KEY = คีย์ Google AI Studio ของลูกค้า (ตั้ง spend cap ในบัญชีด้วย)
 * 4. Deploy → New deployment → Web app · Execute as: Me · Who has access: Anyone
 *    แก้ครั้งต่อไป: Manage deployments → ✏️ → Version: New version (URL เดิม)
 * 5. ส่งลิงก์ให้แต่ละคนแบบแยกกัน: https://<github pages>/dayops-stock/?k=<รหัส>
 */

const USERS_ = {            // ชื่อใน Script Properties (KEY_<ชื่อ>) → สิทธิ์
  owner: { name: 'เจ้าของร้าน', role: 'owner' },  // ทุกอย่าง
  sale1: { name: 'หน้าร้าน', role: 'staff' },     // ขาย/รับของ/ดูสต็อก ไม่เห็นทุนและตั้งค่า
  acct:  { name: 'ฝ่ายบัญชี', role: 'acct' }      // ดูเอกสารภาษีและรายงาน แก้ไม่ได้
};
const TABS_ = {
  Docs:     ['id','type','no','date','party','grand','vat','status','ref','updated','by','json'],
  Products: ['sku','name','cat','unit','cost','price','reorder','json'],
  Contacts: ['id','type','name','tax','branch','phone','json'],
  Settings: ['key','json'],
  Usage:    ['time','user','what','model','inTokens','outTokens','estTHB']
};
const PFX_ = { QT:'QT', SO:'SO', DN:'DN', IV:'IV', CN:'CN', RC:'RC', PO:'PO', GR:'GR', ADJ:'AJ', TR:'TR' };
const GEMINI_MODEL_ = 'gemini-2.5-flash';

/* ---------------- พื้นฐาน ---------------- */
function sheet_(n) {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(n);
  if (!sh) { sh = ss.insertSheet(n); sh.appendRow(TABS_[n]); sh.setFrozenRows(1); }
  return sh;
}
function rows_(n) {
  const v = sheet_(n).getDataRange().getValues(); const h = v.shift();
  return v.filter(r => r[0] !== '').map(r => { const o = {}; h.forEach((k, i) => o[k] = r[i]); return o; });
}
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function user_(k) {
  if (!k) return null;
  const props = PropertiesService.getScriptProperties().getProperties();
  for (const p in props) if (p.indexOf('KEY_') === 0 && props[p] === k) {
    const id = p.slice(4); const u = USERS_[id] || { name: id, role: 'staff' };
    return Object.assign({ id: id }, u);
  }
  return null;
}
function aSetup() { Object.keys(TABS_).forEach(sheet_); }

/* ---------------- อ่าน ---------------- */
function doGet(e) {
  const u = user_(e.parameter.k);
  if (!u) return json_({ ok: false, error: 'รหัสไม่ถูกต้อง' });
  return json_({ ok: true, data: scope_(all_(), u), role: u.role, user: u.name });
}
function all_() {
  const st = rows_('Settings').find(r => r.key === 'settings');
  return {
    settings: st ? JSON.parse(st.json) : defaultSettings_(),
    products: rows_('Products').map(r => JSON.parse(r.json)),
    contacts: rows_('Contacts').map(r => JSON.parse(r.json)),
    docs: rows_('Docs').map(r => JSON.parse(r.json))
  };
}
/* ตัดข้อมูลตามสิทธิ์ที่ฝั่งเซิร์ฟเวอร์ (ไม่ใช่แค่ซ่อนหน้าเว็บ) */
function scope_(d, u) {
  if (u.role === 'owner') return d;
  if (d.settings.ai) d.settings.ai = { model: d.settings.ai.model };
  if (u.role === 'staff') d.products.forEach(p => { delete p.cost; });
  if (u.role === 'acct') d.docs = d.docs.filter(x => ['IV','CN','GR','RC','ADJ','DN'].indexOf(x.type) >= 0);
  return d;
}
function defaultSettings_() {
  return { shop: { name: '', addr: '', tax: '', branch: 'สำนักงานใหญ่', phone: '' }, vatReg: true,
    feats: { scan: 1, tier: 0, uom: 1, credit: 1, so: 0, pos: 0, wh: 0, qtyDisc: 0 }, whs: ['คลังหลัก'], ai: { model: GEMINI_MODEL_ } };
}

/* ---------------- เขียน ---------------- */
function doPost(e) {
  const u = user_(e.parameter.k);
  if (!u) return json_({ ok: false, error: 'รหัสไม่ถูกต้อง' });
  let b; try { b = JSON.parse(e.postData.contents); } catch (x) { return json_({ ok: false, error: 'ข้อมูลผิดรูปแบบ' }); }
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    if (u.role === 'acct' && b.action !== 'ocr') return json_({ ok: false, error: 'สิทธิ์ฝ่ายบัญชีดูได้อย่างเดียว' });
    if (u.role === 'staff' && /^(settingsSave)$/.test(b.action)) return json_({ ok: false, error: 'เฉพาะเจ้าของร้าน' });
    switch (b.action) {
      case 'docSave':      return json_(docSave_(b.doc, u));
      case 'productSave':  return json_(upsert_('Products', 'sku', b.product, p => [p.sku, p.name, p.cat, p.unit, p.cost, p.price, p.reorder], u));
      case 'contactSave':  return json_(upsert_('Contacts', 'id', b.contact, c => [c.id, c.type, c.name, c.tax, c.branch, c.phone], u));
      case 'settingsSave': return json_(settingsSave_(b.settings));
      case 'ocr':          return json_(ocr_(b.image, b.kind, u));
      default:             return json_({ ok: false, error: 'ไม่รู้จักคำสั่ง ' + b.action });
    }
  } catch (x) {
    return json_({ ok: false, error: String(x.message || x) });
  } finally { lock.releaseLock(); }
}

function docSave_(d, u) {
  if (!d || !d.id || !PFX_[d.type]) return { ok: false, error: 'เอกสารไม่ครบ' };
  const sh = sheet_('Docs'); const v = sh.getDataRange().getValues();
  let row = -1; const nos = {};
  for (let i = 1; i < v.length; i++) { if (v[i][0] === d.id) row = i + 1; else nos[v[i][2]] = 1; }
  if (row > 0) {
    const old = JSON.parse(v[row - 1][11]);
    // ใบกำกับภาษี/ใบลดหนี้ที่ออกแล้ว แก้ได้เฉพาะสถานะยกเลิกและการรับเงิน ห้ามแก้ตัวเลข
    if ((old.type === 'IV' || old.type === 'CN') && old.status !== 'void') {
      const same = JSON.stringify(old.items) === JSON.stringify(d.items) && old.party === d.party && old.vat === d.vat;
      if (!same && u.role !== 'owner') return { ok: false, error: 'ใบกำกับภาษีที่ออกแล้วแก้รายการไม่ได้ ให้ยกเลิกแล้วออกใหม่ หรือออกใบลดหนี้' };
    }
    d.no = old.no; // เลขที่เดิมห้ามเปลี่ยน
  } else if (!d.no || nos[d.no]) {
    d.no = nextNo_(d.type, d.date, nos);       // ออกเลขให้ใหม่ถ้าชนกับคนอื่น
  }
  const c = calc_(d);
  const line = [d.id, d.type, d.no, d.date, d.party || '', c.grand, c.vat, d.status || 'active', d.ref || '', new Date(), u.name, JSON.stringify(d)];
  if (row > 0) sh.getRange(row, 1, 1, line.length).setValues([line]); else sh.appendRow(line);
  return { ok: true, doc: { id: d.id, no: d.no } };
}
function nextNo_(type, date, nos) {
  const ym = String(+date.slice(0, 4) + 543).slice(2) + date.slice(5, 7);
  const pre = PFX_[type] + ym; let mx = 0;
  Object.keys(nos).forEach(n => { if (String(n).indexOf(pre) === 0) mx = Math.max(mx, +String(n).slice(pre.length) || 0); });
  return pre + ('000' + (mx + 1)).slice(-4);
}
/* ต้องคำนวณแบบเดียวกับ calc() ในหน้าเว็บ ให้ตัวเลขตรงกัน */
function calc_(d) {
  const r2 = n => Math.round((+n || 0) * 100) / 100;
  let sub = 0; (d.items || []).forEach(i => { sub += r2((+i.qty || 0) * (+i.price || 0) - (+i.disc || 0)); }); sub = r2(sub);
  const mode = d.vat || 'ex'; let base = sub, vat = 0;
  if (mode === 'ex') vat = r2(sub * .07); else if (mode === 'in') { base = r2(sub * 100 / 107); vat = r2(sub - base); }
  return { sub: sub, base: base, vat: vat, grand: mode === 'ex' ? r2(sub + vat) : sub };
}
function upsert_(tab, key, o, cols, u) {
  if (!o || !o[key]) return { ok: false, error: 'ข้อมูลไม่ครบ' };
  if (tab === 'Products' && u.role !== 'owner') {           // พนักงานไม่เห็นทุน → อย่าให้ทุนหาย
    const old = rows_('Products').find(r => r.sku === o.sku); if (old) o.cost = JSON.parse(old.json).cost;
  }
  const sh = sheet_(tab); const v = sh.getDataRange().getValues();
  const line = cols(o).concat([JSON.stringify(o)]);
  for (let i = 1; i < v.length; i++) if (v[i][0] === o[key]) { sh.getRange(i + 1, 1, 1, line.length).setValues([line]); return { ok: true }; }
  sh.appendRow(line); return { ok: true };
}
function settingsSave_(s) {
  delete s.ai.key; // คีย์ AI อยู่ใน Script Properties เท่านั้น
  const sh = sheet_('Settings'); const v = sh.getDataRange().getValues();
  for (let i = 1; i < v.length; i++) if (v[i][0] === 'settings') { sh.getRange(i + 1, 2).setValue(JSON.stringify(s)); return { ok: true }; }
  sh.appendRow(['settings', JSON.stringify(s)]); return { ok: true };
}

/* ---------------- 📷 อ่านเอกสารด้วย Gemini ---------------- */
function ocr_(b64, kind, u) {
  const key = PropertiesService.getScriptProperties().getProperty('GEMINI_KEY');
  if (!key) return { ok: false, error: 'ยังไม่ได้ตั้ง GEMINI_KEY ใน Script Properties' };
  if (!b64 || b64.length > 7e6) return { ok: false, error: 'รูปใหญ่เกินไป' };
  const st = all_().settings; const model = (st.ai && st.ai.model) || GEMINI_MODEL_;
  const body = { contents: [{ parts: [{ text: prompt_(st.shop.name, kind) }, { inline_data: { mime_type: 'image/jpeg', data: b64 } }] }],
    generationConfig: { responseMimeType: 'application/json', temperature: 0 } };
  const res = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent?key=' + key,
    { method: 'post', contentType: 'application/json', payload: JSON.stringify(body), muteHttpExceptions: true });
  const j = JSON.parse(res.getContentText());
  if (j.error) return { ok: false, error: j.error.message };
  const um = j.usageMetadata || {};
  logUsage_(u.name, 'อ่านเอกสาร ' + (kind || ''), model, um.promptTokenCount, um.candidatesTokenCount);
  const t = j.candidates[0].content.parts.map(p => p.text || '').join('');
  return { ok: true, data: JSON.parse(t.replace(/^```json|```$/g, '')) };
}
/* ต้องตรงกับ PROMPT() ในหน้าเว็บ */
function prompt_(shop, k) {
  return 'คุณคือผู้ช่วยกรอกเอกสารของร้านวัสดุก่อสร้างในไทย อ่านรูปเอกสารนี้แล้วตอบเป็น JSON อย่างเดียว ตามรูปแบบ:\n' +
    '{"kind":"purchase|delivery|order|count|other","doc_no":"","date":"YYYY-MM-DD (แปลง พ.ศ. เป็น ค.ศ.)","party":{"name":"","tax_id":"13 หลักหรือว่าง","branch":"","address":"","phone":""},"items":[{"name":"","qty":0,"unit":"","unit_price":0,"amount":0}],"subtotal":0,"vat":0,"total":0,"vat_included":false,"notes":"","confidence":"high|medium|low","unclear":["ช่องที่อ่านไม่ชัด"]}\n' +
    'กติกา: kind=purchase คือใบกำกับภาษี/บิลที่ร้านซื้อจากผู้ขาย, delivery คือใบส่งของจากผู้ขาย, order คือลูกค้าเขียนสั่งของ (อาจเป็นลายมือ ไม่มีราคา), count คือใบนับสต็อก · party คือ "อีกฝ่าย" ไม่ใช่ร้านเรา (ร้านเราชื่อ ' + shop + ') · ตัวเลขไม่มีลูกน้ำ · อ่านไม่ออกให้เว้นว่างแล้วใส่ใน unclear ห้ามเดา' +
    (k && k !== 'auto' ? ' · ผู้ใช้บอกว่าเป็นเอกสารประเภท ' + k : '');
}
function logUsage_(user, what, model, inT, outT) {
  // ราคาประมาณของรุ่น flash (USD ต่อ 1 ล้าน token) — ปรับตามราคาจริงของ Google ตอนติดตั้ง
  const usd = ((inT || 0) * 0.30 + (outT || 0) * 2.50) / 1e6;
  sheet_('Usage').appendRow([new Date(), user, what, model, inT || 0, outT || 0, Math.round(usd * 36 * 100) / 100]);
}

/* ---------------- ทดสอบ (อ่านอย่างเดียว) ---------------- */
function aTestRead() {
  const d = all_();
  Logger.log('สินค้า %s · ลูกค้า/ซัพ %s · เอกสาร %s', d.products.length, d.contacts.length, d.docs.length);
  Logger.log('เลขใบกำกับถัดไป %s', nextNo_('IV', Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyy-MM-dd'), d.docs.reduce((a, x) => (a[x.no] = 1, a), {})));
}
function aTestCalc() {
  const t = calc_({ vat: 'ex', items: [{ qty: 3, price: 150 }, { qty: 2, price: 92.5 }] });
  Logger.log(JSON.stringify(t)); // คาด sub 635, vat 44.45, grand 679.45
}
