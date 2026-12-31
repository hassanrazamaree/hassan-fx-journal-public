// Data layer — purani site ke bilkul wahi localStorage keys aur entry format.
// Isi liye purani entries React version me waisi hi dikhti hain.
export const SESSIONS = ['London', 'New York', 'Asia'];
export const PAIRS = ['XAUUSD', 'EURUSD', 'GBPUSD'];
export const RESULTS = ['Running', 'TP2 Hit', 'TP1 Hit', 'Breakeven', 'SL Hit', 'No Trade'];
// Purge hours New York time par hain: 3 AM, 6 AM, 9 AM, 10 AM, 8 PM, 9 PM.
// Dropdown me Pakistan time dikhta hai, entry date ke hisab se America/New_York
// DST auto adjust hota hai (winter UTC-5, summer UTC-4). Winter/summer alag list nahi.
const CRT_PURGE_NY_HOURS = [3, 6, 9, 10, 20, 21];
const CRT_PURGE_LEGACY = [
  '1 PM (Winter)', '4 PM (Winter)', '7 PM (Winter)', '8 PM (Winter)', '6 AM (Winter)', '7 AM (Winter)',
  '12 PM (Summer)', '3 PM (Summer)', '6 PM (Summer)', '7 PM (Summer)', '5 AM (Summer)', '6 AM (Summer)',
];
function nyUtcOffsetHours(dateStr) {
  const d = /^\d{4}-\d{2}-\d{2}$/.test(dateStr || '')
    ? new Date(dateStr + 'T07:00:00Z') : new Date();
  try {
    const part = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/New_York', timeZoneName: 'longOffset',
    }).formatToParts(d).find((p) => p.type === 'timeZoneName');
    const m = part && part.value.match(/GMT([+-]\d{1,2})(?::(\d{2}))?/);
    if (m) return parseInt(m[1], 10) + (m[2] ? parseInt(m[2], 10) / 60 : 0);
  } catch { /* purana browser: winter maan lo */ }
  return -5;
}
function pktHourLabel(nyHour, dateStr) {
  const diff = 5 - nyUtcOffsetHours(dateStr); // PKT (UTC+5) minus New York
  const pkt = ((nyHour + diff) % 24 + 24) % 24;
  const h12 = pkt % 12 === 0 ? 12 : pkt % 12;
  return h12 + ' ' + (pkt < 12 ? 'AM' : 'PM') + ' PKT';
}
export function crtPurgeOptions(dateStr) {
  return [...CRT_PURGE_NY_HOURS.map((h) => pktHourLabel(h, dateStr)), 'No Purge Hour'];
}
// Date badle to wahi purge slot nayi date ke Pakistan time par shift ho jaye.
// 'No Purge Hour' aur purani entries ke label mehfooz rehte hain.
export function remapCrtPurge(value, fromDate, toDate) {
  if (!value || value === 'No Purge Hour') return value;
  let idx = crtPurgeOptions(fromDate).indexOf(value);
  if (idx < 0 || idx > 5) {
    const legacyIdx = CRT_PURGE_LEGACY.indexOf(value);
    if (legacyIdx >= 0) idx = legacyIdx % 6;
  }
  if (idx < 0 || idx > 5) return value;
  return crtPurgeOptions(toDate)[idx];
}
export const CRT_PURGE = crtPurgeOptions();
export const CRT_KEYLEVELS = ['OB', 'FVG', 'Old High', 'Old Low', 'None'];
export const CRT_TIMEFRAMES = ['1H', '2H', '3H', '4H'];
export const CRT_CHECKS = [
  ['keyLevelTha', 'Key level tha?'], ['strong', 'Candle strong thi?'], ['tbs', 'TBS hua?'],
  ['aPlus', 'A+ TBS tha? (2–6 candles)'], ['model1', 'Model #1 bana?'], ['entryTaken', 'Entry li?'],
];

