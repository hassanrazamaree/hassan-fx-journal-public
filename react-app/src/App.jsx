import React, { useEffect, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  LayoutDashboard, NotebookPen, ShieldCheck, Newspaper, Database, Turtle,
  Compass, Globe, Layers, Crown, Trophy, Target, TrendingUp, TrendingDown, Gem, Camera, Download,
  Upload, Trash2, CalendarDays, Clock, Coins, Landmark, PoundSterling, Star, X, Menu,
  ChevronLeft, ChevronRight, Check, Ban, FileSpreadsheet, Lightbulb, ListChecks, Pencil, Flame, Sparkles, History,
} from 'lucide-react';
import {
  STRATS, SESSIONS, PAIRS, RESULTS, crtPurgeOptions, remapCrtPurge, CRT_KEYLEVELS, CRT_CHECKS, CRT_TIMEFRAMES,
  loadAllEntries, saveEntries, exportBackupData, importBackupData, isWin, isLoss, isRunning, calcRR, entryRR, entryRR1, entryRR2, realizedR, rrText,
  statOf, qualityOf, pktNow, pktToday, periods, discNormalize,
  DAY_VIEWS, isWeekday, loadDayViews, saveDayView, viewAlignment, ALIGNMENT_LABEL, weekDays,
} from './data.js';

const STRAT_ICONS = { crt: Turtle, msfib: Compass, msnr: Layers };
const NAV = [
  ['overview', 'Overview', LayoutDashboard, '#f0b429'],
  ['journal', 'Journal', NotebookPen, '#b18cff'],
  ['discipline', 'Discipline Test', ShieldCheck, '#2fd673'],
  ['news', 'News Calendar', Newspaper, '#ff5c7a'],
  ['backup', 'Backup & Export', Database, '#38bdf8'],
];

// Data async load hota hai: screenshots IndexedDB se aate hain,
// purani entries pehle load par khud migrate ho jati hain.
function useAllData(refreshKey, setData) {
  useEffect(() => {
    let live = true;
    loadAllEntries().then((byKey) => {
      if (!live) return;
      setData(STRATS.map((s) => {
        const arr = byKey[s.key] || [];
        return { ...s, arr, ...statOf(arr), quality: qualityOf(s, arr) };
      }));
    }).catch(() => { if (live) setData(STRATS.map((s) => ({ ...s, arr: [], ...statOf([]), quality: 0 }))); });
    return () => { live = false; };
  }, [refreshKey]);
}
function allEntries(data) {
  const all = [];
  data.forEach((d) => d.arr.forEach((e) => all.push({ ...e, _strat: d })));
  return all;
}