export const STRATS = [
  {
    id: 'crt', name: 'CRT', short: 'CRT', key: 'crt_journal_entries', color: '#2fd673', crt: true,
    rules: [
      ['Marking', 'Purge hour par pichli CRT candle (1H / 2H / 3H / 4H) mark karo — High, Low, 50%. Candle moti body wali ho, weak candle skip.'],
      ['Purge hours (New York)', '3 AM · 6 AM · 9 AM · 10 AM · 8 PM · 9 PM — form me Pakistan time date ke hisab se auto DST adjust ho kar dikhta hai (winter 1/4/7/8 PM, 6/7 AM PKT; summer ek ghanta pehle). Baghair purge hour trade ho to No Purge Hour select karo.'],
      ['Key level lazmi', 'OB / FVG / Old High / Old Low. No key level, no trade.'],
      ['TBS', 'M1/M3 par pehli candle jo body close se CRT High/Low paar kare. Sirf wick jaye to TWS hai, kamzor, entry nahi.'],
      ['Model #1', 'Agli candle TBS ko eat karke wapas andar close kare. Entry usi close par.'],
      ['Targets', 'TP1 = 50% (aadha profit + breakeven), TP2 = opposite CRT side. SL = extreme ke paar.'],
      ['A+ TBS', 'TBS se pehle 2–6 candles hon to setup A+ hai.'],
    ],
  },
  {
    id: 'msfib', name: 'MS Fib 0.618 + FVG', short: 'MS Fib', key: 'msfib_journal_entries', color: '#38bdf8',
    checklist: ['Healthy move pehchana', 'Fib draw kiya', 'Golden Zone mark', 'Unfilled FVG hai', 'FVG zone me overlap', 'Price zone me aaya', 'Entry li'],
    rules: [
      ['Core', 'Healthy Market Structure move + Fibonacci Golden Zone (0.5–0.618) + unfilled FVG confluence.'],
      ['Healthy move', 'Market structure ke direction me healthy impulse move pehchano — strong momentum, decisive candles, choppy na ho. Move ka High aur Low mark karo.'],
      ['Fib draw', 'BUY me Low se High, SELL me High se Low.'],
      ['Golden Zone', '0.50 se 0.618. Price ke is zone me retrace ka wait karo.'],
      ['FVG confluence', 'Impulse move ke andar ka unfilled FVG pehchano. FVG Golden Zone ke andar/overlap ho to confluence hai, setup mazboot hota hai.'],
      ['Direction', 'BUY = bullish move ka remaining bullish FVG + Golden Zone. SELL = bearish move ka bearish FVG + Golden Zone.'],
      ['Abhi tay nahi', 'structure/FVG timeframe, entry touch par ya confirmation ke baad, SL/TP rules.'],
      ['Note', 'Sirf overlap se high probability sabit nahi hoti — 100-trade testing se validate hoga.'],
    ],
  },
  {
    id: 'msnr', name: 'MSNR', short: 'MSNR', key: 'msnr_journal_entries', color: '#2dd4bf',
    checklist: ['Bias clear (TDO/MDO + sweep)', 'Fresh key level (untouched)', 'Level tap + liquidity grab', 'MSS body close (5m/15m)', 'QM/OB POI se entry', 'SL 30 pips / max 50 ke andar', 'Entry li'],
    models: ['QM Entry', 'Fibo 2', 'Fib Circle', 'Midnight', 'LIT'],
    rules: [
      ['MSNR kya hai', 'Malaysian Support and Resistance. Bias (direction) + fresh key level/POI + entry model (MSS/QM confirmation) + chhota SL, bara target.'],
      ['Market / Session', 'XAUUSD. Sirf Asian + New York session, London skip (choppy).'],
      ['Bias', 'TDO/MDO (New York UTC-4, 15m marking) + sweep bias. Bias clear na ho to no trade. Bias ke against bara trade nahi.'],
      ['Key levels', 'OCL (open/close body level) · A Level (resistance) / V Level (support) · QM · RBS/SBR (4H best) · CE 50%. OB aur FVG bhi POI.'],
      ['Fresh filter (sab se bara)', 'Level ko wick ne bhi touch kar liya = unfresh, dobara use nahi. Sirf bilkul untouched fresh level trade ke qabil hai.'],
      ['Entry models', 'QM Entry (main) · Fibo 2 · Fib Circle · Midnight · LIT. Level tap + liquidity grab ke baad 5m/15m MSS body close lazmi (1m par MSS nahi, wick trap hai), phir QM/OB POI se entry.'],
      ['SL', 'Swing ke paar, 30 pips target, max 50 pips. Is se bara SL bane to trade skip.'],
      ['TP', 'STDV Major zone ya dusra key level/liquidity. 1:1 par 50% book + breakeven.'],
      ['Testing', '100 trades target · roz max 2 trades · har trade journal · SL jaye to revenge nahi.'],
      ['Abhi tay nahi', 'Fibo 2 ki exact settings course me numbers me nahi di gayin. Fixed RR rule lock nahi hua, TP discretionary hai.'],
    ],
  },
];

// ── Storage ─────────────────────────────────────────────
// Entries ka text data localStorage me rehta hai (purani wahi keys).
// Screenshots IndexedDB me jate hain — localStorage ki ~5MB limit
// 3 screenshots x 100 trades par bhar jati thi. localStorage wali
// entry me sirf shotKeys (IndexedDB ke pate) rehte hain, image nahi.
// Memory/UI me entry hamesha purani shakal me milti hai: shots[3]
// dataURL strings, taake baaki app bilkul waisa hi chale.
// Purani entries (shots/shot dataURL localStorage me) pehle load par
// khud migrate hoti hain: pehle IndexedDB me likh kar read-back se
// verify, phir hi localStorage se image hat ti hai. Kuch fail ho to
// purana data waisa hi para rehta hai, loss nahi hota.
const IDB_NAME = 'hassanfx-journal';
const IDB_STORE = 'screenshots';

function idbOpen() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') { reject(new Error('IndexedDB nahi hai')); return; }
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => { req.result.createObjectStore(IDB_STORE); };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IndexedDB open fail'));
  });
}
function idbTx(db, mode, run) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, mode);
    const store = tx.objectStore(IDB_STORE);
    let result;
    try { result = run(store); } catch (e) { reject(e); return; }
    tx.oncomplete = () => resolve(result && result._value !== undefined ? result._value : result);
    tx.onerror = () => reject(tx.error || new Error('IndexedDB fail'));
    tx.onabort = () => reject(tx.error || new Error('IndexedDB abort'));
  });
}
async function idbPutMany(pairs) {
  if (!pairs.length) return;
  const db = await idbOpen();
  try { await idbTx(db, 'readwrite', (s) => { pairs.forEach(([k, v]) => s.put(v, k)); }); }
  finally { db.close(); }
}
async function idbDeleteMany(keys) {
  const ks = keys.filter(Boolean);
  if (!ks.length) return;
  const db = await idbOpen();
  try { await idbTx(db, 'readwrite', (s) => { ks.forEach((k) => s.delete(k)); }); }
  finally { db.close(); }
}
async function idbGetMany(keys) {
  const out = new Map();
  const ks = [...new Set(keys.filter(Boolean))];
  if (!ks.length) return out;
  const db = await idbOpen();
  try {
    await idbTx(db, 'readonly', (s) => {
      ks.forEach((k) => {
        const r = s.get(k);
        r.onsuccess = () => { if (r.result !== undefined) out.set(k, r.result); };
      });
    });
  } finally { db.close(); }
  return out;
}
async function idbAllKeys() {
  const db = await idbOpen();
  try {
    let keys = [];
    await idbTx(db, 'readonly', (s) => {
      const r = s.getAllKeys();
      r.onsuccess = () => { keys = r.result || []; };
    });
    return keys;
  } finally { db.close(); }
}