export default function App() {
  const [page, setPage] = useState('overview');
  const [stratId, setStratId] = useState(null);
  const [compact, setCompact] = useState(() => { try { return localStorage.getItem('hassanfx_compact_nav') === '1'; } catch { return false; } });
  const [drawer, setDrawer] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [lightbox, setLightbox] = useState('');
  const [toast, setToast] = useState('');
  const [data, setData] = useState(null);
  const [dayViews, setDayViews] = useState(loadDayViews);
  const onDayView = (date, view) => setDayViews(saveDayView(date, view));
  useAllData(refreshKey, setData);
  // Save/delete ke baad wahi arr foran state me — reload ka wait nahi,
  // warna jaldi dusri entry purani list par save ho kar pehli ura sakti hai.
  const refresh = (stratId, nextArr) => {
    if (stratId && nextArr) {
      setData((prev) => prev && prev.map((d) => (d.id === stratId
        ? { ...d, arr: nextArr, ...statOf(nextArr), quality: qualityOf(d, nextArr) } : d)));
    } else setRefreshKey((k) => k + 1);
  };
  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 2600); };

  const go = (p) => { setPage(p); setStratId(null); setDrawer(false); window.scrollTo(0, 0); };
  const openStrat = (id) => { setPage('journal'); setStratId(id); setDrawer(false); window.scrollTo(0, 0); };
  const toggleCompact = () => {
    const on = !compact; setCompact(on);
    try { localStorage.setItem('hassanfx_compact_nav', on ? '1' : '0'); } catch {}
  };

  return (
    <div className={'shell' + (compact ? ' compact' : '') + (drawer ? ' drawer-open' : '')}>
      <aside className="side">
        <div className="logo-row">
          <div className="logo-wrap">
            <div className="logo">Hassan<b>FX</b></div>
            <div className="logo-sub">Trading Journal</div>
          </div>
          <button className="compact-btn" onClick={toggleCompact}
            title={compact ? 'Navigation poori karo' : 'Navigation compact karo'}>
            {compact ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
        </div>
        <nav className="nav">
          {NAV.map(([id, label, Icon, color]) => (
            <button key={id} title={label} style={{ '--c': color }}
              className={page === id ? 'active' : ''} onClick={() => go(id)}>
              <span className="nav-ico"><Icon size={18} /></span>
              <span className="nav-label">{label}</span>
            </button>
          ))}
        </nav>
        <ClockBox />
      </aside>
      <div className="mob-top">
        <button className="burger" aria-label="Navigation kholo" onClick={() => setDrawer(!drawer)}><Menu size={20} /></button>
        <div className="mob-logo">Hassan<b>FX</b><small>Trading Journal</small></div>
      </div>
      <div className="drawer-overlay" onClick={() => setDrawer(false)} />
      <main className="main">
        {!data && <div className="panel"><p className="muted">Journal load ho raha hai...</p></div>}
        {data && page === 'overview' && <Overview data={data} openStrat={openStrat} setLightbox={setLightbox} dayViews={dayViews} onDayView={onDayView} />}
        {data && page === 'journal' && !stratId && <JournalHub data={data} openStrat={openStrat} />}
        {data && page === 'journal' && stratId && (
          <StrategyPage strat={data.find((d) => d.id === stratId)} back={() => setStratId(null)}
            refresh={refresh} setLightbox={setLightbox} showToast={showToast}
            dayViews={dayViews} onDayView={onDayView} />
        )}
        {data && page === 'discipline' && <Discipline data={data} openStrat={openStrat} showToast={showToast} />}
        {page === 'news' && <News />}
        {data && page === 'backup' && <Backup data={data} showToast={showToast} />}
      </main>
      {lightbox && (
        <div className="lightbox" onClick={() => setLightbox('')}>
          <button className="lightbox-x"><X size={24} /></button>
          <img src={lightbox} alt="Setup screenshot" />
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

function ClockBox() {
  const [now, setNow] = useState(pktNow());
  useEffect(() => { const t = setInterval(() => setNow(pktNow()), 20000); return () => clearInterval(t); }, []);
  let h = now.getUTCHours(); const ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12;
  const m = String(now.getUTCMinutes()).padStart(2, '0');
  return (
    <div className="clock">
      <b>{h}:{m} {ap} PKT</b>
      <span>{now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}</span>
    </div>
  );
}

/* ── Chhote shared hisse ─────────────────────────────── */
function StratIcon({ id, size = 20 }) {
  const Icon = STRAT_ICONS[id] || Target;
  return <Icon size={size} />;
}
function Progress100({ trades, color }) {
  return (
    <div className="prog">
      <div className="prog-head"><span><Target size={13} /> 100 Trades Testing</span><b>{trades} / 100</b></div>
      <div className="prog-bar"><div style={{ width: Math.min(100, trades) + '%', background: color }} /></div>
    </div>
  );
}
function MiniBars({ arr, color }) {
  const last = arr.slice(-14);
  if (!last.length) return <svg viewBox="0 0 130 44" width="100%" height="44"><text x="4" y="26" fill="#95a7c9" fontSize="10">No setups yet</text></svg>;
  return (
    <svg viewBox="0 0 130 44" width="100%" height="44">
      {last.map((e, i) => {
        const up = isWin(e), dn = isLoss(e), bh = up ? 34 : dn ? 16 : 24;
        return <rect key={i} x={i * 9 + 2} y={40 - bh} width="5.5" height={bh} rx="1.6"
          fill={up ? color : dn ? '#ff5c7a' : isRunning(e) ? '#a78bfa' : '#7d94bd'} opacity=".9" />;
      })}
    </svg>
  );
}
function Spark({ vals, color }) {
  const max = Math.max(...vals, 1);
  const pts = vals.map((v, i) => `${(i * (100 / Math.max(1, vals.length - 1))).toFixed(1)},${(26 - (v / max) * 22).toFixed(1)}`).join(' ');
  return (
    <svg viewBox="0 0 100 30" width="100%" height="30" preserveAspectRatio="none">
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}
/* Card ke neeche mazedar details — sab data entries se live hisab */
function CardDetails({ d }) {
  const sorted = [...d.arr].sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
  const taken = sorted.filter((e) => e.result && e.result !== 'No Trade');
  const closed = taken.filter((e) => e.result !== 'Running');
  const wl = closed.filter((e) => isWin(e) || isLoss(e));
  const last = taken[taken.length - 1] || null;
  // Streak: aakhri trades se lagataar win ya loss
  let streak = 0, streakWin = null;
  for (let i = wl.length - 1; i >= 0; i--) {
    const w = isWin(wl[i]);
    if (streakWin === null) { streakWin = w; streak = 1; }
    else if (w === streakWin) streak++;
    else break;
  }
  // Best RR sirf jeeti hui trades me — counted (realized) R se:
  // TP1 Hit = 0.5 x RR1, TP2 Hit = (RR1 + RR2) / 2. Planned TP2 nahi.
  let best = null;
  closed.filter(isWin).forEach((e) => { const r = realizedR(e); if (r !== null && (!best || r > best.r)) best = { r, date: e.date }; });
  // Is hafte (Monday se) ka result + net R
  const weekFrom = periods().list[0].from;
  const week = closed.filter((e) => (e.date || '') >= weekFrom);
  const wW = week.filter(isWin).length, wL = week.filter(isLoss).length;
  const rOf = (e) => realizedR(e) ?? (isWin(e) ? 1 : isLoss(e) ? -1 : 0);
  const weekR = week.reduce((a, e) => a + rOf(e), 0);
  // Equity curve: cumulative R
  const eq = [0]; closed.forEach((e) => eq.push(Math.round((eq[eq.length - 1] + rOf(e)) * 100) / 100));
  const netR = eq[eq.length - 1];
  const qPct = d.setups ? Math.round((d.quality / d.setups) * 100) : 0;
  const lastCls = !last ? '' : isWin(last) ? 'green' : isLoss(last) ? 'red' : isRunning(last) ? 'purple-t' : 'gold';
  const W = 260, H = 54, pad = 5;
  const mn = Math.min(...eq, 0), mx = Math.max(...eq, 0), span = (mx - mn) || 1;
  const px = (i) => pad + (i * (W - pad * 2)) / Math.max(1, eq.length - 1);
  const py = (v) => H - pad - ((v - mn) / span) * (H - pad * 2);
  const line = eq.map((v, i) => `${px(i).toFixed(1)},${py(v).toFixed(1)}`).join(' ');
  const area = `${pad},${H - pad} ${line} ${px(eq.length - 1).toFixed(1)},${H - pad}`;
  const gid = 'eq-' + d.id;
  return (
    <div className="card-extra">
      <div className="ce-last">
        <span className="ce-lbl"><History size={12} /> Last Trade</span>
        {last
          ? <span className="ce-last-v"><b className={lastCls}>{last.result}</b><small>{last.date || '—'}{last.dir ? ' · ' + last.dir : ''}{last.pair ? ' · ' + last.pair : ''}</small></span>
          : <span className="ce-empty">Abhi pehli trade ka wait hai</span>}
      </div>
      <div className="ce-grid">
        <div className="ce-tile">
          <span className="ce-lbl"><Flame size={12} /> Streak</span>
          <b className={streak ? (streakWin ? 'green' : 'red') : ''}>{streak ? streak + (streakWin ? ' Win' : ' Loss') : '—'}</b>
          <small>{streak ? (streakWin ? 'aag lagi hui hai' : 'sabar, setup ka wait') : 'koi trade nahi'}</small>
        </div>
        <div className="ce-tile">
          <span className="ce-lbl"><Trophy size={12} /> Best RR</span>
          <b className="gold">{best ? rrText(best.r) : '—'}</b>
          <small>{best ? best.date || '' : 'pehli win par ayega'}</small>
        </div>
        <div className="ce-tile">
          <span className="ce-lbl"><CalendarDays size={12} /> Is Hafte</span>
          <b>{week.length ? `${wW}W · ${wL}L` : '—'}</b>
          <small className={weekR > 0 ? 'green' : weekR < 0 ? 'red' : ''}>{week.length ? (weekR > 0 ? '+' : '') + weekR.toFixed(2) + 'R' : 'is hafte koi trade nahi'}</small>
        </div>
        <div className="ce-tile">
          <span className="ce-lbl"><Sparkles size={12} /> Quality</span>
          <b className="gold">{d.quality}<small className="ce-of"> / {d.setups}</small></b>
          <span className="ce-stars">{[1, 2, 3, 4, 5].map((i) => (
            <Star key={i} size={11} className={qPct >= i * 20 ? 'star-on' : 'star-off'} fill={qPct >= i * 20 ? 'currentColor' : 'none'} />
          ))}</span>
        </div>
      </div>
      <div className="ce-eq">
        <div className="ce-eq-head">
          <span className="ce-lbl"><TrendingUp size={12} /> Equity Curve</span>
          <b className={netR > 0 ? 'green' : netR < 0 ? 'red' : ''}>{closed.length ? (netR > 0 ? '+' : '') + netR.toFixed(2) + 'R' : '—'}</b>
        </div>
        {closed.length
          ? <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="54" preserveAspectRatio="none" className="ce-svg">
              <defs><linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={d.color} stopOpacity=".45" />
                <stop offset="100%" stopColor={d.color} stopOpacity="0" />
              </linearGradient></defs>
              <line x1={pad} x2={W - pad} y1={py(0)} y2={py(0)} stroke="#30497a" strokeDasharray="3 4" strokeWidth="1" />
              <polygon points={area} fill={`url(#${gid})`} />
              <polyline points={line} fill="none" stroke={d.color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx={px(eq.length - 1)} cy={py(netR)} r="3.4" fill={d.color} stroke="#0a1128" strokeWidth="1.4" />
            </svg>
          : <div className="ce-eq-empty">Pehli closed trade par curve banegi</div>}
      </div>
    </div>
  );
}
function StratCard({ d, crownsWon, onClick, button }) {
  return (
    <div className="card" style={{ '--c': d.color }} onClick={onClick} title="Journal kholo">
      {crownsWon && crownsWon.length > 0 && <div className="crown"><Crown size={20} /></div>}
      <div className="card-name"><span className="ico-box" style={{ '--c': d.color }}><StratIcon id={d.id} size={18} /></span>{d.name}</div>
      <span className="badge">{d.setups} setups</span>
      <span className="badge">{d.trades} trades</span>
      {d.running > 0 && <span className="badge brun">{d.running} Running</span>}
      {crownsWon && crownsWon.map((p) => (
        <span key={p.id} className="badge badge-gold"><Crown size={12} /> {p.label} Best</span>
      ))}
      <div className="card-wr">{d.wr == null ? '—' : d.wr + '%'}</div>
      <div className="card-sub">Win Rate · <Star size={11} /> Quality {d.quality}</div>
      <div className="bar"><div style={{ width: (d.wr || 0) + '%', background: d.color }} /></div>
      <MiniBars arr={d.arr} color={d.color} />
      <Progress100 trades={d.trades} color={d.color} />
      <div className="card-foot">
        <span>Wins<b className="green">{d.wins}</b></span>
        <span>Losses<b className="red">{d.losses}</b></span>
        <span>Avg RR<b className="gold">{rrText(d.avgRR)}</b></span>
        <span>Setups<b>{d.setups}</b></span>
      </div>
      <CardDetails d={d} />
      {button && <button className="btn btn-gold open-btn">Setup Kholo →</button>}
    </div>
  );
}


/* ── Day View ────────────────────────────────────────── */
function DayViewPanel({ data, dayViews, onDayView, openStrat }) {
  const today = pktToday();
  const week = weekDays();
  const all = allEntries(data);
  const counts = { with: 0, against: 0, mixed: 0, none: 0 };
  all.forEach((e) => { counts[viewAlignment(dayViews[e.date], e.dir)] += 1; });
  const against = all.filter((e) => viewAlignment(dayViews[e.date], e.dir) === 'against')
    .sort((a, b) => (String(b.date || '') < String(a.date || '') ? -1 : 1));
  const oldDays = Object.keys(dayViews).filter((d) => !week.some((w) => w.date === d)).sort().reverse();
  const viewBadge = (v) => v
    ? <span className={'badge ' + (v === 'Bullish' ? 'bw' : v === 'Bearish' ? 'bl' : 'bo')}>{v}</span>
    : <span className="muted">nahi bhara</span>;
  return (
    <div className="panel">
      <h3><CalendarDays size={16} /> Day View — Aaj Ka View</h3>
      <p className="muted small">Har din (Monday–Friday) ek bar view bhar do: market Bullish hai, Bearish hai ya Mixed.
        Us din ki saari trades usi view se jud jayengi — view ke against wali trades neeche mistakes me nazar aayengi.</p>
      {isWeekday(today)
        ? <div className="form-actions" style={{ marginBottom: 12 }}>
            {DAY_VIEWS.map((v) => (
              <button key={v} className={'btn ' + (dayViews[today] === v ? 'btn-gold' : 'btn-ghost')}
                onClick={() => onDayView(today, v)}>{v}</button>
            ))}
            <span className="muted small" style={{ marginLeft: 8 }}>Aaj: {today} — {dayViews[today] || 'view nahi bhara'}</span>
          </div>
        : <p className="muted small">Aaj weekend hai ({today}) — Day View sirf Monday–Friday ka hota hai.</p>}
      <div className="tbl-wrap"><table>
        <thead><tr><th>Din</th><th>Date</th><th>View</th><th>Trades</th><th>Against</th></tr></thead>
        <tbody>
          {week.map((w) => {
            const dayTrades = all.filter((e) => e.date === w.date);
            const ag = dayTrades.filter((e) => viewAlignment(dayViews[w.date], e.dir) === 'against').length;
            return (
              <tr key={w.date}>
                <td>{w.name}{w.date === today ? ' (aaj)' : ''}</td><td>{w.date}</td>
                <td>{viewBadge(dayViews[w.date])}</td><td>{dayTrades.length}</td>
                <td>{ag ? <span className="badge bl">{ag}</span> : '0'}</td>
              </tr>
            );
          })}
        </tbody>
      </table></div>
      <p className="muted small" style={{ marginTop: 10 }}>
        Sab trades: <b className="green">{counts.with} view ke mutabik</b> · <b className="red">{counts.against} view ke against</b>
        {' '}· {counts.mixed} mixed day · {counts.none} bina view ke din ki
      </p>
      {against.length > 0 && (
        <>
          <div className="section-title" style={{ marginTop: 12 }}>Mistakes — View Ke Against Trades</div>
          {against.slice(0, 10).map((e, i) => (
            <div key={i} className="recent-row" onClick={() => openStrat(e._strat.id)} style={{ cursor: 'pointer' }}>
              <span className="dot" style={{ background: e._strat.color }} />
              <span className="recent-main"><b>{e._strat.short}</b> — {e.dir} trade, din ka view {dayViews[e.date]} tha<br />
                <small>{e.date} · {e.pair || 'XAUUSD'} · {e.session || ''}</small></span>
              <span className="badge bl">{e.result || '—'}</span>
            </div>
          ))}
        </>
      )}
      {oldDays.length > 0 && (
        <p className="muted small" style={{ marginTop: 10 }}>
          Purane din: {oldDays.slice(0, 14).map((d) => d + ' ' + dayViews[d]).join(' · ')}
        </p>
      )}
    </div>
  );
}

/* ── Overview ────────────────────────────────────────── */
function Overview({ data, openStrat, setLightbox, dayViews, onDayView }) {
  const P = periods();
  const withPer = data.map((d) => {
    const per = {};
    P.list.forEach((p) => { per[p.id] = statOf(d.arr.filter((e) => e.date && e.date >= p.from && e.date <= P.today)); });
    return { ...d, per };
  });
  const crowns = {};
  P.list.forEach((p) => {
    const max = Math.max(...withPer.map((d) => d.per[p.id].wins));
    if (max <= 0) { crowns[p.id] = []; return; }
    const top = withPer.filter((d) => d.per[p.id].wins === max);
    const bw = Math.max(...top.map((d) => d.per[p.id].wrFrac));
    crowns[p.id] = top.filter((d) => d.per[p.id].wrFrac === bw).map((d) => d.key);
  });
  const tot = data.reduce((a, d) => ({
    setups: a.setups + d.setups, trades: a.trades + d.trades,
    wins: a.wins + d.wins, losses: a.losses + d.losses, running: a.running + (d.running || 0),
  }), { setups: 0, trades: 0, wins: 0, losses: 0, running: 0 });
  const closed = tot.wins + tot.losses;
  const totWr = closed ? Math.round((tot.wins / closed) * 100) : null;
  const all = allEntries(data);
  const byDay = {};
  all.forEach((e) => { if (e.date) byDay[e.date] = (byDay[e.date] || 0) + 1; });
  let days = Object.keys(byDay).sort().slice(-14).map((d) => byDay[d]);
  if (days.length < 2) days = [0, tot.setups];

  const kpis = [
    { l: 'Total Setups', v: tot.setups, c: '#b18cff', Icon: Target, s: days, d: STRATS.length + ' strategies ke sab setups' },
    { l: 'Total Trades', v: tot.trades, c: '#2fd673', Icon: TrendingUp, s: data.map((d) => d.trades), d: tot.setups ? `setups ka ${Math.round((tot.trades / tot.setups) * 100)}% trade liya` : 'abhi koi trade nahi' },
    { l: 'Wins', v: tot.wins, c: '#f0b429', Icon: Trophy, s: data.map((d) => d.wins), d: closed ? `win rate ${totWr}%` : 'abhi koi win nahi' },
    { l: 'Losses', v: tot.losses, c: '#ff5c7a', Icon: TrendingDown, s: data.map((d) => d.losses), d: closed ? `loss rate ${100 - totWr}%` : 'abhi koi loss nahi' },
    { l: 'Overall Win Rate', v: totWr == null ? '—' : totWr + '%', c: '#38bdf8', Icon: Gem, s: data.map((d) => d.wr || 0), d: `${tot.wins} wins · ${tot.losses} losses` },
  ];
  const recent = all.slice().sort((a, b) => (String(b.date || '') < String(a.date || '') ? -1 : 1)).slice(0, 6);

  return (
    <>
      <section className="hero">
        <h1>Welcome Back, <b>Hassan!</b></h1>
        <p>Track your trades. Analyze your setups. Grow your edge.</p>
        <div className="chips">
          <div className="chip"><b>{tot.setups}</b><span>Total Setups</span></div>
          <div className="chip"><b>{totWr == null ? '—' : totWr + '%'}</b><span>Overall Win Rate</span></div>
          <div className="chip"><b>{tot.running}</b><span>Running Trades</span></div>
        </div>
      </section>

      <div className="kpis">
        {kpis.map((k) => (
          <div key={k.l} className="kpi" style={{ '--c': k.c }}>
            <div className="kpi-head"><div className="ico-box" style={{ '--c': k.c }}><k.Icon size={17} /></div><div className="kpi-l">{k.l}</div></div>
            <div className="kpi-v">{k.v}</div>
            <div className="kpi-d">{k.d}</div>
            <Spark vals={k.s} color={k.c} />
          </div>
        ))}
      </div>

      <DayViewPanel data={data} dayViews={dayViews} onDayView={onDayView} openStrat={openStrat} />

      <div className="section-title">Strategies</div>
      <div className="grid-cards">
        {withPer.map((d) => (
          <StratCard key={d.id} d={d} onClick={() => openStrat(d.id)}
            crownsWon={P.list.filter((p) => crowns[p.id].includes(d.key))} />
        ))}
      </div>

      <div className="bottom-grid">
        <div className="panel"><h3><TrendingUp size={16} /> Performance Overview</h3><PerfChart all={all} /></div>
        <div className="panel"><h3><Target size={16} /> Setup Distribution</h3><Donut data={data} total={tot.setups} /></div>
        <div className="panel">
          <h3><Clock size={16} /> Recent Trades</h3>
          {recent.length ? recent.map((e, i) => {
            const col = isWin(e) ? '#2fd673' : isLoss(e) ? '#ff5c7a' : isRunning(e) ? '#a78bfa' : '#aec2e8';
            return (
              <div key={i} className="recent-row">
                <span className="dot" style={{ background: e._strat.color }} />
                <span className="recent-main"><b>{e._strat.short}</b><br />
                  <small>{e.date || ''} · {e.pair || 'XAUUSD'} · {e.dir || ''} {e.session || ''}</small></span>
                {entryShots(e).find(Boolean) && <img className="thumb" src={entryShots(e).find(Boolean)} alt="Screenshot"
                  title={entryShots(e).filter(Boolean).length + ' screenshots'}
                  onClick={() => setLightbox(entryShots(e).find(Boolean))} />}
                <span className="res-badge" style={{ color: col, borderColor: col + '55', background: col + '18' }}>{e.result || '—'}</span>
              </div>
            );
          }) : <div className="empty">Abhi koi entry nahi hai.<br />4 January se jo setup bane, yahan nazar aayega.</div>}
        </div>
      </div>

      <div className="bottom-grid cols-1-14">
        <SessionPanel all={all} />
        <CalendarPanel all={all} setLightbox={setLightbox} />
      </div>
      <div className="bottom-grid cols-1"><PairPanel all={all} /></div>

      <div className="section-title"><Trophy size={16} /> Best Performer — Period Comparison</div>
      <div className="period-grid">
        {P.list.map((p) => (
          <div key={p.id} className="panel">
            <h3><Crown size={16} className="gold-ico" /> {p.label} Best Performer</h3>
            <div className="period-range">{p.from} → {P.today}</div>
            {withPer.map((d) => {
              const s = d.per[p.id], best = crowns[p.id].includes(d.key);
              return (
                <div key={d.id} className={'period-row' + (best ? ' best' : '')}>
                  <span>{best && <Crown size={13} className="gold-ico" />} <StratIcon id={d.id} size={14} /> {d.short}</span>
                  <b className="green">{s.wins}</b><b className="red">{s.losses}</b>
                  <b>{s.wr == null ? '—' : s.wr + '%'}</b>
                </div>
              );
            })}
            {!crowns[p.id].length && <div className="muted small">Is period me abhi koi win nahi — crown kisi ko nahi.</div>}
          </div>
        ))}
      </div>
      <p className="muted">Crown har period me sab se zyada wins wali strategy ko milta hai; barabar hon to zyada win rate, phir bhi barabar to dono. Sab numbers journal entries se auto aate hain.</p>
    </>
  );
}

function PerfChart({ all }) {
  const sorted = all.filter((e) => e.date && (isWin(e) || isLoss(e)))
    .sort((a, b) => (a.date < b.date ? -1 : 1));
  if (!sorted.length) return <div className="empty">Abhi koi closed trade nahi — pehla setup journal me likho, graph khud ban jayega.</div>;
  let cum = 0;
  const pts = sorted.map((e, i) => { cum += isWin(e) ? 1 : -1; return { x: i, y: cum }; });
  const min = Math.min(...pts.map((p) => p.y), 0), max = Math.max(...pts.map((p) => p.y), 1);
  const W = 640, H = 190, Pd = 18;
  const X = (i) => Pd + (i * (W - 2 * Pd)) / Math.max(1, pts.length - 1);
  const Y = (v) => H - Pd - ((v - min) / Math.max(1, max - min)) * (H - 2 * Pd);
  const line = pts.map((p) => `${X(p.x).toFixed(1)},${Y(p.y).toFixed(1)}`).join(' ');
  return (
    <>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="190" preserveAspectRatio="none">
        <defs>
          <linearGradient id="perfg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f0b429" stopOpacity=".28" />
            <stop offset="1" stopColor="#f0b429" stopOpacity="0" />
          </linearGradient>
        </defs>
        <line x1={Pd} y1={Y(0)} x2={W - Pd} y2={Y(0)} stroke="#2a3a5f" strokeDasharray="5 5" />
        <polygon points={`${Pd},${Y(0)} ${line} ${X(pts.length - 1)},${Y(0)}`} fill="url(#perfg)" />
        <polyline points={line} fill="none" stroke="#ffd166" strokeWidth="3" strokeLinejoin="round" />
      </svg>
      <div className="chart-foot"><span>{sorted[0].date}</span><span>Net wins: <b>{cum}</b></span><span>{sorted[sorted.length - 1].date}</span></div>
    </>
  );
}

function Donut({ data, total }) {
  const r = 52, c = 2 * Math.PI * r;
  let off = 0;
  return (
    <div className="donut-wrap">
      <svg width="140" height="140" viewBox="0 0 140 140">
        {!total && <circle cx="70" cy="70" r={r} fill="none" stroke="#1c2a4a" strokeWidth="17" />}
        {data.map((d) => {
          const len = total ? (d.setups / total) * c : 0;
          const el = <circle key={d.id} cx="70" cy="70" r={r} fill="none" stroke={d.color} strokeWidth="17"
            strokeDasharray={`${len} ${c - len}`} strokeDashoffset={-off} transform="rotate(-90 70 70)" />;
          off += len;
          return el;
        })}
        <text x="70" y="66" textAnchor="middle" fill="#eef2f8" fontSize="24" fontWeight="800">{total}</text>
        <text x="70" y="86" textAnchor="middle" fill="#95a7c9" fontSize="10">SETUPS</text>
      </svg>
      <div className="donut-legend">
        {data.map((d) => (
          <div key={d.id} className="legend-row">
            <span className="dot" style={{ background: d.color }} />{d.short}<b>{d.setups}</b>
          </div>
        ))}
      </div>
    </div>
  );
}

function PerfRows({ rows }) {
  return rows.map((r) => (
    <div key={r.name}>
      <div className="sess-row">
        <span className="sess-name"><r.Icon size={16} /> <b>{r.name}</b><br /><small>{r.sub}</small></span>
        <span className="sess-num green">{r.st.wins}<small>Wins</small></span>
        <span className="sess-num red">{r.st.losses}<small>Losses</small></span>
        <span className="sess-wr">{r.st.wr == null ? '—' : r.st.wr + '%'}<small>Win Rate</small></span>
      </div>
      <div className="bar" style={{ margin: '2px 0 10px' }}><div style={{ width: (r.st.wr || 0) + '%' }} /></div>
    </div>
  ));
}
function SessionPanel({ all }) {
  const names = ['London', 'New York', 'Asia'];
  all.forEach((e) => { if (e.session && !names.includes(e.session)) names.push(e.session); });
  const icons = { London: Landmark, 'New York': TrendingUp, Asia: Globe };
  const rows = names.map((n) => {
    const st = statOf(all.filter((e) => e.session === n));
    return { name: n, Icon: icons[n] || Clock, st, sub: `${st.trades} trades` };
  });
  return (
    <div className="panel">
      <h3><Clock size={16} /> Session Performance</h3>
      <PerfRows rows={rows} />
      <p className="muted small">Kis session me sab se zyada jeette ho — entries ke session se auto.</p>
    </div>
  );
}
function PairPanel({ all }) {
  const names = ['XAUUSD', 'EURUSD', 'GBPUSD'];
  all.forEach((e) => { const p = e.pair || 'XAUUSD'; if (!names.includes(p)) names.push(p); });
  const icons = { XAUUSD: Coins, EURUSD: Landmark, GBPUSD: PoundSterling };
  const rows = names.map((n) => {
    const st = statOf(all.filter((e) => (e.pair || 'XAUUSD') === n));
    return { name: n, Icon: icons[n] || Coins, st, sub: `${st.setups} setups · ${st.trades} trades` };
  });
  return (
    <div className="panel">
      <h3><Coins size={16} /> Pair Performance</h3>
      <PerfRows rows={rows} />
      <p className="muted small">Edge gold me hai ya EURUSD/GBPUSD me — har entry ke pair se auto. Purani entries (bina pair) XAUUSD gini jati hain.</p>
    </div>
  );
}

function CalendarPanel({ all, setLightbox }) {
  const [offset, setOffset] = useState(0);
  const [sel, setSel] = useState('');
  const now = pktNow();
  const base = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + offset, 1));
  const y = base.getUTCFullYear(), m = base.getUTCMonth();
  const firstDow = (base.getUTCDay() + 6) % 7;
  const dim = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const today = now.toISOString().slice(0, 10);
  const byDate = {};
  all.forEach((e) => { if (e.date) (byDate[e.date] = byDate[e.date] || []).push(e); });
  const cells = [];
  for (let i = 0; i < firstDow; i++) cells.push(<div key={'e' + i} />);
  for (let day = 1; day <= dim; day++) {
    const ds = `${y}-${String(m + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const arr = byDate[ds] || [], w = arr.filter(isWin).length, l = arr.filter(isLoss).length, rn = arr.filter(isRunning).length;
    const cls = 'cal-day' + (arr.length ? ' has' : '') + (w && l ? ' mix' : w ? ' win' : l ? ' loss' : '')
      + (ds === today ? ' today' : '') + (ds === sel ? ' sel' : '');
    cells.push(
      <div key={ds} className={cls} onClick={() => setSel(sel === ds ? '' : ds)}
        title={ds + (arr.length ? ` · ${arr.length} setups · ${w}W ${l}L` : '')}>
        <b>{day}</b>
        {arr.length > 0 && <small>{w ? w + 'W' : ''}{w && l ? ' ' : ''}{l ? l + 'L' : ''}{(w || l) && rn ? ' ' : ''}{rn ? rn + 'R' : ''}{!w && !l && !rn ? arr.length + ' setup' : ''}</small>}
      </div>
    );
  }
  const selArr = sel ? byDate[sel] || [] : [];
  return (
    <div className="panel">
      <h3><CalendarDays size={16} /> Calendar — Win / Loss Din</h3>
      <div className="cal-head">
        <button className="btn btn-ghost cal-btn" onClick={() => { setOffset(offset - 1); setSel(''); }}><ChevronLeft size={16} /></button>
        <b>{base.toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })}</b>
        <button className="btn btn-ghost cal-btn" onClick={() => { setOffset(offset + 1); setSel(''); }}><ChevronRight size={16} /></button>
      </div>
      <div className="cal-grid">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <div key={d} className="cal-dow">{d}</div>)}
        {cells}
      </div>
      <div className="cal-legend">
        <span><i className="win" />Win din</span><span><i className="loss" />Loss din</span>
        <span><i className="mix" />Dono</span><span><i />Khaali</span>
      </div>
      {sel && (
        <div className="cal-sel">
          <b>{sel}</b> — {selArr.length} setup{selArr.length === 1 ? '' : 's'}
          {selArr.length ? selArr.map((e, i) => {
            const col = isWin(e) ? '#2fd673' : isLoss(e) ? '#ff5c7a' : isRunning(e) ? '#a78bfa' : '#aec2e8';
            return (
              <div key={i} className="cal-sel-row">
                <span style={{ color: e._strat.color }}><StratIcon id={e._strat.id} size={14} /> {e._strat.short}</span>
                <span>{e.pair || 'XAUUSD'} {e.dir || ''} {e.session || ''}</span>
                {entryShots(e).find(Boolean) && <img className="thumb" src={entryShots(e).find(Boolean)} alt="Screenshot" onClick={() => setLightbox(entryShots(e).find(Boolean))} />}
                <b style={{ color: col }}>{e.result || '—'}</b>
              </div>
            );
          }) : <div className="muted small">Is din koi setup journal me nahi.</div>}
        </div>
      )}
    </div>
  );
}

/* ── Journal ─────────────────────────────────────────── */
function JournalHub({ data, openStrat }) {
  return (
    <div className="grid-cards">
      {data.map((d) => <StratCard key={d.id} d={d} button onClick={() => openStrat(d.id)} />)}
    </div>
  );
}

function compressShot(file, done) {
  if (!file || !/^image\//.test(file.type)) return;
  const rd = new FileReader();
  rd.onload = () => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 800 / img.width);
      const cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.round(img.width * scale));
      cv.height = Math.max(1, Math.round(img.height * scale));
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      done(cv.toDataURL('image/jpeg', 0.72));
    };
    img.src = rd.result;
  };
  rd.readAsDataURL(file);
}

const SHOT_LABELS = ['Setup se pehle', 'Entry ke waqt', 'TP hit / Result'];
function entryShots(e) {
  if (e && Array.isArray(e.shots)) return [e.shots[0] || '', e.shots[1] || '', e.shots[2] || ''];
  return [(e && e.shot) || '', '', ''];
}

function StrategyPage({ strat, back, refresh, setLightbox, showToast, dayViews, onDayView }) {
  const today = pktToday();
  const [form, setForm] = useState({
    date: today, pair: 'XAUUSD', session: 'London', dir: 'Buy', result: 'Running',
    purge: crtPurgeOptions(today)[0], timeframe: '1H', keyLevel: 'OB', model: strat.models ? strat.models[0] : '',
    entry: '', sl: '', tp1: '', tp2: '', notes: '',
  });
  const [checks, setChecks] = useState({});
  const [shots, setShots] = useState(['', '', '']);
  const [activeShot, setActiveShot] = useState(0);
  const [editingId, setEditingId] = useState(null);
  const formPanelRef = useRef(null);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  useEffect(() => {
    const onPaste = (ev) => {
      const items = (ev.clipboardData || {}).items || [];
      for (const it of items) {
        if (it.type && it.type.indexOf('image') === 0) {
          ev.preventDefault();
          const slot = activeShot;
          compressShot(it.getAsFile(), (d) => {
            setShots((prev) => prev.map((v, i) => (i === slot ? d : v)));
            showToast(SHOT_LABELS[slot] + ' screenshot lag gaya (chhota kar diya hai)');
          });
          return;
        }
      }
    };
    document.addEventListener('paste', onPaste);
    return () => document.removeEventListener('paste', onPaste);
  }, [activeShot]);

  const arr = strat.arr.slice().sort((a, b) => b.id - a.id);
  const purgeOptions = crtPurgeOptions(form.date);
  // Purani entry ka label (maslan '1 PM (Winter)') edit me waisa hi rahe, ghayab na ho.
  const purgeSelectOptions = form.purge && !purgeOptions.includes(form.purge)
    ? [form.purge, ...purgeOptions] : purgeOptions;
  const onDateChange = (v) => setForm((f) => ({
    ...f, date: v, purge: strat.crt ? remapCrtPurge(f.purge, f.date, v) : f.purge,
  }));
  const r1 = calcRR(form.dir, form.entry, form.sl, form.tp1);
  const r2 = calcRR(form.dir, form.entry, form.sl, form.tp2);
  const rrFilled = form.entry && form.sl && (form.tp1 || form.tp2);

  const resetForm = () => {
    setEditingId(null); setShots(['', '', '']); setActiveShot(0); setChecks({});
    setForm((f) => ({ ...f, result: 'Running', entry: '', sl: '', tp1: '', tp2: '', notes: '' }));
  };

  const startEdit = (e) => {
    setEditingId(e.id);
    setForm({
      date: e.date || today, pair: e.pair || 'XAUUSD', session: e.session || 'London',
      dir: e.dir || 'Buy', result: e.result || 'Running',
      purge: e.purge || crtPurgeOptions(e.date || today)[0], timeframe: e.timeframe || '1H', keyLevel: e.keyLevel || 'OB',
      model: e.model || (strat.models ? strat.models[0] : ''),
      entry: e.entry ?? '', sl: e.sl ?? '', tp1: e.tp1 ?? '', tp2: e.tp2 ?? '', notes: e.notes || '',
    });
    if (strat.crt) {
      const c = {}; CRT_CHECKS.forEach(([k]) => { c[k] = !!e[k]; }); setChecks(c);
    } else {
      const c = {}; strat.checklist.forEach((_, i) => { c[i] = !!(e.checks && e.checks[i]); }); setChecks(c);
    }
    setShots(entryShots(e)); setActiveShot(0);
    showToast('Edit mode — form bhar gaya hai, result badal kar Update Save karo.');
    setTimeout(() => formPanelRef.current && formPanelRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  };

  const add = async () => {
    let entry;
    if (strat.crt) {
      entry = {
        id: editingId ?? Date.now(), date: form.date, pair: form.pair, purge: form.purge, timeframe: form.timeframe || '1H', session: form.session,
        dir: form.dir, keyLevel: form.keyLevel, result: form.result,
        keyLevelTha: !!checks.keyLevelTha, strong: !!checks.strong, tbs: !!checks.tbs,
        aPlus: !!checks.aPlus, model1: !!checks.model1, entryTaken: !!checks.entryTaken,
        entry: form.entry, sl: form.sl, tp1: form.tp1, tp2: form.tp2,
        rr: calcRR(form.dir, form.entry, form.sl, form.tp2) ?? calcRR(form.dir, form.entry, form.sl, form.tp1),
        rr1: calcRR(form.dir, form.entry, form.sl, form.tp1),
        notes: form.notes, shots,
      };
    } else {
      entry = {
        id: editingId ?? Date.now(),
        checks: strat.checklist.map((_, i) => !!checks[i]),
        date: form.date, pair: form.pair, session: form.session, dir: form.dir, result: form.result,
        ...(strat.models ? { model: form.model } : {}),
        entry: form.entry, sl: form.sl, tp1: form.tp1, tp2: form.tp2,
        rr: calcRR(form.dir, form.entry, form.sl, form.tp2) ?? calcRR(form.dir, form.entry, form.sl, form.tp1),
        rr1: calcRR(form.dir, form.entry, form.sl, form.tp1),
        notes: form.notes, shots,
      };
    }
    const nextArr = editingId != null
      ? strat.arr.map((e) => (e.id === editingId ? { ...e, ...entry } : e))
      : [...strat.arr, entry];
    try { await saveEntries(strat.key, nextArr); } catch { return; }
    showToast(editingId != null
      ? strat.name + ' setup update ho gaya — result: ' + entry.result
      : entry.result === 'Running'
        ? strat.name + ' running trade save ho gaya — close ho to pencil se result badal lena.'
        : strat.name + ' setup save ho gaya.');
    resetForm();
    refresh(strat.id, nextArr);
  };

  const del = async (id) => {
    if (!confirm('Ye setup delete kar dun?')) return;
    if (editingId === id) resetForm();
    const nextArr = strat.arr.filter((e) => e.id !== id);
    try { await saveEntries(strat.key, nextArr); } catch { return; }
    showToast('Setup delete ho gaya.');
    refresh(strat.id, nextArr);
  };

  const stats = [
    ['Total Setups', strat.setups, 'gold'], ['Running', strat.running || 0, 'purple'], ['Trades Liye (Closed)', strat.trades, 'blue'],
    ['Wins', strat.wins, 'green'], ['Losses', strat.losses, 'red'],
    ['Win Rate', strat.wr == null ? '—' : strat.wr + '%', 'purple'],
    ['Average RR', rrText(strat.avgRR), 'gold'],
  ];

  return (
    <>
      <div className="backbar">
        <button className="btn btn-ghost" onClick={back}><ChevronLeft size={15} /> Journal</button>
        <span style={{ color: strat.color }}><StratIcon id={strat.id} size={17} /> {strat.name}</span>
      </div>
      <div className="hero hero-sm">
        <div>
          <div className="hero-kicker">{strat.crt ? 'CRT Journal' : 'Strategy Journal'}</div>
          <h1>{strat.crt ? 'CRT Setups' : strat.name}</h1>
          <p>{strat.crt ? '1H / 2H / 3H / 4H CRT + M1/M3 entry' : 'Sirf is strategy ke setups'} · har setup likhna hai, win ho ya loss</p>
        </div>
        <div className="hero-wr">
          <span>Win Rate</span>
          <b>{strat.wr == null ? '—' : strat.wr + '%'}</b>
          <small>{strat.wins}W · {strat.losses}L</small>
        </div>
      </div>

      <div className="stats-row">
        {stats.map(([l, v, c]) => (
          <div key={l} className={'scard ' + c}><div className="sc-lbl">{l}</div><div className={'sc-val ' + c}>{v}</div></div>
        ))}
      </div>

      <div className="panel">
        <div className="section-title">{strat.name} Rules</div>
        <ul className="rules">
          {strat.rules.map(([t, body], i) => (
            <li key={i}><strong>{t}{body ? ':' : ''}</strong> {body}</li>
          ))}
          <li><strong className="gold">Har setup journal me likhna hai — win ho ya loss, trade liya ho ya na liya ho.</strong> Sirf win wale ginne se asal hisab nahi banta.</li>
        </ul>
      </div>

      <div className="panel" ref={formPanelRef}>
        <div className="section-title">{editingId != null ? 'Setup Edit Karo' : 'Naya Setup Likho'} — {strat.name}</div>
        <p className="muted small" style={{ marginBottom: 10 }}>Trade abhi chal raha hai to Result <b>Running</b> rakh kar save kar do. Close ho jaye to neeche entry par pencil dabao, Win/Loss jo hai wo select karke Update Save kar do.</p>
        <div className="form-grid">
          <div className="fg"><label>Date</label><input type="date" value={form.date} onChange={(e) => onDateChange(e.target.value)} /></div>
          <div className="fg"><label>Day View (din ka view, ek bar)</label>
            {isWeekday(form.date)
              ? <select value={dayViews[form.date] || ''} onChange={(e) => onDayView(form.date, e.target.value)}>
                  <option value="">— View chuno —</option>
                  {DAY_VIEWS.map((v) => <option key={v}>{v}</option>)}
                </select>
              : <input type="text" value="Weekend — view nahi" disabled />}
            {isWeekday(form.date) && dayViews[form.date] && (
              <small className={viewAlignment(dayViews[form.date], form.dir) === 'against' ? 'red' : 'green'}>
                {form.dir} trade — {ALIGNMENT_LABEL[viewAlignment(dayViews[form.date], form.dir)]}
              </small>
            )}
          </div>
          <div className="fg"><label>Pair</label>
            <select value={form.pair} onChange={(e) => set('pair', e.target.value)}>{PAIRS.map((p) => <option key={p}>{p}</option>)}</select></div>
          {strat.crt && (
            <div className="fg"><label>Purge Hour (PKT)</label>
              <select value={form.purge} onChange={(e) => set('purge', e.target.value)}>{purgeSelectOptions.map((p) => <option key={p}>{p}</option>)}</select></div>
          )}
          {strat.crt && (
            <div className="fg"><label>CRT Timeframe</label>
              <select value={form.timeframe || '1H'} onChange={(e) => set('timeframe', e.target.value)}>{CRT_TIMEFRAMES.map((p) => <option key={p}>{p}</option>)}</select></div>
          )}
          <div className="fg"><label>Session</label>
            <select value={form.session} onChange={(e) => set('session', e.target.value)}>{SESSIONS.map((p) => <option key={p}>{p}</option>)}</select></div>
          <div className="fg"><label>Direction</label>
            <select value={form.dir} onChange={(e) => set('dir', e.target.value)}><option>Buy</option><option>Sell</option></select></div>
          {strat.crt && (
            <div className="fg"><label>Key Level Konsa</label>
              <select value={form.keyLevel} onChange={(e) => set('keyLevel', e.target.value)}>{CRT_KEYLEVELS.map((p) => <option key={p}>{p}</option>)}</select></div>
          )}
          <div className="fg"><label>Result</label>
            <select value={form.result} onChange={(e) => set('result', e.target.value)}>{RESULTS.map((p) => <option key={p}>{p}</option>)}</select></div>
          {strat.models && (
            <div className="fg"><label>Entry Model</label>
              <select value={form.model} onChange={(e) => set('model', e.target.value)}>{strat.models.map((p) => <option key={p}>{p}</option>)}</select></div>
          )}
        </div>

        <div className="section-title" style={{ marginTop: 14 }}><ListChecks size={15} /> Checklist</div>
        <div className="form-grid">
          {(strat.crt ? CRT_CHECKS.map(([k, l]) => [k, l]) : strat.checklist.map((l, i) => [i, l])).map(([k, l]) => (
            <label key={k} className="check-item">
              <input type="checkbox" checked={!!checks[k]}
                onChange={(e) => setChecks((c) => ({ ...c, [k]: e.target.checked }))} /> {l}
            </label>
          ))}
        </div>

        <div className="form-grid" style={{ marginTop: 12 }}>
          {[['entry', 'Entry Price'], ['sl', 'SL'], ['tp1', strat.crt ? 'TP1 (50%)' : 'TP1'], ['tp2', strat.crt ? 'TP2 (Opposite)' : 'TP2']].map(([k, l]) => (
            <div key={k} className="fg"><label>{l}</label>
              <input type="number" step="any" placeholder="0.00" value={form[k]}
                onChange={(e) => set(k, e.target.value)} /></div>
          ))}
        </div>
        <div className="rr-live">
          {r1 === null && r2 === null
            ? (rrFilled
              ? <span className="red">Entry/SL/TP direction ke hisab se theek nahi — Buy me SL neeche, TP upar; Sell me ulta.</span>
              : <span><b>RR:</b> Entry, SL aur TP likho, RR khud nikal aayega.</span>)
            : <span><b>RR (TP1):</b> <b className="gold">{rrText(r1)}</b> · <b>RR (TP2):</b> <b className="green">{rrText(r2)}</b>
                {(() => {
                  const counted = realizedR({ result: form.result, dir: form.dir, entry: form.entry, sl: form.sl, tp1: form.tp1, tp2: form.tp2 });
                  return counted !== null
                    ? <span> · <b>Counted ({form.result}):</b> <b className={counted > 0 ? 'green' : counted < 0 ? 'red' : 'gold'}>{counted > 0 ? '+' : ''}{counted}R</b></span>
                    : null;
                })()}
              </span>}
        </div>

        <div className="fg" style={{ marginTop: 12 }}><label>Notes</label>
          <input type="text" placeholder="Setup kaisa tha, kya seekha..." value={form.notes}
            onChange={(e) => set('notes', e.target.value)} /></div>

        <div className="fg" style={{ marginTop: 12 }}>
          <label>Screenshots (3 tasveerein — setup se pehle, entry ke waqt, TP hit par)</label>
          <div className="shot-grid">
            {SHOT_LABELS.map((label, i) => (
              <div key={label} className={'shot-slot' + (activeShot === i ? ' active' : '')}>
                <div className="shot-slot-title">{i + 1}. {label}</div>
                <div className="shot-box" tabIndex="0"
                  title="Yahan click karo, phir Ctrl+V paste karo"
                  onClick={() => setActiveShot(i)} onFocus={() => setActiveShot(i)}>
                  {!shots[i] && <span><Camera size={18} /> Click karke <b>Ctrl+V</b> paste karo<br />
                    <small>ya neeche se file chuno</small></span>}
                  {shots[i] && (
                    <span className="shot-prev">
                      <img className="thumb" src={shots[i]} alt={label} onClick={() => setLightbox(shots[i])} />
                      <span className="green small"><Check size={14} /> Lag gaya<br /><small>click = bari image</small></span>
                      <button type="button" className="btn btn-ghost btn-sm"
                        onClick={(ev) => { ev.stopPropagation(); setShots((prev) => prev.map((v, j) => (j === i ? '' : v))); }}>Hatao</button>
                    </span>
                  )}
                </div>
                <input type="file" accept="image/*" className="file-input"
                  onChange={(e) => {
                    compressShot(e.target.files[0], (d) => {
                      setShots((prev) => prev.map((v, j) => (j === i ? d : v)));
                      showToast(label + ' screenshot lag gaya (chhota kar diya hai)');
                    });
                    e.target.value = '';
                  }} />
              </div>
            ))}
          </div>
          <small className="muted">Paste karne se pehle jis slot me image lagani hai us par click kar lo. Images khud chhoti ho jati hain.</small>
        </div>

        <div className="form-actions">
          <button className="btn btn-gold" onClick={add}>{editingId != null ? 'Update Save Karo' : 'Setup Save Karo'}</button>
          {editingId != null && (
            <button className="btn btn-ghost" style={{ marginLeft: 8 }} onClick={() => { resetForm(); showToast('Edit cancel ho gaya.'); }}>Cancel Edit</button>
          )}
        </div>
      </div>

      <div className="panel table-panel">
        <div className="tw-header">
          <span className="tw-title">{strat.name} Setups</span>
          <span className="tw-actions">
            <span className="badge">{arr.length} entries</span>
            <button className="btn btn-ghost btn-sm" onClick={() => exportStrategy(strat, showToast)}>
              <Download size={14} /> Excel Export</button>
          </span>
        </div>
        <div className="tbl-wrap">
          <table>
            <thead><tr>
              <th>Date</th><th>Pair</th>{strat.crt && <th>Purge</th>}{strat.crt && <th>TF</th>}<th>Session</th><th>Dir</th>
              {strat.crt && <th>Key Level</th>}{strat.models && <th>Model</th>}
              <th>Checklist</th><th>Entry</th><th>SL</th><th>TP1</th><th>TP2</th><th>RR</th>
              <th>Result</th><th>Day View</th><th><Camera size={14} /></th><th>Notes</th><th></th>
            </tr></thead>
            <tbody>
              {!arr.length && (
                <tr><td colSpan="16" className="empty-cell">Abhi koi setup nahi likha. Pehla setup upar se save karo.</td></tr>
              )}
              {arr.map((e) => {
                const rb = isWin(e) ? 'bw' : isLoss(e) ? 'bl' : isRunning(e) ? 'brun' : e.result === 'Breakeven' ? 'bb' : 'bo';
                const checkBadges = strat.crt
                  ? [['Key', e.keyLevelTha], ['Strong', e.strong], ['TBS', e.tbs], ['A+', e.aPlus], ['M#1', e.model1], ['Entry', e.entryTaken]]
                  : strat.checklist.map((c, i) => [c, e.checks && e.checks[i]]);
                return (
                  <tr key={e.id}>
                    <td>{e.date}</td>
                    <td><span className="badge bo">{e.pair || 'XAUUSD'}</span></td>
                    {strat.crt && <td>{e.purge}</td>}
                    {strat.crt && <td>{e.timeframe || '1H'}</td>}
                    <td>{e.session}</td>
                    <td><span className={'badge ' + (e.dir === 'Buy' ? 'bw' : 'bl')}>{e.dir}</span></td>
                    {strat.crt && <td>{e.keyLevel}</td>}
                    {strat.models && <td>{e.model || '—'}</td>}
                    <td className="checks-cell">
                      {checkBadges.map(([c, ok], i) => (
                        <span key={i} className={'badge ' + (ok ? 'bw' : 'bl')}>
                          {ok ? <Check size={11} /> : <X size={11} />} {c}
                        </span>
                      ))}
                    </td>
                    <td>{e.entry || '—'}</td><td>{e.sl || '—'}</td><td>{e.tp1 || '—'}</td><td>{e.tp2 || '—'}</td>
                    <td>{(() => {
                      // Closed trade par counted R dikhao (TP1 Hit par sirf
                      // 0.5 x RR1, poora TP2 wala RR nahi). Running par
                      // planned RR dikhta hai.
                      const counted = realizedR(e);
                      const shown = counted !== null ? counted : entryRR(e);
                      const tip = 'TP1 RR: ' + rrText(entryRR1(e)) + ' · TP2 RR: ' + rrText(entryRR2(e))
                        + (counted !== null ? ' · Counted: ' + counted + 'R' : ' · Planned RR');
                      return <span className={'badge ' + (isWin(e) ? 'bw' : isLoss(e) ? 'bl' : 'bo')} title={tip}>{rrText(shown)}</span>;
                    })()}</td>
                    <td><span className={'badge ' + rb}>{e.result}</span></td>
                    <td>{dayViews[e.date]
                      ? <span className={'badge ' + (viewAlignment(dayViews[e.date], e.dir) === 'with' ? 'bw'
                          : viewAlignment(dayViews[e.date], e.dir) === 'against' ? 'bl' : 'bo')}
                          title={ALIGNMENT_LABEL[viewAlignment(dayViews[e.date], e.dir)]}>
                          {dayViews[e.date]}{viewAlignment(dayViews[e.date], e.dir) === 'against' ? ' ✕' : ''}</span>
                      : <span className="muted">—</span>}</td>
                    <td>{entryShots(e).some(Boolean)
                      ? <span className="shot-thumbs">{entryShots(e).map((src, i) => src
                        ? <img key={i} className="thumb thumb-sm" src={src} alt={SHOT_LABELS[i]}
                            title={SHOT_LABELS[i] + ' — click = bari image'} onClick={() => setLightbox(src)} />
                        : null)}</span>
                      : <span className="muted">—</span>}</td>
                    <td className="notes-cell">{e.notes || ''}</td>
                    <td><span className="row-actions">
                      <button className="edit-btn" title="Edit — result / screenshots badlo" onClick={() => startEdit(e)}><Pencil size={15} /></button>
                      <button className="del-btn" title="Delete" onClick={() => del(e.id)}><Trash2 size={15} /></button>
                    </span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

function exportStrategy(strat, showToast) {
  const arr = strat.arr.slice().sort((a, b) => a.id - b.id);
  if (!arr.length) { showToast('Export ke liye pehle koi setup save karo.'); return; }
  const yn = (v) => (v ? 'Yes' : 'No');
  const rows = arr.map((e) => {
    let r;
    if (strat.crt) {
      r = {
        'Date': e.date || '', 'Pair': e.pair || 'XAUUSD', 'Purge Hour': e.purge || '', 'CRT Timeframe': e.timeframe || '1H', 'Session': e.session || '',
        'Direction': e.dir || '', 'Key Level': e.keyLevel || '',
        'Key Level Tha': yn(e.keyLevelTha), 'Candle Strong': yn(e.strong),
        'TBS Hua': yn(e.tbs), 'A+ TBS': yn(e.aPlus), 'Model #1 Bana': yn(e.model1), 'Entry Li': yn(e.entryTaken),
      };
    } else {
      r = { 'Date': e.date || '', 'Pair': e.pair || 'XAUUSD', 'Session': e.session || '', 'Direction': e.dir || '' };
      if (strat.models) r['Entry Model'] = e.model || '';
      strat.checklist.forEach((c, i) => { r[c] = e.checks && e.checks[i] ? 'Yes' : 'No'; });
    }
    r['Entry'] = e.entry || ''; r['SL'] = e.sl || ''; r['TP1'] = e.tp1 || ''; r['TP2'] = e.tp2 || '';
    r['RR (TP2)'] = entryRR2(e) === null ? '' : entryRR2(e);
    r['RR (TP1)'] = entryRR1(e) === null ? '' : entryRR1(e);
    r['Counted R'] = realizedR(e) === null ? '' : realizedR(e);
    r['Result'] = e.result || '';
    r['Screenshot Setup'] = entryShots(e)[0] ? 'Yes' : 'No';
    r['Screenshot Entry'] = entryShots(e)[1] ? 'Yes' : 'No';
    r['Screenshot Result'] = entryShots(e)[2] ? 'Yes' : 'No';
    r['Notes'] = e.notes || '';
    return r;
  });
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows),
    (strat.crt ? 'CRT Journal' : strat.name).slice(0, 31));
  XLSX.writeFile(wb, (strat.crt ? 'CRT' : strat.name.replace(/[^A-Za-z0-9]+/g, '-')) + '-Journal.xlsx');
  showToast(strat.name + ' journal Excel me export ho gaya.');
}

/* ── Discipline Test ─────────────────────────────────── */
function Discipline({ data, openStrat, showToast }) {
  const [period, setPeriod] = useState('week');
  const [showAll, setShowAll] = useState(false);
  const now = pktNow(), today = now.toISOString().slice(0, 10);
  let range;
  if (period === 'm3') {
    const d = new Date(now); d.setUTCMonth(d.getUTCMonth() - 3); d.setUTCDate(d.getUTCDate() + 1);
    const from = d.toISOString().slice(0, 10);
    range = { from, label: 'Last 3 Months', noteKey: 'm3-' + today.slice(0, 7), days: Math.round((Date.parse(today) - Date.parse(from)) / 86400000) + 1 };
  } else if (period === 'month') {
    range = { from: today.slice(0, 7) + '-01', label: 'Is Mahine', noteKey: 'month-' + today.slice(0, 7), days: now.getUTCDate() };
  } else {
    const dow = (now.getUTCDay() + 6) % 7;
    const mon = new Date(now); mon.setUTCDate(now.getUTCDate() - dow);
    range = { from: mon.toISOString().slice(0, 10), label: 'Is Hafte', noteKey: 'week-' + mon.toISOString().slice(0, 10), days: dow + 1 };
  }
  const inPeriod = (e) => e.date && e.date >= range.from && e.date <= today;
  const ddata = data.map((s) => {
    const arr = s.arr.map((e) => discNormalize(s, e)).filter(inPeriod);
    const full = arr.filter((e) => e.items.every((i) => i.ok));
    const breaks = arr.filter((e) => e.entry && !e.items.every((i) => i.ok));
    const clean = arr.length - breaks.length;
    return {
      ...s, arr, total: arr.length, full: full.length, breaks, clean,
      noTrade: arr.filter((e) => !e.entry).length,
      score: arr.length ? Math.round((clean / arr.length) * 100) : null,
    };
  });
  const tot = ddata.reduce((a, d) => ({
    total: a.total + d.total, full: a.full + d.full,
    breaks: a.breaks + d.breaks.length, noTrade: a.noTrade + d.noTrade,
  }), { total: 0, full: 0, breaks: 0, noTrade: 0 });
  const followed = tot.total - tot.breaks;
  const score = tot.total ? Math.round((followed / tot.total) * 100) : null;
  const pctOf = (n) => (tot.total ? Math.round((n / tot.total) * 100) : 0);
  const journalDays = new Set(ddata.flatMap((d) => d.arr.map((e) => e.date))).size;
  const journalPct = range.days ? Math.min(100, Math.round((journalDays / range.days) * 100)) : 0;

  const missMap = {};
  ddata.forEach((d) => d.breaks.forEach((e) => e.items.forEach((i) => {
    if (!i.ok) {
      const k = d.name + '|' + i.label;
      if (!missMap[k]) missMap[k] = { strat: d, label: i.label, count: 0 };
      missMap[k].count++;
    }
  })));
  const avoid = Object.values(missMap).sort((a, b) => b.count - a.count);
  const top = avoid[0] || null;
  const breakList = ddata.flatMap((d) => d.breaks.map((e) => ({ strat: d, ...e })))
    .sort((a, b) => b.date.localeCompare(a.date));
  const shown = showAll ? breakList : breakList.slice(0, 6);

  const [note, setNote] = useState('');
  useEffect(() => {
    try { setNote((JSON.parse(localStorage.getItem('discipline_notes')) || {})[range.noteKey] || ''); }
    catch { setNote(''); }
  }, [range.noteKey]);
  const savedNote = (() => {
    try { return (JSON.parse(localStorage.getItem('discipline_notes')) || {})[range.noteKey] || ''; }
    catch { return ''; }
  })();
  const saveNote = () => {
    let notes = {};
    try { notes = JSON.parse(localStorage.getItem('discipline_notes')) || {}; } catch {}
    notes[range.noteKey] = note;
    localStorage.setItem('discipline_notes', JSON.stringify(notes));
    showToast('Seekh save ho gayi.');
  };

  const grade = score === null ? 'No Data' : score >= 80 ? 'Excellent' : score >= 65 ? 'Good' : score >= 50 ? 'Average' : 'Weak';
  const ringC = 2 * Math.PI * 74;
  const ringColor = score === null ? '#2a3a5f' : score >= 65 ? '#2fd673' : score >= 50 ? '#f0b429' : '#ff5c7a';
  const fmt = (iso) => {
    if (!iso) return '—';
    const m = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const p = iso.split('-');
    return `${Number(p[2])} ${m[Number(p[1]) - 1]} ${p[0]}`;
  };
  const toggle = (
    <div className="dx-toggle">
      <button className={period === 'week' ? 'on' : ''} onClick={() => { setPeriod('week'); setShowAll(false); }}>Weekly</button>
      <button className={period === 'month' ? 'on' : ''} onClick={() => { setPeriod('month'); setShowAll(false); }}>Monthly</button>
    </div>
  );

  return (
    <>
      <section className="dx-banner">
        <div className="dx-shield"><ShieldCheck size={34} /></div>
        <div className="dx-banner-txt">
          <h1>Discipline Test</h1>
          <p>Track your discipline. Fix your mistakes. Stay consistent.</p>
          <small>{range.label} · {fmt(range.from)} → {fmt(today)} · data journal se auto aata hai</small>
        </div>
        {toggle}
      </section>

      <div className="dx-top">
        <div className="panel dx-score-card">
          <div className="panel-h">Discipline Score</div>
          <div className="ring-wrap">
            <svg width="176" height="176" viewBox="0 0 176 176">
              <circle cx="88" cy="88" r="74" fill="none" stroke="#16233f" strokeWidth="14" />
              <circle cx="88" cy="88" r="74" fill="none" stroke={ringColor} strokeWidth="14" strokeLinecap="round"
                strokeDasharray={ringC.toFixed(1)} strokeDashoffset={(ringC - (ringC * (score || 0)) / 100).toFixed(1)}
                transform="rotate(-90 88 88)" />
            </svg>
            <div className="ring-txt">
              <b>{score === null ? '—' : <>{score}<small>%</small></>}</b>
              <span style={{ color: ringColor }}>{grade}</span>
            </div>
          </div>
          <div className="dx-followed"><span>Rules Followed</span><b>{followed} / {tot.total}</b></div>
          <div className="dx-target"><Trophy size={14} /> Target: 80%+</div>
        </div>

        <div className="dx-right">
          <div className="dx-mini-row">
            {[
              ['Checklist Done', `${tot.full} / ${tot.total}`, pctOf(tot.full), '#2fd673', Check],
              ['Rule Breaks', tot.breaks, pctOf(tot.breaks), '#ff5c7a', X],
              ['No-Trade Setups', tot.noTrade, pctOf(tot.noTrade), '#aec2e8', Ban],
              ['Journal Days', `${journalDays} / ${range.days}`, journalPct, '#38bdf8', CalendarDays],
            ].map(([l, v, p, c, Icon]) => (
              <div key={l} className="dx-mini" style={{ '--c': c }}>
                <div className="ico-box" style={{ '--c': c }}><Icon size={17} /></div>
                <div><span>{l}</span><b>{v}</b><em>{p}%</em></div>
              </div>
            ))}
          </div>
          <div className="panel">
            <div className="panel-h"><Star size={15} /> Strategy Discipline</div>
            <div className="dx-strat-row">
              {ddata.map((d) => (
                <div key={d.id} className="dx-strat" style={{ '--c': d.color }}
                  onClick={() => openStrat(d.id)} title="Journal kholo">
                  <div className="dx-strat-nm"><StratIcon id={d.id} size={15} /> {d.short}</div>
                  <div className="dx-strat-pct">{d.score === null ? '—' : d.score + '%'}</div>
                  <div className="dx-strat-sub">{d.clean} / {d.total}</div>
                  <div className="bar"><div style={{ width: (d.score || 0) + '%', background: d.color }} /></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="dx-bottom">
        <div className="panel">
          <div className="panel-h">Most Repeated Mistake
            {avoid.length > 1 && <button className="viewall" onClick={() => setShowAll(true)}>View All</button>}
          </div>
          {!top
            ? <div className="empty">Is period me koi rule break nahi hua.<br />Setup likho ge to galti yahan khud nazar aayegi.</div>
            : (
              <>
                <div className="mistake-body">
                  <div className="ico-box" style={{ '--c': '#ff5c7a' }}><Ban size={18} /></div>
                  <div>
                    <div className="mistake-nm">“{top.label}” miss kiya</div>
                    <div className="muted small">
                      <StratIcon id={top.strat.id} size={13} /> {top.strat.short} · Happened {top.count} time{top.count > 1 ? 's' : ''}
                      {' '}({tot.breaks ? Math.round((top.count / tot.breaks) * 100) : 0}%)
                    </div>
                    <p className="muted">“{top.label}” ke baghair entry mat lo — pehle checklist poori karo, phir trade.</p>
                  </div>
                </div>
                {showAll && avoid.slice(1).map((m, i) => (
                  <div key={i} className="dx-row">
                    <span><StratIcon id={m.strat.id} size={13} /> {m.strat.short} — “{m.label}” miss</span>
                    <b>{m.count} dafa</b>
                  </div>
                ))}
              </>
            )}
        </div>

        <div className="panel">
          <div className="panel-h">Rule Break Entries
            {breakList.length > 6 && (
              <button className="viewall" onClick={() => setShowAll(!showAll)}>
                {showAll ? 'Kam Dikhao' : 'View All →'}</button>
            )}
          </div>
          {!breakList.length
            ? <div className="empty">Koi entry rules tor kar nahi li gayi.</div>
            : (
              <div className="tbl-wrap"><table className="dx-table">
                <thead><tr><th>Date</th><th>Strategy</th><th>Missed Rule</th></tr></thead>
                <tbody>
                  {shown.map((e, i) => (
                    <tr key={i}>
                      <td>{fmt(e.date)}</td>
                      <td style={{ color: e.strat.color, fontWeight: 700 }}>{e.strat.short}</td>
                      <td><span className="dx-miss"><Ban size={12} /> {e.items.filter((x) => !x.ok).map((x) => x.label).join(', ')}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table></div>
            )}
        </div>

        <div className="panel">
          <div className="panel-h"><Lightbulb size={15} /> Notes &amp; Learnings</div>
          {savedNote
            ? <div className="dx-quote">“ {savedNote} ”<span>— Hassan Raza</span></div>
            : <div className="muted" style={{ padding: '6px 0' }}>Is period ki seekh abhi nahi likhi.</div>}
          <textarea rows="3" className="dx-note" placeholder="Galti kahan hui, aage kya avoid karna hai..."
            value={note} onChange={(e) => setNote(e.target.value)} />
          <button className="btn btn-gold" style={{ marginTop: 10 }} onClick={saveNote}>Seekh Save Karo</button>
        </div>
      </div>

      <div className="dx-foot">
        <div className="panel">
          <div className="panel-h"><CalendarDays size={15} /> View Options</div>
          <div className="dx-view-btns">
            <button className={period === 'week' ? 'on' : ''} onClick={() => setPeriod('week')}>This Week</button>
            <button className={period === 'month' ? 'on' : ''} onClick={() => setPeriod('month')}>This Month</button>
            <button className={period === 'm3' ? 'on' : ''} onClick={() => setPeriod('m3')}>Last 3 Months</button>
          </div>
        </div>
        <div className="dx-motivate">
          <div className="ico-box" style={{ '--c': '#f0b429' }}><Target size={20} /></div>
          <div><b>Be Disciplined. Trade Like a Professional.</b>
            <span>Small improvements make a big difference.</span></div>
          <TrendingUp size={22} className="gold-ico" />
        </div>
      </div>
    </>
  );
}

/* ── News Calendar ───────────────────────────────────── */
function News() {
  const boxRef = useRef(null);
  useEffect(() => {
    const box = boxRef.current;
    if (!box || box.dataset.loaded) return;
    box.dataset.loaded = '1';
    const wrap = document.createElement('div');
    wrap.className = 'tradingview-widget-container';
    wrap.style.height = '650px'; wrap.style.width = '100%';
    const inner = document.createElement('div');
    inner.className = 'tradingview-widget-container__widget';
    inner.style.height = 'calc(100% - 32px)'; inner.style.width = '100%';
    wrap.appendChild(inner);
    const credit = document.createElement('div');
    credit.style.cssText = 'font-size:11px;color:#95a7c9;padding:6px 10px';
    credit.innerHTML = '<a href="https://www.tradingview.com/economic-calendar/" target="_blank" rel="noopener" style="color:#aec2e8">Economic Calendar</a> by TradingView';
    wrap.appendChild(credit);
    const sc = document.createElement('script');
    sc.type = 'text/javascript'; sc.async = true;
    sc.src = 'https://s3.tradingview.com/external-embedding/embed-widget-events.js';
    sc.innerHTML = JSON.stringify({
      colorTheme: 'dark', isTransparent: true, width: '100%', height: '100%',
      locale: 'en', importanceFilter: '0,1', countryFilter: 'us',
    });
    sc.onerror = () => { box.dataset.loaded = ''; };
    wrap.appendChild(sc);
    box.innerHTML = ''; box.appendChild(wrap);
  }, []);
  return (
    <div className="panel">
      <h3><Newspaper size={16} /> Aaj Ki Bari News (Gold)</h3>
      <p className="muted">
        <b className="red">News ke time trade mat lo.</b> Bari USD news (CPI, NFP, FOMC waghera) par gold achanak
        tez move karta hai. Neeche live calendar hai — time tumhare mobile/computer ke time me dikhega.
        News se 15 minute pehle aur baad me entry se bacho.
      </p>
      <div ref={boxRef} className="news-box">
        <div className="empty">Calendar load ho raha hai… internet chahiye. Agar na khule to neeche wala ForexFactory button use karo.</div>
      </div>
      <div className="news-links">
        <a className="btn btn-gold" href="https://www.forexfactory.com/calendar" target="_blank" rel="noopener">ForexFactory Calendar Kholo ↗</a>
        <a className="btn btn-ghost" href="https://www.tradingview.com/economic-calendar/" target="_blank" rel="noopener">TradingView Calendar ↗</a>
      </div>
      <p className="muted small">Calendar me sirf USD (America) ki medium + high impact news dikhai gayi hai, kyun ke gold sab se zyada inhi se hilta hai.</p>
    </div>
  );
}

/* ── Backup & Export ─────────────────────────────────── */
function downloadBlob(content, name, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = name;
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 400);
}
// Bina library ke saada ZIP (stored, no compression) — images pehle
// hi JPEG hain, dobara compress karne ka khaas faida nahi.
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function makeZip(files) {
  const enc = new TextEncoder();
  const chunks = [];
  const central = [];
  let offset = 0;
  const now = new Date();
  const dosTime = ((now.getHours() & 31) << 11) | ((now.getMinutes() & 63) << 5) | ((now.getSeconds() >> 1) & 31);
  const dosDate = (((Math.max(1980, now.getFullYear()) - 1980) & 127) << 9)
    | (((now.getMonth() + 1) & 15) << 5) | (now.getDate() & 31);
  files.forEach((f) => {
    const name = enc.encode(f.name);
    const crc = crc32(f.bytes);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint16(6, 0x800, true);
    local.setUint16(8, 0, true);
    local.setUint16(10, dosTime, true);
    local.setUint16(12, dosDate, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, f.bytes.length, true);
    local.setUint32(22, f.bytes.length, true);
    local.setUint16(26, name.length, true);
    chunks.push(new Uint8Array(local.buffer), name, f.bytes);
    const cen = new DataView(new ArrayBuffer(46));
    cen.setUint32(0, 0x02014b50, true);
    cen.setUint16(4, 20, true);
    cen.setUint16(6, 20, true);
    cen.setUint16(8, 0x800, true);
    cen.setUint16(10, 0, true);
    cen.setUint16(12, dosTime, true);
    cen.setUint16(14, dosDate, true);
    cen.setUint32(16, crc, true);
    cen.setUint32(20, f.bytes.length, true);
    cen.setUint32(24, f.bytes.length, true);
    cen.setUint16(28, name.length, true);
    cen.setUint32(42, offset, true);
    central.push(new Uint8Array(cen.buffer), name);
    offset += 30 + name.length + f.bytes.length;
  });
  const centralSize = central.reduce((a, c) => a + c.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, centralSize, true);
  end.setUint32(16, offset, true);
  return new Blob([...chunks, ...central, new Uint8Array(end.buffer)], { type: 'application/zip' });
}
function dataUrlToBytes(src) {
  const m = /^data:([^;,]+)?(;base64)?,(.*)$/s.exec(src || '');
  if (!m) return null;
  const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' }[m[1]] || 'jpg';
  if (!m[2]) return { ext, bytes: new TextEncoder().encode(decodeURIComponent(m[3])) };
  const bin = atob(m[3].replace(/\s/g, ''));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return { ext, bytes };
}
const safeFilePart = (v) => String(v || '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'trade';

function Backup({ data, showToast }) {
  const backupJson = async () => {
    const out = await exportBackupData();
    return {
      out,
      text: JSON.stringify({ app: 'HassanFX Journal', exportedAt: new Date().toISOString(), data: out }, null, 2),
    };
  };
  const download = async () => {
    const { text } = await backupJson();
    downloadBlob(text, 'HassanFX-Backup-' + pktToday() + '.json', 'application/json');
    showToast('Poora backup download ho gaya — screenshots bhi isi JSON me hain');
  };
  const buildExcelWorkbook = () => {
    const wb = XLSX.utils.book_new();
    data.forEach((s) => {
      const rows = s.arr.map((e) => {
        const r = { pair: e.pair || 'XAUUSD' };
        Object.keys(e).forEach((k) => {
          if (k === 'shots' || k === 'shotKeys') return;
          r[k] = k === 'shot' ? (e.shot ? 'Yes' : 'No')
            : Array.isArray(e[k]) ? e[k].map((v) => (v ? 'Yes' : 'No')).join(', ') : e[k];
        });
        r.screenshot_setup = entryShots(e)[0] ? 'Yes' : 'No';
        r.screenshot_entry = entryShots(e)[1] ? 'Yes' : 'No';
        r.screenshot_result = entryShots(e)[2] ? 'Yes' : 'No';
        if (s.crt && !r.timeframe) r.timeframe = '1H';
        if (r.rr === undefined || r.rr === null) r.rr = entryRR(e);
        if (r.rr1 === undefined || r.rr1 === null) r.rr1 = entryRR1(e);
        r.countedR = realizedR(e);
        return r;
      });
      XLSX.utils.book_append_sheet(wb,
        XLSX.utils.json_to_sheet(rows.length ? rows : [{ note: 'No entries yet' }]), s.short.slice(0, 31));
    });
    return wb;
  };
  const excelAll = () => {
    XLSX.writeFile(buildExcelWorkbook(), 'HassanFX-All-Strategies-' + pktToday() + '.xlsx');
  };
  // Ek hi ZIP me sab kuch: restore wali JSON (images andar embedded),
  // Excel trade history, aur saari images alag files me date sequence me.
  const downloadZip = async () => {
    const { out, text } = await backupJson();
    const enc = new TextEncoder();
    const files = [
      { name: 'HassanFX-Backup-' + pktToday() + '.json', bytes: enc.encode(text) },
      {
        name: 'HassanFX-All-Strategies-' + pktToday() + '.xlsx',
        bytes: new Uint8Array(XLSX.write(buildExcelWorkbook(), { type: 'array', bookType: 'xlsx' })),
      },
    ];
    const slotNames = ['1-setup', '2-entry', '3-result'];
    let imageCount = 0;
    const addImages = (folder, entries) => {
      const sorted = entries
        .map((e, i) => ({ e, i }))
        .sort((a, b) => String(a.e.date || '').localeCompare(String(b.e.date || '')) || a.i - b.i);
      sorted.forEach(({ e }, idx) => {
        entryShots(e).forEach((src, slot) => {
          if (!src) return;
          const img = dataUrlToBytes(src);
          if (!img) return;
          imageCount++;
          const seq = String(idx + 1).padStart(3, '0');
          files.push({
            name: 'images/' + folder + '/' + seq + '_' + safeFilePart(e.date || 'no-date')
              + '_' + safeFilePart(e.pair || 'XAUUSD') + '_' + safeFilePart(e.dir || '')
              + '_' + safeFilePart(e.result || '') + '_' + slotNames[slot] + '.' + img.ext,
            bytes: img.bytes,
          });
        });
      });
    };
    data.forEach((s) => addImages(safeFilePart(s.short), s.arr));
    // Remove hui strategies ka purana data bhi backup me hai — un ki
    // images bhi ZIP me alag folder me aa jayen.
    [['midnight_journal_entries', 'Archived-Midnight-Range'],
      ['morning_journal_entries', 'Archived-Morning-Range'],
      ['asia_fvg_journal_entries', 'Archived-Asia-Session-FVG']].forEach(([key, folder]) => {
      try {
        const arr = JSON.parse(out[key] || '[]');
        if (Array.isArray(arr) && arr.length) addImages(folder, arr);
      } catch {}
    });
    files.push({
      name: 'README.txt',
      bytes: enc.encode([
        'HassanFX Journal — poora backup ' + pktToday(),
        '',
        'Is ZIP me sab kuch ek saath hai:',
        '1. HassanFX-Backup-' + pktToday() + '.json — asal restore file.',
        '   Trade history aur saari screenshots isi ke andar hain.',
        '   Browser change ho to journal ke Backup Import me yehi file dena.',
        '2. HassanFX-All-Strategies-' + pktToday() + '.xlsx — Excel trade history.',
        '   Excel me asal images nahi hotin, sirf screenshot Yes/No likha hota hai.',
        '3. images/ folder — saari screenshots alag files me, strategy ke',
        '   folder me date ki sequence me (001, 002, ...). Naam me date,',
        '   pair, direction, result aur setup/entry/result likha hai.',
        '',
        'Kul images: ' + imageCount,
      ].join('\n')),
    });
    downloadBlob(makeZip(files), 'HassanFX-Poora-Backup-' + pktToday() + '.zip', 'application/zip');
    showToast('ZIP backup download ho gaya — JSON, Excel aur ' + imageCount + ' images ek saath');
  };
  const importFile = (input) => {
    const f = input.files && input.files[0];
    if (!f) return;
    const rd = new FileReader();
    rd.onload = async () => {
      try {
        const obj = JSON.parse(rd.result);
        if (!obj || obj.app !== 'HassanFX Journal' || !obj.data) throw new Error('Ye HassanFX backup file nahi hai.');
        if (!confirm('Backup import karne se maujooda journal data is file wale data se badal jayega. Aage badhun?')) return;
        await importBackupData(obj.data);
        alert('Backup import ho gaya. Page refresh ho raha hai.');
        location.reload();
      } catch (e) { alert('Import nahi hua: ' + e.message); }
    };
    rd.readAsText(f);
    input.value = '';
  };
  return (
    <div className="bottom-grid cols-2">
      <div className="panel">
        <h3><Download size={16} /> Poora Backup — Sab Kuch Ek ZIP Me</h3>
        <p className="muted">Journal data sirf is browser me hai. Ek ZIP download karo, us ke andar
          restore wali JSON, Excel trade history aur saari screenshots alag images me
          date ki sequence me milengi.</p>
        <button className="btn btn-gold" onClick={downloadZip}>ZIP Backup Download Karo</button>
        <p className="muted" style={{ marginTop: 16 }}>Sirf JSON chahiye to ye bhi poora backup hai —
          trade history aur screenshots isi JSON ke andar hain, alag se images download nahi karni.</p>
        <button className="btn btn-ghost" onClick={download}>Sirf JSON Download Karo</button>
        <h3 style={{ marginTop: 24 }}><Upload size={16} /> Backup Import</h3>
        <p className="muted">Pehle download ki hui HassanFX backup JSON file chuno.
          ZIP download ki thi to pehle usay khol kar andar wali JSON dena.</p>
        <input type="file" accept=".json,application/json" className="file-input"
          onChange={(e) => importFile(e.target)} />
      </div>
      <div className="panel">
        <h3><FileSpreadsheet size={16} /> Excel Export — Sab Strategies</h3>
        <p className="muted">Har strategy ki alag sheet, ek Excel file me. Excel me asal images
          nahi hotin, sirf screenshot Yes/No likha hota hai — images ZIP ya JSON backup me aati hain.</p>
        <button className="btn btn-gold" onClick={excelAll}>Excel Download Karo</button>
        {data.map((s) => (
          <div key={s.id} className="backup-row">
            <span><StratIcon id={s.id} size={15} /> <b>{s.name}</b></span>
            <b>{s.arr.length} entries</b>
          </div>
        ))}
      </div>
    </div>
  );
}