// Entry se 3 screenshots (dataURL strings) nikalo — purana shot bhi.
export function entryShotList(e) {
  if (e && Array.isArray(e.shots)) {
    return [0, 1, 2].map((i) => (typeof e.shots[i] === 'string' ? e.shots[i] : ''));
  }
  return [(e && typeof e.shot === 'string' && e.shot) || '', '', ''];
}
function stripEntry(e, shotKeys) {
  const { shot, shots, ...rest } = e;
  return { ...rest, shots: shotKeys.map(Boolean), shotKeys };
}
function readRawEntries(key) {
  try { const a = JSON.parse(localStorage.getItem(key)); return Array.isArray(a) ? a : []; }
  catch { return []; }
}
// Id missing/duplicate ho to naya unique id do (screenshot ka pata id se banta hai).
function normalizeIds(arr) {
  const seen = new Set();
  let changed = false;
  const out = arr.map((e, i) => {
    let id = e && e.id;
    if (id === undefined || id === null || id === '' || seen.has(String(id))) {
      id = Date.now() + i;
      while (seen.has(String(id))) id += 1;
      changed = true;
      e = { ...e, id };
    }
    seen.add(String(id));
    return e;
  });
  return { arr: out, changed };
}

// Ek strategy ki entries load karo: purani migrate + screenshots hydrate.
export async function loadEntries(key) {
  const raw = readRawEntries(key);
  const { arr, changed: idChanged } = normalizeIds(raw);
  const legacy = []; // [idbKey, dataURL]
  const needKeys = [];
  let dirty = idChanged;
  const prepared = arr.map((e) => {
    const shots = entryShotList(e);
    const hasLegacyImage = shots.some(Boolean) || (typeof e.shot === 'string' && !!e.shot);
    if (hasLegacyImage) {
      dirty = true;
      const shotKeys = shots.map((src, i) => {
        if (!src) return null;
        const k = key + ':' + e.id + ':' + i;
        legacy.push([k, src]);
        return k;
      });
      return { entry: e, shots, shotKeys, legacy: true };
    }
    const shotKeys = Array.isArray(e.shotKeys)
      ? [0, 1, 2].map((i) => e.shotKeys[i] || null) : [null, null, null];
    shotKeys.forEach((k) => { if (k) needKeys.push(k); });
    if ('shot' in e) dirty = true;
    return { entry: e, shots: ['', '', ''], shotKeys, legacy: false };
  });

  let migrated = false;
  if (legacy.length) {
    try {
      await idbPutMany(legacy);
      const back = await idbGetMany(legacy.map(([k]) => k));
      migrated = legacy.every(([k, v]) => back.get(k) === v);
    } catch { migrated = false; }
  }
  let stored = new Map();
  if (needKeys.length) {
    try { stored = await idbGetMany(needKeys); } catch { stored = new Map(); }
  }

  const hydrated = prepared.map((p) => {
    const shots = p.legacy ? p.shots : p.shotKeys.map((k) => (k && stored.get(k)) || '');
    const { shot, shotKeys, ...rest } = p.entry;
    return { ...rest, shots };
  });

  // localStorage saaf karo sirf tab jab migration verify ho gayi ho
  // (ya koi legacy image thi hi nahi). Fail ho to purana data waisa hi.
  if (dirty && (!legacy.length || migrated)) {
    try {
      const stripped = prepared.map((p) => stripEntry(p.entry, p.shotKeys));
      localStorage.setItem(key, JSON.stringify(stripped));
    } catch { /* purana data para hai, agli dafa phir koshish hogi */ }
  }
  return hydrated;
}

export async function loadAllEntries() {
  const out = {};
  for (const s of STRATS) out[s.key] = await loadEntries(s.key);
  return out;
}

// Entries save karo: screenshots pehle naye IndexedDB keys par, phir
// localStorage switch, phir purane keys delete. Beech me fail ho to
// purana data mehfooz rehta hai.
export async function saveEntries(key, arr) {
  const { arr: entries } = normalizeIds(arr);
  const prev = readRawEntries(key);
  const prevKeys = [];
  prev.forEach((e) => { if (Array.isArray(e.shotKeys)) e.shotKeys.forEach((k) => { if (k) prevKeys.push(k); }); });
  const token = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const puts = [];
  const stripped = entries.map((e) => {
    const shots = entryShotList(e);
    const shotKeys = shots.map((src, i) => {
      if (!src) return null;
      const k = key + ':' + e.id + ':' + i + ':' + token;
      puts.push([k, src]);
      return k;
    });
    return stripEntry(e, shotKeys);
  });
  try {
    await idbPutMany(puts);
  } catch {
    // IndexedDB na chale to purana tareeqa: screenshots localStorage me,
    // lekin duplicate shot ke baghair. Data loss se ye behtar hai.
    try {
      localStorage.setItem(key, JSON.stringify(entries.map((e) => {
        const { shot, shotKeys, ...rest } = e;
        return { ...rest, shots: entryShotList(e) };
      })));
      return;
    } catch {
      alert('Save nahi hua — browser storage bhar gaya hai. Backup download karke purani entries saaf karo.');
      throw new Error('storage full');
    }
  }
  try {
    localStorage.setItem(key, JSON.stringify(stripped));
  } catch (err) {
    try { await idbDeleteMany(puts.map(([k]) => k)); } catch {}
    alert('Save nahi hua — browser storage bhar gaya hai. Backup download karke purani entries saaf karo.');
    throw err;
  }
  // Purane screenshot keys ab bekaar hain (edit/delete/hataya hua shot).
  const keep = new Set(puts.map(([k]) => k));
  try { await idbDeleteMany(prevKeys.filter((k) => !keep.has(k))); } catch {}
}

// 31 Dec 2026 ko Midnight Range, Morning Range aur Asia Session FVG
// UI se remove ho gayin. Un ki localStorage keys delete NAHI hotin —
// purana data browser me para rehta hai aur backup export/import me
// screenshots ke saath aata rehta hai.
const ARCHIVED_STRAT_KEYS = ['midnight_journal_entries', 'morning_journal_entries', 'asia_fvg_journal_entries'];

// Backup export: purana hi format (data me localStorage keys), lekin
// strategy entries screenshots ke saath poori — purani app bhi parh legi.
export async function exportBackupData() {
  const out = {};
  const keys = [];
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k) keys.push(k); }
  keys.sort().forEach((k) => { out[k] = localStorage.getItem(k); });
  for (const key of [...STRATS.map((s) => s.key), ...ARCHIVED_STRAT_KEYS]) {
    if (localStorage.getItem(key) === null && !STRATS.some((s) => s.key === key)) continue;
    const entries = await loadEntries(key);
    out[key] = JSON.stringify(entries.map((e) => {
      const { shot, shotKeys, ...rest } = e;
      return { ...rest, shots: entryShotList(e) };
    }));
  }
  return out;
}

// Backup import: purana backup (screenshots localStorage format me) bhi
// chalta hai, naya bhi. Screenshots IndexedDB me, baaki localStorage me.
export async function importBackupData(data) {
  if (!data || typeof data !== 'object') throw new Error('Ye HassanFX backup file nahi hai.');
  const stratKeys = new Set([...STRATS.map((s) => s.key), ...ARCHIVED_STRAT_KEYS]);
  // Pehle sab validate karo, kuch likho mat.
  const parsedStrats = {};
  Object.keys(data).forEach((k) => {
    if (typeof data[k] !== 'string') throw new Error('Backup file kharab hai: ' + k);
    if (stratKeys.has(k)) {
      let a;
      try { a = JSON.parse(data[k]); } catch { throw new Error('Backup file kharab hai: ' + k); }
      if (!Array.isArray(a)) throw new Error('Backup file kharab hai: ' + k);
      parsedStrats[k] = normalizeIds(a).arr;
    }
  });
  const token = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const puts = [];
  const strippedStrats = {};
  Object.keys(parsedStrats).forEach((key) => {
    strippedStrats[key] = parsedStrats[key].map((e) => {
      const shots = entryShotList(e);
      const shotKeys = shots.map((src, i) => {
        if (!src) return null;
        const k = key + ':' + e.id + ':' + i + ':' + token;
        puts.push([k, src]);
        return k;
      });
      return stripEntry(e, shotKeys);
    });
  });
  let idbOk = true;
  try { await idbPutMany(puts); } catch { idbOk = false; }
  // localStorage likho; fail ho to purani values wapas.
  const snapshot = {};
  Object.keys(data).forEach((k) => { snapshot[k] = localStorage.getItem(k); });
  try {
    Object.keys(data).forEach((k) => {
      if (stratKeys.has(k)) {
        localStorage.setItem(k, JSON.stringify(idbOk ? strippedStrats[k]
          : parsedStrats[k].map((e) => {
            const { shot, shotKeys, ...rest } = e;
            return { ...rest, shots: entryShotList(e) };
          })));
      } else {
        localStorage.setItem(k, data[k]);
      }
    });
  } catch (err) {
    Object.keys(snapshot).forEach((k) => {
      try {
        if (snapshot[k] === null) localStorage.removeItem(k);
        else localStorage.setItem(k, snapshot[k]);
      } catch {}
    });
    if (idbOk) { try { await idbDeleteMany(puts.map(([k]) => k)); } catch {} }
    throw err;
  }
  // Import se pehle wale bekaar screenshot keys saaf karo (sirf un
  // strategies ke jo backup me aayi hain).
  if (idbOk) {
    try {
      const keep = new Set(puts.map(([k]) => k));
      const prefixes = Object.keys(parsedStrats).map((k) => k + ':');
      const all = await idbAllKeys();
      await idbDeleteMany(all.filter((k) => typeof k === 'string'
        && prefixes.some((p) => k.startsWith(p)) && !keep.has(k)));
    } catch {}
  }
}

export const isWin = (e) => e.result === 'TP1 Hit' || e.result === 'TP2 Hit';
export const isLoss = (e) => e.result === 'SL Hit';
export const isRunning = (e) => e.result === 'Running';

// RR — purani site wala hi hisab: TP2 ho to RR TP2 se, warna TP1 se.
export function calcRR(dir, entry, sl, tp) {
  const e = parseFloat(entry), s = parseFloat(sl), t = parseFloat(tp);
  if (!isFinite(e) || !isFinite(s) || !isFinite(t)) return null;
  const risk = dir === 'Sell' ? s - e : e - s;
  const reward = dir === 'Sell' ? e - t : t - e;
  if (risk <= 0 || reward <= 0) return null;
  return Math.round((reward / risk) * 100) / 100;
}
export function entryRR(e) {
  if (!e) return null;
  if (isFinite(parseFloat(e.rr))) return parseFloat(e.rr);
  const r2 = calcRR(e.dir, e.entry, e.sl, e.tp2);
  return r2 !== null ? r2 : calcRR(e.dir, e.entry, e.sl, e.tp1);
}
export function entryRR1(e) {
  if (!e) return null;
  const r1 = calcRR(e.dir, e.entry, e.sl, e.tp1);
  if (r1 !== null) return r1;
  return isFinite(parseFloat(e.rr1)) ? parseFloat(e.rr1) : null;
}
export function entryRR2(e) {
  if (!e) return null;
  const r2 = calcRR(e.dir, e.entry, e.sl, e.tp2);
  if (r2 !== null) return r2;
  // Save shuda rr TP2 ka hota hai jab TP2 bhara ho; TP2 khaali ho to
  // rr asal me TP1 ka hai, usay TP2 ka na samjho.
  const hasTp2 = e.tp2 !== undefined && e.tp2 !== null && String(e.tp2).trim() !== '';
  return hasTp2 && isFinite(parseFloat(e.rr)) ? parseFloat(e.rr) : null;
}
// Asal counted R (realized) — result ke hisab se, planned TP2 RR nahi.
// TP1 par 50% book + baaki CTC, is liye TP1 Hit = 0.5 x RR1.
// TP2 Hit = aadha TP1 par, aadha TP2 par = (RR1 + RR2) / 2.
// SL Hit = -1R, Breakeven = 0. Running / No Trade = abhi count nahi.
// Purani entries par bhi yahi hisab lagta hai kyun ke entry/SL/TP1/TP2
// aur result sab save hain — data badalne ki zaroorat nahi.
export function realizedR(e) {
  if (!e || !e.result) return null;
  const round2 = (v) => Math.round(v * 100) / 100;
  if (e.result === 'SL Hit') return -1;
  if (e.result === 'Breakeven') return 0;
  if (e.result === 'TP1 Hit') {
    const r1 = entryRR1(e) ?? entryRR(e);
    return r1 === null ? null : round2(0.5 * r1);
  }
  if (e.result === 'TP2 Hit') {
    const r1 = entryRR1(e);
    const r2 = entryRR2(e);
    if (r1 !== null && r2 !== null) return round2((r1 + r2) / 2);
    const only = r2 ?? r1 ?? entryRR(e);
    return only === null ? null : round2(only);
  }
  return null;
}
export const rrText = (rr) => {
  if (rr === null || rr === undefined || !isFinite(rr)) return '—';
  const v = Math.round(rr * 100) / 100;
  return v > 0 ? '1:' + v : v + 'R';
};

export function statOf(arr) {
  const trades = arr.filter((e) => e.result && e.result !== 'No Trade' && e.result !== 'Running');
  const running = arr.filter(isRunning).length;
  const wins = trades.filter(isWin).length;
  const losses = trades.filter(isLoss).length;
  const be = trades.filter((e) => e.result === 'Breakeven').length;
  const d = wins + losses;
  // Avg RR bhi counted (realized) R ka average hai: TP1 Hit par sirf
  // 0.5 x RR1, TP2 Hit par (RR1 + RR2) / 2, SL par -1, BE par 0.
  // Planned TP2 RR ab average me nahi jata.
  const rrVals = arr
    .filter((e) => e.result !== 'Running' && e.result !== 'No Trade'
      && ('entryTaken' in e ? e.entryTaken : !!e.result))
    .map(realizedR).filter((v) => v !== null && isFinite(v));
  return {
    setups: arr.length, trades: trades.length, running, wins, losses, be,
    wr: d ? Math.round((wins / d) * 100) : null, wrFrac: d ? wins / d : 0,
    avgRR: rrVals.length ? Math.round((rrVals.reduce((a, b) => a + b, 0) / rrVals.length) * 100) / 100 : null,
  };
}

export function qualityOf(strat, arr) {
  return arr.filter((e) => strat.crt
    ? !!e.aPlus
    : Array.isArray(e.checks) && e.checks.length > 0 && e.checks.every(Boolean)).length;
}

export const pktNow = () => new Date(Date.now() + 5 * 3600000);
export const pktToday = () => pktNow().toISOString().slice(0, 10);

export function periods() {
  const now = pktNow(), today = now.toISOString().slice(0, 10);
  const dow = (now.getUTCDay() + 6) % 7;
  const mon = new Date(now); mon.setUTCDate(now.getUTCDate() - dow);
  const ago = (n) => {
    const d = new Date(now); d.setUTCMonth(d.getUTCMonth() - n); d.setUTCDate(d.getUTCDate() + 1);
    return d.toISOString().slice(0, 10);
  };
  return {
    today,
    list: [
      { id: 'week', label: 'Weekly', from: mon.toISOString().slice(0, 10) },
      { id: 'month', label: 'Monthly', from: today.slice(0, 7) + '-01' },
      { id: 'm3', label: '3 Months', from: ago(3) },
      { id: 'm6', label: '6 Months', from: ago(6) },
      { id: 'y1', label: '1 Year', from: ago(12) },
    ],
  };
}

// Discipline: har entry ko ek jaisi shakal me lao (purani site wala logic).
export function discNormalize(strat, e) {
  if (strat.crt) {
    return {
      date: e.date || '', result: e.result || '', notes: e.notes || '',
      items: [
        { label: 'Key level tha', ok: !!e.keyLevelTha },
        { label: 'Candle strong thi', ok: !!e.strong },
        { label: 'TBS hua', ok: !!e.tbs },
        { label: 'Model #1 bana', ok: !!e.model1 },
      ],
      entry: !!e.entryTaken || (e.result && e.result !== 'No Trade'),
    };
  }
  const labels = strat.checklist || [];
  const checks = Array.isArray(e.checks) ? e.checks : [];
  return {
    date: e.date || '', result: e.result || '', notes: e.notes || '',
    items: labels.slice(0, -1).map((l, i) => ({ label: l, ok: !!checks[i] })),
    entry: (labels.length ? !!checks[labels.length - 1] : false) || (e.result && e.result !== 'No Trade'),
  };
}

// ── Day View ────────────────────────────────────────────
// Har din ka ek view: Bullish / Bearish / Mixed. Date ke hisab se
// record hota hai, us din ki saari trades usi se jud jati hain.
// Sirf Monday–Friday; weekend ka view nahi banta.
export const DAY_VIEWS = ['Bullish', 'Bearish', 'Mixed'];
export const DAY_VIEW_KEY = 'hassanfx_day_views';
export function isWeekday(dateStr) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr || '')) return false;
  const d = new Date(dateStr + 'T12:00:00Z').getUTCDay();
  return d >= 1 && d <= 5;
}
export function loadDayViews() {
  try {
    const o = JSON.parse(localStorage.getItem(DAY_VIEW_KEY));
    if (!o || typeof o !== 'object' || Array.isArray(o)) return {};
    const out = {};
    Object.keys(o).forEach((k) => { if (isWeekday(k) && DAY_VIEWS.includes(o[k])) out[k] = o[k]; });
    return out;
  } catch { return {}; }
}
export function saveDayView(dateStr, view) {
  if (!isWeekday(dateStr)) return loadDayViews();
  const all = loadDayViews();
  if (DAY_VIEWS.includes(view)) all[dateStr] = view; else delete all[dateStr];
  try { localStorage.setItem(DAY_VIEW_KEY, JSON.stringify(all)); } catch {}
  return all;
}
// Trade direction din ke view ke mutabik thi ya against?
export function viewAlignment(view, dir) {
  if (!view) return 'none';
  if (view === 'Mixed') return 'mixed';
  if ((view === 'Bullish' && dir === 'Buy') || (view === 'Bearish' && dir === 'Sell')) return 'with';
  return 'against';
}
export const ALIGNMENT_LABEL = {
  with: 'View ke mutabik', against: 'View ke against', mixed: 'Mixed day', none: 'View nahi bhara',
};
// Is hafte ke Monday–Friday (PKT), dates auto.
export function weekDays() {
  const now = pktNow();
  const dow = (now.getUTCDay() + 6) % 7; // Mon=0
  const mon = new Date(now); mon.setUTCDate(now.getUTCDate() - dow);
  const names = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  return names.map((name, i) => {
    const d = new Date(mon); d.setUTCDate(mon.getUTCDate() + i);
    return { name, date: d.toISOString().slice(0, 10) };
  });
}
