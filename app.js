// GATE IN ビューア：家のパソコンが Google ドライブ（GATEIN_data/view）に置いた写しを読むだけの画面
// 2026/10/11 作り直し：今日（実際に買う分の収支・複勝転がし・これから買う予定・買った馬券）／レース（1レースずつ：買う予定・予想・全部の買い目・結果）／収支／反省会／設定
'use strict';
const VIEWER_VER = 'v75';   // 画面の版（sw.js の CACHE と同じ番号。設定のタブに出す・2026/12/19）
const CFG = window.GATEIN_CONFIG || {};
const SCOPE = 'https://www.googleapis.com/auth/drive.readonly';
const $ = s => document.querySelector(s);
const yen = v => (v < 0 ? '−' : '') + Math.abs(Math.round(v || 0)).toLocaleString('ja-JP') + '円';
const sgn = v => (v > 0 ? '+' : v === 0 ? '±' : '') + yen(v);
const cls = v => v > 0 ? 'plus' : v < 0 ? 'minus' : '';
const P = v => v == null || !isFinite(v) ? '-' : Math.round(v * 100) + '%';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const WD = '日月火水木金土';
const dObj = d => new Date(+d.slice(0, 4), +d.slice(4, 6) - 1, +d.slice(6, 8));
const ymd = d => `${d.slice(0, 4)}/${d.slice(4, 6)}/${d.slice(6, 8)}`;
const mdw = d => `${+d.slice(4, 6)}/${+d.slice(6, 8)}（${WD[dObj(d).getDay()]}）`;
const todayStr = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Tokyo' }).replace(/-/g, '');
const tmin = t => { const m = String(t || '').match(/(\d{1,2}):(\d{2})/); return m ? +m[1] * 60 + +m[2] : null; };
const nowMin = () => tmin(new Date().toLocaleTimeString('ja-JP', { timeZone: 'Asia/Tokyo', hour12: false, hour: '2-digit', minute: '2-digit' }));
const hhmm = m => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
// 2026/11/23〜 アプリ×AIは午前（発走12時より前）2R＋午後（4−午前の基本）R。追加は時間帯ごと（家のPCの PY_SES・autobet.py の Y_SES_FROM と同じ。v53）
const Y_SES_FROM = '20261123', SES_J = { am: '午前', pm: '午後' };
const ySesOn = d => String(d || '') >= Y_SES_FROM;
const sesOfT = t => { const m = tmin(t); return m != null && m < 720 ? 'am' : 'pm'; };
const tstr = v => v && typeof v === 'object' ? String(v.to || v.from || '') : String(v || '');   // 発走時刻（変更があると {from, to}）
const atHM = v => String(v || '').replace(/^(\d{1,2}:\d{2}):\d{2}$/, '$1');
const fmtT = t => { const m = Math.floor(t / 60), s = (t - m * 60).toFixed(1); return m ? `${m}:${s.padStart(4, '0')}` : s; };
const CIRC = '①②③④⑤⑥⑦⑧⑨⑩';
const TJ = { tan: '単勝', fuku: '複勝', waku: '枠連', umaren: '馬連', wide: 'ワイド', umatan: '馬単', sanfuku: '3連複', santan: '3連単' };
const PAYJP = [['tan', '単勝'], ['fuku', '複勝'], ['waku', '枠連'], ['umaren', '馬連'], ['wide', 'ワイド'], ['umatan', '馬単'], ['sanfuku', '3連複'], ['santan', '3連単']];
// 買い方の名前（PCのアプリと同じ）。3連単は買わないので出さない（2026/10/11 ご指示）
const PK = { value: '狙い目 単勝', tan1: '◎の単勝', fuku1: '複勝◎', umaren: '馬連 流し', wide1: 'ワイド 1点', wideana: 'ワイド 穴流し', sanfuku: '3連複 軸1頭＋5頭', sanfuku6: '3連複 軸1頭＋6頭',
  box5: '3連複 5頭ボックス', box6: '3連複 6頭ボックス', jiku2: '3連複 2頭軸流し', jiku2s: '3連複 2頭軸 3点', box4: '3連複 4頭ボックス',
  _bought: '実際に買った馬券（自動投票）', _koro: '複勝転がし', _shobuW: '勝負レースW（記録）', _shobu: '勝負レース B（記録だけ）', _shobuC: '勝負レース C（記録だけ）',
  cbY: 'アプリ×AI', cbL: '低自信ワイド', cbT: '低自信3連複', cbA: '荒れ狙い', cbD3: '組D3', cbK: 'D3核', cbE: '期待ワイド', abD: 'AI×D', abX: 'AI×D3', ai: 'AIの買い目' };
// プラン（家のPCの autobet.PLANS と同じ。各レースの締切の約1分40秒前に、そのときのオッズで買うか決める。新馬戦は買わない）（2026/10/24 スマホ版を合わせた）
const PLANS = [{ set: 'planY', pk: 'cbY', title: 'アプリ×AI', rule: '◎の自信70%以上（未勝利は80%以上）かつ馬券の自信40%以上・午前2R＋午後2R＋利益の範囲で追加・AI の印から、アプリがオッズを見て組と金額を決める（2027/1/4〜。どの組も当たれば1R の金額の1.2倍以上）' },   // 2026/10/31 夜・11/23 v53
  { set: 'planL', pk: 'cbL', title: '低自信ワイド', rule: '◎の自信60%未満のレース・◎から5倍以上のワイド＋来そうな相手の保険（合わせて1,000円）・1日3Rまで（2027/1/4〜）' },   // 資料155・v71
  { set: 'planT', pk: 'cbT', title: '低自信3連複', rule: '◎の自信60%未満のレース・印の5頭の3連複BOX 10点×100円・1日1Rまで（2027/1/4〜）' },
  { set: 'planA', pk: 'cbA', title: '荒れ狙い', rule: '自信50〜70%・印の上5頭の3連複BOX 10点（オッズの真ん中60倍以上）・1R 1,000円・1日3Rまで（発走の早い順）・アプリ×AIで買うレースは外す' },   // 2026/11/28（資料77・v55）
  { set: 'planD3', pk: 'cbD3', title: '組D3', rule: '自信80%以上・1日3Rまで' },
  { set: 'planK', pk: 'cbK', title: 'D3核', rule: '自信70%以上・数の上限なし' },
  { set: 'planAiD', pk: 'abD', title: 'AI×D', rule: 'AIの読み・自信80%以上・1日3Rまで' },
  { set: 'planAiD3', pk: 'abX', title: 'AI×D3', rule: 'AIの読み・自信80%以上・1日3Rまで' },
  { set: 'planE', pk: 'cbE', title: '期待ワイド', rule: '全部のレース・見込み×倍率' }];
const planOf = b => PLANS.find(p => b && (b.pk === p.pk || b.title === p.title)) || null;
// 買い方で区別する（2026/11/28 14:04 ユーザー「あれ狙いなのか、アプリ×AIなのか　どれで買おうとしてるのかわからない、買い方で区別して」・v56）：アプリ×AIは青・荒れ狙いは紫
const PL_COL = { '荒れ狙い': '#8e44ad', '低自信ワイド': '#c2410c', '低自信3連複': '#0f766e' };
const plSty = name => PL_COL[name] ? ` style="background:${PL_COL[name]};color:#fff"` : '';
const pjLabP = x => { const on = ((x && x.plans) || []).filter(q => q.st !== 'skip'); return on.length ? on.map(q => `${q.name}：${q.st === 'buy' ? '買う見込み' : q.ow ? '判断のときのオッズしだい' : 'AI の読みしだい'}`).join('／') : '見送り見込み'; };
const plansOn = se => PLANS.filter(p => se && se[p.set]);
const DEC_DONE = ['購入済み', '記録のみ', '見送り', '要確認', '時間切れ', '資金不足', 'エラー', '送信中'];
const PK_IDS = ['value', 'tan1', 'fuku1', 'umaren', 'wide1', 'wideana', 'sanfuku', 'sanfuku6', 'box5', 'box6', 'jiku2', 'jiku2s', 'box4'];
const MARKS = ['◎', '○', '▲', '△', '△'];
const JYO = { '01': '札幌', '02': '函館', '03': '福島', '04': '新潟', '05': '東京', '06': '中山', '07': '中京', '08': '京都', '09': '阪神', '10': '小倉' };
const jyoOf = k => String(k).split('-')[2] || '';
const rnOf = k => +String(k).split('-')[5] || 0;

// ---------- 端末に覚えること（見る場所・開いた欄など。読めなくても動く） ----------
function storeGet(k) { try { return localStorage.getItem(k); } catch { return null; } }
function storeSet(k, v) { try { localStorage.setItem(k, v); } catch { } }
const jsonGet = (k, d) => { try { const v = JSON.parse(storeGet(k) || 'null'); return v == null ? d : v; } catch { return d; } };

// ---------- ログイン（リダイレクト方式：ホーム画面に追加したアプリでも動く。トークンは1時間で切れ、切れたら自動で取り直す） ----------
let token = null, tokenExp = 0, started = false;
const REDIRECT = location.origin + location.pathname.replace(/index\.html$/, '');
function authRedirect(prompt) {
  if (prompt === 'none') {   // 行ったり来たりが続かないように：自動の取り直しは1分に1回まで
    const last = +storeGet('gatein_auto') || 0;
    if (Date.now() - last < 60000) { storeSet('gatein_signed', ''); showLogin(); $('#loginMsg').textContent = 'もう一度ログインしてください'; return; }
    storeSet('gatein_auto', String(Date.now()));
  }
  $('#login').hidden = false; $('#loginMsg').textContent = 'Google に確認しています…';
  const st = Math.random().toString(36).slice(2); storeSet('gatein_state', st);
  const u = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  Object.entries({ client_id: CFG.clientId, redirect_uri: REDIRECT, response_type: 'token', scope: SCOPE, include_granted_scopes: 'true', state: st, prompt })
    .forEach(([k, v]) => v && u.searchParams.set(k, v));
  location.replace(u.toString());
}
function readHash() {   // Google から戻ってきたとき：#access_token=… を受け取る
  if (!location.hash.includes('access_token') && !location.hash.includes('error')) return;
  const h = new URLSearchParams(location.hash.slice(1)); history.replaceState(null, '', REDIRECT);
  if (h.get('state') !== storeGet('gatein_state')) return;
  if (h.get('error')) { storeSet('gatein_signed', ''); $('#loginMsg').textContent = h.get('error') === 'interaction_required' || h.get('error') === 'login_required' ? 'もう一度ログインしてください' : 'ログインできませんでした：' + h.get('error'); return; }
  token = h.get('access_token'); tokenExp = Date.now() + ((+h.get('expires_in') || 3600) - 60) * 1000;
  storeSet('gatein_tok', JSON.stringify({ token, tokenExp })); storeSet('gatein_signed', '1');
}
function initAuth() {
  readHash();
  if (!token) { const t = jsonGet('gatein_tok', null); if (t && Date.now() < t.tokenExp) { token = t.token; tokenExp = t.tokenExp; } }
  if (token) { started = true; start(); return; }
  if (storeGet('gatein_signed') === '1' && !$('#loginMsg').textContent) { authRedirect('none'); return; }   // 前にログインした：画面を出さずに取り直す
  showLogin();
}
function showLogin() { $('#login').hidden = false; $('#tabs').hidden = true; $('#main').hidden = true; }
$('#signin').addEventListener('click', () => authRedirect('select_account'));
function ensureToken() {
  if (token && Date.now() < tokenExp) return Promise.resolve();
  token = null; authRedirect(storeGet('gatein_signed') === '1' ? 'none' : 'select_account');
  return new Promise(() => { });   // ページが切り替わるので待つだけ
}

// ---------- Google ドライブ ----------
async function drive(path, params = {}, raw = false) {
  await ensureToken();
  const u = new URL('https://www.googleapis.com/drive/v3/' + path);
  Object.entries(params).forEach(([k, v]) => u.searchParams.set(k, v));
  const r = await fetch(u, { headers: { Authorization: 'Bearer ' + token } });
  if (r.status === 401) { token = null; tokenExp = 0; storeSet('gatein_tok', ''); return drive(path, params, raw); }
  if (!r.ok) throw new Error('ドライブ ' + r.status);
  return raw ? r.text() : r.json();
}
const folderCache = jsonGet('gatein_folders', {});
async function folder(name, parent) {
  const ck = (parent || 'root') + '/' + name;
  if (folderCache[ck]) return folderCache[ck];
  const q = `name='${name}' and mimeType='application/vnd.google-apps.folder' and trashed=false` + (parent ? ` and '${parent}' in parents` : '');
  const r = await drive('files', { q, fields: 'files(id,name)', pageSize: 10 });
  const id = r.files && r.files[0] && r.files[0].id;
  if (id) { folderCache[ck] = id; storeSet('gatein_folders', JSON.stringify(folderCache)); }
  return id || null;
}
async function list(parent) {
  if (!parent) return [];
  const r = await drive('files', { q: `'${parent}' in parents and trashed=false`, fields: 'files(id,name,modifiedTime,size)', pageSize: 1000 });
  return r.files || [];
}
async function readJson(id) { if (!id) return null; try { return JSON.parse(await drive('files/' + id, { alt: 'media' }, true)); } catch { return null; } }
async function viewPath(...names) {   // GATEIN_data/view/… のフォルダ ID
  let id = await folder(CFG.rootFolder || 'GATEIN_data');
  for (const n of ['view', ...names]) { if (!id) return null; id = await folder(n, id); }
  return id;
}

// ---------- 表示の色（自動＝スマホの設定に合わせる／ライト／ダーク） ----------
const THEMES = [['auto', '自動'], ['light', 'ライト'], ['dark', 'ダーク']];
function applyTheme(t) {
  if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t); else document.documentElement.removeAttribute('data-theme');
}
applyTheme(storeGet('gatein_theme') || 'auto');

// ---------- 画面の状態 ----------
const S = {
  idx: null, days: [], day: null, D: {}, status: null, hb: null, loadedAt: 0,
  tab: storeGet('gatein_tab2') || 'today', venue: storeGet('gatein_venue') || '', race: {},
  fold: jsonGet('gatein_vfold', {}), pdAll: storeGet('gatein_pdall2') === 'all', tcOn: storeGet('gatein_tc') !== '0', pl: null, rv: {},
  rsub: storeGet('gatein_rsub') === 'pdk' ? 'pdk' : 'pred', rvSub: ['study', 'study2', 'ychk'].includes(storeGet('gatein_rvsub')) ? storeGet('gatein_rvsub') : 'day', s2Pop: storeGet('gatein_s2pop') || 'all', s2F: storeGet('gatein_s2f') || 'cd',
  stMode: storeGet('gatein_stmode') === 'sign' ? 'sign' : 'ctx', stCtx: storeGet('gatein_stctx') || 'all:全部', stSign: storeGet('gatein_stsign') || 'top', stPop: storeGet('gatein_stpop') || 'all', stLow: storeGet('gatein_stlow') === '1-5' ? '1-5' : '1-3', stTp: storeGet('gatein_sttp') || 'all', pkSort: ['no', 'gap', 'fin'].includes(storeGet('gatein_pksort')) ? storeGet('gatein_pksort') : 'rank'
};
const foldOpen = (id, def) => S.fold[id] == null ? !!def : !!S.fold[id];
function fold(id, title, right, body, def, sub) {   // 折りたためる欄（開け閉めは覚える）
  return `<details class="fold" data-f="${esc(id)}"${foldOpen(id, def) ? ' open' : ''}><summary><span class="t">${title}${sub ? `<small>${sub}</small>` : ''}</span>${right ? `<span class="r">${right}</span>` : ''}</summary><div class="fb">${body}</div></details>`;
}
document.addEventListener('toggle', e => {
  const el = e.target; if (!el || el.tagName !== 'DETAILS' || !el.dataset.f) return;
  S.fold[el.dataset.f] = el.open ? 1 : 0; storeSet('gatein_vfold', JSON.stringify(S.fold));
}, true);

// ---------- タブ ----------
function setTab(t) {
  if (!document.querySelector(`#tabs button[data-tab="${t}"]`)) t = 'today';
  S.tab = t; storeSet('gatein_tab2', t);
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === t));
  document.querySelectorAll('main section').forEach(s => s.hidden = s.dataset.view !== t);
}
$('#tabs').addEventListener('click', e => {
  const b = e.target.closest('button[data-tab]'); if (!b) return;
  setTab(b.dataset.tab); window.scrollTo(0, 0); renderTab();
});
async function renderTab() {
  try {
    if (S.tab === 'today') { await ensureDay(S.day); renderToday(); }
    else if (S.tab === 'race') { await ensureDay(S.day); renderRace(); }
    else if (S.tab === 'pl') await renderPL();
    else if (S.tab === 'review') await renderReview();
    else renderSetting();
  } catch (e) { console.error(e); $('#foot').textContent = '表示に失敗しました：' + e.message; }
}

// ---------- 読み込み ----------
async function start() {
  $('#login').hidden = true; $('#tabs').hidden = false; $('#main').hidden = false;
  setTab(S.tab);
  try { await loadIndex(); await renderTab(); stamp(); }
  catch (e) { console.error(e); $('#foot').textContent = '読み込みに失敗しました：' + e.message; }
}
function stamp() { $('#foot').textContent = '読み込み：' + new Date().toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' }) + '（家のパソコンの写し。数十秒〜数分遅れることがあります）'; }
async function loadIndex() {
  $('#foot').textContent = '読み込み中…';
  const viewId = await viewPath();
  if (!viewId) { $('#foot').textContent = 'ドライブに GATEIN_data/view が見つかりません（家のパソコンで GATE IN を起動すると作られます）'; return; }
  const top = await list(viewId);
  const names = ['autobet', 'results', 'shobu', 'win5', 'cards', 'predict', 'paddock', 'improve'];
  const ids = await Promise.all(names.map(n => folder(n, viewId)));
  const F = Object.fromEntries(names.map((n, i) => [n, ids[i]]));
  const [logId, aiId, rvId] = await Promise.all([F.autobet ? folder('log', F.autobet) : null, F.autobet ? folder('log_ai', F.autobet) : null, F.improve ? folder('review', F.improve) : null]);
  const [lg, rs, sb, w5, cd, pd, pdk, ab, rv, imp, la] = await Promise.all([logId, F.results, F.shobu, F.win5, F.cards, F.predict, F.paddock, F.autobet, rvId, F.improve, aiId].map(list));
  // 小さすぎるファイル（開催のない日の空の写し）は日付の一覧に入れない
  const byDay = (fs, min) => Object.fromEntries((fs || []).filter(f => /^\d{8}\.json$/.test(f.name) && !(min && f.size != null && +f.size < min)).map(f => [f.name.slice(0, 8), f.id]));
  S.idx = { log: byDay(lg), logAi: byDay(la), res: byDay(rs), sb: byDay(sb), w5: byDay(w5), cd: byDay(cd), pd: byDay(pd), pdk: byDay(pdk), rv: byDay(rv),
    cdBig: byDay(cd, 6000), resBig: byDay(rs, 2000), pdBig: byDay(pd, 6000), rvTotal: ((rv || []).find(f => f.name === 'total.json') || {}).id,
    study: ((imp || []).find(f => f.name === 'pdkstudy.json') || {}).id, studyAt: ((imp || []).find(f => f.name === 'pdkstudy.json') || {}).modifiedTime || '',
    study2: ((imp || []).find(f => f.name === 'study2.json') || {}).id, study2At: ((imp || []).find(f => f.name === 'study2.json') || {}).modifiedTime || '',
    ychk: ((imp || []).find(f => f.name === 'yomichk.json') || {}).id, ychkAt: ((imp || []).find(f => f.name === 'yomichk.json') || {}).modifiedTime || '',   // 読みの点検（v65・2026/12/19）
    w5hist: ((ab || []).find(f => f.name === 'w5hist.json') || {}).id, w5histAt: ((ab || []).find(f => f.name === 'w5hist.json') || {}).modifiedTime || '' };   // WIN5 の購入実績（v66・2026/12/19）
  const [hb, st, w5h] = await Promise.all([readJson((top.find(f => f.name === 'heartbeat.json') || {}).id), readJson(((ab || []).find(f => f.name === 'status.json') || {}).id),
    S.idx.w5hist && (S.w5h === undefined || S.w5hAt !== S.idx.w5histAt) ? readJson(S.idx.w5hist).catch(() => null) : Promise.resolve(S.w5h)]);   // WIN5 の購入実績（今日の収支にも足す。v67）
  S.hb = hb; S.status = st; S.loadedAt = Date.now(); S.w5h = S.idx.w5hist ? w5h || null : null; S.w5hAt = S.idx.w5histAt;
  renderHome();
  const I = S.idx, today = todayStr();
  const days = new Set([...Object.keys(I.cdBig), ...Object.keys(I.pdBig), ...Object.keys(I.sb), ...Object.keys(I.log), ...Object.keys(I.logAi || {}), ...Object.keys(I.resBig)]);
  S.days = [...days].sort().reverse();
  if (!S.day || !S.days.includes(S.day)) S.day = S.days.includes(today) ? today : (S.days.find(d => d < today) || S.days[S.days.length - 1] || null);
  fillDays();
}
function fillDays() {
  const today = todayStr();
  const html = S.days.map(d => `<option value="${d}"${d === S.day ? ' selected' : ''}>${mdw(d)}${d === today ? '・今日' : d > today ? '・これから' : ''}</option>`).join('') || '<option>記録なし</option>';
  $('#day').innerHTML = html; $('#rday').innerHTML = html;
}
for (const sel of ['#day', '#rday']) $(sel).addEventListener('change', e => { S.day = e.target.value; fillDays(); renderTab(); });
function renderHome() {
  const hb = S.hb;
  if (!hb) { $('#home').textContent = '家のPC：記録なし'; return; }
  const min = Math.round((Date.now() / 1000 - hb.t) / 60);
  const W = min <= 10 ? (((S.status || {}).warn) || []).filter(Boolean) : [];   // 家のPCで気をつけること（パドックのログイン切れなど。2026/10/24）
  $('#home').innerHTML = (min <= 10 ? '<span class="ok">家のPC 動作中</span>' : '<span class="ng">家のPC 止まっている？</span>') + `<br>${esc(hb.at)} の写し${min > 1 ? `（${min}分前）` : ''}` +
    W.map(w => `<br><span class="ng">${esc(w)}</span>`).join('');
}
async function reload() {
  const b = $('#reload'); b.disabled = true; b.textContent = '読込中';
  try { S.D = {}; S.pl = null; S.plAll = null; S.rv = {}; await loadIndex(); await renderTab(); stamp(); }
  catch (e) { $('#foot').textContent = '読み込みに失敗しました：' + e.message; }
  finally { b.disabled = false; b.textContent = '更新'; }
}
$('#reload').addEventListener('click', reload);
// 今日を見ているときは、画面に戻ったときと2分ごとに読み直す（ログインが切れているときは読み直さない）
async function autoRefresh() {
  if (!started || document.visibilityState !== 'visible' || !token || Date.now() > tokenExp - 60000) return;
  if (S.day !== todayStr() || Date.now() - S.loadedAt < 100000) return;
  if (S.tab !== 'today' && S.tab !== 'race') return;
  try {
    const keep = window.scrollY; delete S.D[S.day]; await loadIndex(); await renderTab(); stamp(); window.scrollTo(0, keep);
  } catch { }
}
setInterval(autoRefresh, 30000);
document.addEventListener('visibilitychange', autoRefresh);

// ---------- 1日分の写し ----------
async function ensureDay(d) {
  if (!d || !S.idx) return null;
  if (S.D[d]) return S.D[d];
  const I = S.idx;
  const [log, res0, sb, w5, cd, pd, ai] = await Promise.all([readJson(I.log[d]), readJson(I.res[d]), readJson(I.sb[d]), readJson(I.w5[d]), readJson(I.cd[d]), readJson(I.pd[d]), readJson((I.logAi || {})[d])]);
  let L = log || {};
  const st = S.status;
  if (d === todayStr() && st && st.date === d && st.log && Object.keys(st.log).length) L = { ...L, ...st.log };   // 今日の分は自動投票の状態の写しも見る
  let res = res0 || {};
  if (!Object.keys(res).length && I.rv[d]) {   // 結果の写しがまだ無い日は、反省会の記録（実際に買った分の払戻）を使う
    const rv = await readJson(I.rv[d]);
    for (const r of (rv && rv.races) || []) res[r.key] = { result: (r.top3 || []).join('-'), order: r.top3 || [], _ret: r.bought ? +r.bought.ret || 0 : null, payout: {} };
  }
  const pre = `${d.slice(0, 4)}-${d.slice(4)}-`;
  const X = { d, log: L, ai: Object.fromEntries(Object.entries(ai || {}).filter(([, e]) => e && typeof e === 'object')), res, sb: sb || null, w5: w5 || null, cd: (cd && cd.races) || {}, cdMade: cd && cd.made,
    pd: Object.fromEntries(Object.entries(pd || {}).filter(([k]) => k.startsWith(pre))), pdk: undefined };
  S.D[d] = X;
  return X;
}
async function ensurePaddock(X) {
  if (X.pdk !== undefined) return X.pdk;
  X.pdk = null;
  try {
    let fid = S.idx.pdk[X.d];
    if (!fid) {   // 写しが無ければ元のファイル（GATEIN_data/paddock）
      const gid = await folder(CFG.rootFolder || 'GATEIN_data'), pid = gid ? await folder('paddock', gid) : null;
      if (pid) fid = ((await list(pid)).find(f => f.name === X.d + '.json') || {}).id;
    }
    const v = fid ? await readJson(fid) : null;
    X.pdk = (v && v.races) || null;
  } catch { X.pdk = null; }
  return X.pdk;
}

// ---------- レースの情報 ----------
function raceKeys(X) {
  const pre = `${X.d.slice(0, 4)}-${X.d.slice(4)}-`, ks = new Set();
  for (const o of [X.cd, X.pd, X.res, X.log, X.ai]) for (const k of Object.keys(o || {})) if (k.startsWith(pre)) ks.add(k);
  const sb = X.sb || {};
  for (const c of ((sb.W || {}).cands || [])) ks.add(c.key);
  for (const k of Object.keys((sb.W || {}).races || {})) ks.add(k);
  for (const q of ((sb.K || {}).plan || [])) ks.add(q.key);
  return [...ks].filter(k => k.startsWith(pre));
}
function sbName(X, k) {   // 勝負レースの記録にある名前と時刻（「東京9R 鷹巣山特別」）
  const sb = X.sb || {}, W = sb.W || {}, K = sb.K || {};
  return (W.races || {})[k] || (W.cands || []).find(c => c.key === k) || (K.plan || []).find(q => q.key === k) || (K.legs || []).find(l => l.key === k) || null;
}
function meta(X, k) {
  const c = X.cd[k] || {}, p = X.pd[k] || {}, r = X.res[k] || {}, l = (X.log[k] || {}).plan || {}, s = sbName(X, k) || {};
  const sn = String(s.name || '').replace(/^\S+?\d+R\s*/, '');
  return { track: c.track || p.track || r.track || l.track || JYO[jyoOf(k)] || '', no: c.raceNo || p.raceNo || r.raceNo || l.raceNo || rnOf(k),
    name: c.name || p.name || r.name || l.name || sn || '', time: tstr(c.time) || tstr(p.time) || tstr(r.time) || tstr(l.time) || tstr(s.time) || '', tchg: c.time && typeof c.time === 'object' && c.time.from ? c.time.from : '',
    surface: c.surface || p.surface || r.surface || '', dist: c.dist || p.dist || r.dist || '', n: c.n || p.n || ((c.horses || []).filter(h => !h.scr).length) || '', going: c.going || '' };
}
const rTitle = m => `${esc(m.track)}${m.no}R ${esc(m.name)}`;
function horseName(X, k, no) {
  const c = ((X.cd[k] || {}).horses || []).find(h => +h.no === +no); if (c && c.name) return c.name;
  const p = ((X.pd[k] || {}).horses || []).find(h => +h.no === +no); if (p && p.name) return p.name;
  return ((X.res[k] || {}).names || {})[no] || '';
}
const wakuOf = (X, k, no) => { const c = ((X.cd[k] || {}).horses || []).find(h => +h.no === +no); return c && !(X.cd[k] || {}).gateUnknown ? c.w : 0; };
const uChip = (no, w) => `<span class="u w${w || 0}">${esc(no)}</span>`;
const isDone = r => !!(r && ((r.order || []).length || r.result));
function payOf(X, k, type, key) { return +((((X.res[k] || {}).payout || {})[type] || {})[key] || 0); }
const isK = b => b.pk === 'korogashi' || b.title === '複勝転がし';
const isW = b => b.title === '勝負レースW';
function settle(X, k, e) {   // 1レースの購入額・払戻
  const p = e.plan || {}, bought = e.status === '購入済み', r = X.res[k];
  let ret = 0; const hit = new Set();
  for (const b of p.bets || []) { const y = payOf(X, k, b.type, b.key) * Math.floor((+b.yen || 0) / 100); if (y > 0) { ret += y; hit.add(b); } }
  if (r && r._ret != null) ret = r._ret;
  return { cost: bought ? +(p.total || 0) : 0, ret: bought ? ret : 0, hit, done: isDone(r), bought };
}
// 勝負レースW：今のオッズのままなら、どの候補を買うかの見込み（家のPCのアプリと同じ考え方。表示だけ）
function wProj(sb) {
  const W = sb && sb.W; if (!W) return null;
  const cap = sb.wCap === undefined ? 5 : sb.wCap;   // null は上限なし
  const picked = Object.values(W.races || {}).filter(x => x && x.pick).length;
  const wsc = c => c ? (c.wsc != null ? +c.wsc : (+c.estRoi || 0) * Math.sqrt(Math.max(0, +c.hit || 0))) : 0;
  const cs = (W.cands || []).map((c, i) => ({ c, rank: i + 1, sc: wsc(c), t: tmin(c.time) ?? 9999 })).sort((x, y) => x.t - y.t);
  let slots = cap == null ? Infinity : cap - picked; const map = {};
  cs.forEach((x, j) => {
    const better = cs.slice(j + 1).filter(y => y.sc > x.sc).length;
    let st = 'buy', why = '';
    if (slots <= 0) { st = 'skip'; why = `今日はもう${cap}R選ぶ見込み`; }
    else if (cap != null && better >= slots) { st = 'skip'; why = `このあとにもっと良いレースが${better}つ`; }
    else slots -= 1;
    map[x.c.key] = { st, why, rank: x.rank };
  });
  return { cap, picked, left: cap == null ? null : Math.max(0, cap - picked), map };
}
// その日に勝負レースW・複勝転がしを「買う」設定か（2026/10/24）。オフの日は、買う予定・印・計画を出さない
//  今日：家のPCの設定（W＝types に shobuW・転がし＝korogashi）。設定が読めないときは前と同じく出す
//  前の日の W：判断の記録に「記録だけ」（W がオフの日に家のPCが残すもの）でないものがあれば、買う設定だった
//  前の日の転がし：前と同じに出す（「記録だけ」の印は kBuyMode）
function wActive(X) {
  if (!X) return false;
  const se = (S.status || {}).settings;
  if (X.d === todayStr()) return se && Array.isArray(se.types) ? se.types.includes('shobuW') : true;
  const W = X.sb && X.sb.W; return !!(W && Object.values(W.races || {}).some(r => r && r.by !== '記録だけ'));
}
function kActive(X) {   // 複勝転がしを出すか：実際に買った回がある日・今日は「実際に買う」設定のとき（2026/11/3 ユーザー「複勝転がしも買ってなければスマホに表示不要だよ」）
  const K = X && X.sb && X.sb.K;
  if (K && (K.legs || []).some(l => l && l.buy && !l.cancel)) return true;
  if (!X || X.d !== todayStr()) return false;
  const se = (S.status || {}).settings; return se ? !!(se.korogashi && !se.paper) : false;
}
const offTxt = (wOn, kOn) => '';   // 買わない作り方（勝負レースWなど）は書かない（2026/12/5 ユーザー「まだ勝負レースWに言及してるのと！」）
// 家のPCが作ったプラン（組D3・D3核・AI×D3 など）の買う予定（status.json の proj。2026/10/24 ご要望：実際に買う予定をスマホにも）。
//  家のPCの画面と同じ決め方（保存した最新の予想を自動投票の決め方に当てはめた見込み）。今日だけ。判断が済んだレース・判断の時刻を過ぎたレースは除く
function projOf(X) {
  const pj = (S.status || {}).proj;
  return X && pj && X.d === todayStr() && pj.date === X.d ? pj : null;
}
function projRows(X) {
  const pj = projOf(X); if (!pj) return [];
  const now = nowMin();
  return (pj.rows || []).filter(x => { const e = X.log[x.k]; if (e && DEC_DONE.includes(e.status)) return false; const t = tmin(x.at); return t == null || t >= now - 1; });
}
const projRow = (X, k) => projRows(X).find(x => x.k === k) || null;
const pjLine = (q, sx) => q.st === 'buy' ? `<div class="l"><span><span class="lab"${PL_COL[q.name] ? ` style="color:${PL_COL[q.name]}"` : ''}>${esc(q.name)}</span>：買う見込み（${q.add ? `${sx && q.name === 'アプリ×AI' ? SES_J[sx] + 'の' : ''}追加${q.add}R目` : `${q.nth}R目${sx && q.name === 'アプリ×AI' ? '・' + SES_J[sx] : ''}`}）</span><span>${yen(q.cost)}</span></div>${(q.add || q.name === '荒れ狙い' || /^低自信/.test(q.name)) && q.why ? `<div class="x">${esc(q.why)}</div>` : ''}${(q.lines || []).length ? q.lines.map(l => `<div class="who">${esc(l)}</div>`).join('') : q.tk ? `<div class="who">${esc(q.tk)}</div>` : ''}`   // 買う組（券種ごと・金額つき。家のPCが lines を写すようになってから・2026/12/5）
  : q.st === 'ai' ? `<div class="l"><span><span class="lab"${PL_COL[q.name] ? ` style="color:${PL_COL[q.name]}"` : ''}>${esc(q.name)}</span>：${q.ow ? '判断のときのオッズしだい' : 'AI の読みしだい'}${q.name === '荒れ狙い' && q.nth ? `（${q.nth}R目）` : ''}</span><span>${q.name === '荒れ狙い' && q.cost ? yen(q.cost) : ''}</span></div>${q.name === '荒れ狙い' && q.why ? `<div class="x">${esc(q.why)}</div>` : ''}${q.alt && (q.alt.lines || []).length ? `<div class="x">今の AI の読み（${esc(q.alt.at)}）なら ${yen(q.alt.cost)}</div>${q.alt.lines.map(l => `<div class="who">${esc(l)}</div>`).join('')}` : ''}`
  : `<div class="x">${esc(q.name)}：${esc(q.why)}</div>`;
// 見送り見込みでも買うなら（2026/10/24 夜 ご要望「見送り予定でも買う場合には、を折りたたみでよいから出せる？」）：自信の線・1日の数・新馬戦の決まりを外して、
//   同じ予想・同じ作り方（ワイドの倍率の線＝組D3・AI×D3 は3倍、D3核は3.5倍と位置の近さ はそのまま）で作った買い目。参考（自動投票は買わない）。手で買うときの目安
const ALT_NOTE = '自信の線・1日の数・新馬戦の決まりを外して、同じ予想・同じ作り方（ワイドの倍率の線はそのまま）で作った買い目です。自動投票は買いません。手で買うときの目安に。';
function altRow(name, a, pay) {   // a：{why, cost, lines, out, at}。pay：(券種, 組) → 100円あたりの払戻（確定のあと）
  if (!a) return '';
  if (a.why) return `<div class="x" style="margin:2px 0 8px">${esc(name)}：${esc(a.why)}</div>`;
  if (!(a.lines || []).length) return `<div style="margin:0 0 8px"><div class="l"><span><span class="lab">${esc(name)}</span>：この形の買い目はなし</span><span></span></div>${a.out ? `<div class="x">外す組：${esc(a.out)}</div>` : ''}</div>`;
  let res = '';
  if (pay && a.tk2) { const hit = a.tk2.filter(t => pay(t.type, t.key) > 0), ret = hit.reduce((x, t) => x + pay(t.type, t.key) * t.yen / 100, 0);
    res = ret > 0 ? `<div class="who"><b class="plus">→ 的中 ${esc(hit.map(t => `${TJ[t.type] || t.type} ${t.key}`).join('・'))}・払戻 ${yen(ret)}（${sgn(ret - a.cost)}）</b></div>` : `<div class="who"><b class="minus">→ はずれ（−${yen(a.cost)}）</b></div>`; }
  return `<div style="margin:0 0 8px"><div class="l"><span><span class="lab">${esc(name)}</span>${a.at ? `<small>（AI の読み ${esc(a.at)}）</small>` : ''}</span><span>${yen(a.cost)}</span></div>${a.lines.map(l => `<div class="who">${esc(l)}</div>`).join('')}${a.out ? `<div class="x">外す組：${esc(a.out)}</div>` : ''}${res}</div>`;
}
const altShort = (name, a) => !a ? '' : a.why ? `${name} ${String(a.why).replace(/（[^（）]*）$/, '')}` : !(a.lines || []).length ? `${name} 買い目なし` : `${name} ${yen(a.cost)}（${a.tk}）`;
// 自動投票が見送ったレース：判断のときの控え（plan.cb）で、それでも買っていたら（家のPCの pjAltOf と同じ作り方）
const altFmt = v => (+v).toFixed(1);
function altTkLines(tk) {
  const w = tk.filter(t => t.type === 'wide'), s3 = tk.filter(t => t.type === 'sanfuku'), out = [];
  if (w.length) { const ys = [...new Set(w.map(t => t.yen))]; out.push(`ワイド ${w.map(t => `${t.key}${t.odds ? `（${altFmt(t.odds)}倍）` : ''}${ys.length > 1 ? ` ${yen(t.yen)}` : ''}`).join('・')}${ys.length === 1 ? ` 各${yen(ys[0])}` : ''}`); }
  for (const ty of ['umaren', 'umatan']) { const L = tk.filter(t => t.type === ty); if (!L.length) continue; const ys = [...new Set(L.map(t => t.yen))];   // アプリ×AIの馬連・馬単
    out.push(`${TJ[ty] || ty} ${L.map(t => `${t.key}${t.odds ? `（${altFmt(t.odds)}倍）` : ''}${ys.length > 1 ? ` ${yen(t.yen)}` : ''}`).join('・')}${ys.length === 1 ? ` 各${yen(ys[0])}` : ''}`); }
  if (s3.length) {
    const ys = [...new Set(s3.map(t => t.yen))], T = s3.map(t => t.key.split('-').map(Number)), ax = T[0].filter(h => T.every(t => t.includes(h))), each = ys.length === 1 ? ` 各${yen(ys[0])}` : '';
    if (s3.length > 1 && ax.length === 2) out.push(`3連複 ${ax.join('・')} − ${[...new Set(T.flat().filter(h => !ax.includes(h)))].sort((a, b) => a - b).join('・')}（2頭軸ながし ${s3.length}点）${each}`);
    else out.push(`3連複 ${s3.map(t => t.key + (ys.length > 1 ? ` ${yen(t.yen)}` : '')).join('・')}${each}`);
  }
  { const L = tk.filter(t => t.type === 'santan'); if (L.length) { const ys = [...new Set(L.map(t => t.yen))]; out.push(`3連単 ${L.map(t => t.key + (ys.length > 1 ? ` ${yen(t.yen)}` : '')).join('・')}${ys.length === 1 ? ` 各${yen(ys[0])}` : ''}`); } }
  return out;
}
const ALT_CK = { '読みの買い目': 'Y', 'アプリ×AI': 'Y', 組D3: 'D3', D3核: 'K', 'AI×D3': 'aiD3', 'AI×D': 'aiD' };
function altFromCb(ck, c) {
  if (!c) return { why: '組み合わせを作れない', cost: 0, lines: [], out: '', at: '' };
  if (ck === 'Y') {   // アプリ×AI（2026/10/31 夜）：買い目＝Y（線の下で見送ったときは同じ作り方の yInfo.alt）。外した組＝安すぎる・トータル100%を超えない
    const yi = c.yInfo; if (!yi || yi.conf == null) return { why: c.yWhy || 'AI の読みがまだ', cost: 0, lines: [], out: '', at: '' };
    const od = t => +(((yi.cand || []).find(z => z && z.type === t.type && String(z.key) === String(t.key)) || {}).odds) || 0;
    const tk = ((c.Y && c.Y.length ? c.Y : ((yi.alt || []).length ? yi.alt : yi.altM)) || []).filter(t => t && t.key && +t.yen >= 100).map(t => ({ type: t.type, key: String(t.key), yen: Math.floor(+t.yen / 100) * 100, odds: od(t) }));
    const out = (yi.cand || []).filter(z => z && z.why).map(z => `${TJ[z.type] || z.type} ${z.key}${+z.odds ? ` ${altFmt(z.odds)}倍` : ''}（${z.why}）`);
    return { why: '', cost: tk.reduce((a, t) => a + t.yen, 0), lines: altTkLines(tk), out: out.join('・'), at: String(yi.at || ''), tk2: tk };
  }
  const ai = /^ai/.test(ck);
  if (ai && !c.ai) return { why: c.aiWhy || 'AI の読みがまだ', cost: 0, lines: [], out: '', at: '' };
  const W = (ai ? c.ai.wide : c.wide) || [], od = new Map(W.filter(w => w && w.key).map(w => [String(w.key), +w.odds || 0]));
  const tk = (c[ck] || []).filter(t => t && ['wide', 'sanfuku'].includes(t.type) && +t.yen >= 100 && t.key)
    .map(t => ({ type: t.type, key: String(t.key), yen: Math.floor(+t.yen / 100) * 100, odds: t.type === 'wide' ? od.get(String(t.key)) || 0 : 0 }));
  const have = new Set(tk.filter(t => t.type === 'wide').map(t => t.key)), line = ck === 'K' ? 3.5 : ck === 'aiD' ? 0 : 3;
  const lab = ['◎-○', '◎-▲', ai && c.ai.star && c.ai.star === c.ai.mid ? '◎-☆' : '◎-中位'];
  const out = (ck === 'K' ? W.slice(0, 2) : W).map((w, i) => ({ w, i })).filter(({ w }) => w && w.key && !have.has(String(w.key))).map(({ w, i }) => {
    const o = +w.odds || 0, g = ck === 'K' ? (c.kGap || [])[i] : null;
    const why = [!o ? 'オッズがまだ' : line && o < line ? `${line}倍未満` : '', g != null && g > 0.3 ? `位置が離れている 差${g}` : ''].filter(Boolean).join('、');
    return `${lab[i]} ${w.key}${o ? ` ${altFmt(o)}倍` : ''}${why ? `（${why}）` : ''}`; });
  return { why: '', cost: tk.reduce((a, t) => a + t.yen, 0), lines: altTkLines(tk), out: out.join('・'), at: ai ? String(c.ai.at || '') : '', tk2: tk };
}
function altDecided(X, k, e) {   // 見送ったレースの「買うなら」（折りたたみ）
  const c = e && e.plan && e.plan.cb; if (!c || !(c.top || c.yInfo)) return '';
  const nm = [...new Set([...String(e.reason || '').matchAll(/(?:^|・)(アプリ×AI|組D3|D3核|AI×D3|AI×D)：/g)].map(m => m[1]))];
  if (!nm.length) return '';
  const R = X.res[k], pay = R && R.payout && Object.keys(R.payout).length ? (t, key) => payOf(X, k, t, key) : null, done = !!pay;
  const body = `<div class="tk" style="border-top:0;margin-top:0">${nm.map(n => altRow(n, altFromCb(ALT_CK[n], c), pay)).join('')}</div><p class="sub" style="margin:6px 0 0">判断のときの予想とオッズ（自動投票の控え）で、${ALT_NOTE.replace('自動投票は買いません', '自動投票は買っていません')}</p>`;
  return fold('r.alt.' + k, '見送ったけれど買うなら', done ? '結果つき' : '判断のときの予想で', body);
}
const confTxt = x => x.confY != null ? `自信（能力＋シミュ）${P(x.confY)}${x.confYai ? '' : '（アプリの◎・読みの前）'}${x.bconfY != null ? `・馬券の自信 ${P(x.bconfY)}` : ''}${x.kmY != null ? `・当たる見込み ${P(x.kmY)}` : ''}` : `自信 ${P(x.conf)}`;   // アプリ×AI（2026/10/31 夜）。馬券の自信（12/13・家のPCの見込みに bconfY があるとき）
const decConf = e => { const yi = e && e.plan && e.plan.cb && e.plan.cb.yInfo; if (!yi) return ''; const c = yi.conf != null ? yi.conf : (yi.app || {}).conf;   // 判断のときの自信と馬券の自信（判断の控え・12/13）
  return c == null ? '' : `自信 ${P(+c)}${yi.conf == null ? '（読みの前）' : ''}${yi.bconf != null ? `・馬券の自信 ${P(+yi.bconf)}` : ''}${yi.km && yi.km.hit != null ? `・当たる見込み ${P(+yi.km.hit)}` : ''}`; };
function projCard(X, x) {   // 今日のタブ：買う見込みのレース
  const m = meta(X, x.k), on = x.plans.filter(q => q.st !== 'skip'), off = x.plans.filter(q => q.st === 'skip');
  return `<div class="tl"><div class="h"><div class="tm">${esc(x.at)}</div><div class="bds">${on.map(q => `<span class="bd ref"${plSty(q.name)}>${esc(q.name)}・${q.st === 'buy' ? '買う見込み' : q.ow ? 'オッズしだい' : 'AIしだい'}</span>`).join('')}</div></div>` +
    `<div class="rn">${rTitle(m)}<small>${confTxt(x)}・発走 ${esc(x.time || '')}</small></div>` +
    `<div class="tk">${on.map(q => pjLine(q, ySesOn(X.d) ? sesOfT(x.time) : null)).join('')}${off.length ? `<div class="x">${off.map(q => `${esc(q.name)}：${esc(q.why)}`).join('・')}</div>` : ''}</div></div>`;
}
function wInfo(X, k) {
  const sb = X.sb, W = sb && sb.W; if (!W || !wActive(X)) return null;
  const r = (W.races || {})[k];
  if (r) return r.pick ? { st: 'pick', plan: r.plan || {}, at: r.at, settled: r.settled, ret: r.ret } : { st: 'skip', why: r.why, at: r.at };
  const i = (W.cands || []).findIndex(c => c.key === k); if (i < 0) return null;
  const c = W.cands[i], PJ = wProj(sb), pj = PJ && PJ.map[k];
  return { st: 'cand', rank: i + 1, proj: pj, plan: { tickets: c.tickets || [], pks: c.pks || [], cost: c.cost, estRoi: c.estRoi, hit: c.hit, tierName: c.tierName } };
}
function kInfo(X, k) {
  const K = X.sb && X.sb.K; if (!K || !kActive(X)) return null;
  const i = (K.plan || []).findIndex(q => q.key === k); if (i < 0) return null;
  const L = K.legs || [];
  return { i, q: K.plan[i], leg: L.find(l => l.key === k && !l.cancel), cx: L.find(l => l.key === k && l.cancel), sk: (K.skips || {})[k], K };
}
function kRes(l) {   // 転がし1回分の結果
  if (!l) return '';
  if (l.settled) return l.refund ? `返還 ${yen(l.ret)}` : l.ret ? `当たり ${yen(l.ret)}` : '外れ';
  if (l.prov != null) return l.refund ? '返還（取消・除外）' : l.prov ? `当たり（仮 ${yen(l.prov)}）` : '外れ';
  return '結果待ち';
}
const kBuyMode = (X, K) => { const live = ((K && K.legs) || []).filter(l => !l.cancel); if (live.length) return live.every(l => l.buy) ? '実際に買う' : live[0].buy ? '途中から記録だけ' : '記録だけ'; const on = S.status && S.status.settings && S.status.settings.korogashi && !S.status.settings.paper; return X.d === todayStr() ? (on ? '実際に買う' : '記録だけ') : ''; };
// 次に判断するレース（今日・まだ判断していない・障害と新馬は除く）。家のPCは締切（発走の closeOffset 分前）の約1分40秒前に判断する（2026/10/24）
//  家のPCの「次は…」の表示は 9時台のレースを後に並べてしまうので（文字の並び）、スマホでは発走の時刻の順で出し直す
function nextDecision(X, se) {
  if (!X || X.d !== todayStr()) return null;
  const now = nowMin(), off = +((se || {}).closeOffset ?? (se || {}).beforeClose) || 2;
  let best = null;
  for (const [k, c] of Object.entries(X.cd || {})) {
    const t = tmin(tstr(c.time)); if (t == null || c.result) continue;
    if (/障/.test(String(c.surface || '')) || /障害|新馬|未出走/.test(String(c.name || ''))) continue;
    const e = X.log[k]; if (e && DEC_DONE.includes(e.status)) continue;
    const at = t - off - 100 / 60; if (at < now - 1) continue;
    if (!best || at < best.at) best = { k, t, at, close: t - off };
  }
  return best;
}
function stateMsg(st, X, se) {   // 家のPCの「いまの状態」。「次は…」は発走の順で出し直す
  const m = (st && st.state && st.state.msg) || '';
  if (!/^次は /.test(m)) return m;
  const nd = nextDecision(X, se); if (!nd) return m;
  const mm = meta(X, nd.k);
  return `次は ${mm.track}${mm.no}R：${hhmm(Math.floor(nd.at))}ごろに買うか決める（締切 ${hhmm(nd.close)}）`;
}

// 買い目の行（Wの計画：買い方ごと）。1点なら組と馬名、何点もある買い方は使う馬
function planLines(X, k, plan, lab) {
  const tks = plan.tickets || [], pks = plan.pks && plan.pks.length ? plan.pks : null;
  const nums = ks => [...new Set(ks.flatMap(x => String(x).split(/[-→]/)).map(Number))].sort((a, b) => a - b);
  if (!pks) return tks.map(t => `<div class="l"><span><span class="lab w">${lab}</span>：${esc(TJ[t.type] || t.type)} <b>${esc(t.key)}</b></span><span>${yen(t.yen || 0)}</span></div>` +
    `<div class="who">${String(t.key).split(/[-→]/).map(n => `${n} ${esc(horseName(X, k, n))}`).join('・')}</div>`).join('');
  return pks.map(p => {
    const ks = tks.filter(t => (t.pk || []).includes(p.id)), one = ks.length === 1 ? ks[0] : null;
    const head = one ? `${esc(TJ[one.type] || one.type)} <b>${esc(one.key)}</b>` : `${esc(p.title || PK[p.id] || p.id)}`;
    const who = one ? String(one.key).split(/[-→]/).map(n => `${n} ${esc(horseName(X, k, n))}`).join('・')
      : `${nums(ks.map(t => t.key)).join('・')}（${p.n || ks.length}点×${((p.unit || 1) * 100).toLocaleString()}円）`;
    return `<div class="l"><span><span class="lab w">${lab}</span>：${head}</span><span>${yen(p.cost || ks.reduce((a, t) => a + (+t.yen || 0), 0))}</span></div><div class="who">${who}</div>`;
  }).join('');
}
const estLine = plan => `${plan.tierName ? esc(plan.tierName) + '・' : ''}当たる見込み ${P(plan.hit)}・推定回収率 <b>${P(plan.estRoi)}</b>`;

// ============ 今日 ============
function renderToday() {
  const box = $('#today'), X = S.D[S.day];
  if (!X) { box.innerHTML = '<p class="empty">この日の記録はありません</p>'; return; }
  const d = X.d, today = d === todayStr(), now = nowMin(), sb = X.sb || {}, W = sb.W || null, K = sb.K || null;
  const st = S.status || {}, se = st.settings || {};
  const ents = Object.entries(X.log).map(([k, e]) => ({ k, e, m: meta(X, k), s: settle(X, k, e) }));
  const aents = Object.entries(X.ai || {}).map(([k, e]) => ({ k, e, m: meta(X, k), s: settle(X, k, e), ai: true }));   // AI の買い目を画面から買った分（2026/10/25）
  const bought = [...ents, ...aents].filter(x => x.s.bought).sort((a, b) => (tmin(a.m.time) ?? 9999) - (tmin(b.m.time) ?? 9999) || rnOf(a.k) - rnOf(b.k) || (a.ai ? 1 : 0) - (b.ai ? 1 : 0));
  const cost = bought.reduce((a, x) => a + x.s.cost, 0), ret = bought.reduce((a, x) => a + x.s.ret, 0), open = bought.filter(x => !x.s.done).length;
  const hits = bought.filter(x => x.s.ret > 0).length;
  const skips = ents.filter(x => !x.s.bought && !x.e.error && x.e.status && x.e.status !== '送信中');   // 判断の前（取り直しだけの記録）は数えない（2026/10/24）
  const fails = [...ents, ...aents].filter(x => !x.s.bought && x.e.error);
  const PJ = wProj(sb), cap = PJ ? PJ.cap : (sb.wCap === undefined ? 5 : sb.wCap);
  const nW = W ? Object.values(W.races || {}).filter(x => x.pick).length : bought.filter(x => (x.e.plan.bets || []).some(isW)).length;
  const plOn = plansOn(se), wOn = wActive(X), kOn = kActive(X);   // プラン（組D3・D3核・AI×D・AI×D3）・W と転がしを買う設定か（2026/10/24）
  const nPlan = bought.filter(x => ((x.e.plan || {}).bets || []).some(b => planOf(b))).length, nd = today ? nextDecision(X, se) : null;
  // これから買う予定（今日だけ）：Wの候補（今のオッズなら買う予定のもの）と、複勝転がしのまだ決めていない回。設定でオフのものは出さない（2026/10/24）
  const up = [], others = [];
  if (today) {
    const boughtK = new Set(bought.map(x => x.k));
    if (wOn) {
      for (const c of (W && W.cands) || []) {
        if (boughtK.has(c.key)) continue;
        const t = tmin(c.time); if (t != null && t < now - 1) continue;
        const pj = PJ && PJ.map[c.key];
        (pj && pj.st === 'buy' ? up : others).push({ t: t ?? 9999, k: c.key, w: { st: 'cand', proj: pj, plan: c } });
      }
      for (const [k, r] of Object.entries((W && W.races) || {})) {
        if (!r.pick || boughtK.has(k)) continue;
        const t = tmin(r.time); if (t != null && t < now - 3) continue;
        up.push({ t: t ?? 9999, k, w: { st: 'pick', plan: r.plan || {}, at: r.at } });
      }
    }
    if (kOn && K && K.status === 'alive') {
      let first = true;
      for (const [i, q] of (K.plan || []).entries()) {
        const x = kInfo(X, q.key); if (!x || x.leg || x.sk || x.cx) continue;
        const t = tmin(q.time); if (t != null && t < now - 1) continue;
        const it = up.find(u => u.k === q.key);
        const kk = { i, q, next: first }; first = false;
        if (it) it.kq = kk; else up.push({ t: t ?? 9999, k: q.key, kq: kk });
      }
    }
    up.sort((a, b) => a.t - b.t); others.sort((a, b) => a.t - b.t);
  }
  // プランの買う予定（家のPCの見込み。2026/10/24）
  const pj = today ? projOf(X) : null, prs = pj ? projRows(X) : [], pbuy = prs.filter(x => x.buy), prest = prs.filter(x => !x.buy && !x.sh);
  const w5any = w5Info(X), w5 = today ? w5any : null, w5t = w5 && w5.buy && w5.t0 != null && now < w5.t0 - 7 ? w5.t0 - 12 : null;   // WIN5 の購入予定（v64）
  // 「これから買う予定」に出すのは、まだ買っていなくて締切の前のときだけ（買ったあと・締切のあと・エラーは下の「買った馬券」へ。v69・2026/12/19 19:58 ユーザー「レースとっくに終わってるのにこれからになったまま」）
  const w5Up = w5 && (!w5.B || w5.B.status === '送信中') && !w5.late ? w5 : null, w5Done = w5any && !w5Up && (w5any.B || w5any.late) ? w5any : null;
  // ---- 収支のまとめ ----
  // その日に自動投票で買った WIN5 も足す（v67・2026/12/19 18:23 ユーザー「今日の収支にはwin5入れないとおかしい　ただし　追加レースとかの判断は別」・18:24「負けの上限もwin5は無視して」）。
  //   家のPCの写し autobet/w5hist.json の行（返還も数えた払戻）。追加の判断・負けの上限・収支のタブの表（回収率）には入れない
  const w5r = ((S.w5h || {}).rows || []).find(x => x.d === d) || null;
  const costA = cost + (w5r ? +w5r.cost || 0 : 0), retA = ret + (w5r ? +w5r.ret || 0 : 0);
  const w5rTxt = w5r ? (!w5r.done || w5r.kind === 'open' ? '結果待ち' : w5r.kind === 'hit' ? `当たり ${yen(w5r.ret)}（5/5）` : w5r.kind === 'ref' ? `返還 ${yen(w5r.ret)}` : `はずれ（${w5r.n ?? 0}/5）`) : '';
  const pl = retA - costA;
  const nextUp = [up[0] && { t: up[0].t, k: up[0].k }, pbuy[0] && { t: tmin(pbuy[0].at) ?? 9999, k: pbuy[0].k }, w5t != null && { t: w5t, w5: true }].filter(Boolean).sort((a, b) => a.t - b.t)[0];
  const mini = today
    ? [plOn.length && !wOn ? ['プラン', `${nPlan}R<small>${esc(plOn.map(p => p.title).join('・'))}</small>`] : ['勝負レースW', wOn ? `${nW} / ${cap == null ? '−' : cap}R` : 'OFF'],
       ...(kOn ? [['複勝転がし', K ? `${yen(K.bank || 0)}` : '朝に決める']] : []),   // 買わない日は出さない（2026/11/3）
       nextUp ? ['次に買う', nextUp.w5 ? `${hhmm(nextUp.t)}<small>WIN5</small>` : `${hhmm(nextUp.t)}<small>${esc(meta(X, nextUp.k).track)}${meta(X, nextUp.k).no}R</small>`]
         : nd && plOn.length ? ['次の判断', `${hhmm(Math.floor(nd.at))}<small>${esc(meta(X, nd.k).track)}${meta(X, nd.k).no}R</small>`] : ['当たり', `${hits} / ${bought.length}R`],
       ...(kOn ? [] : [nextUp || (nd && plOn.length) ? ['当たり', `${hits} / ${bought.length}R`] : ['見送り', `${skips.length}R`]])]
    : [['買ったレース', `${bought.length}R`], ['当たり', `${hits}R`], ['見送り', `${skips.length}R`]];
  let state = '';
  if (today) {
    const hb = S.hb, min = hb ? Math.round((Date.now() / 1000 - hb.t) / 60) : 999;
    if (min > 10) state = `<div class="state warn">家のパソコンの写しが${hb ? ` ${esc(hb.at)} から` : ''}止まっています。家のPCで GATE IN が動いているか確かめてください</div>`;
    else if (!se.enabled) state = '<div class="state warn">自動投票は止まっています（家のPCで「開始」を押すと買います）</div>';
    else if (se.paper) state = `<div class="state">買わずに記録だけ（本番と同じように決めて記録。即PATでは買いません）${st.state && st.state.msg ? '<br>' + esc(stateMsg(st, X, se)) : ''}</div>`;
    else if (st.state && st.state.msg) state = `<div class="state">${esc(stateMsg(st, X, se))}</div>`;
  }
  let h = `<div class="sum"><div class="hd"><span>${today ? '今日' : 'この日'}の収支（実際に買った分・AIの買い目${w5r ? '・WIN5' : ''}も）</span><b>${mdw(d)}</b></div>
    <div class="big"><span class="pl ${cls(pl)}">${sgn(pl)}</span><span class="io">投資 ${yen(costA)}・払戻 ${yen(retA)}${open ? `<br>結果待ち ${open}R` : ''}${w5r ? `<br>うちWIN5 ${yen(w5r.cost)}・${w5rTxt}` : ''}</span></div>
    <div class="mini">${mini.map(([k, v]) => `<div><div class="k">${k}</div><div class="v">${v}</div></div>`).join('')}</div>${state}</div>`;
  // ---- 複勝転がし ----
  h += kCardHtml(X, today);
  // ---- これから買う予定 ----
  if (today) {
    h += `<div class="sh"><h2>これから買う予定</h2><span>発走の順</span></div>`;
    if (w5Up) h += w5Card(X, w5Up);   // WIN5 の購入予定は別の枠でいちばん上（v64）。買ったあとは「買った馬券」へ（v69）
    if (plOn.length) h += `<div class="tl"><div class="h"><div class="tm">${nd ? hhmm(Math.floor(nd.at)) : ''}</div><div class="bds">${plOn.map(p => `<span class="bd ref"${plSty(p.title)}>${esc(p.title)}</span>`).join('')}</div></div>` +
      `<div class="rn">${nd ? `次の判断：${rTitle(meta(X, nd.k))}<small>締切 ${hhmm(nd.close)}</small>` : '今日の判断はこれで終わりです'}</div>` +
      `<div class="sub">${pj ? `下は家のPCの見込みです（保存した最新の予想 ${esc(pj.saved || '—')} を、自動投票と同じ決め方に当てはめたもの・${esc(pj.at || '')} 計算）。締切の約1分40秒前に、そのときの予想とオッズで決め直します。新馬戦は買いません。` : `${esc(plOn.map(p => p.title).join('・'))} は、各レースの締切の約1分40秒前に、そのときのオッズで買うか決めます。前もって決まった予定はありません（新馬戦は買いません）。`}${offTxt(wOn, kOn)}</div></div>`;
    if (plOn.length) h += yxLine(X, se, st);   // アプリ×AIの利益の範囲で追加（2026/11/2〜）
    if (plOn.length && pj) {   // プランの買う見込み（家のPCの見込み）と、見送り見込み（たたむ）
      h += pbuy.length ? pbuy.map(x => projCard(X, x)).join('') : '<p class="empty">今の予想では、このあと買う見込みのレースはありません</p>';
      if (prest.length) h += fold('t.pjrest', `見送り見込みのレース ${prest.length}R`, '買うならの買い目つき', `<ul class="lst">${prest.map(x => { const ws = [...new Set(x.plans.map(q => q.why ? q.name + '：' + q.why : '').filter(Boolean))];
        const al = x.plans.filter(q => q.st === 'skip' && q.alt).map(q => altShort(q.name, q.alt)).filter(Boolean);   // 見送り見込みでも買うなら（2026/10/24 夜）
        return `<li><b>${esc(x.at)}</b> ${rTitle(meta(X, x.k))}<span class="sub">${confTxt(x)}${ws.length ? '・' + esc(ws.join('・')) : ''}</span>${al.length ? `<div class="sub" style="color:var(--ink)">買うなら：${esc(al.join('・'))}</div>` : ''}</li>`; }).join('')}</ul>`);
    }
    if (up.length) h += up.map(u => upCard(X, u)).join('');
    else if ((wOn || !plOn.length) && !w5Up) { const off = plOn.length ? '' : offTxt(wOn, kOn); h += `<p class="empty">${wOn && W && (W.cands || []).length ? '今のオッズで買う予定のレースはありません' : 'いまのところ買う予定のレースはありません'}${off ? '。' + off : ''}</p>`; }
    if (others.length) h += fold('t.others', `ほかのWの候補 ${others.length}R`, '今のままなら見送り', others.map(u => upCard(X, u)).join(''));
    // 基準にあと少しのレース（これから候補になるかも）を2つ（2026/10/11 ご要望：見送りの一覧の代わりに）。W がオフの日は出さない（2026/10/24）
    const near = wOn ? ((W && W.near) || []).filter(x => !(W.races || {})[x.key]) : [];
    if (near.length) h += `<div class="tw near"><div class="nh">候補になるかも（あと少しで基準）</div><ul class="lst">${near.map(x => `<li><b>${esc(x.time || '')}</b> ${esc(x.name)}<div class="sub">${esc(x.pname)} 推定${(x.roi * 100).toFixed(x.gap < 0.01 ? 1 : 0)}%（基準${P(x.th)}まであと${(x.gap * 100).toFixed(x.gap < 0.01 ? 1 : 0)}%）</div></li>`).join('')}</ul></div>`;
    if (W && wOn) h += `<p class="foot2">Wは、締切の約1分40秒前に最新のオッズで買うかどうかを決めます。${W.candsAt ? `候補は ${esc(W.candsAt)} の計算。` : ''}1日${cap == null ? '何R' : cap + 'R'}まで。</p>`;
  }
  // ---- 買った馬券 ----
  h += `<div class="sh"><h2>買った馬券</h2><span>${bought.length}R${w5Done && w5Done.B && w5Done.B.status === '購入済み' ? '・WIN5' : ''}</span></div>`;
  if (w5Done) h += w5Card(X, w5Done);   // WIN5（買ったあと・結果・エラー・締切を過ぎた）はここ（v69）
  h += bought.length ? bought.map(x => boughtCard(X, x)).join('') : w5Done ? '' : `<p class="empty">${today ? 'まだありません。買ったら、ここに券種・組・金額・結果が出ます' : 'この日に買った馬券はありません'}</p>`;
  if (fails.length) h += fails.map(x => `<div class="tl w"><div class="h"><div class="tm">${esc(x.m.time || '')}</div><div class="bds"><span class="bd w">買えなかった${x.ai ? '（AIの買い目）' : ''}</span></div></div><div class="rn">${rTitle(x.m)}</div><div class="x minus">${esc(x.e.error)}</div></div>`).join('');
  h += chkListHtml(X);
  // ---- 折りたたみ ----
  if (skips.length) {
    const why = {}; for (const x of skips) { const w = String(x.e.reason || '理由なし').replace(/^勝負レースW：/, '').replace(/（[^）]*）/g, ''); why[w] = (why[w] || 0) + 1; }
    const top = Object.entries(why).sort((a, b) => b[1] - a[1]);
    h += fold('t.skip', `見送ったレース ${skips.length}R`, '',
      `<ul class="lst">${skips.sort((a, b) => (tmin(a.m.time) ?? 9999) - (tmin(b.m.time) ?? 9999) || rnOf(a.k) - rnOf(b.k)).map(x => `<li><b>${esc(x.m.time || '')}</b> ${rTitle(x.m)}<span class="sub">${decConf(x.e) ? esc(decConf(x.e)) + '｜' : ''}${esc(String(x.e.reason || '').replace(/^勝負レースW：/, ''))}</span></li>`).join('')}</ul>`,
      false, top.slice(0, 3).map(([w, n]) => `${esc(w.length > 26 ? w.slice(0, 25) + '…' : w)} ${n}R`).join('／'));
  }
  h += bcHtml(X) + win5Html(X);
  try { const ps = predStats(X, null); if (ps.n) h += fold('t.ans', '予想の答え合わせ（買い方ごと）', `${ps.n}R`, predStatsHTML(ps)); } catch { }
  box.innerHTML = h;
}
function kCardHtml(X, today) {
  if (!kActive(X)) return '';   // 転がしを買わない日（設定でオフ）は出さない。家のPCは「記録だけ」で残している（2026/10/24）
  const sb = X.sb || {}, K = sb.K, on = S.status && S.status.settings && S.status.settings.korogashi && !S.status.settings.paper;
  if (!K) {
    if (!today || !on) return '';
    const ts = raceKeys(X).map(k => tmin(meta(X, k).time)).filter(t => t != null), first = ts.length ? Math.min(...ts) : null;
    return `<div class="sh"><h2>複勝転がし</h2><span>実際に買う</span></div><div class="kcard"><div class="sub">最初のレースの10分前${first ? `（${hhmm(first - 10)}ごろ）` : ''}に、今日の5Rを決めます。1,000円から始めて、当たったら払戻を全部次へ。外れたらその日は終わりです。</div></div>`;
  }
  const md = kBuyMode(X, K), plan = K.plan || [];
  const stTxt = { alive: '転がし中', lost: '外れて終わり', done: '今日の分は終わり' }[K.status] || '';
  let nextI = -1;
  const chips = plan.map((q, i) => {
    const x = kInfo(X, q.key) || {}, l = x.leg; let c = '', s = '';
    if (l) {
      if (l.settled) { c = l.ret ? 'hit' : 'lost'; s = l.refund ? '返還' : l.ret ? yen(l.ret) : '外れ'; }
      else if (l.prov != null) { c = l.prov ? 'hit' : 'lost'; s = l.prov ? '当たり' : '外れ'; }
      else { c = 'wait'; s = '結果待ち'; }
    } else if (x.sk || x.cx) { c = 'skip'; s = '見送り'; }
    else if (K.status !== 'alive') { c = 'skip'; s = '買わない'; }
    else if (nextI < 0) { nextI = i; c = 'now'; s = '次'; }
    else s = `${esc(String(q.name || '').split(' ')[0])}`;
    return `<span class="${c}">${CIRC[i] || i + 1}${esc(q.time || '')}<small>${s}</small></span>`;
  }).join('');
  let note = '';
  const legs = (K.legs || []).filter(l => !l.cancel);
  if (K.status === 'lost') { const l = legs.find(l => (l.settled && !l.ret) || (l.prov === 0)); note = l ? `${esc(l.name || '')}で外れて、今日の転がしは終わりました（外れたらその日は終わり）` : '今日の転がしは終わりました'; }
  else if (K.status === 'done') note = `今日の分は終わりました：${yen(K.start || 1000)} → <b>${yen(K.bank || 0)}</b>`;
  else if (nextI >= 0) {
    const q = plan[nextI];
    note = `次は ${CIRC[nextI]} ${esc(q.name || '')} ${esc(q.time || '')}：朝の時点では <b>${esc(q.no)} ${esc(q.horse || '')}</b>（3着内率 ${P(q.p)}）。締切の直前に買う馬を決め直して、持ち金 <b>${yen(K.bank || 0)}</b> を全部（100円未満は残す）。`;
  } else if (legs.some(l => !l.settled && l.prov == null)) note = '結果待ちです。当たったら払戻を全部次へ。';
  return `<div class="sh"><h2>複勝転がし${md ? `（${md}）` : ''}</h2><span>${K.fixedAt ? `${esc(K.fixedAt)}に決めた${plan.length}R` : ''}</span></div>
    <div class="kcard"><div class="h"><b>今 ${yen(K.bank || 0)}・${stTxt}</b><span class="bd ${K.status === 'alive' ? 'k' : K.status === 'lost' ? 'miss' : 'hit'}">${K.status === 'alive' && nextI >= 0 ? `${CIRC[nextI]}へ` : stTxt}</span></div>
    ${plan.length ? `<div class="kchips">${chips}</div>` : ''}${note ? `<div class="sub note">${note}</div>` : ''}</div>`;
}
function upCard(X, u) {
  const m = meta(X, u.k), w = u.w, kq = u.kq;
  const bds = [];
  if (w) bds.push(w.st === 'pick' ? '<span class="bd w">W 買う</span>' : w.proj && w.proj.st === 'buy' ? '<span class="bd w">W 買う予定</span>' : '<span class="bd wq">W 候補</span>');
  if (kq) bds.push(`<span class="bd k">転がし ${CIRC[kq.i]}</span>`);
  let body = '';
  if (w) body += `<div class="tk">${planLines(X, u.k, w.plan, 'W')}<div class="x">${estLine(w.plan)}${w.proj && w.proj.st !== 'buy' && w.proj.why ? `<br>${esc(w.proj.why)}` : ''}</div></div>`;
  if (kq) {
    const K = X.sb.K, q = kq.q;
    body += `<div class="tk"><div class="l"><span><span class="lab k">転がし</span>：複勝 <b>${esc(q.no)}</b> ${esc(q.horse || '')}</span><span>${kq.next ? yen(K.bank || 0) : '持ち金ぜんぶ'}</span></div>` +
      `<div class="x">3着内率 ${P(q.p)}・朝の予定（馬は締切の直前に決め直す）</div></div>`;
  }
  return `<div class="tl ${w ? 'w' : 'k'}"><div class="h"><div class="tm">${esc(m.time || '')}</div><div class="bds">${bds.join('')}</div></div><div class="rn">${rTitle(m)}</div>${body}</div>`;
}
function betGroups(X, k, bets) {   // 買った券：同じ種類で何点もあるもの（3連複など）はまとめる
  const out = [], by = {};
  for (const b of bets) { const g = `${isK(b) ? 'K' : isW(b) ? 'W' : 'O'}|${b.type}|${b.title || ''}`; (by[g] || (by[g] = [])).push(b); }
  for (const [g, bs] of Object.entries(by)) {
    const kind = g[0], lab = kind === 'K' ? '<span class="lab k">転がし</span>' : kind === 'W' ? '<span class="lab w">W</span>' : `<span class="lab">${esc(bs[0].title || '買い目')}</span>`;
    const got = bs.reduce((a, b) => a + payOf(X, k, b.type, b.key) * Math.floor((+b.yen || 0) / 100), 0), cost = bs.reduce((a, b) => a + (+b.yen || 0), 0);
    if (bs.length <= 2) for (const b of bs) {
      const y = payOf(X, k, b.type, b.key) * Math.floor((+b.yen || 0) / 100);
      out.push(`<div class="l"><span>${lab}：${esc(TJ[b.type] || b.type)} <b>${esc(b.key)}</b></span><span>${yen(+b.yen || 0)}</span></div>` +
        `<div class="who">${String(b.key).split(/[-→]/).map(n => `${n} ${esc(horseName(X, k, n))}`).join('・')}${y ? ` → <b class="plus nw">払戻 ${yen(y)}</b>` : ''}</div>`);
    }
    else {   // 3点以上：組ごとの金額も出す（同じ金額なら「各○円」・違えば組の横に。当たった組は太字）（2026/12/5 ユーザー「買い目の金額がスマホだと見れないことがよくある」）
      const same = bs.every(b => (+b.yen || 0) === (+bs[0].yen || 0));
      const kl = bs.map(b => { const hit = payOf(X, k, b.type, b.key) > 0, t = `${esc(b.key)}${same ? '' : ` ${yen(+b.yen || 0)}`}`;
        return `<span class="nw">${hit ? `<b class="plus">${t}</b>` : t}</span>`; }).join('・');
      out.push(`<div class="l"><span>${lab}：${esc(TJ[bs[0].type] || bs[0].type)} ${bs.length}点${same ? `（各${yen(+bs[0].yen || 0)}）` : ''}</span><span>${yen(cost)}</span></div>` +
        `<div class="x">${kl}${got ? ` → <b class="plus nw">払戻 ${yen(got)}</b>` : ''}</div>`);
    }
  }
  return out.join('');
}
function planInfo(e) {   // プランで買ったとき：その日の何R目・自信（2026/10/24）
  const p = (e && e.plan) || {}, o = PLANS.filter(q => p[q.pk]).map(q => { const i = p[q.pk] || {}; const sj = q.pk === 'cbY' && i.ses ? SES_J[i.ses] || '' : '';
    return `${q.title} ${i.nth || '?'}R目${sj && !i.add ? `（${sj}）` : ''}${i.add ? `・${sj ? sj + 'の' : ''}追加${i.add}R目（${i.ses === 'am' ? '午前の収支' : '今日の収支'} ${sgn(+i.ypl || 0)}・ハードル +${(+i.hurdle || 0).toLocaleString('ja-JP')}円）` : ''}・${q.pk === 'cbY' ? '自信（能力＋シミュ）' : '自信 '}${P(i.conf)}${q.pk === 'cbY' && p.cb && p.cb.yInfo && p.cb.yInfo.bconf != null ? `・馬券の自信 ${P(+p.cb.yInfo.bconf)}` : ''}${q.pk === 'cbA' && i.med ? `・BOX の真ん中 ${i.med}倍` : ''}${q.pk === 'cbL' && i.pick ? `・見込み ${P(+i.pick.p)}×${(+i.pick.odds).toFixed(1)}倍${i.hedge ? `・保険 ${(+i.hedge.odds).toFixed(1)}倍に${i.hedge.yen}円` : ''}` : ''}${q.pk === 'cbT' && i.lo ? `・${(+i.lo).toFixed(1)}〜${(+i.hi).toFixed(1)}倍` : ''}`; });
  return o.length ? `<div class="x">${esc(o.join('／'))}</div>` : '';
}
function aiInfo(e) {   // AI の買い目を画面から買ったとき：どの読みか（2026/10/25）
  const p = (e && e.plan) || {};
  return `<div class="x">AIの買い目を画面から買った分${p.model ? `（${esc(String(p.model).replace(/^claude-/, ''))}` : ''}${p.aiAt ? `・${esc(String(p.aiAt).slice(11, 16))} の読み` : ''}${p.model ? '）' : ''}${p.note ? `：${esc(String(p.note).slice(0, 80))}` : ''}</div>`;
}
function boughtCard(X, x) {
  const { k, e, m, s } = x, bets = (e.plan && e.plan.bets) || [], r = X.res[k];
  const hasW = bets.some(isW), hasK = bets.some(isK);
  const bd = !s.done ? '<span class="bd wait">結果待ち</span>' : s.ret > 0 ? `<span class="bd hit">当たり ${sgn(s.ret - s.cost)}</span>` : '<span class="bd miss">外れ</span>';
  const ord = r && (r.order || []).length ? (r.order || []).slice(0, 3).join('-') : r && r.result ? r.result : '';
  const w = wInfo(X, k);
  return `<div class="tl ${s.ret > 0 ? 'hit' : hasW ? 'w' : hasK ? 'k' : ''}"><div class="h"><div class="tm">${esc(m.time || '')}</div><div class="bds">${x.ai ? '<span class="bd ref">AIの買い目</span>' : ''}${bd}</div></div>
    <div class="rn">${rTitle(m)}${e.at ? `<small>${esc(atHM(e.at))} 購入</small>` : ''}</div>
    <div class="tk">${betGroups(X, k, bets)}${hasW && w && w.st === 'pick' && w.plan ? `<div class="x">${estLine(w.plan)}</div>` : ''}${x.ai ? aiInfo(e) : planInfo(e)}</div>
    <div class="res"><span>${ord ? `着順 ${esc(ord)}` : '結果はまだ'}</span>${s.done ? `<b class="${cls(s.ret - s.cost)}">${sgn(s.ret - s.cost)}</b>` : `<b>${yen(s.cost)}</b>`}</div></div>`;
}
function bcHtml(X) {   // 勝負レース B・C（記録だけ。実際には買わない）
  const D = X.sb; if (!D) return '';
  const C = D.C, bp = Object.values(D.races || {}).filter(x => x.pick), cp = C ? Object.values(C.races || {}).filter(x => x.pick) : [];
  if (!bp.length && !cp.length && !(D.cands || []).length && !C) return '';
  const card = x => { const pl = x.plan || {}, pm = (x.ret || 0) - (pl.cost || 0);
    return `<li><b>${esc(x.time || '')}</b> ${esc(x.name || '')}<span class="sub">${yen(pl.cost || 0)}・推定回収率 ${P(pl.estRoi)}・当たる見込み ${P(pl.hit)}${x.settled ? `・<b class="${cls(pm)}">${sgn(pm)}</b>` : '・結果待ち'}<br>${(pl.pks || []).map(p => `${esc(p.title || p.id)}（${p.n}点）`).join('・')}</span></li>`; };
  const sum = sm => sm && sm.settled ? `<p class="sub">記録の収支：${yen(sm.cost)} → ${yen(sm.ret)}（<b class="${cls(sm.ret - sm.cost)}">${sgn(sm.ret - sm.cost)}</b>）</p>` : '';
  const body = `<h3 class="s" style="margin-top:4px">B：直前に決める</h3>${bp.length ? `<ul class="lst">${bp.map(card).join('')}</ul>` : '<p class="sub">選んだレースはありません</p>'}${sum(D.sum)}` +
    `<h3 class="s">C：朝に候補</h3>${C ? (cp.length ? `<ul class="lst">${cp.map(card).join('')}</ul>` : '<p class="sub">選んだレースはありません</p>') + sum(C.sum) : '<p class="sub">最初のレースの15分前に決まります</p>'}` +
    '<p class="sub">B・C は比べるための記録で、実際には買っていません。</p>';
  return fold('t.bc', '記録だけの比較（B・C）', `${bp.length + cp.length}R`, body);
}
// WIN5 の購入予定（v64・2026/12/19 ユーザー「WIN5を購入予定の場合は購入予定にwin5の購入予定を分かり易く別に出して」）：
//   今日、家のPCの自動投票の設定で WIN5 を選んでいるとき（か、その日に自動投票の WIN5 の記録があるとき）、「これから買う予定」のいちばん上に別の枠で出す。
//   買う時刻＝1レース目の発走の12分前から（家のPCの win5buy.py・遅くとも7分前まで。即PAT の締切は5分前）。状態は WIN5 の記録（win5/日付.json の buy）と設定から（PC の w5PlanHtml と同じ）
const W5_BAD = ['エラー', '要確認', '時間切れ', '資金不足'];
function w5Info(X) {
  const W = X.w5, p = W && W.legs && (W.plans || {}).hit; if (!p) return null;
  const se = (S.status || {}).settings || {}, today = X.d === todayStr(), B = W.buy || null;
  if (!B && !(today && se.planW5)) return null;   // 買う設定でない日・自動投票の記録の無い日は出さない（下の WIN5 の欄だけ）
  const t0 = tmin((W.legs[0] || {}).time), now = nowMin();
  let st, c = '', late = false;
  if (B) { st = B.status === '購入済み' ? '購入しました' : B.status === '記録のみ' ? '記録だけ（買っていません）' : B.status; c = B.status === '購入済み' ? 'hit' : W5_BAD.includes(B.status) ? 'bad' : 'wait'; }
  else if (t0 != null && now >= t0 - 5) { st = '締切を過ぎました（買っていません）'; c = 'bad'; late = true; }
  else if (!se.enabled) { st = '自動投票が止まっています'; c = 'bad'; }
  else if (se.paper || !se.w5_verified) { st = '記録だけの予定'; c = 'wait'; }
  else { st = '買う予定'; c = 'win5'; }
  const R5 = W.res || null;   // 結果が出たら札を結果に（v68・2026/12/19 18:50 ユーザー「まずハズレにして、（）で3/5とかにすればよい」）
  if (B && ['購入済み', '記録のみ'].includes(B.status) && R5 && R5.done) { st = (R5.all ? '当たり（5/5）' : `はずれ（${R5.n ?? 0}/5）`) + (B.status === '記録のみ' ? '・記録だけ' : ''); c = R5.all ? 'hit' : 'miss'; }
  return { W, p, B, t0, st, c, late, buy: !B && c === 'win5' };
}
function w5Card(X, I) {   // 今日のタブ：WIN5 の購入予定（別の枠）
  const { W, p, B, t0, st, c } = I, se = (S.status || {}).settings || {};
  const tm = B && B.at ? String(B.at).slice(0, 5) : t0 != null ? hhmm(t0 - 12) : '';
  const why = B ? (B.why || '') : se.paper ? '買わずに記録だけの設定です' : !se.w5_verified ? 'WIN5 の購入テストがまだです' : '';
  const legs = W.legs.map((l, i) => { const pk = p.picks[i] || [];
    return `<div class="l"><span><b>${i + 1}.</b> ${esc(l.name || '')} <small class="nw">${esc(l.time || '')}</small></span><span>${pk.map(h => +h.no).join('・')}</span></div>` +
      `<div class="who">${pk.map(h => `<span class="nw">${+h.no} ${esc(h.name || '')}</span>`).join('・')}</div>`; }).join('');
  const win = t0 != null ? `${hhmm(t0 - 12)}〜${hhmm(t0 - 7)}` : '', w1 = `1レース目 ${esc((W.legs[0] || {}).time || '')} 発走の12〜7分前`;
  const when = B ? (B.at ? `${esc(String(B.at).slice(0, 5))} に自動投票` : '') : I.late ? (win ? `買う時刻（${win}）を過ぎました` : '') : !se.enabled ? (win ? `買う時刻 ${win}（${w1}）` : '') : win ? `${win} に${I.buy ? '買います' : '記録します（買いません）'}（${w1}）` : `1レース目の発走の12〜7分前に${I.buy ? '買います' : '記録します（買いません）'}`;
  return `<div class="tl win5c"><div class="h"><div class="tm">${esc(tm)}</div><div class="bds"><span class="bd win5">WIN5</span><span class="bd ${c}">${esc(st)}</span></div></div>` +
    `<div class="rn">WIN5 ${B && B.points ? B.points : p.points}点・${yen(B && B.cost ? B.cost : p.cost)}<small>1点100円</small></div>` +
    `<div class="sub">${[when, why ? esc(why) : '', B && B.status === '要確認' ? '即PAT の投票履歴で WIN5 を確かめてください' : '', !B && c === 'bad' && !se.enabled ? '家のPCの自動投票を「開始」にすると買います' : ''].filter(Boolean).join('・')}</div>` +
    `<div class="tk">${legs}<div class="x">${B ? '買ったとき（記録したとき）の買い目です。' : `${esc(W.made || '')} 時点の買い目です。買うときに、そのときの予想で作り直します。`}${W.known ? '' : '対象の5レースはまだ推定です。'}結果は下の「WIN5」の欄。</div></div></div>`;
}
function win5Html(X) {
  const W = X.w5; if (!W || !W.legs) return '';
  const p = W.plans && W.plans.hit; if (!p) return '';
  const pc = v => v == null ? '-' : (v * 100 >= 10 ? Math.round(v * 100) : (v * 100).toFixed(1)) + '%';
  const se = (S.status || {}).settings || {}, B = W.buy || null, today = X.d === todayStr();
  const hTag = B ? (B.status === '購入済み' ? '自動投票で購入' : B.status === '記録のみ' ? '自動投票は記録だけ' : '自動投票：' + B.status) : today && se.planW5 ? '自動投票で買う設定' : '見るだけ';   // v64：「手動」の文をやめた
  const R5 = W.res || {}, won = i => (R5.win && R5.win[i] && R5.win[i].length) ? R5.win[i] : null;   // 結果（v68）：レースごとの1着と当たり・はずれ
  const legRes = i => { const w = won(i); if (!w) return ''; const ok = (p.picks[i] || []).some(h => w.map(Number).includes(+h.no)), nm = (R5.names && R5.names[i]) || [];
    return `<span class="sub">1着 ${w.map((n, j) => `${n} ${esc(nm[j] || '')}`).join('・')} → <b class="${ok ? 'plus' : 'minus'}">${ok ? '当たり' : 'はずれ'}</b></span>`; };
  const n5 = W.legs.filter((l, i) => won(i)).length, h5 = W.legs.filter((l, i) => { const w = won(i); return w && (p.picks[i] || []).some(h => w.map(Number).includes(+h.no)); }).length;
  const resTxt = R5.done ? (R5.all ? '当たり（5/5）' : `はずれ（${R5.n ?? h5}/5）`) : n5 ? (h5 < n5 ? `はずれ（${n5}レースまで ${h5}/${n5}）` : `結果待ち（${n5}レースまで ${h5}/${n5}）`) : '';
  const body = `<ul class="lst">${W.legs.map((l, i) => `<li><b>${i + 1}. ${esc(l.name)}</b><span class="sub">${(p.picks[i] || []).map(h => `${h.no} ${esc(h.name || '')}`).join('・')}</span>${legRes(i)}</li>`).join('')}</ul>` +
    `<p class="sub">5つとも当たる確率 ${pc(p.hit)}・${esc(W.made || '')}時点${W.known ? '' : '（対象は推定）'}。締切は1レース目（${esc(W.close || '')} 発走）の5分前。${B ? '' : today && se.planW5 ? '家のPCの自動投票が1レース目の発走の12〜7分前に買います。' : '自動投票の設定で WIN5 を選んだ日だけ買います。'}</p>`;
  return fold('t.w5', `WIN5（${hTag}）`, `${B && B.points ? B.points : p.points}点・${yen(B && B.cost ? B.cost : p.cost)}${resTxt ? '・' + resTxt : ''}`, body);
}
// 保存した予想の買い目を100円ずつ買った場合の成績（買い方ごと）。結果と払戻が出たレースだけ
function predStats(X, venue) {
  const T = {}; let n = 0;
  for (const [k, r] of Object.entries(X.pd || {})) {
    const R = X.res[k]; if (!r || !R || !(R.order || []).length || !R.payout || !Object.keys(R.payout).length) continue;
    if (venue && meta(X, k).track !== venue) continue;
    n++;
    for (const id of PK_IDS) {
      const p = (r.pk || {})[id]; if (!p || !(p.keys || []).length) continue;
      const got = p.keys.reduce((s, key) => s + (((R.payout[p.type] || {})[key]) || 0), 0), inv = p.keys.length * 100;
      const t = T[id] || (T[id] = { n: 0, hit: 0, inv: 0, ret: 0 }); t.n++; t.inv += inv; t.ret += got; if (got) t.hit++;
      if (got > (t.max || 0)) { const m = meta(X, k); t.max = got; t.maxR = `${m.track}${m.no}R`; }   // 最高払戻とそのレース（2026/10/12）
    }
  }
  return { T, n };
}
function predStatsHTML(sv) {
  const ids = PK_IDS.filter(id => sv.T[id]); if (!ids.length) return '';
  const roi = x => x.inv ? Math.round(x.ret / x.inv * 100) + '%' : '-', nm = v => Math.round(v).toLocaleString('ja-JP');
  const all = ids.reduce((s, id) => ({ inv: s.inv + sv.T[id].inv, ret: s.ret + sv.T[id].ret }), { inv: 0, ret: 0 });
  // 右に「的中時の平均払戻」「最高払戻（そのレース）」（2026/10/12 ご要望）
  const avg = x => x.hit ? nm(x.ret / x.hit) : (x.n != null ? '-' : ''), mx = x => x.max ? `${nm(x.max)} <span class="sub">${esc(x.maxR)}</span>` : (x.n != null ? '-' : '');
  const row = (l, x, c) => `<tr${c ? ` class="${c}"` : ''}><td>${l}</td><td>${x.n ?? ''}</td><td>${x.hit ?? ''}</td><td>${nm(x.inv)}</td><td>${nm(x.ret)}</td><td class="${cls(x.ret - x.inv)}">${roi(x)}</td><td>${avg(x)}</td><td>${mx(x)}</td></tr>`;
  return `<div class="tw"><div class="scroll"><table class="st2"><tr><th>買い方</th><th>R</th><th>的中</th><th>投資</th><th>払戻</th><th>回収率</th><th>的中時の平均</th><th>最高払戻</th></tr>` +
    ids.map(id => row(esc(PK[id] || id), sv.T[id])).join('') + row('合計', { inv: all.inv, ret: all.ret }, 'sum') + `</table></div></div>` +
    '<p class="sub">保存した予想の買い目を100円ずつ買った場合（結果が出たレース・金額は円）。的中時の平均＝払戻÷的中したレース数。実際に買った馬券とは別です。</p>';
}

// ============ レース ============
function venueList(X, keys) {
  const m = new Map();
  for (const k of keys) { const t = meta(X, k).track; if (t && !m.has(t)) m.set(t, jyoOf(k) || '99'); }
  return [...m.entries()].sort((a, b) => a[1].localeCompare(b[1])).map(x => x[0]);
}
function marksOf(X, k) {   // レース番号のボタンの印：W・転がし・当たり（W・転がしの予定は買う設定の日だけ。実際に買った回はいつも）（2026/10/24）
  const w = wInfo(X, k), kx = kInfo(X, k), e = X.log[k], s = e ? settle(X, k, e) : null, o = [];
  const bb = e && s.bought ? (e.plan.bets || []) : [];
  if ((w && (w.st === 'pick' || (w.st === 'cand' && w.proj && w.proj.st === 'buy'))) || bb.some(isW)) o.push('<i class="w">W</i>');
  if ((kx && !kx.sk && !kx.cx && (kx.leg || kx.K.status === 'alive')) || bb.some(isK)) o.push('<i class="k">転</i>');
  if (!(e && s.bought)) { const px = projRow(X, k); if (px && px.buy) { const on = px.plans.filter(q => q.st !== 'skip');   // 買い方で印を分ける（v56）：アプリ×AIなど＝青の「予」・荒れ狙い＝紫の「荒」
    if (on.some(q => q.name !== '荒れ狙い')) o.push('<i style="background:var(--blue);color:var(--onblue)">予</i>');
    if (on.some(q => q.name === '荒れ狙い')) o.push('<i style="background:#8e44ad;color:#fff">荒</i>'); } }   // プランの買う見込み（家のPCの見込み。2026/10/24）
  const ea = (X.ai || {})[k], sa = ea ? settle(X, k, ea) : null;   // AI の買い目を画面から買った分（2026/10/25）
  // 買ったレース（自動投票・画面から）：結果の前は「買」・当たりは「当」・外れは「外」（2026/10/31 ユーザー「外れたレースには外れマークを入れておいてほしい／買ったけど外れた場合どのレースを買ったのかわからない」）
  const bA = !!(s && s.bought), bB = !!(sa && sa.bought);
  if (bA || bB) {
    const ret = (bA ? s.ret : 0) + (bB ? sa.ret : 0), done = (!bA || s.done) && (!bB || sa.done);
    if (ret > 0) o.push('<i class="h">当</i>');
    else if (done) o.push('<i style="background:var(--lose);color:var(--card)" title="買ったレース・外れ">外</i>');
    else o.push('<i style="background:var(--blue);color:var(--onblue)" title="買ったレース・結果待ち">買</i>');
  }
  return o.join('');
}
$('#rVenues').addEventListener('click', e => {
  const b = e.target.closest('button[data-v]'); if (!b) return;
  S.venue = b.dataset.v; storeSet('gatein_venue', S.venue); renderRace();
});
$('#rSel').addEventListener('click', e => {
  const b = e.target.closest('button[data-k]'); if (!b) return;
  S.race[S.day + '|' + S.venue] = b.dataset.k; renderRace();
  const t = $('#race'), top = $('.bar').offsetHeight; if (t.getBoundingClientRect().top < top) window.scrollTo(0, t.getBoundingClientRect().top + window.scrollY - top - 8);
});
function renderRace() {
  const X = S.D[S.day];
  if (!X) { $('#rVenues').hidden = true; $('#rSel').innerHTML = ''; $('#race').innerHTML = '<p class="empty">この日の記録はありません</p>'; return; }
  const keys = raceKeys(X), vs = venueList(X, keys);
  if (!vs.length) { $('#rVenues').hidden = true; $('#rSel').innerHTML = ''; $('#race').innerHTML = '<p class="empty">この日のレースはありません</p>'; return; }
  const v = vs.includes(S.venue) ? S.venue : vs[0];
  S.venue = v;   // v57（2026/11/30）：覚えていた開催場がこの日に無い（前の日に京都を見ていた・今日は東京だけ）と、レースを押しても S.race の開催場がずれて1Rに戻っていた（ユーザー「スマホは東京1Rから動かせない」）。今見ている開催場にそろえる（覚えている開催場は変えない）
  const badge = {}; for (const k of keys) if (marksOf(X, k)) { const t = meta(X, k).track; badge[t] = (badge[t] || 0) + 1; }
  $('#rVenues').hidden = false;
  $('#rVenues').innerHTML = vs.map(x => `<button type="button" data-v="${esc(x)}" class="${x === v ? 'on' : ''}">${esc(x)}${badge[x] ? `<i>${badge[x]}</i>` : ''}</button>`).join('');
  const ks = keys.filter(k => meta(X, k).track === v).sort((a, b) => rnOf(a) - rnOf(b));
  let cur = S.race[S.day + '|' + v];
  if (!ks.includes(cur)) {   // 最初に開くレース：今日はこれから走るレース。終わった日は W・転がしのレース
    const now = nowMin(), today = X.d === todayStr();
    cur = (today && ks.find(k => !isDone(X.res[k]) && (tmin(meta(X, k).time) ?? 9999) >= now - 2)) || ks.find(k => marksOf(X, k)) || ks[0];
  }
  $('#rSel').innerHTML = ks.map(k => { const m = meta(X, k), mk = marksOf(X, k);
    return `<button type="button" data-k="${esc(k)}" class="${k === cur ? 'on' : ''}${isDone(X.res[k]) ? ' done' : ''}">${m.no}R<small>${esc(m.time || '')}</small>${honFin(X, k)}${mk ? `<span class="m">${mk}</span>` : ''}</button>`; }).join('');
  $('#race').innerHTML = raceHtml(X, cur);
  ensurePaddock(X).then(pdk => { if (pdk && S.tab === 'race' && S.D[S.day] === X && $('#race').dataset.k === cur && !$('#race').dataset.pk) { $('#race').innerHTML = raceHtml(X, cur); $('#race').dataset.pk = '1'; } });
  $('#race').dataset.k = cur; delete $('#race').dataset.pk;
}
function raceHtml(X, k) {
  if (!k) return '<p class="empty">レースがありません</p>';
  const m = meta(X, k), c = X.cd[k] || null, p = X.pd[k] || null, r = X.res[k] || null, done = isDone(r);
  const stc = done ? '<span class="st done">確定</span>' : c && c.gateUnknown ? '<span class="st gate">枠順未定</span>' : '<span class="st pre">発走前</span>';
  let h = `<div class="rhead"><div class="h"><b>${rTitle(m)}</b><span class="tm">${esc(m.time || '')}</span></div>
    <div class="meta">${esc(m.surface)}${m.dist ? m.dist + 'm' : ''}${m.n ? `・${m.n}頭` : ''}${m.going ? `・${esc(m.going)}` : ''}${m.tchg ? `・発走時刻の変更（${esc(m.tchg)}→${esc(m.time)}）` : ''}${stc}</div>${dayTrend(X, k)}</div>`;
  // 予想・買い目／パドック（馬ごと・前回との比較）を分ける（2026/10/11 ご要望）
  const PDK = pkInfoOf(X, k), npk = PDK ? Object.keys(PDK).length : 0;
  h += `<div class="rsub"><button type="button" data-rsub="pred" class="${S.rsub === 'pred' ? 'on' : ''}">予想・買い目</button><button type="button" data-rsub="pdk" class="${S.rsub === 'pdk' ? 'on' : ''}">パドック${npk ? `<small>${npk}頭</small>` : ''}</button></div>`;
  if (S.rsub === 'pdk') return h + paddockHtml(X, k);
  h += buyBoxes(X, k);
  h += aiBoxM(X, k);      // AI の総合予想（2026/11/3）
  h += predTable(X, k);
  h += tenkaiM(X, k);     // 展開の読み（シミュ・2026/11/3）
  h += betTable(X, k);
  if (done) h += resultHtml(X, k);
  if (c && (c.horses || []).length) h += fold('r.card', '出馬表（騎手・斤量・馬体重・調教）', '', cardTable(X, k, c));
  return h;
}
function dayTrend(X, k) {   // その日の馬場の傾向（家のPCの予想に入っているもの）
  const p = X.pd[k] || {}, gb = p.gb, ds = p.ds, o = [];
  if (gb && gb.bg != null && Math.abs(gb.bg) >= 0.08) o.push(`今日は${gb.bg > 0 ? '外枠' : '内枠'}有利<small>（${gb.races}R から・予想に入れている）</small>`);
  if (p.pb && p.pb.races && p.pb.label) o.push(`${esc(p.pb.label)}<small>（${p.pb.races}R から・表示だけ）</small>`);
  if (ds && Math.abs(ds.dev) >= 0.15) o.push(`今日は時計が${ds.dev < 0 ? '速い' : 'かかる'}<small>（予想タイムだけに使う）</small>`);
  return o.length ? `<div class="trend">${o.map(x => `<span>${x}</span>`).join('')}</div>` : '';
}
function buyBoxes(X, k) {
  const e = X.log[k], s = e ? settle(X, k, e) : null, w = wInfo(X, k), kx = kInfo(X, k);
  let h = '';
  const ea = (X.ai || {})[k], sa = ea ? settle(X, k, ea) : null;   // AI の買い目を画面から買った分（2026/10/25）
  if (ea && sa.bought) h += `<div class="buy"><h3>AIの買い目で買った馬券<span>${!sa.done ? '<span class="bd wait">結果待ち</span>' : sa.ret > 0 ? `<span class="bd hit">当たり ${sgn(sa.ret - sa.cost)}</span>` : '<span class="bd miss">外れ</span>'}</span></h3>
      <div class="tk" style="border-top:0;margin-top:0">${betGroups(X, k, (ea.plan && ea.plan.bets) || [])}${aiInfo(ea)}</div><div class="sub" style="margin-top:6px">${yen(sa.cost)}${ea.at ? `・${esc(atHM(ea.at))} 購入` : ''}</div></div>`;
  else if (ea && ea.error) h += `<div class="buy"><h3>AIの買い目：買えなかった<span class="bd wq">エラー</span></h3><div class="sub">${esc(ea.error)}</div></div>`;
  if (e && s.bought) {
    const bets = (e.plan && e.plan.bets) || [], hasW = bets.some(isW);
    h += `<div class="buy ${hasW ? 'w' : 'k'}"><h3>このレースで買った馬券<span>${!s.done ? '<span class="bd wait">結果待ち</span>' : s.ret > 0 ? `<span class="bd hit">当たり ${sgn(s.ret - s.cost)}</span>` : '<span class="bd miss">外れ</span>'}</span></h3>
      <div class="tk" style="border-top:0;margin-top:0">${betGroups(X, k, bets)}${planInfo(e)}</div>${hasW && w && w.st === 'pick' && w.plan ? `<div class="est">${estLine(w.plan)}</div>` : ''}</div>`;
  } else if (w) {
    if (w.st === 'skip') h += `<div class="buy"><h3>勝負レースW：見送り<span class="bd wq">見送り</span></h3><div class="sub">${esc(String(w.why || '').replace(/^勝負レースW：/, ''))}</div></div>`;
    else {
      const buyP = w.st === 'pick' || (w.proj && w.proj.st === 'buy');
      h += `<div class="buy w"><h3>${w.st === 'pick' ? `勝負レースW：買う${w.at ? `（${esc(w.at)} に決定）` : ''}` : `勝負レースW：${buyP ? '買う予定' : '候補（今のままなら見送り）'}`}<span class="bd ${buyP ? 'w' : 'wq'}">W</span></h3>
        <div class="tk" style="border-top:0;margin-top:0">${planLines(X, k, w.plan, 'W')}</div><div class="est">${estLine(w.plan)}</div>
        ${w.st === 'cand' ? `<div class="sub" style="margin-top:6px">${!buyP && w.proj && w.proj.why ? esc(w.proj.why) + '。' : ''}締切の約1分40秒前に、最新のオッズで決めます。</div>` : ''}</div>`;
    }
  } else {   // プラン（組D3・D3核・AI×D・AI×D3）の判断（2026/10/24）
    const se = (S.status || {}).settings || {}, plOn = plansOn(se), c = X.cd[k] || {}, done = isDone(X.res[k]) || !!c.result;
    if (e && DEC_DONE.includes(e.status) && e.status !== '購入済み') {
      const rs = String(e.reason || e.error || '').split(/・(?=(?:勝負レースW|アプリ×AI|組D3|D3核|AI×D3|AI×D|期待ワイド|複勝転がし)：)/).filter(Boolean);
      h += `<div class="buy"><h3>このレースの判断：${esc(e.status)}<span class="bd wq">${esc(e.status)}</span></h3>${decConf(e) ? `<div class="sub">判断のとき：${esc(decConf(e))}</div>` : ''}${rs.length ? `<ul class="lst">${rs.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</div>`;
      if (e.status === '見送り') h += altDecided(X, k, e);   // 見送ったけれど買うなら（2026/10/24 夜）
    } else if (X.d === todayStr() && !done && plOn.length) {
      const sh = /新馬|未出走/.test(String(c.name || meta(X, k).name || '')), px = projRow(X, k);
      const alts = px ? px.plans.filter(q => q.st === 'skip' && q.alt) : [];   // 見送り見込みでも買うなら（2026/10/24 夜。新馬戦も参考に）
      const altH = alts.length ? fold('r.alt.' + k, '見送り見込みでも買うなら', esc(alts.map(q => q.name).join('・')), `<div class="tk" style="border-top:0;margin-top:0">${alts.map(q => altRow(q.name, q.alt)).join('')}</div><p class="sub" style="margin:6px 0 0">${ALT_NOTE}${px.oddsAt ? `倍率は家のPCが取った最新（${esc(px.oddsAt)}）のもの。` : `倍率は保存した予想（${esc(px.saved || '—')}）のときのもの。`}</p>`) : '';
      if (px && !px.sh && !sh)   // 家のPCの見込み（2026/10/24）
        h += `<div class="buy"><h3>自動投票の予定：${esc(pjLabP(px))}<span class="bd ref">${confTxt(px)}</span></h3><div class="tk" style="border-top:0;margin-top:0">${px.plans.map(q => pjLine(q, ySesOn(X.d) ? sesOfT(px.time) : null)).join('')}</div>` +
          `<div class="sub" style="margin-top:6px">保存した予想（${esc(px.saved || '—')}）での家のPCの見込みです。締切の約1分40秒前（${esc(px.at)}ごろ）に、そのときの予想とオッズで決めます。${offTxt(wActive(X), kActive(X))}</div></div>` + altH;
      else h += `<div class="buy"><h3>${esc(plOn.map(p => p.title).join('・'))}<span class="bd ref">判断前</span></h3><div class="sub">${sh || (px && px.sh) ? '新馬戦なので買いません。' : '締切の約1分40秒前に、そのときのオッズで買うか決めます。' + offTxt(wActive(X), kActive(X))}</div></div>` + altH;
    }
  }
  if (kx && !(e && s.bought && (e.plan.bets || []).some(isK))) {
    const K = kx.K, l = kx.leg, md = kBuyMode(X, K);
    let body;
    if (l) body = `<b>${esc(l.no)} ${esc(l.horse || '')}</b> の複勝に <b>${yen(l.yen)}</b>（${l.buy ? '購入' : '記録だけ'}・3着内率 ${P(l.p)}）　結果：<b>${esc(kRes(l))}</b>`;
    else if (kx.sk) body = esc(kx.sk.why);
    else if (kx.cx) body = esc(kx.cx.why || '買えなかった');
    else if (K.status !== 'alive') body = '今日の転がしは終わったので、このレースは買いません';
    else body = `締切の約1分40秒前に、最新の予想で買う馬を選びます（朝の時点では <b>${esc(kx.q.no)} ${esc(kx.q.horse || '')}</b>・3着内率 ${P(kx.q.p)}）。今の持ち金 <b>${yen(K.bank || 0)}</b> を全部`;
    h += `<div class="buy k"><h3>複勝転がし ${CIRC[kx.i]}（${(K.plan || []).length}Rの${kx.i + 1}つ目${md ? '・' + md : ''}）<span class="bd k">転</span></h3><div class="sub" style="color:var(--ink)">${body}</div></div>`;
  }
  return h;
}
// パドック（馬ごと）のタブ（2026/10/11 ご要望）：今回の診断と、同じ馬の前回の診断（200日以内）との比較をカードで
function paddockHtml(X, k) {
  if (X.pdk === undefined) return '<p class="empty">読み込み中…</p>';
  const PDK = pkInfoOf(X, k), c = X.cd[k], p = X.pd[k], r = X.res[k], done = isDone(r);
  if (!PDK || !Object.keys(PDK).length) return `<p class="empty">このレースのパドック診断は${done ? 'ありません' : 'まだありません。パドックの周回が始まると、家のPCが自動で診断します（発走の20〜30分前）'}</p>`;
  const pr = Object.fromEntries(((p && p.horses) || []).map(h => [+h.no, h]));
  let hs = ((c && c.horses) || []).filter(h => !h.scr).map(h => ({ no: +h.no, name: h.name, w: (c || {}).gateUnknown ? 0 : h.w, pop: h.pop }));
  if (!hs.length) hs = ((p && p.horses) || []).map(h => ({ no: +h.no, name: h.name, w: 0, pop: h.pop }));
  const fin = no => { const i = ((r && r.order) || []).indexOf(+no); return i >= 0 ? i + 1 : null; };
  // 人気とパドックの順位の差（＋＝パドックのほうが人気より上）（2026/10/11 ご要望）
  const popOf = h => +(h.pop || (pr[h.no] || {}).pop) || null;
  const gapOf = (h, pk) => popOf(h) && pk && pk.rank != null ? popOf(h) - pk.rank : null;
  // 着順が出たら：パドックの順位−着順（＋＝パドックの順位より上の着順）・人気の順番−着順（2026/10/11 ご要望）
  const rows = hs.map(h => ({ h, pk: PDK[String(h.no)] || null })).map(x => {
    const f = done ? fin(x.h.no) : null, pp = popOf(x.h);
    return { ...x, gap: gapOf(x.h, x.pk), f, fg: f && x.pk && x.pk.rank != null ? x.pk.rank - f : null, pf: f && pp ? pp - f : null };
  });
  const byRank = (a, b) => ((a.pk && a.pk.rank != null ? a.pk.rank : 99) - (b.pk && b.pk.rank != null ? b.pk.rank : 99)) || a.h.no - b.h.no;
  const sortBy = S.pkSort === 'fin' && !done ? 'rank' : S.pkSort;
  rows.sort((a, b) => sortBy === 'no' ? a.h.no - b.h.no : sortBy === 'gap' ? ((b.gap ?? -99) - (a.gap ?? -99)) || byRank(a, b) : sortBy === 'fin' ? ((a.f || 99) - (b.f || 99)) || byRank(a, b) : byRank(a, b));
  const nPrev = rows.filter(x => x.pk && x.pk.prev).length;
  const gapTxt = g => g == null ? '' : g >= 3 ? 'パドックが上' : g <= -3 ? 'パドックが下' : 'ほぼ同じ';
  const gapCls = g => g == null ? '' : g >= 5 ? 'up2' : g >= 3 ? 'up' : g <= -5 ? 'dn2' : g <= -3 ? 'dn' : '';
  const nm = h => `${h.no} ${esc(h.name || (pr[h.no] || {}).name || '')}`;
  const sg = v => (v > 0 ? '+' : '') + v;
  const fgTxt = g => g == null ? '' : g >= 3 ? 'パドックより上' : g <= -3 ? 'パドックより下' : 'ほぼ同じ';
  const pfTxt = g => g == null ? '' : g >= 3 ? '人気より上' : g <= -3 ? '人気より下' : 'ほぼ同じ';
  // 着順が出たら：3着内の馬のパドックと、パドック上位（1〜3位）の着順。同じ点で並んだ順位はまとめて出す
  const t3 = rows.filter(x => x.f && x.f <= 3).sort((a, b) => a.f - b.f);
  const pkg = [];
  for (const x of rows.filter(x => x.pk && x.pk.rank != null && x.pk.rank <= 3).sort((a, b) => a.pk.rank - b.pk.rank || a.h.no - b.h.no)) {
    const g = pkg.find(g => g.r === x.pk.rank); if (g) g.xs.push(x); else pkg.push({ r: x.pk.rank, xs: [x] });
  }
  const pkTxt = g => g.xs.length <= 2 ? g.xs.map(x => `<span>${g.r}位 ${nm(x.h)} → ${x.f ? x.f + '着' : '着順なし'}</span>`).join('')
    : `<span>${g.r}位（同じ点の${g.xs.length}頭）→ ${g.xs.map(x => x.f).filter(Boolean).sort((a, b) => a - b).map(f => f + '着').join('・') || '着順なし'}</span>`;
  const sumFin = done && (t3.length || pkg.length) ? `<div class="pgsum pfin">${t3.length ? `<div><b>3着内に来た馬のパドック</b>${t3.map(x => `<span>${x.f}着 ${nm(x.h)}（${x.pk && x.pk.rank != null ? `パドック${x.pk.rank}位${x.pk.total != null ? '・' + x.pk.total + '点' : ''}` : 'パドックなし'}）</span>`).join('')}</div>` : ''}` +
    `${pkg.length ? `<div><b>パドック上位（1〜3位）の着順</b>${pkg.map(pkTxt).join('')}</div>` : ''}</div>` : '';
  const ups = rows.filter(x => x.gap != null && x.gap >= 5).sort((a, b) => b.gap - a.gap), dns = rows.filter(x => x.gap != null && x.gap <= -5).sort((a, b) => a.gap - b.gap);
  const sumGap = ups.length || dns.length ? `<div class="pgsum">${ups.length ? `<div><b class="up">人気よりパドックが良い</b>${ups.map(x => `<span>${nm(x.h)}（${popOf(x.h)}人気→${x.pk.rank}位）</span>`).join('')}</div>` : ''}` +
    `${dns.length ? `<div><b class="dn">人気よりパドックが悪い</b>${dns.map(x => `<span>${nm(x.h)}（${popOf(x.h)}人気→${x.pk.rank}位）</span>`).join('')}</div>` : ''}</div>` : '';
  const cards = rows.map(({ h, pk, gap, f, fg, pf }) => {
    const q = pr[h.no], pop = popOf(h);
    const head = `<div class="pch">${uChip(h.no, h.w)}<b>${esc(h.name || (q && q.name) || '')}</b>${pkGearTags(pk)}${f ? `<span class="sub">・<b class="${f <= 3 ? 'plus' : ''}">${f}着</b></span>` : ''}</div>` +
      `<div class="pgap"><span><i>人気</i><b>${pop ? pop + '番' : '-'}</b></span><span><i>パドック</i><b>${pk && pk.rank != null ? pk.rank + '位' : '-'}</b>${pk && pk.tie && pk.tie.n > 1 ? `<small class="pti">同点${pk.tie.n}頭</small>` : ''}</span>` +
      `<span class="${gapCls(gap)}"><i>差</i><b>${gap == null ? '-' : (gap > 0 ? '+' : '') + gap}</b><small>${gapTxt(gap)}</small></span></div>` +
      (done ? `<div class="pgap pres"><span class="${f && f <= 3 ? 'f3' : ''}"><i>着順</i><b>${f ? f + '着' : '-'}</b></span>` +
        `<span class="${gapCls(fg)}"><i>パドックとの差</i><b>${fg == null ? '-' : sg(fg)}</b><small>${fgTxt(fg)}</small></span>` +
        `<span class="${gapCls(pf)}"><i>人気との差</i><b>${pf == null ? '-' : sg(pf)}</b><small>${pfTxt(pf)}</small></span></div>` : '') +
      `<div class="sub">${q ? `勝率 ${P(q.win)}・3着内 ${P(q.fuku)}` : ''}</div>` + chkLine(chkOf(X, k, h.no));
    const body = pk ? pkDetail(pk, { noNote: true }) + (pk.rubric === 'v4' && !pk.prev ? '<div class="sub nop">前回の診断なし（200日以内）</div>' : '') : '<div class="sub">まだ診断がありません</div>';
    return `<div class="pc" id="pc-${h.no}">${head}<div class="pb">${body}</div></div>`;
  }).join('');
  return pkPhotoFoldM(X, k) + `<div class="seg"><span>並び</span><button type="button" data-pks="rank" class="${sortBy === 'rank' ? 'on' : ''}">パドックの順位</button><button type="button" data-pks="gap" class="${S.pkSort === 'gap' ? 'on' : ''}">人気との差</button><button type="button" data-pks="no" class="${S.pkSort === 'no' ? 'on' : ''}">馬番</button>${done ? `<button type="button" data-pks="fin" class="${sortBy === 'fin' ? 'on' : ''}">着順</button>` : ''}<span>前回の診断あり ${nPrev}頭</span></div>` +
    sumFin + sumGap + cards + '<p class="foot2">差＝人気の順番−パドックの順位（＋はパドックのほうが人気より上）。' + (done ? '着順が出たら：パドックとの差＝パドックの順位−着順（＋はパドックの順位より上の着順）・人気との差＝人気の順番−着順。' : '') + '80点＝問題なし（悪い所を引いた点）。赤は減点になった値・緑は良い値。前回との比較：緑＝良くなった・赤＝悪くなった。予想・買い目には入れていません。</p>';
}
// チェック馬（前走が「6番人気以下で3着内＝激走」「3番人気以内で6着以下＝凡走」）の目印。表示だけで予想には入れない（2026/10/11）
const CHK_NOTE = '前走で「6番人気以下で3着内（激走）」「3番人気以内で6着以下（凡走）」だった馬です。過去の分析（パドック診断のある約1万頭）では、人気で凡走した馬は次走で見込みより3着内に来ていました（33.7%・見込み29.2%）。激走した馬は次走ほぼ見込みどおりでした。予想・買い目には入れていません。';
function chkOf(X, k, no) {
  const c = ((X.cd[k] || {}).horses || []).find(h => +h.no === +no); if (c && c.chk) return c.chk;
  const p = ((X.pd[k] || {}).horses || []).find(h => +h.no === +no); return (p && p.chk) || null;
}
const chkBadge = c => c ? `<span class="chkb ${c.kind === '激走' ? 'j' : 'b'}">前走${esc(c.kind)}</span>` : '';
function chkLine(c) {
  if (!c) return '';
  const d = c.date ? `${+c.date.slice(4, 6)}/${+c.date.slice(6, 8)}` : '', g = c.gap;
  return `<div class="chkl ${c.kind === '激走' ? 'j' : 'b'}"><b>前走${esc(c.kind)}</b> ${esc(d)} ${esc(c.race || '')}：${c.pop}番人気 → <b>${c.fin}着</b>` +
    `${c.rank != null ? `・パドック${c.rank}位${c.rank_n ? `/${c.rank_n}頭` : ''}${g != null ? `（人気との差 ${g > 0 ? '+' : ''}${g}）` : ''}` : ''}${chkMore(c)}</div>`;
}
function chkMore(c) {   // 今回のクラスの変わり方・同じ形の過去の次走（勉強ノートから）・この馬のパドックの流れ（2026/10/11 午後）
  const out = [], L = c.like;
  if (c.cls || L) {
    let t = c.cls ? `今回は<b>${esc(c.cls)}</b>` : '';
    if (L) {
      const cond = ['前走' + c.kind, L.th ? ST_TH[L.th] : '', L.chg ? '今回' + L.chg : ''].filter(Boolean).join('・'), dd = Math.round((L.r - L.e) * 10) / 10;
      t += `${t ? '。' : ''}同じ形の過去（${esc(cond)}）：${L.n}頭・次走3着内 ${(+L.r).toFixed(1)}%（見込み ${(+L.e).toFixed(1)}%・<b class="${dd > 0 ? 'plus' : dd < 0 ? 'minus2' : ''}">${dd > 0 ? '+' : ''}${dd.toFixed(1)}</b>）`;
    }
    out.push(`<div class="chk2">${t}</div>`);
  }
  if (c.hist && c.hist.length >= 2) out.push(`<div class="chk2">この馬のパドック：${c.hist.map(h => `${+String(h.date).slice(4, 6)}/${+String(h.date).slice(6, 8)} ${h.pop}人気→${h.fin}着・P${h.rank}位`).join(' ／ ')}</div>`);
  return out.join('');
}
function chkListHtml(X) {   // その日のチェック馬（発走の順）
  const items = [];
  for (const [k, c] of Object.entries(X.cd || {})) for (const h of (c && c.horses) || []) if (h.chk && !h.scr) items.push({ k, h, m: meta(X, k), gu: !!c.gateUnknown });
  if (!items.length) return '';
  items.sort((a, b) => (tmin(a.m.time) ?? 9999) - (tmin(b.m.time) ?? 9999) || rnOf(a.k) - rnOf(b.k) || a.h.no - b.h.no);
  const nj = items.filter(x => x.h.chk.kind === '激走').length;
  const body = `<ul class="lst">${items.map(({ k, h, m, gu }) => `<li><b>${esc(m.time || '')}</b> ${rTitle(m)}` +
    `<div class="pch" style="margin-top:3px">${uChip(h.no, gu ? 0 : h.w)}<b>${esc(h.name || '')}</b>${h.pop ? `<span class="sub">今回 ${h.pop}番人気</span>` : ''}${h.fin ? `<span class="sub">・今回 <b class="${h.fin <= 3 ? 'plus' : ''}">${h.fin}着</b></span>` : ''}</div>${chkLine(h.chk)}</li>`).join('')}</ul>` +
    `<p class="sub">${CHK_NOTE}</p>`;
  return fold('t.chk', `チェック馬（前走 激走・凡走）${items.length}頭`, `激走${nj}・凡走${items.length - nj}`, body);
}
const PDK_GEAR_SKIP = ['メンコ', 'バンデージ'];   // メンコ・バンデージは馬具として出さない（2026/10/12 ご指示）
const PDK_GEAR_S = { 'チークピーシーズ': 'チーク', 'シャドーロール': 'シャドーロール', 'ホライゾネット': 'ホライゾネット', 'パシュファイヤー': 'パシュファイヤー', 'その他': '馬具ほか' };
const pkGearTags = pk => (pk && pk.gear || []).filter(g => g && !PDK_GEAR_SKIP.includes(g)).map(g => `<span class="pkgear" style="font-size:12px;border:1px solid var(--line);border-radius:4px;padding:0 4px;color:var(--muted);white-space:nowrap">${esc(PDK_GEAR_S[g] || g)}</span>`).join('');   // 馬具は馬名の横に（2026/10/12 ご指示）
function pkInfoOf(X, k) { return X.pdk && X.pdk[k] ? X.pdk[k].horses || {} : null; }
function predTable(X, k) {
  const p = X.pd[k], c = X.cd[k], r = X.res[k], done = isDone(r);
  const ch = Object.fromEntries(((c && c.horses) || []).map(h => [+h.no, h]));
  let hs = p && (p.horses || []).length ? p.horses.map(h => ({ ...h })) : ((c && c.horses) || []).filter(h => !h.scr).map(h => ({ no: h.no, name: h.name, win: h.win, fuku: h.f3, pop: h.pop, odds: h.odds })).sort((a, b) => (b.win || 0) - (a.win || 0));
  if (!hs.length) return '';
  const PDK = pkInfoOf(X, k), fin = no => { const i = ((r && r.order) || []).indexOf(+no); return i >= 0 ? i + 1 : null; };
  const AIM = aiMarksM(X, k);   // AI の印（2026/11/3）
  const show = S.pdAll ? hs : hs.slice(0, 6);
  const rows = show.map((h, i) => {
    const cc = ch[+h.no] || {}, f = fin(h.no), pk = PDK ? PDK[String(h.no)] || null : null;
    const odds = cc.odds || h.odds, pop = cc.pop || h.pop;
    return `<tr class="${cc.scr ? 'scr' : ''}${done && f && f <= 3 ? ' t3' : ''}${pk ? ' haspk' : ''}"${pk ? ` data-no="${esc(h.no)}"` : ''}>` +
      `<td class="mk">${MARKS[hs.indexOf(h)] || ''}</td><td class="nm"><div class="n">${uChip(h.no, cc.w != null && !(c || {}).gateUnknown ? cc.w : 0)}<span>${esc(h.name || cc.name || '')}${chkBadge(cc.chk || h.chk)}</span></div></td>` +
      `<td>${P(h.win)}</td><td>${P(h.fuku)}</td>${AIM ? `<td class="aic">${aiCellM(AIM, h.no)}</td>` : ''}<td><span class="o">${odds ? Number(odds).toFixed(1) : '-'}</span>${pop ? `<div class="sub">${pop}人気</div>` : ''}</td>` +
      (PDK ? `<td>${pkCell(pk)}</td>` : '') + (done ? `<td class="fin">${f || (cc.scr ? '消' : '-')}</td>` : '') + '</tr>';
  }).join('');
  const head = `<tr><th></th><th style="text-align:left">馬</th><th>勝率<br><small>能力</small></th><th>3着内<br><small>能力＋シミュ</small></th>${AIM ? '<th>AI</th>' : ''}<th>オッズ</th>${PDK ? '<th>パドック</th>' : ''}${done ? '<th>着</th>' : ''}</tr>`;
  const at = p && p.savedAt ? new Date(p.savedAt).toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' }) : '';
  return `<div class="sh"><h2>予想</h2><span>印の順（能力＋シミュの3着内）${at ? `・${at}の予想` : ''}</span></div>
    <div class="tw"><div class="scroll"><table class="pt" data-k="${esc(k)}">${head}${rows}</table></div>${hs.length > 6 ? `<button type="button" class="tmore" data-pdall="1">${S.pdAll ? '上位6頭だけにする ▲' : `全頭を見る（${hs.length}頭） ▶`}</button>` : ''}</div>
    ${PDK ? '<p class="foot2">パドックの欄を押すと、AIの診断の中身が出ます（予想・買い目には入れていません）。</p>' : ''}`;
}
function betTable(X, k) {
  const p = X.pd[k]; if (!p || !p.pk) return '';
  const st = p.pkStats || {}, w = wInfo(X, k), used = new Set(w && w.plan && w.plan.pks ? w.plan.pks.map(x => x.id) : []);
  const done = isDone(X.res[k]);
  const rows = PK_IDS.filter(id => p.pk[id] && (p.pk[id].keys || []).length).map(id => ({ id, ...p.pk[id], s: st[id] || {} }))
    .sort((a, b) => ((b.s.roi ?? -1) - (a.s.roi ?? -1)));
  if (!rows.length) return '';
  const tr = rows.map(x => {
    const got = done ? x.keys.reduce((a, key) => a + payOf(X, k, x.type, key), 0) : 0;
    return `<tr class="cl${used.has(x.id) ? ' wu' : ''}"><td><div class="t">${esc(PK[x.id] || x.id)}${used.has(x.id) ? ' <span class="bd w">W</span>' : ''}</div><div class="ks">${x.keys.map(esc).join('・')}</div>${got ? `<div class="gotp">当たり 払戻 ${yen(got)}（100円ずつ）</div>` : ''}</td>` +
      `<td>${x.keys.length}点</td><td class="roi">${P(x.s.roi)}</td><td>${P(x.s.hit)}</td></tr>`;
  }).join('');
  return `<div class="sh"><h2>買い目（全部の買い方）</h2><span>推定回収率の高い順</span></div>
    <div class="tw"><div class="scroll"><table class="bt"><tr><th>買い方・組</th><th>点数</th><th>推定回収率</th><th>当たる見込み</th></tr>${tr}</table></div></div>
    <p class="foot2">${used.size ? '赤い行＝勝負レースWで使う買い方。' : ''}行を押すと組を全部出します。ワイド・複勝は、オッズの幅のまん中で計算しています。</p>`;
}
function ttLine(R) {   // 1〜3着のタイム・上がり3F
  const tt = (R && R.top3t) || {};
  const xs = ((R && R.order) || []).slice(0, 3).map((no, i) => { const x = tt[String(no)]; return x && (x.t || x.l3) ? `<span><b>${i + 1}着</b> ${x.t ? fmtT(x.t) : ''}${x.l3 ? ` 上がり${x.l3.toFixed(1)}` : ''}</span>` : ''; }).filter(Boolean);
  return xs.length ? `<div class="tt">${xs.join('')}</div>` : '';
}
function payoutHtml(p) {
  if (!p) return '';
  const rows = PAYJP.flatMap(([t, l]) => Object.entries(p[t] || {}).map(([k, v], i) => `<tr><td>${i ? '' : l}</td><td class="k">${esc(k)}</td><td class="y">${yen(v)}</td></tr>`));
  return rows.length ? `<div class="tw"><table class="pay">${rows.join('')}</table></div>` : '';
}
function resultHtml(X, k) {
  const r = X.res[k]; if (!r) return '';
  const top = (r.order || []).slice(0, 3);
  return `<div class="sh"><h2>結果</h2><span>100円あたりの払戻</span></div>
    <div class="rhead"><div class="order">${top.length ? top.map((n, i) => `<b>${i + 1}着</b> ${uChip(n, wakuOf(X, k, n))} ${esc(horseName(X, k, n))}`).join('<br>') : esc(r.result || '確定待ち')}</div>${ttLine(r)}</div>
    ${payoutHtml(r.payout) || ''}`;
}
// 調教の前走比：今回・前走時・2走前時の 東スポの最終追い切りと JRA-VAN の速い追い切りの点・28日の本数・そのときの着順
function tcRow(h, nc) {
  const c = h.tc; if (!S.tcOn || !c || c.length < 2) return '';
  const cur = c[0], cp = cur.ts ? cur.ts[5] : null;
  const line = (o, i) => {
    const lab = o.l === '今回' ? '今回' : o.l + '時', f = o.r ? +o.r[1] : 0;
    const res = o.r ? `<span class="tr">${esc(o.r[0] || '')} <b class="${f === 1 ? 'f1' : f && f <= 3 ? 'f3' : ''}">${o.r[1] ?? '-'}着</b></span>` : '';
    const pd = i && cp != null && o.ts && o.ts[5] != null ? cp - o.ts[5] : null;
    const ts = o.ts ? `<span>${esc(o.ts[0] || '')} ${esc(o.ts[1] || '')}${esc(o.ts[2] || '')} ${esc(String(o.ts[3] || '').split('-').slice(-2).join('-'))} ${esc(String(o.ts[4] || '').replace(/\s*\(\d+\)/, ''))} <b class="${pd == null ? '' : pd > 0 ? 'up' : pd < 0 ? 'dn' : ''}">評${o.ts[5] ?? '-'}</b></span>` : '<span class="sub">東スポなし</span>';
    const same = i && o.wd && o.wd === cur.wd, d = i && !same && cur.s != null && o.s != null ? cur.s - o.s : null;
    const sc = o.s == null ? '<span class="sub">点－</span>' : `<span class="${d == null ? '' : d >= 0.5 ? 'up' : d <= -0.5 ? 'dn' : ''}">点${o.s > 0 ? '+' : ''}${Number(o.s).toFixed(1)}</span>`;
    return `<div class="tcl"><span class="lb">${lab}</span>${ts}${sc}<span class="sub">${o.n ?? 0}本</span>${same ? '<span class="sub">今回と同じ追い切り</span>' : ''}${res}</div>`;
  };
  const p1 = c[1], dd = (x, y) => { const f = v => new Date(+String(v).slice(0, 4), +String(v).slice(4, 6) - 1, +String(v).slice(6, 8)); return (f(x) - f(y)) / 864e5; };
  const up = cur.s != null && p1.s != null && cur.n != null && p1.n != null && cur.wd && p1.wd && cur.n - p1.n >= 3 && cur.s - p1.s >= 0.5 && (!cur.d || !p1.d || dd(cur.d, p1.d) <= 120);
  return `<tr class="tcx"><td colspan="${nc}">${up ? '<div class="tcu">調教の量と質が前走時より上<span class="sub">（過去11年で人気より来た：3着内 1.07倍）</span></div>' : ''}${c.map(line).join('')}</td></tr>`;
}
function cardTable(X, k, r) {
  const done = isDone(X.res[k]);
  const hs = (r.horses || []).slice().sort((a, b) => a.no - b.no);
  const rows = hs.map(h => `<tr class="${h.scr ? 'scr' : ''}${done && h.fin && h.fin <= 3 ? ' top3' : ''}">${done ? `<td class="fin">${h.fin || (h.scr ? '消' : '-')}</td>` : ''}` +
    `<td>${uChip(h.no, r.gateUnknown ? 0 : h.w)}</td><td class="mk">${esc(h.mk || '')}</td>` +
    `<td class="nm"><b>${esc(h.name || '')}</b>${chkBadge(h.chk)}<div class="sub">${esc(h.sa || '')}・${h.kg ?? '-'}kg・${esc(h.jk || '')}${h.jkb ? `（${esc(h.jkb)}から）` : ''}${h.wt ? `・${h.wt}kg${h.wd != null && h.wd !== '' ? `（${h.wd > 0 ? '+' : ''}${h.wd}）` : ''}` : ''}${h.note ? `・${esc(h.note)}` : ''}</div></td>` +
    `<td><b>${h.odds ? Number(h.odds).toFixed(1) : '-'}</b><div class="sub">${h.pop ? h.pop + '人気' : ''}</div></td></tr>` + tcRow(h, done ? 5 : 4)).join('');
  const head = `<tr>${done ? '<th>着</th>' : ''}<th>馬番</th><th></th><th style="text-align:left">馬名・騎手</th><th>オッズ</th></tr>`;
  const tc = hs.some(h => h.tc) ? `<div class="seg"><span>調教の前走比</span><button type="button" data-tc="1" class="${S.tcOn ? 'on' : ''}">出す</button><button type="button" data-tc="0" class="${S.tcOn ? '' : 'on'}">出さない</button></div>` : '';
  return `${tc}<div class="tw"><div class="scroll"><table class="ct">${head}${rows}</table></div></div>` +
    (r.gateUnknown ? '<p class="sub">枠順が決まる前の確定出走馬です。馬番は馬名の50音順に付けた仮の番号です。</p>' : '') +
    `<p class="sub">${X.cdMade ? `${esc(X.cdMade)} 時点の写し。` : ''}オッズ・馬体重は写した時点のものです。</p>`;
}
$('#race').addEventListener('click', e => {
  const rs = e.target.closest('button[data-rsub]');
  if (rs) { S.rsub = rs.dataset.rsub; storeSet('gatein_rsub', S.rsub); renderRace(); return; }
  const ps = e.target.closest('button[data-pks]');
  if (ps) { S.pkSort = ps.dataset.pks; storeSet('gatein_pksort', S.pkSort); renderRace(); return; }
  const gp = e.target.closest('button[data-gopdk]');
  if (gp) {
    S.rsub = 'pdk'; storeSet('gatein_rsub', 'pdk'); renderRace();
    const el = document.getElementById('pc-' + gp.dataset.gopdk), top = $('.bar').offsetHeight;
    if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - top - 8);
    return;
  }
  const t = e.target.closest('button[data-tc]');
  if (t) { S.tcOn = t.dataset.tc === '1'; storeSet('gatein_tc', S.tcOn ? '1' : '0'); renderRace(); return; }
  if (e.target.closest('button[data-pdall]')) { S.pdAll = !S.pdAll; storeSet('gatein_pdall2', S.pdAll ? 'all' : '6'); renderRace(); return; }
  const br = e.target.closest('table.bt tr.cl'); if (br) { br.classList.toggle('full'); return; }
  const tr = e.target.closest('table.pt tr.haspk'); if (!tr) return;   // パドック診断の中身を開く・閉じる
  const nx = tr.nextElementSibling;
  if (nx && nx.classList.contains('pkd')) { nx.remove(); tr.classList.remove('open'); return; }
  const X = S.D[S.day], k = tr.closest('table').dataset.k, PDK = X && pkInfoOf(X, k), pk = PDK ? PDK[tr.dataset.no] : null; if (!pk) return;
  const row = document.createElement('tr'); row.className = 'pkd';
  row.innerHTML = `<td colspan="${tr.children.length}">${pkDetail({ ...pk, no: tr.dataset.no }, { noPrev: true })}</td>`;
  tr.after(row); tr.classList.add('open');
});

// ---------- パドック診断（AI）：v3＝9項目を1〜10点、v4＝6項目（100点満点・ふつう80） ----------
const PDK_ITEM3 = [['spirit', '気合い'], ['calm', '落ち着き'], ['muscle', '張り'], ['coat', '毛ヅヤ'], ['stride', '踏み込み'], ['gait', '歩様'], ['neck', '首の使い方'], ['focus', '集中'], ['build', '仕上がり']];
const PDK_WARN = ['発汗多い', '入れ込み', '制御できない', '二人引き', '外傷・腫れ', '馬っ気'];
const PDK_ITEM4 = [['gait', '歩様'], ['control', '制御'], ['tension', 'テンション'], ['neck', '首'], ['body', '馬体'], ['coat', '毛ヅヤ']];
const PDK_BODY = { '-2': '細い', '-1': 'やや細', '0': 'ちょうど', '1': 'やや太', '2': '太い' }, PDK_COAT = { 1: '悪い', 2: 'ふつう', 3: '良い' };
const pk4Txt = (k, v) => v == null ? '－' : k === 'tension' ? (v > 0 ? '+' + v : String(v)) : k === 'body' ? PDK_BODY[String(v)] || String(v) : k === 'coat' ? PDK_COAT[v] || String(v) : String(v);
function pk4Cls(pk, k, v) {
  if (v == null) return ' na';
  if (k === 'tension') { const b = pk.band || [-2, 1]; return v < b[0] || v > b[1] ? ' lo' : ''; }
  if (k === 'body') return Math.abs(v) >= 2 ? ' lo' : '';
  if (k === 'coat') return v <= 1 ? ' lo' : v >= 3 ? ' hi' : '';
  return v <= 2 ? ' lo' : v >= 4 ? ' hi' : '';
}
function pkPrevDir(pk, k, a, b) {
  if (a == null || b == null || a === b) return 0;
  if (k === 'tension') { const B = pk.band || [-2, 1], o = v => Math.max(0, B[0] - v, v - B[1]); return o(b) < o(a) ? 1 : o(b) > o(a) ? -1 : 0; }
  if (k === 'body') return Math.abs(b) < Math.abs(a) ? 1 : Math.abs(b) > Math.abs(a) ? -1 : 0;
  return b > a ? 1 : -1;
}
// パドックAIのコメントの読みやすさ（2026/10/11 ご指摘：「ゼッケン1を確認。」「コマ1・3・7で」は見ている人には分からない）
// 先頭のゼッケンの確かめと、コマ・歩様シートの番号（S1 など）を消す（記録はそのまま。表示だけ）
function pdkCm(s) {
  let t = String(s || '');
  t = t.replace(/^\s*ゼッケン[^。]{0,24}。/, '');
  t = t.replace(/[（(](?:コマ|S)[0-9０-９SＳ・、,〜～\-\s]*(?:[・、]\s*歩様シート)?[)）]/g, '').replace(/[（(]歩様シート[)）]/g, '');
  t = t.replace(/コマ[0-9０-９][0-9０-９・、,〜～\-]*(?:を通じて|を通じ|では|でも|で|に|の|は|も|とも)?[、]?/g, '').replace(/[（(][0-9０-９・、,〜～\-\s]+[)）]/g, '');
  t = t.replace(/(?<![A-Za-z])S[0-9]+(?:[・、〜～\-]S?[0-9]+)*(?:では|でも|で|に|の|は|も)?/g, '');
  return t.replace(/^[\s、。]+/, '').replace(/[、]{2,}/g, '、').replace(/。、/g, '。').replace(/\s{2,}/g, ' ').trim();
}
const PDK_FLAG_TXT = { '判定できない': '判定できない項目が多い' };
function pkPrev4(pk) {   // 2026/10/11 ご指摘：書き方を「悪くなった：…」のようにまとめ、点数は「75点 → 今回 40点（−35）」に
  const p = pk && pk.prev; if (!p) return '';
  const pv = p.vals || {}, cv = pk.vals || {}, parts = [];
  for (const [k, nm] of PDK_ITEM4) { const a = pv[k], b = cv[k]; if (a != null && b != null && a !== b) { const c = pkPrevDir(pk, k, a, b); parts.push([`${nm} ${pk4Txt(k, a)}→${pk4Txt(k, b)}`, c, c > 0 ? 'up' : c < 0 ? 'down' : 'chg']); } }
  for (const f of p.new || []) parts.push([PDK_FLAG_TXT[f] || f, -1, 'newf']);
  for (const f of p.gone || []) parts.push([PDK_FLAG_TXT[f] || f, 1, 'gonef']);
  const d = p.date || '', yr = d.slice(0, 4) !== String(new Date().getFullYear()) ? d.slice(0, 4) + '/' : '';
  const dt = p.dt != null ? p.dt : (pk.total != null && p.total != null ? pk.total - p.total : null);
  const G = [['down', '悪くなった'], ['up', '良くなった'], ['chg', '変わった'], ['newf', '前走になかった注意'], ['gonef', '前走にあって消えた注意']];
  const lines = G.map(([g, lab]) => { const L = parts.filter(x => x[2] === g); return L.length ? `<div class="ln"><i>${lab}：</i>${L.map(([t, c]) => `<span class="${c > 0 ? 'g' : c < 0 ? 'w' : ''}">${esc(t)}</span>`).join('・')}</div>` : ''; }).join('');
  return `<div class="pkp"><span class="h">前走比（${esc(yr)}${+d.slice(4, 6)}/${+d.slice(6, 8)} ${esc(p.race || '')}）：${p.total ?? '-'}点${p.overall ? ' ' + esc(p.overall) : ''} → 今回 ${pk.total ?? '-'}点${pk.overall ? ' ' + esc(pk.overall) : ''}` +
    (dt ? `（<span class="${dt > 0 ? 'g' : 'w'}">${dt > 0 ? '+' : '−'}${Math.abs(dt)}</span>）` : '') + '</span>' + (lines || '<div class="ln">項目の値は変わりなし</div>') + '</div>';
}
function pkAlt(pk) {   // 見比べ（全馬を並べた値・点数はこちら）と1頭ずつ見た値が違う項目（2026/10/11 ご質問：毛ヅヤが「良い」なのにコメントは「ふつう」）
  const out = {};
  if (pk.score_by !== '見比べ' || !pk.items) return out;
  for (const [k] of PDK_ITEM4) { const a = pkv(pk.items[k]), b = (pk.vals || {})[k]; if (Number.isInteger(a) && Number.isInteger(b) && a !== b) out[k] = a; }
  return out;
}
// 同じ点の馬の順位（2026/10/11 夜）：順位はPCのアプリが「見比べの並び→気になるサインの少なさ→1頭ずつの点→前走比→能力→オッズ」で決める。ここは決め手を見せるだけ
const PK_TIE_V = { '見比べの並び': v => v.pos != null ? `全馬の並びで${v.pos}番目` : '', '気になるサインの少なさ': v => v.sg != null ? `${v.sg}つ` : '',
  '1頭ずつの点': v => v.alt != null ? `${v.alt}点` : '', '見比べの点': v => v.alt != null ? `${v.alt}点` : '', '前走比': v => v.pv != null ? `良くなった所−悪くなった所 ${v.pv > 0 ? '+' : ''}${v.pv}` : '',
  '能力': v => v.ml != null ? `勝つ確率 ${(v.ml * 100).toFixed(1)}%` : '', 'オッズ': v => v.odds != null ? `${v.odds}倍` : '' };
function pkTieTxt(pk) {
  const t = pk && pk.tie; if (!t || !(t.n > 1)) return '';
  const f = PK_TIE_V[t.by], val = f ? f(t.v || {}) : '', eg = t.by === '見比べの並び' && pk.cmp && pk.cmp.edge ? pk.cmp.edge : '';
  return `${pk.total}点で${t.n}頭が並んだ（${t.pts}〜${t.pts + t.n - 1}位）。` + (t.by ? `決め手：${t.by}${val || eg ? `（${[val, eg].filter(Boolean).join('・')}）` : ''}` : 'パドックの材料でも分けられず同じ順位');
}
function pkDetail4(pk, o = {}) {   // o.noPrev：前回との比較を出さない（予想の表）・o.noNote：下の説明を出さない（パドックのタブ）
  const alt = pkAlt(pk), altK = Object.keys(alt);
  const its = PDK_ITEM4.map(([k, nm]) => { const v = (pk.vals || {})[k]; return `<span class="pki${pk4Cls(pk, k, v)}${k in alt ? ' dif' : ''}"><i>${nm}</i><b>${esc(pk4Txt(k, v))}</b></span>`; }).join('');
  const altL = altK.length ? `<div class="pkalt">1頭ずつ見たときは：${altK.map(k => `${esc((PDK_ITEM4.find(x => x[0] === k) || [k, k])[1])} ${esc(pk4Txt(k, alt[k]))}`).join('・')}（見比べと違う所。点数は見比べの値）</div>` : '';
  const fl = (pk.flags || []).map(f => `<span class="${f.lv === '重' ? 'w' : f.lv === '中' ? 'm' : ''}">${esc(f.f)}${f.lv !== '情報' ? `（${esc(f.lv)}）` : ''}</span>`).join('') + (pk.gear || []).map(g => `<span>${esc(g)}</span>`).join('');
  const cm = pk.cmp && pk.cmp.note && pk.score_by === '見比べ' ? pk.cmp.note : '';
  return `<div class="pkh">パドック診断（AI${pk.score_by === '見比べ' ? '・全馬を見比べ' : ''}）<b>${pk.total ?? '-'}</b>/100点・総合 <b>${esc(pk.overall || '-')}</b> ${esc(pk.label || '')}${pk.rank != null ? `（${pk.rank}位/${pk.rank_n}頭）` : ''}</div>` +
    `<div class="pkg">${its}</div>${altL}${pkTieTxt(pk) ? `<div class="pkalt pktie">${esc(pkTieTxt(pk))}</div>` : ''}${fl ? `<div class="pkf">${fl}</div>` : ''}${o.noPrev ? '' : pkPrev4(pk)}${cm ? `<div><b>見比べ（点数はこちら）：${esc(cm)}</b></div>` : ''}<div>${cm && pk.comment ? '1頭ずつ（参考）：' : ''}${esc(pdkCm(pk.comment))}</div>` +
    `${pk.no_ok === false ? '<div class="sub">※ゼッケンの読み取りが馬番と違います（参考）</div>' : ''}` +
    (o.noPrev && pk.prev ? `<button type="button" class="gopk" data-gopdk="${esc(String(pk.no || ''))}">前回との比較を見る（パドックのタブ）▶</button>` : '') +
    (o.noNote ? '' : '<div class="sub">80点＝問題なし（悪い所を引いた点）。赤は減点になった値・緑は良い値。予想・買い目には入れていません</div>');
}
const pkv = v => v && typeof v === 'object' ? v.v : v;
function pdkTier(x) {
  if (x.rubric === 'v4') return x.overall || 'B';
  const t = x.dev == null ? (x.overall || 'B') : x.dev >= 60 ? 'A' : x.dev >= 45 ? 'B' : x.dev >= 35 ? 'C' : 'D';
  return (x.notes || []).some(n => n === '入れ込み' || n === '制御できない') && (t === 'A' || t === 'B') ? 'C' : t;
}
const pkC = pk => pk && pk.cmp && pk.cmp.items ? pk.cmp : null;
const pkT = pk => { if (pk.rubric === 'v4') return pk.total; const C = pkC(pk); return C && C.total != null ? C.total : pk.total; };
function pkCell(pk) {
  if (!pk) return '<span class="sub">-</span>';
  if (pk.rubric === 'v3' || pk.rubric === 'v4') {
    return pkT(pk) == null ? '<span class="sub">-</span>' : `<span class="pk pk-${pdkTier(pk)}">${pk.rank != null ? pk.rank + '位' : pkT(pk) + '点'}</span><div class="sub">${pkT(pk)}点</div>`;   // 前回との比較はパドックのタブ
  }
  return pk.overall ? `<span class="pk pk-${esc(pk.overall)}">${esc(pk.overall)}</span>` : '<span class="sub">-</span>';
}
function pkDetail(pk, o = {}) {
  if (pk.rubric === 'v4') return pkDetail4(pk, o);
  const fl = (pk.notes || []).map(n => `<span class="${PDK_WARN.includes(n) ? 'w' : ''}">${esc(n)}</span>`).join('') + (pk.gear || []).map(g => `<span>${esc(g)}</span>`).join('');
  const note = pk.no_ok === false ? '<div class="sub">※ゼッケンの読み取りが馬番と違います（参考）</div>' : '';
  if (pk.rubric !== 'v3') return `<div class="pkh">パドック診断（AI）<b>${esc(pk.overall || '-')}</b> ${esc(pk.label || '')}</div>${fl ? `<div class="pkf">${fl}</div>` : ''}<div>${esc(pdkCm(pk.comment))}</div>${note}`;
  const vs = pk.vs || {}, C = pkC(pk), src = C ? C.items : (pk.items || {});
  const bars = PDK_ITEM3.map(([k, nm]) => {
    const v = pkv(src[k]), d = vs[k];
    return `<span class="pdn">${nm}</span><span class="pdbar${v == null ? '' : v <= 3 ? ' lo' : v >= 8 ? ' hi' : ''}">${v == null ? '' : `<i style="width:${v * 10}%"></i>`}</span>` +
      `<span class="pdv">${v == null ? '－' : v}${k === 'build' && pk.build_dir && pk.build_dir !== 'ちょうど' ? `<small>${esc(pk.build_dir)}</small>` : ''}${d != null && Math.abs(d) >= 1.5 ? `<small class="${d > 0 ? 'up' : 'dn'}">${d > 0 ? '▲' : '▼'}${Math.abs(d).toFixed(1)}</small>` : ''}</span>`;
  }).join('');
  return `<div class="pkh">パドック診断（AI${C ? '・全馬を見比べ' : ''}）合計 <b>${pkT(pk) ?? '-'}</b>/90点${pk.dev != null ? `・偏差値${Math.round(pk.dev)}（${pk.rank}位/${pk.rank_n}頭）` : ''}</div>` +
    `<div class="pkb">${bars}</div>${fl ? `<div class="pkf">${fl}</div>` : ''}${C && C.note ? `<div><b>${esc(C.note)}</b></div>` : ''}<div>${esc(pdkCm(pk.comment))}</div>${note}` +
    '<div class="sub">1〜10点（5＝ふつう）。3以下は赤・8以上は緑。予想・買い目には入れていません</div>';
}

// ============ 収支（実際に買った分・直近14開催日） ============
async function renderPL() {
  const box = $('#pl');
  if (!S.pl) {
    box.innerHTML = '<p class="empty">読み込み中…</p>';
    const days = [...new Set([...Object.keys(S.idx.log), ...Object.keys(S.idx.logAi || {})])].sort().reverse().slice(0, 14);
    const out = [];
    for (const d of days) {
      const X = await ensureDay(d);
      const t = { d, cost: 0, ret: 0, n: 0, hit: 0, wc: 0, wr: 0, kc: 0, kr: 0, ac: 0, ar: 0, pc: {}, pr: {} };
      for (const [k, e] of Object.entries(X.ai || {})) {   // AI の買い目を画面から買った分（2026/10/25）
        const s = settle(X, k, e); if (!s.bought) continue;
        t.n++; t.cost += s.cost; t.ret += s.ret; if (s.ret > 0) t.hit++; t.ac += s.cost; t.ar += s.ret;
      }
      for (const [k, e] of Object.entries(X.log)) {
        const s = settle(X, k, e); if (!s.bought) continue;
        t.n++; t.cost += s.cost; t.ret += s.ret; if (s.ret > 0) t.hit++;
        for (const b of e.plan.bets || []) {
          const y = payOf(X, k, b.type, b.key) * Math.floor((+b.yen || 0) / 100);
          const pp = planOf(b);
          if (isK(b)) { t.kc += +b.yen || 0; t.kr += y; } else if (isW(b)) { t.wc += +b.yen || 0; t.wr += y; }
          else if (pp) { t.pc[pp.title] = (t.pc[pp.title] || 0) + (+b.yen || 0); t.pr[pp.title] = (t.pr[pp.title] || 0) + y; }   // プラン（2026/10/24）
        }
      }
      out.push(t);
    }
    S.pl = out;
  }
  const roi = (c, r) => c ? Math.round(r / c * 100) + '%' : '-';
  const out = S.pl, T = out.reduce((a, r) => { for (const k of ['cost', 'ret', 'n', 'hit', 'wc', 'wr', 'kc', 'kr', 'ac', 'ar']) a[k] += r[k] || 0;
    for (const [t, v] of Object.entries(r.pc || {})) a.pc[t] = (a.pc[t] || 0) + v; for (const [t, v] of Object.entries(r.pr || {})) a.pr[t] = (a.pr[t] || 0) + v; return a; },
    { cost: 0, ret: 0, n: 0, hit: 0, wc: 0, wr: 0, kc: 0, kr: 0, ac: 0, ar: 0, pc: {}, pr: {} });
  const plOnS = plansOn(((S.status || {}).settings) || {}).map(p => p.title), plRows = PLANS.filter(p => T.pc[p.title] || plOnS.includes(p.title))
    .map(p => { const c = T.pc[p.title] || 0, r = T.pr[p.title] || 0; return `<tr><td>${esc(p.title)}</td><td>${yen(c)}</td><td>${yen(r)}</td><td class="${cls(r - c)}">${roi(c, r)}</td></tr>`; }).join('');
  box.innerHTML = `<h3 class="s">通算・年ごと（実際に買った分）</h3><div id="plAll"><p class="empty">計算中…（はじめは全部の日の記録を読むので少しかかります）</p></div>
    <h3 class="s">直近14日</h3>
    <div class="cards">${[['投資（直近14日）', yen(T.cost)], ['払戻', yen(T.ret)], ['収支', `<span class="${cls(T.ret - T.cost)}">${sgn(T.ret - T.cost)}</span>`], ['回収率', roi(T.cost, T.ret)]]
      .map(([k, v]) => `<div class="card"><div class="k">${k}</div><div class="v">${v}</div></div>`).join('')}</div>
    <div class="tw"><table class="st2"><tr><th>内わけ</th><th>投資</th><th>払戻</th><th>回収率</th></tr>
      ${T.wc ? `<tr><td>勝負レースW</td><td>${yen(T.wc)}</td><td>${yen(T.wr)}</td><td class="${cls(T.wr - T.wc)}">${roi(T.wc, T.wr)}</td></tr>` : ''}
      ${T.kc ? `<tr><td>複勝転がし</td><td>${yen(T.kc)}</td><td>${yen(T.kr)}</td><td class="${cls(T.kr - T.kc)}">${roi(T.kc, T.kr)}</td></tr>` : ''}${plRows}${T.ac ? `<tr><td>AIの買い目（画面から）</td><td>${yen(T.ac)}</td><td>${yen(T.ar)}</td><td class="${cls(T.ar - T.ac)}">${roi(T.ac, T.ar)}</td></tr>` : ''}</table></div>
    <h3 class="s">日ごと</h3>
    <div class="tw"><div class="scroll"><table class="st2"><tr><th>日付</th><th>R</th><th>的中</th><th>投資</th><th>払戻</th><th>収支</th></tr>${out.map(r => `<tr><td>${mdw(r.d)}</td><td>${r.n}</td><td>${r.hit}</td><td>${yen(r.cost)}</td><td>${yen(r.ret)}</td><td class="${cls(r.ret - r.cost)}">${sgn(r.ret - r.cost)}</td></tr>`).join('')}</table></div></div>
    <p class="sub">自動投票と、AIの買い目を画面から買った分です（実際に買った分）。結果が出ていないレースは払戻0円で数えています。複勝転がしは1回ごとの払戻（前の回の払戻を次に全部）で数えています。年ごとは1月〜12月です。WIN5 はここに入れず、下で別に数えます。</p>
    <h3 class="s">WIN5 の購入実績（上の表とは別）</h3><div id="plW5"><p class="empty">読み込み中…</p></div>`;
  plAllFill(); plW5Fill();
}
// WIN5 の購入実績（v66・2026/12/19 ユーザー「win5の履歴も実績表で作成してください　但し回収率の計算がおかしくなるので通常のアプリ×AIの表とは別にしてください
//   つまりWIN5の購入実績だけの表を収支に作成すること」）：家のPCが置く autobet/w5hist.json（win5buy.history）を見るだけ。自動投票で買った日だけを数える
async function plW5Fill() {
  const el = $('#plW5'); if (!el || !S.idx) return;
  try {
    const I = S.idx;
    if (S.w5h === undefined || S.w5hAt !== I.w5histAt) { S.w5h = I.w5hist ? await readJson(I.w5hist) : null; S.w5hAt = I.w5histAt; }
    const el2 = $('#plW5'); if (el2) el2.innerHTML = w5PlM(S.w5h);
  } catch (e) { console.error(e); const el2 = $('#plW5'); if (el2) el2.innerHTML = '<p class="empty">読めませんでした</p>'; }
}
function w5PlM(H) {
  if (!H || !H.tot) return '<p class="empty">まだありません（家のPCで GATE IN を新しくしたあとに出ます）</p>';
  const roi = (c, r) => c ? Math.round(r / c * 100) + '%' : '-', T = H.tot, rows = H.rows || [];
  const res = x => !x.done || x.kind === 'open' ? '結果待ち' : x.kind === 'hit' ? '<b class="plus">当たり（5/5）</b>' : x.kind === 'ref' ? '返還' : `はずれ（${x.n ?? 0}/5）`;   // 書き方（v68・2026/12/19 18:50 ユーザー「まずハズレにして、（）で3/5」）
  let h = rows.length ? `<div class="cards">${[['回数', `${T.times}回`], ['投資', yen(T.cost)], ['払戻', yen(T.ret)], ['収支', `<span class="${cls(T.pl)}">${sgn(T.pl)}</span>`], ['回収率', roi(T.cost, T.ret)], ['当たり（5/5）', `${T.all}回`]]
      .map(([k, v]) => `<div class="card"><div class="k">${k}</div><div class="v">${v}</div></div>`).join('')}</div>` +
    `<div class="tw"><div class="scroll"><table class="st2"><tr><th>日付</th><th>結果</th><th>投資</th><th>払戻</th><th>収支</th></tr>` +
    rows.slice().reverse().map(x => `<tr><td>${mdw(x.d)}<br><small>${x.points}点・${esc(String(x.sent || '').slice(0, 5))}</small></td><td>${res(x)}${x.check ? '<br><small>投票履歴を確認</small>' : ''}</td><td>${yen(x.cost)}</td><td>${x.ret ? yen(x.ret) : '-'}</td><td class="${x.done ? cls(x.ret - x.cost) : ''}">${x.done ? sgn(x.ret - x.cost) : '-'}</td></tr>`).join('') +
    `</table></div></div>` : '<p class="empty">まだ自動投票で WIN5 を買った日はありません</p>';
  const O = H.other || [];
  if (O.length) h += `<p class="sub">買わなかった・買えなかった日：${O.slice(-6).reverse().map(o => `${mdw(o.d)} ${esc(o.status)}`).join('・')}</p>`;
  const PP = H.paper || [], PT = H.paperTot || {};
  if (PP.length) h += fold('pl.w5paper', '買っていない日の記録（もし買っていたら）', `${PT.times}回・${roi(PT.cost, PT.ret)}`,
    `<p class="sub">${yen(PT.cost)} → ${yen(PT.ret)}（${sgn(PT.pl)}）・当たり（5/5） ${PT.all}回。実際には買っていないので、上の実績には入れていません。</p>` +
    `<div class="tw"><div class="scroll"><table class="st2"><tr><th>日付</th><th>結果</th><th>払戻</th></tr>${PP.slice().reverse().map(x => `<tr><td>${mdw(x.d)}</td><td>${x.all ? '<b class="plus">当たり（5/5）</b>' : `はずれ（${x.n ?? 0}/5）`}</td><td>${x.all && x.pay ? yen(x.pay) : '-'}</td></tr>`).join('')}</table></div></div>`);
  return h + '<p class="sub">自動投票の設定で「WIN5」を選んだ日に、1レース目の発走の12〜7分前に買った分です（1点100円）。負けの上限には入れていません。</p>';
}
// 通算・年ごと（実際に買った分）（2026/12/5 ユーザー「収支結果（実際の買ったもの）は年度別も出せるようにしてほしい　通算も見たいけど年度別も見たいので」）
//   全部の日の自動投票の記録・AIの買い目の記録・結果の写しだけを読む（予想・パドックは読まない）。結果がそろった前の日の合計は、このスマホに覚えて次から読まない
async function plDayTotal(d) {
  const today = todayStr(), ck = 'gatein_plday_' + d;
  if (d < today) { try { const c = JSON.parse(storeGet(ck) || 'null'); if (c && c.v === 1) return c; } catch { } }
  let X = S.D[d];
  if (!X) {
    const I = S.idx;
    const [log, ai, res0] = await Promise.all([readJson(I.log[d]), readJson((I.logAi || {})[d]), readJson(I.res[d])]);
    let res = res0 || {};
    if (!Object.keys(res).length && I.rv[d]) {   // 結果の写しが無い日は、反省会の記録（実際に買った分の払戻）を使う（ensureDay と同じ）
      const rv = await readJson(I.rv[d]);
      for (const r of (rv && rv.races) || []) res[r.key] = { result: (r.top3 || []).join('-'), order: r.top3 || [], _ret: r.bought ? +r.bought.ret || 0 : null, payout: {} };
    }
    X = { d, log: log || {}, ai: Object.fromEntries(Object.entries(ai || {}).filter(([, e]) => e && typeof e === 'object')), res };
  }
  const t = { v: 1, d, cost: 0, ret: 0, n: 0, hit: 0, open: 0 };
  for (const src of [X.ai || {}, X.log || {}]) for (const [k, e] of Object.entries(src)) {
    if (!e || typeof e !== 'object') continue;
    const s = settle(X, k, e); if (!s.bought) continue;
    t.n++; t.cost += s.cost; t.ret += s.ret; if (s.ret > 0) t.hit++; if (!s.done) t.open++;
  }
  if (d < today && !t.open) storeSet(ck, JSON.stringify(t));
  return t;
}
async function plAllFill() {
  const el = $('#plAll'); if (!el || !S.idx) return;
  try {
    if (!S.plAll) {
      const days = [...new Set([...Object.keys(S.idx.log || {}), ...Object.keys(S.idx.logAi || {})])].sort();
      const out = [];
      for (let i = 0; i < days.length; i += 4) out.push(...await Promise.all(days.slice(i, i + 4).map(plDayTotal)));   // 4日ずつ
      S.plAll = out.filter(t => t.n);
    }
    const L = S.plAll, el2 = $('#plAll'); if (!el2) return;
    if (!L.length) { el2.innerHTML = '<p class="empty">まだ買った記録がありません</p>'; return; }
    const roi = (c, r) => c ? Math.round(r / c * 100) + '%' : '-';
    const add = (a, t) => { a.days++; a.n += t.n; a.hit += t.hit; a.cost += t.cost; a.ret += t.ret; a.open += t.open; return a; };
    const z = () => ({ days: 0, n: 0, hit: 0, cost: 0, ret: 0, open: 0 });
    const T = L.reduce(add, z()), Y = {};
    for (const t of L) add(Y[t.d.slice(0, 4)] || (Y[t.d.slice(0, 4)] = z()), t);
    const row = (lab, x, b) => `<tr${b ? ' class="sum"' : ''}><td>${lab}</td><td>${x.days}</td><td>${x.n}</td><td>${x.hit}</td><td>${yen(x.cost)}</td><td>${yen(x.ret)}</td><td class="${cls(x.ret - x.cost)}">${sgn(x.ret - x.cost)}</td><td>${roi(x.cost, x.ret)}</td></tr>`;
    el2.innerHTML = `<div class="cards">${[['投資（通算）', yen(T.cost)], ['払戻', yen(T.ret)], ['収支', `<span class="${cls(T.ret - T.cost)}">${sgn(T.ret - T.cost)}</span>`], ['回収率', roi(T.cost, T.ret)]]
        .map(([k, v]) => `<div class="card"><div class="k">${k}</div><div class="v">${v}</div></div>`).join('')}</div>
      <div class="tw"><div class="scroll"><table class="st2"><tr><th>年</th><th>日</th><th>R</th><th>的中</th><th>投資</th><th>払戻</th><th>収支</th><th>回収率</th></tr>
        ${Object.keys(Y).sort().reverse().map(y => row(`${y}年`, Y[y])).join('')}${row(`通算（${mdw(L[0].d)}〜）`, T, 1)}</table></div></div>
      ${T.open ? `<p class="sub">結果待ち ${T.open}R（払戻0円で数えています）</p>` : ''}`;
  } catch (e) { const el2 = $('#plAll'); if (el2) el2.innerHTML = `<p class="empty">通算を計算できませんでした（${esc(String(e && e.message || e)).slice(0, 80)}）</p>`; }
}

// ============ 反省会 ============
// 読みの点検（v65・2026/12/19・資料127 の 9.。ユーザー 00:51「相変わらず反省会が中途半端すぎる…ありとあらゆることを確認チェックしなさい」）：
//   家のPCの yomichk.py が開催ごとに作る improve/yomichk.json を見るだけ。本番（10/24〜・全部）と 1〜8月（作り直さない物差し）を同じ数え方で並べる
const YCM_MISS = { nokick: '位置どおり・上がり7位以下（脚が出ない）', back: '位置が予想より後ろ', short: '上がり1〜3位なのに届かない', other: 'ほか' };
function ychkHtml(Y) {
  if (!Y || !Y.live) return '<p class="empty">まだありません。家のPCで GATE IN を新しくしたあと、次の開催の反省会ができたときに自動で作ります。</p>';
  const L = Y.live, A = Y.ref || {}, md = d => d ? `${+String(d).slice(4, 6)}/${+String(d).slice(6, 8)}` : '';
  const Pc = v => v == null ? '-' : Math.round(v * 100) + '%', F2 = v => v == null ? '-' : (+v).toFixed(2), F3 = v => v == null ? '-' : (+v).toFixed(3);
  const pt = v => v == null ? '-' : `<b class="${v > 0 ? 'plus' : v < 0 ? 'minus' : ''}">${v > 0 ? '+' : ''}${(v * 100).toFixed(1)}</b>`;
  const tb = (head, rows) => `<div class="tw"><div class="scroll"><table class="st2"><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table></div></div>`;
  const cand = Y.cand || [], ty = (L.miss || {}).types || {}, tyA = (A.miss || {}).types || {};
  let h = `<div class="tw stbox"><div class="sth">本番 <b>${md(Y.from)}〜${md(Y.last)}・${L.races}R</b>・1〜8月 <b>${A.races || '-'}R</b>（${esc(Y.at || '')} 作成）</div>` +
    `<p class="sub">どちらも今の式で数え直した数（新馬戦と9頭以下は入れない・オッズと人気は使わない）。2つの期間で同じ向きにはっきりずれたものだけが「直す候補」です。</p>` +
    `<ul class="lst stl"><li>自信：◎ 見込み ${Pc((L.ho || {}).P)} → 実際 ${Pc((L.ho || {}).Y)}（1〜8月 ${Pc((A.ho || {}).P)} → ${Pc((A.ho || {}).Y)}）</li>` +
    `<li>沈んだ◎ ${(L.miss || {}).sunk || 0}頭：脚が出ない ${Pc(ty.nokick)}・位置が後ろ ${Pc(ty.back)}（1〜8月 ${Pc(tyA.nokick)}・${Pc(tyA.back)}）</li>` +
    `<li>天井：実際の位置とペースが分かっても並びの当たり ${F3((L.ceil || {}).P)} → ${F3((L.ceil || {}).pos)}・上がりまで分かれば ${F3((L.ceil || {}).l3)}</li>` +
    `<li>直す候補：${cand.length ? cand.map(c => `<b>${esc(c.what)}</b>`).join('・') : 'なし'}</li></ul></div>`;
  const band = s => b => { const x = (s.bands || []).find(v => v.band === b); return x ? `${Pc(x.hoP)}→${Pc(x.hoY)}<br><small>${x.races}R・並び ${F2(x.auc)}</small>` : '-'; };
  h += '<h3 class="s">1. 自信の当たり（◎の見込み→実際）</h3>' + tb(['帯', '本番', '1〜8月'], ['〜50%', '50〜60%', '60〜70%', '70〜80%', '80%〜'].map(b => [b, band(L)(b), band(A)(b)]));
  const pc = s => s.pace || {}, hb = s => ((s.pos || {}).hana || []).find(v => v.bin === '0.30〜');
  h += '<h3 class="s">2. 展開の読み</h3>' + tb(['', '本番', '1〜8月'], [
    ['ペースの相関（芝／ダ）', `${F2(pc(L).corr)}<br><small>${F2((pc(L).turf || {}).corr)}／${F2((pc(L).dirt || {}).corr)}</small>`, `${F2(pc(A).corr)}<br><small>${F2((pc(A).turf || {}).corr)}／${F2((pc(A).dirt || {}).corr)}</small>`],
    ['ペースの区分の当たり', `${Pc(pc(L).hit)}<br><small>いつも多い区分 ${Pc(pc(L).base)}</small>`, `${Pc(pc(A).hit)}<br><small>${Pc(pc(A).base)}</small>`],
    ['ハイの見込み35%以上', (pc(L).cal || {}).H ? `${Pc(pc(L).cal.H.pred)}→${Pc(pc(L).cal.H.act)}` : '-', (pc(A).cal || {}).H ? `${Pc(pc(A).cal.H.pred)}→${Pc(pc(A).cal.H.act)}` : '-'],
    ['1角の位置の並び', F2((L.pos || {}).corr), F2((A.pos || {}).corr)],
    ['ハナ（見込み30%以上）', hb(L) ? `${Pc(hb(L).pred)}→${Pc(hb(L).act)}` : '-', hb(A) ? `${Pc(hb(A).pred)}→${Pc(hb(A).act)}` : '-'],
    ['上がり3Fの並び', F2((L.l3 || {}).corr), F2((A.l3 || {}).corr)],
    ['天井（P→＋位置ペース→＋上がり）', `${F3((L.ceil || {}).P)}→${F3((L.ceil || {}).pos)}<br><small>→${F3((L.ceil || {}).l3)}</small>`, `${F3((A.ceil || {}).P)}→${F3((A.ceil || {}).pos)}<br><small>→${F3((A.ceil || {}).l3)}</small>`]]);
  const mi = s => s.miss || {};
  h += '<h3 class="s">3. 外れの型</h3>' + tb(['', '本番', '1〜8月'], [
    ...Object.keys(YCM_MISS).map(k => [`沈んだ◎：${YCM_MISS[k]}`, Pc((mi(L).types || {})[k]), Pc((mi(A).types || {})[k])]),
    ['穴馬（7番目以下で3着内）：予想より前に行った', `${Pc(mi(L).upFwd)}<br><small>来なかった馬 ${Pc(mi(L).nonFwd)}</small>`, `${Pc(mi(A).upFwd)}<br><small>${Pc(mi(A).nonFwd)}</small>`],
    ['穴馬：上がり1〜3位', `${Pc(mi(L).upKick)}<br><small>来なかった馬 ${Pc(mi(L).nonKick)}</small>`, `${Pc(mi(A).upKick)}<br><small>${Pc(mi(A).nonKick)}</small>`]]);
  const fac = Object.entries(L.factors || {}).map(([k, f]) => { const fa = ((A.factors || {})[k] || {}).rows || {};
    return `<h4 class="s" style="font-size:14px">${esc(f.lab)}</h4>` + tb(['', '本番', '1〜8月'], Object.entries(f.rows).map(([c, v]) => { const w = fa[c];
      const st = w && v.se && w.se && v.n >= 100 && Math.sign(v.d) === Math.sign(w.d) && Math.abs(v.d / v.se) >= 1.5 && Math.abs(w.d / w.se) >= 1.5 ? ' ★' : '';
      return [esc(c) + st, `${pt(v.d)}<br><small>${v.n}頭</small>`, w ? `${pt(w.d)}<br><small>${w.n}頭</small>` : '-']; })); }).join('');
  h += fold('rv.ychkFac', '4. 材料ごとの「実際−見込み」（点）', '★＝2つの期間でそろった', fac + '<p class="sub">＋＝アプリがその馬たちを低く見ていた・−＝高く見ていた。</p>');
  const parts = Object.entries(L.parts || {}).map(([k, p]) => { const pa = ((A.parts || {})[k] || {}).rows || {};
    const cell = v => !v ? '-' : v.rel != null ? `${F2(v.rel)}<br><small>${v.races}R・◎${Pc(v.hoP)}→${Pc(v.hoY)}</small>` : `<small>${v.races}R</small>`;
    return `<h4 class="s" style="font-size:14px">${esc(p.lab)}</h4>` + tb(['', '本番', '1〜8月'], Object.entries(p.rows).map(([c, v]) => [esc(c), cell(v), cell(pa[c])])); }).join('');
  h += fold('rv.ychkPart', '5. 条件ごとの並びの鋭さ（全体＝1）', '1より大きい＝見込みが平たすぎ', parts);
  const fx = (s, k) => { const v = (s.fix || {})[k]; return v && v.coef != null ? `${F2(v.coef)}<br><small>±${F2(v.se)}・${v.n}頭</small>` : v ? `<small>${v.n}頭</small>` : '-'; };
  h += '<h3 class="s">6. 直しの効き（1＝ちょうどよい）</h3>' + tb(['', '本番', '1〜8月'], [['位置×ペース', 'ppF'], ['前走の内外', 'tripF'], ['前走の流れ（12/14〜）', 'flowF'], ['前走のレースの強さ（12/17〜）', 'lvF']].map(([l, k]) => [l, fx(L, k), fx(A, k)]));
  if (L.ai) h += `<h3 class="s">7. AI の印</h3><div class="tw stbox"><p class="sub">AI の記録のある ${L.ai.races}R：◎がアプリと同じ ${Pc(L.ai.same)}。ちがった ${L.ai.dif}R の◎の3着内：AI ${Pc(L.ai.aiY)}・アプリ ${Pc(L.ai.appY)}</p></div>`;
  return h;
}
async function renderReview() {
  const I = S.idx || {}, days = Object.keys(I.rv || {}).sort().reverse();
  const sub = `<div class="rsub three four"><button type="button" data-rvsub="day" class="${S.rvSub === 'day' ? 'on' : ''}">この日の反省会</button><button type="button" data-rvsub="ychk" class="${S.rvSub === 'ychk' ? 'on' : ''}">読みの点検<small>自信・展開・外れ</small></button><button type="button" data-rvsub="study" class="${S.rvSub === 'study' ? 'on' : ''}">勉強ノート<small>パドック</small></button><button type="button" data-rvsub="study2" class="${S.rvSub === 'study2' ? 'on' : ''}">勉強ノート<small>位置・ペース・調教</small></button></div>`;
  $('#rvDay').parentElement.hidden = S.rvSub !== 'day';
  if (S.rvSub === 'ychk') {   // 読みの点検（v65・2026/12/19・資料127。家のPCの yomichk.py が開催ごとに作る）
    if (S.rv._ychk === undefined || S.rv._ychkAt !== I.ychkAt) { $('#review').innerHTML = sub + '<p class="empty">読み込み中…</p>'; S.rv._ychk = I.ychk ? await readJson(I.ychk) : null; S.rv._ychkAt = I.ychkAt; }
    $('#review').innerHTML = sub + ychkHtml(S.rv._ychk); return;
  }
  if (S.rvSub === 'study2') {
    if (S.rv._study2 === undefined || S.rv._study2At !== I.study2At) { $('#review').innerHTML = sub + '<p class="empty">読み込み中…</p>'; S.rv._study2 = await readJson(I.study2); S.rv._study2At = I.study2At; }
    $('#review').innerHTML = sub + study2Html(S.rv._study2); return;
  }
  if (S.rvSub === 'study') {
    if (S.rv._study === undefined || S.rv._studyAt !== I.studyAt) { $('#review').innerHTML = sub + '<p class="empty">読み込み中…</p>'; S.rv._study = await readJson(I.study); S.rv._studyAt = I.studyAt; }
    $('#review').innerHTML = sub + studyHtml(S.rv._study); return;
  }
  $('#rvDay').innerHTML = days.map(d => `<option value="${d}"${d === S.rvDay ? ' selected' : ''}>${mdw(d)}</option>`).join('') || '<option>反省会の記録なし</option>';
  if (!days.length) { $('#review').innerHTML = sub + '<p class="empty">まだ反省会の記録がありません（その日の全レースが終わってから、家のPCが作ります）</p>'; return; }
  if (!S.rvDay || !days.includes(S.rvDay)) S.rvDay = days[0];
  $('#rvDay').value = S.rvDay;
  const [r, tot] = await Promise.all([S.rv[S.rvDay] !== undefined ? S.rv[S.rvDay] : readJson(I.rv[S.rvDay]), S.rv._total !== undefined ? S.rv._total : readJson(I.rvTotal)]);
  S.rv[S.rvDay] = r; S.rv._total = tot;
  $('#review').innerHTML = sub + reviewHtml(r, tot);
  try { rvTocM(); } catch (e) { console.error(e); }
}
$('#review').addEventListener('click', e => {
  const b = e.target.closest('button[data-rvsub]');
  if (b) { S.rvSub = b.dataset.rvsub; storeSet('gatein_rvsub', S.rvSub); renderReview(); return; }
  const m = e.target.closest('button[data-stmode]');
  if (m) { S.stMode = m.dataset.stmode; storeSet('gatein_stmode', S.stMode); renderReview(); return; }
  const gp = e.target.closest('button[data-stpop]');
  if (gp) { S.stPop = gp.dataset.stpop; storeSet('gatein_stpop', S.stPop); renderReview(); return; }
  const lw = e.target.closest('button[data-stlow]');
  if (lw) { S.stLow = lw.dataset.stlow; storeSet('gatein_stlow', S.stLow); renderReview(); return; }
  const tp = e.target.closest('button[data-sttp]');
  if (tp) { S.stTp = tp.dataset.sttp; storeSet('gatein_sttp', S.stTp); renderReview(); return; }
  const sp = e.target.closest('button[data-s2pop]');
  if (sp) { S.s2Pop = sp.dataset.s2pop; storeSet('gatein_s2pop', S.s2Pop); renderReview(); }
});
$('#review').addEventListener('change', e => {
  if (e.target.id === 'stCtx') { S.stCtx = e.target.value; storeSet('gatein_stctx', S.stCtx); renderReview(); }
  if (e.target.id === 'stSign') { S.stSign = e.target.value; storeSet('gatein_stsign', S.stSign); renderReview(); }
  if (e.target.id === 's2F') { S.s2F = e.target.value; storeSet('gatein_s2f', S.s2F); renderReview(); }
});
// ============ 勉強ノート：1角の位置・ペース・調教・厩舎コメント（2026/10/11 夜 ご要望：勉強は積み重ねる。オリジナルの強みを作らないと市場の集合知に勝てない） ============
// 家のPCが開催のあとに数え直す（improve/study2.json）。表示と記録だけで、予想・買い目には入れない
function study2Html(s) {
  if (!s || !s.cmt) return '<p class="empty">まだありません。家のPCで GATE IN を新しくしたあと、開催が終わってから自動で作ります。</p>';
  const md = x => x ? `${x.slice(0, 4)}/${+x.slice(4, 6)}/${+x.slice(6, 8)}` : '', f2 = v => v != null ? v.toFixed(2) : '-';
  const C = s.cmt, T = s.train || {}, P = s.pos || {}, Q = s.pace || {}, yrs = C.years || [];
  const pops = C.pops || [['all', '全部']], pop = pops.some(p => p[0] === S.s2Pop) ? S.s2Pop : 'all';
  const seg = `<div class="seg">${pops.map(([id, nm]) => `<button type="button" data-s2pop="${esc(id)}" class="${id === pop ? 'on' : ''}">${esc(nm)}</button>`).join('')}</div>`;
  const head = `<div class="tw stbox"><div class="sth">1角の位置 <b>${(P.horses || 0).toLocaleString()}頭</b>・ペース <b>${Q.races || 0}R</b>・調教 <b>${(T.horses || 0).toLocaleString()}頭</b>・厩舎コメントの分類 <b>${(C.horses || 0).toLocaleString()}頭</b>（${md(C.from)}〜）を、開催のあとに数え直しています。<br>${esc(s.at || '')} 作成</div>` +
    '<p class="sub">見込み＝単勝オッズから出した3着内の確率（みんなの評価）。差が＋ならオッズより走っている。表示と記録だけで、予想・買い目には入れていません。</p></div>';
  // 1角の位置
  const dv = P.dev || {};
  const pos = P.horses ? '<h3 class="s">1角の位置：予想と実際</h3>' +
    `<div class="tw stbox"><div class="sth">順位の相関 <b>${f2(P.corr)}</b>・ずれの平均 <b>${P.mae != null ? Math.round(P.mae * 100) : '-'}%</b>（頭数に対する割合）</div>` +
    `<p class="sub">前に行く予想（前25%）→ 実際に前25%：${P.frontOk ? `${P.frontOk[1]}%（${P.frontOk[0]}頭）` : '-'}<br>後ろの予想（後ろ40%）→ 実際に後ろ40%：${P.backOk ? `${P.backOk[1]}%（${P.backOk[0]}頭）` : '-'}</p></div>` +
    `<div class="tw"><div class="scroll"><table class="st2 stt">${stHead('予想とのずれ')}${stRow('予想より前に行けた', (dv.fw || {}).all)}${stRow('予想どおり', (dv.eq || {}).all)}${stRow('予想より後ろ', (dv.bk || {}).all)}</table></div></div>` +
    ((P.by || []).length ? `<div class="tw"><div class="scroll"><table class="st2"><tr><th>コース</th><th>頭数</th><th>相関</th><th>ずれ</th></tr>${P.by.map(([k, n, c, m]) => `<tr><td>${esc(k)}</td><td>${n}</td><td>${f2(c)}</td><td>${m != null ? Math.round(m * 100) + '%' : '-'}</td></tr>`).join('')}</table></div></div>` : '') +
    '<p class="sub">位置＝最初に記録されたコーナーの順番を頭数で割った割合。予想より前に行けた馬はオッズ以上に来て、後ろになった馬は来ない＝位置の予想を当てるほど的中に直結します。</p>' : '';
  // ペース
  const QB = Q.by || {}, J = { S: 'スロー', M: 'ミドル', H: 'ハイ' };
  const paceOne = sf => { const x = QB[`${sf}|all`]; if (!x) return ''; const cm = x.cm || {};
    return `<div class="tw"><div class="scroll"><table class="st2"><tr><th>${sf}（${x.n}R）</th>${['S', 'M', 'H'].map(a => `<th>実際${J[a]}</th>`).join('')}</tr>` +
      ['S', 'M', 'H'].map(p => `<tr><td>予想${J[p]}</td>${['S', 'M', 'H'].map(a => `<td>${p === a ? '<b>' : ''}${cm[p + a] || 0}${p === a ? '</b>' : ''}</td>`).join('')}</tr>`).join('') +
      `</table></div></div><p class="sub">${sf}：当たり <b>${x.hit}%</b>・相関 ${f2(x.corr)}</p>`; };
  const pace = Q.races ? `<h3 class="s">ペース：予想と実際</h3>${paceOne('芝')}${paceOne('ダ')}<p class="sub">実際＝後半3F−前半3F を、芝ダ×距離帯ごとに3等分した区切りで分けたもの。当てずっぽうなら約33%。</p>` : '';
  // 厩舎コメント
  const F = C.found || [];
  const found = '<h3 class="s">厩舎コメント：見えてきたこと</h3>' + (F.length ? `<div class="tw"><ul class="lst stl">${F.slice(0, 10).map(f => { const d = Math.round((f.r - f.e) * 10) / 10;
    return `<li><b>${esc(f.f)}：${esc(f.lab)}</b>：${f.n.toLocaleString()}頭・3着内 ${f.r.toFixed(1)}%（見込み ${f.e.toFixed(1)}%）<b class="${d > 0 ? 'plus' : 'minus2'}">${d > 0 ? '+' : ''}${d.toFixed(1)}</b></li>`; }).join('')}</ul></div>` : '<p class="sub">まだありません。</p>') +
    '<p class="sub">全期間で偶然では出にくい差（|z|≥3）があり、年ごとの向きが4分の3以上そろうもの。</p>';
  const fl = C.fields || [], cf = fl.find(x => x.id === S.s2F) || fl[0];
  const yr = r => yrs.map(y => r.yr && r.yr[y] && r.yr[y][1] != null ? `${y.slice(2)}年 ${r.yr[y][1].toFixed(2)}` : '').filter(Boolean).join('・');
  const cmt = cf ? '<h3 class="s">厩舎コメント（東スポの分類）× 結果</h3>' + `<select id="s2F" class="stsel" aria-label="分類">${fl.map(x => `<option value="${esc(x.id)}"${x === cf ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select>` + seg +
    `<div class="tw"><div class="scroll"><table class="st2 stt">${stHead('分類')}${(cf.rows || []).map(r => stRow(esc(r.lab), r.p ? r.p[pop] : null)).join('')}</table></div></div>` +
    fold('s2.yr', '年ごと（実際÷見込み）', '', `<ul class="lst">${(cf.rows || []).map(r => `<li><b>${esc(r.lab)}</b><span class="sub">${yr(r) || '-'}</span></li>`).join('')}</ul><p class="sub">1より大きいとオッズより走った（全部の人気）。</p>`) +
    `<p class="sub">分類は記事の文から付けたもの（文そのものは使っていません）。${s.minN || 30}頭より少ない組は出していません。</p>` : '';
  const W = C.warn || {}, w1 = W['1'] || {}, w0 = W['0'] || {};
  const warn = w1.all ? '<h3 class="s">人気馬（1〜3番人気）の危ないサイン</h3>' + `<div class="tw"><div class="scroll"><table class="st2 stt">${stHead('厩舎コメント')}${stRow('状態の不安・慎重・弱気のどれか', w1.all)}${stRow('どれもなし', w0.all)}${w1.recent ? stRow('直近8週 サインあり', w1.recent) : ''}</table></div></div>` : '';
  // 調教
  const tr = T.tr || {}, n28 = T.n28 || {}, f28 = T.f28 || {};
  const train = T.horses ? `<h3 class="s">調教 × 結果（${md(T.from)}〜・${T.days}日）</h3>` + seg +
    `<div class="tw"><div class="scroll"><table class="st2 stt">${stHead('調教の点')}${(T.bins || []).map(b => stRow(esc(b), (tr[b] || {})[pop])).join('')}</table></div></div>` +
    `<div class="tw"><div class="scroll"><table class="st2 stt">${stHead('28日の調教の本数')}${(T.n28bins || []).map(b => stRow(esc(b), (n28[b] || {})[pop])).join('')}</table></div></div>` +
    (T.f28bins ? `<div class="tw"><div class="scroll"><table class="st2 stt">${stHead('28日の速い追い切り')}${T.f28bins.map(b => stRow(esc(b), (f28[b] || {})[pop])).join('')}</table></div></div>` : '') +
    '<p class="sub">保存した予想に入っている調教の点で数えています（2026/9から。開催ごとに増えます）。10頭より少ない組は「-」。</p>' : '';
  return head + pos + pace + train + found + cmt + warn;
}
// ============ パドックの勉強ノート（2026/10/11 ご要望：競馬場・天気・季節などで見るべき内容が変わるかもしれない。これから勉強していく） ============
// 家のPCが開催のあとに全部のパドック診断と結果から数え直す（improve/pdkstudy.json）。表示だけで、予想・買い目には入れない
const ST_TH = { top: 'パドック上位', mid: 'パドック中', bot: 'パドック下位' };
function stCtxName(st, c) {
  if (c === 'all:全部') return '全部';
  const [g, v] = c.split(/:(.*)/s), G = (st.ctx || []).find(x => x.id === g);
  return `${G ? G.name : g} ${v}`;
}
function stDiffTd(v, small) {   // v＝[頭数, 実際%, 見込み%, z, 単勝回収%, 複勝回収%, 印]
  if (!v) return '<td class="stn">-</td>';
  const d = Math.round((v[1] - v[2]) * 10) / 10, c = Math.abs(v[3]) >= 2 ? (d > 0 ? 'stp' : 'stm') : 'stn';
  return `<td class="${c}"><b>${d > 0 ? '+' : ''}${d.toFixed(1)}</b>${small ? `<small>${v[0]}頭</small>` : ''}${v[6] === 2 ? '<span class="stF">見えてきた</span>' : v[6] === 1 ? '<span class="stT">傾向</span>' : ''}</td>`;
}
const stRow = (lab, v) => `<tr><td>${lab}</td>${v ? `<td>${v[0]}</td><td>${v[1].toFixed(1)}%</td><td>${v[2].toFixed(1)}%</td>` : '<td>-</td><td>-</td><td>-</td>'}${stDiffTd(v)}</tr>`;
const stHead = first => `<tr><th>${first}</th><th>頭数</th><th>3着内</th><th>見込み</th><th>差</th></tr>`;
function stItem(st, f) {
  const d = Math.round((f.r - f.e) * 10) / 10;
  return `<li><b>${esc(stCtxName(st, f.c))}・${esc(f.name)}</b>：${f.n}頭・3着内 ${f.r.toFixed(1)}%（見込み ${f.e.toFixed(1)}%）<b class="${d > 0 ? 'plus' : 'minus2'}">${d > 0 ? '+' : ''}${d.toFixed(1)}</b>${f.tan != null ? `<span class="sub">　単勝回収 ${f.tan}%・複勝回収 ${f.fuku}%</span>` : ''}</li>`;
}
function studyHtml(st) {
  if (!st || !st.cells) return '<p class="empty">まだ勉強ノートがありません。家のPCで GATE IN を新しくしたあと、開催が終わってから自動で作ります（パドック診断の過去分を足したときも作り直します）。</p>';
  const md = s => s ? `${s.slice(0, 4)}/${+s.slice(4, 6)}/${+s.slice(6, 8)}` : '';
  const signs = st.signs || [], C = st.cells || {};
  const head = `<div class="tw stbox"><div class="sth">パドック診断 <b>${st.horses.toLocaleString()}頭</b>（${st.days}日・${st.races}R）と結果を、開催のあとに数え直しています。<br>${md(st.from)}〜${md(st.to)}・${esc(st.at || '')} 作成</div>` +
    `<p class="sub">見込み＝単勝オッズから出した3着内の確率（みんなの評価）。差が＋の見え方は、オッズより走っている。たくさんの組（${st.tests}組）を比べているので、偶然でも±2〜3ポイントの差はよく出ます。「見えてきた」は偶然の分を差し引いても残ったものだけです。予想・買い目には入れていません。</p></div>`;
  const F = st.found || [], T = st.trend || [];
  const found = `<h3 class="s">見えてきたこと</h3>` + (F.length ? `<div class="tw"><ul class="lst stl">${F.slice(0, 12).map(f => stItem(st, f)).join('')}</ul></div>` :
    '<p class="sub">まだありません。数が増えて、偶然では説明できない差が出たら、ここに出ます。</p>');
  const trend = T.length ? fold('st.trend', '傾向（まだ偶然かもしれない）', `${Math.min(T.length, 8)}件`, `<ul class="lst stl">${T.slice(0, 8).map(f => stItem(st, f)).join('')}</ul><p class="sub">偶然でも出る大きさの差です。数が増えても残るかを見ていきます。</p>`, true) : '';
  // 条件で見る／見え方で見る
  const ctxOpts = (st.ctx || []).map(g => {
    const vs = g.vals.filter(v => C[`${g.id}:${v}`]);
    return vs.length ? `<optgroup label="${esc(g.name)}">${vs.map(v => `<option value="${esc(g.id + ':' + v)}"${S.stCtx === g.id + ':' + v ? ' selected' : ''}>${esc(g.id === 'all' ? '全部' : v)}</option>`).join('')}</optgroup>` : '';
  }).join('');
  let grpPrev = '';
  const byCtx = () => {
    const c = C[S.stCtx] ? S.stCtx : 'all:全部', cs = C[c] || {}, b = (st.base || {})[c];
    const rows = signs.filter(x => cs[x.id]).map(x => { const g = x.grp !== grpPrev ? `<tr class="grp"><td colspan="5">${esc(x.grp)}</td></tr>` : ''; grpPrev = x.grp; return g + stRow(esc(x.name), cs[x.id]); }).join('');
    return `<select id="stCtx" class="stsel" aria-label="条件">${ctxOpts}</select>` +
      `<div class="tw"><div class="scroll"><table class="st2 stt">${stHead('見え方')}${b ? `<tr class="sum"><td>この条件の全部の馬</td><td>${b[0]}</td><td>${b[1].toFixed(1)}%</td><td>${b[2].toFixed(1)}%</td>${stDiffTd(b)}</tr>` : ''}${rows || '<tr><td colspan="5">数が足りません</td></tr>'}</table></div></div>`;
  };
  const bySign = () => {
    const sg = signs.find(x => x.id === S.stSign) || signs[0];
    const opts = signs.map(x => `<option value="${esc(x.id)}"${x.id === sg.id ? ' selected' : ''}>${esc(x.grp)}：${esc(x.name)}</option>`).join('');
    const rows = (st.ctx || []).map(g => {
      const vs = g.vals.filter(v => (C[`${g.id}:${v}`] || {})[sg.id]);
      if (!vs.length) return '';
      return (g.id === 'all' ? '' : `<tr class="grp"><td colspan="5">${esc(g.name)}</td></tr>`) + vs.map(v => stRow(esc(g.id === 'all' ? '全部' : v), C[`${g.id}:${v}`][sg.id])).join('');
    }).join('');
    return `<select id="stSign" class="stsel" aria-label="見え方">${opts}</select><div class="tw"><div class="scroll"><table class="st2 stt">${stHead('条件')}${rows || '<tr><td colspan="5">数が足りません</td></tr>'}</table></div></div>`;
  };
  const look = `<h3 class="s">条件ごとに見る</h3><div class="seg"><button type="button" data-stmode="ctx" class="${S.stMode === 'ctx' ? 'on' : ''}">条件を選ぶ</button><button type="button" data-stmode="sign" class="${S.stMode === 'sign' ? 'on' : ''}">見え方を選ぶ</button></div>` +
    (S.stMode === 'sign' ? bySign() : byCtx()) + `<p class="sub">差＝3着内の実際−見込み（ポイント）。色は偶然では出にくい大きさ（緑＝オッズより走る・赤＝走らない）。${st.minN}頭より少ない組は出していません。</p>`;
  // 人気とパドック
  const PB = ['1〜3番人気', '4〜6番人気', '7〜9番人気', '10〜12番人気', '13番人気以下'], pv = (p, t) => ((st.pop || []).find(x => x.pop === p && x.th === t) || {}).v;
  const pop = `<div class="tw"><div class="scroll"><table class="st2 stt"><tr><th>人気</th><th>パドック上位</th><th>中</th><th>下位</th></tr>${PB.map(p => `<tr><td>${p}</td>${['top', 'mid', 'bot'].map(t => stDiffTd(pv(p, t), true)).join('')}</tr>`).join('')}</table></div></div>` +
    '<p class="sub">同じレースの結果。パドックの位置はレースの中の3等分（同じ点で並んだ馬は、並んだ順位の真ん中で数えます）。</p>';
  // 次走
  const NX = [['全部', ''], ['3着内', ''], ['3着内', 'top'], ['3着内', 'bot'], ['激走', ''], ['激走', 'top'], ['激走', 'bot'], ['凡走', ''], ['凡走', 'top'], ['凡走', 'bot']];
  const NXN = { '全部': '全部の馬', '3着内': '3着内', '激走': '激走', '凡走': '凡走' };
  const nv = (k, t, c) => { const v = (st.next || {})[`${k}|${t}|${c}`]; return v && v[0] >= 15 ? v : null; };
  const nxt = `<div class="tw"><div class="scroll"><table class="st2 stt"><tr><th>前走</th><th>次走 全部</th><th>同級</th><th>昇級</th><th>降級</th></tr>${NX.map(([k, t]) => `<tr><td>${esc(NXN[k])}${t ? `・${ST_TH[t]}` : ''}</td>${['', '同級', '昇級', '降級'].map(c => stDiffTd(nv(k, t, c), true)).join('')}</tr>`).join('')}</table></div></div>` +
    '<p class="sub">パドック診断のあったレースの、次の出走の3着内（実際−見込み）。激走＝6番人気以下で3着内、凡走＝3番人気以内で6着以下。クラスは前走→次走で同じ・上がった・下がった。15頭より少ない組は「-」。</p>';
  // 同じ馬の流れ
  const fl = st.flow || {}, its = Object.entries(fl.items || {}).map(([k, v]) => `${esc(k)} ${v.r >= 0 ? '+' : ''}${v.r.toFixed(2)}`).join('・');
  const rep = (fl.repeat || []).slice(0, 8).map(x => `<li><b>${esc(x.name)}</b>：前回あった馬は今回も ${x.again}%（全体 ${x.base}%・${x.lift}倍）<span class="sub">　${x.n}頭</span></li>`).join('');
  const flow = `<div class="tw stbox"><div class="sth">同じ馬を続けて診断できた <b>${(fl.pairs || 0).toLocaleString()}組</b></div>` +
    `<p class="sub">パドックの順位（レースの中の位置）の、前回と今回の相関 <b>${fl.rankR != null ? (fl.rankR >= 0 ? '+' : '') + fl.rankR.toFixed(2) : '-'}</b>（1に近いほど、同じ馬は毎回同じような評価）。項目ごと：${its || '-'}</p>` +
    (rep ? `<div class="sth">くり返しやすいサイン（その馬のくせ）</div><ul class="lst stl">${rep}</ul>` : '') + '</div>';
  // 人気とパドックの差の大きさ（2026/10/11 ご要望：差が少ない馬は安定する？極端な差はリスク？）
  const GT = st.gapT || {}, gpop = (st.gapP || []).find(x => x.id === S.stPop) ? S.stPop : 'all';
  const GR = [['S', '', 'ほぼ同じ（差2以内）'], ['M3', 'up', '差3〜5・パドックが上'], ['M3', 'dn', '差3〜5・パドックが下'], ['M6', 'up', '差6〜8・パドックが上'], ['M6', 'dn', '差6〜8・パドックが下'], ['L', 'up', '差9以上・パドックが上'], ['L', 'dn', '差9以上・パドックが下']];
  const devTd = v => {   // 着順のぶれ：人気の順番からのずれを、同じ人気・同じくらいの頭数の馬と比べた差（−なら安定）
    if (!v || v[8] == null) return '<td class="stn">-</td>';
    const c = Math.abs(v[8]) >= 2 * (v[9] || 0) && v[9] ? (v[8] < 0 ? 'stp' : 'stm') : 'stn';
    return `<td class="${c}"><b>${v[8] > 0 ? '+' : ''}${v[8].toFixed(2)}着</b><small>平均${v[7].toFixed(2)}着</small></td>`;
  };
  const gRows = GR.map(([b, d, nm]) => { const v = GT[`${b}|${d}|${gpop}`]; return v && v[0] >= 20 ? `<tr><td>${nm}</td>${stDiffTd(v, true)}${devTd(v)}<td>${v[5] != null ? v[5] + '%' : '-'}</td></tr>` : ''; }).join('');
  const PC = st.pdkCoef, pcTxt = PC ? (Math.abs(PC.pdk) < 2 * PC.se ? '今は0と区別がつきません（パドックの順位は、人気以上に着順を言い当てていない）' : PC.pdk > 0 ? 'パドックの順位が良い馬ほど、人気から見込むより着順が良い' : 'パドックの順位が良い馬ほど、人気から見込むより着順が悪い') : '';
  const gap = gRows ? `<div class="seg">${(st.gapP || []).map(x => `<button type="button" data-stpop="${esc(x.id)}" class="${x.id === gpop ? 'on' : ''}">${esc(x.name)}</button>`).join('')}</div>` +
    `<div class="tw"><div class="scroll"><table class="st2 stt"><tr><th>人気とパドック</th><th>3着内の差</th><th>着順のぶれ</th><th>複勝回収</th></tr>${gRows}</table></div></div>` +
    '<p class="sub">差＝人気の順番−パドックの順位。3着内の差＝実際−見込み。着順のぶれ＝着順が人気の順番からどれだけ離れたかを、同じ人気・同じくらいの頭数の馬と比べた差（−なら安定・＋ならぶれやすい。緑・赤は偶然では出にくい大きさ）。差の大きい馬は頭数の多いレースに多いので、そのまま比べるとぶれが大きく見えます。20頭より少ない組は出していません。</p>' +
    (PC ? `<p class="sub">人気を考えに入れたうえで、パドックの順位が着順を言い当てる強さ：<b>${PC.pdk > 0 ? '+' : ''}${PC.pdk.toFixed(3)}</b>（±${PC.se.toFixed(3)}・${PC.n.toLocaleString()}頭）。${pcTxt}。</p>` : '') : '';
  // 人気馬なのにパドック下位：理由ごと（2026/10/11 ご提案：人気馬を下にしたのに来るなら、チャカつきか気合いかを見極める）
  const LF = (st.lowFav || {})[S.stLow] || {}, lrows = (LF['全部'] ? `<tr class="sum"><td>人気馬 全部</td>${stDiffTd(LF['全部'], true)}<td>${LF['全部'][5] ?? '-'}%</td></tr>` : '') +
    (LF['下位'] ? `<tr><td><b>パドック下位</b></td>${stDiffTd(LF['下位'], true)}<td>${LF['下位'][5] ?? '-'}%</td></tr>` : '') +
    (st.lowReasons || []).filter(k => LF[k] && LF[k][0] >= 15).map(k => `<tr><td>　理由：${esc(k)}</td>${stDiffTd(LF[k], true)}<td>${LF[k][5] ?? '-'}%</td></tr>`).join('');
  const lowFav = LF['全部'] ? `<div class="seg"><button type="button" data-stlow="1-3" class="${S.stLow === '1-3' ? 'on' : ''}">1〜3番人気</button><button type="button" data-stlow="1-5" class="${S.stLow === '1-5' ? 'on' : ''}">1〜5番人気</button></div>` +
    `<div class="tw"><div class="scroll"><table class="st2 stt"><tr><th>人気馬</th><th>3着内の差</th><th>複勝回収</th></tr>${lrows}</table></div></div>` +
    '<p class="sub">パドック下位＝レースの中で下位1/3、か人気より6つ以上下。理由はパドックの点が下がった項目（1頭に複数あれば、それぞれで数えます）。差＝3着内の実際−見込み。</p>' : '';
  // テンションの見分け：気合い寄り／落ち着かない寄り
  const TS = (st.tens || {})[S.stTp] || (st.tens || {}).all || {};
  const tsRows = (st.tensN || []).filter(t => TS[t.id] && TS[t.id][0] >= 20).map(t => `<tr><td>${esc(t.name)}</td>${stDiffTd(TS[t.id], true)}<td>${TS[t.id][4] ?? '-'}%</td><td>${TS[t.id][5] ?? '-'}%</td></tr>`).join('');
  const tens = tsRows ? `<div class="seg">${(st.gapP || []).map(x => `<button type="button" data-sttp="${esc(x.id)}" class="${x.id === S.stTp ? 'on' : ''}">${esc(x.name)}</button>`).join('')}</div>` +
    `<div class="tw"><div class="scroll"><table class="st2 stt"><tr><th>テンション</th><th>3着内の差</th><th>単勝回収</th><th>複勝回収</th></tr>${tsRows}</table></div></div>` +
    '<p class="sub">気合い寄り＝テンション+1でも、制御（綱）と首の使い方がふつう以上で物見なし。落ち着かない寄り＝綱が張る・首が固い・物見のどれか。いまのAIは+2を付けるとき、ほぼ必ず制御か首も下げるので、+2の中では「気合い」と「チャカつき」をまだ分けられません。</p>' : '';
  // 見比べと1頭ずつ（同じ馬で、2つの見方のどちらが結果に合うか）
  const TW = st.two || {}, twRows = signs.filter(x => TW[x.id] && (TW[x.id][0] || TW[x.id][1])).map(x => `<tr><td>${esc(x.name)}</td>${stDiffTd(TW[x.id][0] && TW[x.id][0][0] >= st.minN ? TW[x.id][0] : null, true)}${stDiffTd(TW[x.id][1] && TW[x.id][1][0] >= st.minN ? TW[x.id][1] : null, true)}</tr>`).join('');
  const two = twRows ? `<div class="tw"><div class="scroll"><table class="st2 stt"><tr><th>見え方</th><th>見比べ</th><th>1頭ずつ</th></tr>${twRows}</table></div></div>` +
    `<p class="sub">同じ馬（${(st.twoN || 0).toLocaleString()}頭）を、全馬を並べて見比べた値（点数はこちら）と、1頭ずつ見た値で比べたもの。差＝3着内の実際−見込み。どちらの見方が結果に合うかを見ていきます。</p>` : '';
  // 進み具合
  const H = (st.hist || []).slice(-8).reverse();
  const hist = H.length ? `<div class="tw"><div class="scroll"><table class="st2 stt"><tr><th>作った時</th><th>日数</th><th>頭数</th><th>見えてきた</th></tr>${H.map(h => `<tr><td>${esc(h.at || '')}</td><td>${h.days}</td><td>${(h.horses || 0).toLocaleString()}</td><td>${h.found}件</td></tr>`).join('')}</table></div></div>` : '';
  return head + found + trend + look +
    fold('st.pop', '人気とパドック', '', pop) + (gap ? fold('st.gap', '人気とパドックの差の大きさ', '', gap) : '') +
    (lowFav ? fold('st.low', '人気馬なのにパドック下位（理由ごと）', '', lowFav) : '') + (tens ? fold('st.tens', 'テンションの見分け（気合い寄り・落ち着かない寄り）', '', tens) : '') + fold('st.next', '次走（前走の形 × クラスの変わり方）', '', nxt) + fold('st.flow', '同じ馬の流れ', '', flow) +
    (two ? fold('st.two', '見比べと1頭ずつ、どちらが合うか', '', two) : '') + (hist ? fold('st.hist', '勉強の進み具合', '', hist) : '');
}
$('#rvDay').addEventListener('change', e => { S.rvDay = e.target.value; renderReview(); });
function kpiHtml(K, lab) {   // 着順の当たり具合：オッズなしの見立て・最終の予想・人気順
  if (!K || !K.order) return '';
  const O = K.order, cols = [['mitate', '見立て'], ['final', '最終'], ['ninki', '人気順']].filter(([k]) => O[k]);
  if (!cols.length) return '';
  const row = (name, f, fmt, lower) => {
    const vs = cols.map(([k]) => f(O[k])), b = lower ? Math.min(...vs) : Math.max(...vs);
    return `<tr><td>${name}</td>${vs.map(v => `<td>${v === b && cols.length > 1 ? `<b class="plus">${fmt(v)}</b>` : fmt(v)}</td>`).join('')}</tr>`;
  };
  return `<h3 class="s">着順の当たり具合（${lab}・${O[cols[0][0]].n}R）</h3>
    <div class="tw"><table class="st2"><tr><th></th>${cols.map(([, t]) => `<th>${t}</th>`).join('')}</tr>` +
    row('順位の相関', o => o.sp, v => v.toFixed(2)) + row('着順のずれ', o => o.mae, v => v.toFixed(2) + '着', true) +
    row('上位3頭→3着内', o => o.in3, v => v.toFixed(2) + '頭') + row('上位5頭→掲示板', o => o.in5, v => v.toFixed(2) + '頭') +
    row('1番手の勝率', o => o.win, P) + row('1番手の3着内', o => o.top3, P) + row('1番手の大敗', o => o.big, P, true) + `</table></div>` +
    '<p class="sub">見立て＝オッズを使わない能力モデル。最終＝締切前のオッズと検証を入れた予想。太字はその行でいちばん良いもの。</p>';
}
function trackHtml(T, lab) {   // 表示した的中率・回収率と、実際（実際に買ったレースの積み上げ）
  if (!T) return '';
  const rows = [];
  const add = (name, x) => { if (!x || !x.n) return; rows.push(`<tr><td>${name}</td><td>${x.n}</td><td>${P(x.estHit / x.n)}</td><td><b>${P(x.hit / x.n)}</b></td><td>${x.estCost ? P(x.estRet / x.estCost) : '-'}</td><td class="${cls(x.ret - x.cost)}"><b>${x.cost ? P(x.ret / x.cost) : '-'}</b></td></tr>`); };
  for (const [t, x] of Object.entries(T.W || {})) add(`W ${esc(x.name || t)}`, x);
  if (Object.keys(T.W || {}).length > 1) add('W 合計', T.Wall);
  add('複勝転がし', T.K);
  if (!rows.length) return '';
  return `<h3 class="s">表示した数字と実際（${lab}）</h3><div class="tw"><div class="scroll"><table class="st2"><tr><th></th><th>R</th><th>的中<br>表示</th><th>的中<br>実際</th><th>回収<br>表示</th><th>回収<br>実際</th></tr>${rows.join('')}</table></div></div>` +
    '<p class="sub">実際に買ったレースで、買う前に表示していた「当たる見込み・推定回収率」と、実際の結果を並べています。これからの数字が積み上がるほど確かになります。</p>';
}
function pdkHtml(T, lab) {   // パドックの点と結果（予想の3着内率と比べて来たか）
  if (!T || !Object.keys(T).length) return '';
  const order = ['上位（1〜3位）', '中くらい', '下位', 'A', 'B', 'C', 'D'];
  const rows = Object.entries(T).sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0])).map(([k, x]) => `<tr><td>${esc(k)}</td><td>${x.n}</td><td>${P(x.pred)}</td><td><b>${P(x.top3)}</b></td><td class="${cls(x.top3 - x.pred)}">${x.top3 - x.pred >= 0 ? '+' : ''}${Math.round((x.top3 - x.pred) * 100)}</td></tr>`).join('');
  return `<h3 class="s">パドック診断と結果（${lab}）</h3><div class="tw"><table class="st2"><tr><th>パドック</th><th>頭数</th><th>予想の3着内</th><th>実際</th><th>差</th></tr>${rows}</table></div>` +
    '<p class="sub">パドックの点が良かった馬が、予想の3着内率より来たかどうか。予想にはまだ入れていません。積み上がって差がはっきりしたら、予想に入れるかを決めます。</p>';
}
function wShHtml(W, lab, day) {   // 勝負レースW「好調な日に伸ばしていたら」（記録だけ・買い方は変えない。2026/10/11 ご提案）
  if (!W) return '';
  const e = W.ext || {}, d = W.dbl || {};
  const row = (nm, x) => { const pm = (x.ret || 0) - (x.cost || 0); return `<tr><td>${nm}</td><td>${x.n || 0}</td><td>${yen(x.cost || 0)}</td><td>${yen(x.ret || 0)}</td><td class="${cls(pm)}">${sgn(pm)}</td></tr>`; };
  return `<h3 class="s">W：好調な日に伸ばしていたら（${lab}・記録だけ）</h3><div class="tw"><div class="scroll"><table class="st2"><tr><th></th><th>R</th><th>投資</th><th>払戻</th><th>収支</th></tr>` +
    `${row('レースを足していたら', e)}${row('次のWを2倍にしていたら', d)}</table></div></div>` +
    `<p class="sub">その時点で確定していたWのプラスの範囲でだけ（外れても今日はプラスのまま）。足す＝上限（1日5R）で見送ったレースを1日3Rまで。2倍＝増やした分だけの投資と払戻。${day && W.cand != null ? `この日に上限で見送ったレース ${W.cand}R。` : W.days ? `${W.days}日分。` : ''}過去4年の試算：足す −8.7万円・2倍 +2.0万円。買い方は変えていません。</p>`;
}
// プランの反省会（2026/10/24 ユーザー「反省会の買い目分析はWだけじゃなくてD3や核D，AI×D3もしっかりしてください」）：家のPCの反省会（planrev.py）の数。
//   決め方どおり＝その日の全部のレースに自動投票の決め方を当てはめた分（買わなかったプランも）・線のすぐ下／1日の数で外れ＝もし買っていたら（決め方は変えない）
const PR_PL = [['Y', 'アプリ×AI'], ['L', '低自信ワイド'], ['T', '低自信3連複'], ['D3', '組D3'], ['K', 'D3核'], ['AX', 'AI×D3'], ['AD', 'AI×D']];   // アプリ×AI：2026/10/31 夜
function planRevHtml(P, lab) {
  if (!P || !P.sum) return '';
  const c = s => s && s.n ? `${s.n}R ${s.hit}的中<br><b class="${cls(s.ret - s.cost)}">${s.cost ? Math.round(s.ret / s.cost * 100) : 0}%</b>` : '-';
  const goal = s => { if (!s || !s.n) return '-'; const r = s.hit / s.n, need = s.cost / s.n * 1.5, per = s.hit ? s.ret / s.hit : 0;   // 目標 2/3（レースの的中）と負けない線（当たり1回の平均が 1R の投資の1.5倍）
    return `<b class="${r >= 2 / 3 - 1e-9 ? 'plus' : 'minus'}">${s.hit}/${s.n}（${Math.round(r * 100)}%）</b><br><span class="sub">1回 ${s.hit ? yen(Math.round(per)) : '-'}<br>線 ${yen(Math.round(need))}${s.hit ? (per >= need ? ' 越え' : ' 届かず') : ''}</span>`; };
  const rows = PR_PL.filter(([id]) => P.sum[id]).map(([id, nm]) => { const s = P.sum[id];
    return `<tr><td>${nm}</td><td>${c(s.bought)}</td><td>${c(s.rule)}</td><td>${goal(s.rule)}</td><td>${c(s.near)}</td><td>${c(s.cap)}</td><td>${s.cut && s.cut.n ? `${s.cut.hit}/${s.cut.n}` : '-'}</td></tr>`; }).join('');
  const A = P.ai || {}, R = P.refresh || {};
  return `<h3 class="s">プランの答え合わせ（${esc(lab)}${P.days ? `・${P.days}日` : ''}）</h3><div class="tw"><div class="scroll"><table class="st2"><tr><th>プラン</th><th>買った</th><th>決め方どおり</th><th>目標 2/3</th><th>線のすぐ下</th><th>1日の数で外れ</th><th>線で外したワイド</th></tr>${rows}</table></div></div>` +
    `<p class="sub">${A.n ? `AI（判断に間に合った${A.n}R）：○を変えた${A.chg2}R（3着内 AI ${A.ai2in}・アプリ ${A.app2in}）・中位の3着内 AI ${A.aiMidIn}・アプリ ${A.appMidIn}（${A.midN}R）。` : ''}${A.late ? `自信80%以上で AI が判断に間に合わない ${A.late}R。` : ''}${R.n ? `締切直前のオッズの取り直し ${R.done}/${R.n}R。` : ''}決め方どおり＝決め方をそのまま当てはめた分（買わなかったプランも）。目標 2/3＝決め方どおりのレースの3つに2つで何か当てる。当たり1回の平均（1回）が 1R の投資の1.5倍（線）以上なら負けません。線のすぐ下・1日の数で外れ＝もし買っていたら（決め方は変えません）。</p>` + planYomiM(P);
}
// 線ぎめの材料と読みの外れ方（2026/10/24 夜 ユーザー「このあたりもラインぎめの材料としても使えるかもしれないですね　読みと何が外れてたのかも」）。家のPCの反省会（planrev.py）の band・parts・yomi
const PR_BANDS = [['b85', '85%以上', 0.85], ['b80', '80〜85%', 0.80], ['b75', '75〜80%', 0.75], ['b70', '70〜75%', 0.70], ['b65', '65〜70%', 0.65], ['b00', '65%未満', 0]];
const PR_LINE = { Y: 0.70, D3: 0.8, K: 0.7, AX: 0.8, AD: 0.8 };
function planYomiM(P) {
  if (!P || !P.sum) return '';
  const S = P.sum, Y = P.yomi || {}, PT = P.parts || {}, ids = PR_PL.filter(([id]) => S[id] && Object.keys(S[id].band || {}).length);
  const roi = s => s && s.cost ? Math.round(s.ret / s.cost * 100) + '%' : '-';
  const c = s => s && s.n ? `${s.n}R ${s.hit}的中<br><b class="${cls(s.ret - s.cost)}">${roi(s)}</b>` : '-';
  let h = '';
  if (ids.length) h += `<h3 class="s">自信の高さごと：もし全部買っていたら</h3><div class="tw"><div class="scroll"><table class="st2"><tr><th>自信</th>${ids.map(([id, nm]) => `<th>${nm}<br><small>線 ${Math.round(PR_LINE[id] * 100)}%</small></th>`).join('')}<th>◎が4着以下</th></tr>` +
    PR_BANDS.map(([b, lab, lo]) => { const g = ((Y.app || {}).band || {})[b], n = g ? g.A + g.B + g.C : 0;
      return `<tr><td>${lab}</td>${ids.map(([id]) => `<td${lo >= PR_LINE[id] - 1e-9 ? ' style="background:var(--chip)"' : ''}>${c((S[id].band || {})[b])}</td>`).join('')}<td>${n ? `${g.A}/${n}` : '-'}</td></tr>`; }).join('') +
    `</table></div></div><p class="sub">選ばなかったレースも、判断のときの買い目を買っていたら（新馬戦を除く）。色の付いた所が今の決め方の内。線は日数がたまってから、1年の作り直しと見比べて決めます。</p>`;
  const pc = (x, xx) => x && x.n ? `${x.hit}/${x.n}回<br><b class="${cls(x.ret - x.cost)}">${roi(x)}</b>${xx && xx.n ? `<br><small>3倍以上 ${xx.hit}/${xx.n}・${roi(xx)}</small>` : ''}` : '-';
  if (PT.app && PT.app.w1 && PT.app.w1.n) h += `<h3 class="s">買い目の部分ごと</h3><div class="tw"><div class="scroll"><table class="st2"><tr><th>部分</th><th>アプリの印</th><th>AI の印</th></tr>` +
    [['w1', '◎-○'], ['w2', '◎-▲'], ['w3', '◎-中位<br><small>AI は☆</small>'], ['s3', '3連複<br><small>800円</small>']].map(([k, lab]) => `<tr><td>${lab}</td><td>${pc(PT.app[k], PT.app[k + 'x'])}</td><td>${pc((PT.ai || {})[k], (PT.ai || {})[k + 'x'])}</td></tr>`).join('') +
    `</table></div></div><p class="sub">全部のレース（新馬戦を除く）で、ワイドを500円ずつ・3連複 ◎○→3〜6番手を800円買っていたら。倍率の線で外した組も入れています。</p>`;
  const yl = (y, lab) => y && (y.A + y.B + y.C) ? `<tr><td>${lab}</td><td>${y.A}</td><td>${y.B}</td><td>${y.C}</td><td>${y.r46}・${y.ana}・${y.low}</td></tr>` : '';
  if (Y.app && (Y.app.A + Y.app.B + Y.app.C)) h += `<h3 class="s">読みの外れ方</h3><div class="tw"><div class="scroll"><table class="st2"><tr><th>印</th><th>◎が<br>4着以下</th><th>相手が<br>来ない</th><th>◎と<br>相手</th><th>ほかに来た馬<br><small>4〜6番手・人気薄・人気なのに低く</small></th></tr>${yl(Y.app, 'アプリ')}${yl(Y.ai, 'AI')}</table></div></div>` +
    `<p class="sub">◎が4着以下／◎は来たが ○▲中位 が来ない／◎と相手が来た（新馬戦を除く）。ほかに来た馬＝◎○▲中位 以外で3着内に来た馬（アプリの並びの4〜6番手・7番手以下の人気薄・7番手以下なのに5番人気以内）。</p>`;
  return h;
}
function planRacesM(P) {
  const rows = (P && P.races) || [];
  const pick = rows.filter(r => PR_PL.some(([id]) => { const p = (r.plans || {})[id]; return p && (p.why == null || (p.bought || []).length); }));
  const yw = yWouldM(rows);
  if (!pick.length) return yw;
  return `<h3 class="s">プランで選んだレース（${pick.length}R）</h3><div class="tw">` + pick.map(r => {
    const ps = PR_PL.map(([id, nm]) => { const p = (r.plans || {})[id]; if (!p || p.why != null) return ''; const bt = (p.bought || []).length;
      const hits = (p.legs || []).filter(l => l.p).map(l => `${TJ[l.t] || l.t} ${l.k}`).join('・');
      const cutHit = (p.cut || []).filter(l => l.p).map(l => `${TJ[l.t] || l.t} ${l.k}`).join('・');
      return `<div>${nm} ${p.nth}R目${p.add ? `・<b>${p.ses ? (SES_J[p.ses] || '') + 'の' : ''}追加${p.add}</b><span class="sub">（その時の${p.ses === 'am' ? '午前の' : ''}収支 ${sgn(+p.ypl || 0)}）</span>` : ''}${bt ? '（買った）' : '（記録だけ）'}：${yen(p.cost)}→<b class="${cls(p.ret - p.cost)}">${yen(p.ret)}</b>${hits ? `<span class="sub">（${esc(hits)}）</span>` : ''}${cutHit ? `<span class="sub">　線で外した当たり：${esc(cutHit)}</span>` : ''}</div>`; }).join('');
    return `<div style="margin:6px 0"><b>${esc(r.post || '')} ${esc(r.name)}</b> <span class="sub">${r.confY != null ? `自信（アプリ×AI）${Math.round(r.confY * 100)}%${r.conf != null ? `・旧 ${Math.round(r.conf * 100)}%` : ''}` : `自信 ${r.conf != null ? Math.round(r.conf * 100) : '-'}%（旧いプラン）`}・結果 ${(r.res || []).join('-')}${r.ai ? '' : '・AI 間に合わず'}${r.done === false ? '・直前のオッズ×' : ''}</span>${ps}</div>`; }).join('') + '</div>' + yw;
}
// 読みの反省会（2026/10/31 夜）：オッズなしの読み（アプリ＝能力＋シミュ・能力・シミュ・Sonnet）と人気（市場の基準）。家のPCの反省会（yomirev.py）の数
const YR_M = [['app', 'アプリ（能力＋シミュ）'], ['ml', '能力'], ['sim', 'シミュ'], ['ai', 'Sonnet'], ['pop', '人気（基準）'], ['appV', 'オッズ込み（参考）']];
function yomiRvM(Y, lab) {
  if (!Y || !Y.R || !Object.keys(Y.R).length) return '';
  const pc = (a, b) => b ? Math.round(a / b * 100) + '%' : '-';
  const rows = YR_M.filter(([id]) => Y.R[id] && Y.R[id].n).map(([id, nm]) => { const o = Y.R[id];
    return `<tr><td>${nm}</td><td>${o.n}</td><td>${pc(o.p1, o.n)}<br><small>${o.p1}/${o.n}</small></td><td>${pc(o.c3, o.n * 3)}</td><td>${o.nh ? (o.ll / o.nh).toFixed(3) : '-'}</td></tr>`; }).join('');
  const g = (Y.T || {}).gain || {};
  return `<h3 class="s">読みの反省会（オッズなし・${esc(lab)}・${Y.races || 0}R）</h3><div class="tw"><div class="scroll"><table class="st2"><tr><th>読み</th><th>R</th><th>◎の<br>3着内</th><th>5頭の<br>3着内</th><th>確率の<br>当たり</th></tr>${rows}</table></div></div>` +
    yomiTenM(Y.T || {}) +
    '<p class="sub">5頭の3着内＝上位5頭に入った1〜3着の割合。確率の当たり＝3着内の対数損失（小さいほど良い）。オッズ込みは参考。</p>';
}
function reviewHtml(r, tot) {
  if (!r) return '<p class="empty">読めませんでした</p>';
  const s = r.summary || {}, pk = s.pk || {}, sh = s.shape || {};
  const rows = Object.entries(pk).filter(([k]) => k !== 'santan').map(([k, v]) => ({ k, ...v })).sort((a, b) => (b.ret / (b.cost || 1)) - (a.ret / (a.cost || 1)));
  const top = rows.filter(v => v.k.startsWith('_') && !(v.k === '_koro' && v.buy === false)), rest = rows.filter(v => !v.k.startsWith('_'));   // 記録だけの複勝転がしは出さない（2026/11/3）
  const row = v => `<tr><td>${esc(PK[v.k] || v.k)}${v.k === '_koro' && v.buy === false ? '（記録だけ）' : ''}</td><td>${v.races}</td><td>${v.hit}</td><td>${yen(v.cost)}</td><td>${yen(v.ret)}</td><td class="${cls(v.ret - v.cost)}">${v.cost ? Math.round(v.ret / v.cost * 100) + '%' : '-'}</td></tr>`;
  const all = tot && tot.all, rec = tot && tot.recent;
  return `<div class="cards">
      <div class="card"><div class="k">レース</div><div class="v">${s.races ?? '-'}</div></div>
      <div class="card"><div class="k">本命の3着内</div><div class="v">${s.axisIn3 ?? '-'}/${s.races ?? '-'}</div></div>
      <div class="card"><div class="k">3連複 的中</div><div class="v">${s.hit ?? '-'}</div></div>
      <div class="card"><div class="k">位置取りの当たり</div><div class="v">${sh.posCorr != null ? sh.posCorr.toFixed(2) : '-'}</div></div></div>
    ${yomiRvM(r.yomi, 'この日')}${rec && rec.yomi ? yomiRvM(rec.yomi, '直近8週') : ''}
    ${wxBlockM(r, rec)}
    ${planRevHtml(r.plans, 'この日')}${planRacesM(r.plans)}${rec && rec.plans ? planRevHtml(rec.plans, '直近8週') : ''}
    ${trackHtml(s.track, 'この日')}
    ${rec && rec.track ? trackHtml(rec.track, '直近8週') : ''}
    ${oldRecM(wShHtml(r.wShadow, 'この日', true) + (rec && rec.wShadow ? wShHtml(rec.wShadow, '直近8週') : ''))}
    <h3 class="s">買い方ごとの成績（この日）</h3>
    <div class="tw"><div class="scroll"><table class="st2"><tr><th>買い方</th><th>R</th><th>的中</th><th>購入</th><th>払戻</th><th>回収率</th></tr>${top.map(row).join('')}${rest.length && top.length ? '<tr class="grp"><td colspan="6">予想の買い目を100円ずつ買った場合</td></tr>' : ''}${rest.map(row).join('')}</table></div></div>
    ${pdkHtml(s.paddock, 'この日')}${rec && rec.paddock ? pdkHtml(rec.paddock, '直近8週') : ''}
    ${kpiHtml(s.kpi, 'この日')}
    ${rec && rec.kpi ? kpiHtml(rec.kpi, '直近8週') : ''}
    ${s.miss ? `<h3 class="s">外れた理由</h3><div class="tw"><table class="st2">${Object.entries(s.miss).map(([k, v]) => `<tr><td>${esc(k)}</td><td>${v}R</td></tr>`).join('')}</table></div>` : ''}
    ${all && all.track ? trackHtml(all.track, 'これまで全部') : ''}`;
}

// ============ 設定 ============
function renderSetting() {
  const st = S.status || {}, se = st.settings || {}, sa = st.state || {};
  const types = (se.types || []).map(t => t === 'shobuW' ? '勝負レースW' : PK[t] || t).join('・') || 'なし';
  const plOn = plansOn(se), off = se.closeOffset ?? se.beforeClose;   // プラン（2026/10/24 スマホ版を合わせた）
  const th = storeGet('gatein_theme') || 'auto';
  $('#setting').innerHTML = `<h3 class="s" style="margin-top:4px">自動投票（家のPCの設定）</h3><div class="tw"><table class="kv">
    <tr><td>自動投票</td><td>${se.enabled ? (se.paper ? '<b>ON（買わずに記録だけ）</b>' : '<b class="plus">ON（実際に買う）</b>') : 'OFF'}</td></tr>
    <tr><td>プラン</td><td>${plOn.length ? plOn.map(p => `<b>${esc(p.title)}</b><br><span class="sub">${esc(p.rule)}</span>`).join('<br>') : 'なし'}</td></tr>
    <tr><td>勝負レースWなど</td><td>${esc(types)}</td></tr>
    <tr><td>新馬戦</td><td>買わない</td></tr>
    ${se.korogashi && !se.paper ? '<tr><td>複勝転がし</td><td><b class="plus">買う</b>（1,000円から・1日5R・負けの上限の外）</td></tr>' : ''}
    ${se.planW5 ? `<tr><td>WIN5</td><td>${se.paper || !se.w5_verified ? '<b>記録だけ</b>' : '<b class="plus">買う</b>'}（アプリの WIN5 の買い目・24点まで・1点100円・1レース目の発走の12〜7分前・負けの上限の外）${!se.w5_verified ? '<br><span class="sub">WIN5 の購入テストがまだなので、記録だけです</span>' : ''}</td></tr>` : ''}
    <tr><td>1日の負けの上限</td><td>${se.dayLoss ? yen(se.dayLoss) + '<br><span class="sub">W とプランの合計</span>' : 'なし'}</td></tr>
    <tr><td>判断の時刻</td><td>締切（発走の${off ?? '-'}分前）の約1分40秒前</td></tr>
    <tr><td>いまの状態</td><td>${esc(stateMsg(st, S.D[todayStr()], se) || sa.need || '-')}</td></tr></table></div>
    <p class="sub">設定の変更や購入は家のパソコンだけでできます。この画面からは何も変えません。</p>
    <h3 class="s">表示の色</h3><div class="themes">${THEMES.map(([k, l]) => `<button type="button" data-th="${k}" class="${k === th ? 'on' : ''}">${l}</button>`).join('')}</div>
    <h3 class="s">ログイン</h3><button class="btn ghost" id="signout" type="button">ログアウト</button>
    <p class="sub" style="margin-top:14px">画面の版：${VIEWER_VER}（新しい版は、アプリを閉じて開き直すと入ります）</p>`;   // 版の表示（v70・2026/12/19 20:04 ユーザー「直ってないが」：古い画面のままか見分けられるように）
}
$('#setting').addEventListener('click', e => {
  const b = e.target.closest('button[data-th]');
  if (b) { storeSet('gatein_theme', b.dataset.th); applyTheme(b.dataset.th); renderSetting(); return; }
  if (e.target.closest('#signout')) {
    if (token) fetch('https://oauth2.googleapis.com/revoke?token=' + encodeURIComponent(token), { method: 'POST' }).catch(() => { });
    token = null; started = false; storeSet('gatein_tok', ''); storeSet('gatein_signed', ''); showLogin();
  }
});

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { });
if (!CFG.clientId || CFG.clientId.startsWith('ここに')) { showLogin(); $('#signin').disabled = true; $('#loginMsg').textContent = 'config.js にクライアントIDを入れてください'; }
else initAuth();

// ===================== v49（2026/11/3 資料47 の 13：PC に合わせる。見た目だけ） =====================
// レースの番号のボタン：確定したレースの◎（能力＋シミュの3着内の1番）の着順（PC の左の一覧と同じ）
function honFin(X, k) {
  const r = X.res[k], p = X.pd[k], order = (r && r.order) || [];
  if (!isDone(r) || !order.length || !p || !(p.horses || []).length) return '';
  const i = order.indexOf(+p.horses[0].no), f = i >= 0 ? i + 1 : 0;
  return `<small class="fin${f && f <= 3 ? ' in3' : ''}">◎${f ? f + '着' : '着外'}</small>`;
}
// アプリ×AIの「利益の範囲で追加」（2026/11/2〜）：家のPCの自動投票の今日の数（status.json の state.yx）
function yxLine(X, se, st) {
  const y = st && st.state && st.state.yx;
  if (!y || String(y.date || '') !== X.d || !(se && se.planY)) return '';
  const pend = (y.pend || []).length, Ss = y.ses;
  if (Ss && Ss.am && Ss.pm) {   // 2026/11/23〜 午前・午後（autobet.py の y_state の ses）。午前の追加は午前の収支、午後の追加はその日全体の収支で見る（v53）
    const a = Ss.am, b = Ss.pm, aft = nowMin() >= 720;
    return `<div class="yx"><b>利益の範囲で追加</b>：アプリ×AIの今日の収支 <b class="${cls(+y.pl || 0)}">${sgn(+y.pl || 0)}</b>（払戻が出た分）。` +
      `午前 基本 ${a.nBase || 0}/${a.max ?? 2}R・追加 ${a.nAdd || 0}R（午前の収支 <b class="${cls(+a.pl || 0)}">${sgn(+a.pl || 0)}</b>）・午後 基本 ${b.nBase || 0}/${b.max ?? 2}R・追加 ${b.nAdd || 0}R。` +
      (pend ? `前の追加（${esc(y.pend.join('・'))}）の結果が出るまで、次の追加はしません。`
        : `次の追加は、その時間帯の基本を買い終えてから（自信70%以上が足りないときは、その時間帯の基本の候補が終わってから）、${aft ? '' : `午前は午前の収支が ${sgn(+a.next || 0)} 以上・`}午後はその日全体の収支が ${sgn(+b.next || 0)} 以上のとき（自信${P(y.th)}以上のレースを1R）。`) + '</div>';
  }
  return `<div class="yx"><b>利益の範囲で追加</b>：アプリ×AIの今日の収支 <b class="${cls(+y.pl || 0)}">${sgn(+y.pl || 0)}</b>（払戻が出た分）・基本 ${y.nBase || 0}R・追加 ${y.nAdd || 0}R。` +
    (pend ? `前の追加（${esc(y.pend.join('・'))}）の結果が出るまで、次の追加はしません。` : `次の追加は${(+y.nBase || 0) < 3 ? '、基本の3Rを買い終えてから（自信70%以上が3Rない日は、その日の基本の候補が終わってから）、' : ''}今日の収支が ${sgn(+y.next || 0)} 以上のとき（自信${P(y.th)}以上のレースを1R）。`) + '</div>';
}
// 読みの反省会：展開の答え合わせ（シミュ）。家のPCの読みの反省会と同じ数
function yomiTenM(T) {
  const pc = (a, b) => b ? Math.round(a / b * 100) + '%' : '-', p = T.pace || {}, h = T.hana || {}, g = T.grp || {}, n = T.gain || {};
  const L = [p.n ? `ペース：シミュのいちばんありそうなペースが当たった <b>${p.hit}/${p.n}（${pc(p.hit, p.n)}）</b>` : '',
    h.n ? `ハナ：シミュでハナの割合がいちばんの馬が1角で先頭 <b>${h.hit}/${h.n}（${pc(h.hit, h.n)}）</b>` : '',
    g.n ? `1角の位置の組（逃げ・先行・中団・後方）：いちばんありそうな組が当たった ${g.hit}/${g.n}頭（${pc(g.hit, g.n)}）` : '',
    n.n ? `前に行ければ：${n.n}頭のうち前に行けた ${n.front}頭・そのとき3着内 <b>${n.frontIn3}/${n.front}</b>${n.backIn3 != null ? `・行けなかったとき ${n.backIn3}/${n.n - n.front}` : ''}` : ''].filter(Boolean);
  return L.length ? `<div class="tw tbox"><b>展開の答え合わせ（シミュ）</b>${L.map(t => `<div class="sub">${t}</div>`).join('')}</div>` : '';
}
// 天気・馬場と結果（2026/11/2〜・家のPCの反省会の wx）：記録だけで、予想には使っていない
var WX_G = [['dDry', 'ダート・乾き', '含水率4%以下'], ['dWet', 'ダート・湿り', '4%より上'], ['tSoft', '芝・軟らかめ', 'クッション9未満'], ['tStd', '芝・ふつう', '9〜10'], ['tHard', '芝・硬め', '10より上'],
  ['tRain', '芝・その日に雨', ''], ['hw', '直線の向かい風', '2m/s以上'], ['tw', '直線の追い風', '2m/s以上'], ['calm', '風なし', '2m/s未満']];
function wxSumM(W, lab) {
  if (!W || !Object.keys(W).length) return '';
  const pc = (a, b) => b ? Math.round(a / b * 100) + '%' : '-';
  const rows = WX_G.filter(([g]) => W[g] && W[g].n).map(([g, nm, sub]) => { const t = W[g];
    return `<tr><td><span class="wxg">${nm}</span>${sub ? `<br><small class="wxg">${sub}</small>` : ''}</td><td>${t.n}</td><td>${t.ld ? `${pc(t.ld3, t.ld)}<br><small>${t.ld3}/${t.ld}</small>` : '-'}</td>` +
      `<td>${t.fn ? `${pc(t.fi, t.fn)}<br><small>${t.fi}/${t.fn}頭</small>` : '-'}</td><td>${t.pn ? pc(t.ph, t.pn) : '-'}</td><td>${t.ln ? `${t.lb / t.ln > 0 ? '+' : ''}${(t.lb / t.ln).toFixed(2)}` : '-'}</td></tr>`; }).join('');
  return rows ? `<h3 class="s">天気・馬場と結果（${esc(lab)}）</h3><div class="tw"><div class="scroll"><table class="st2 wxt"><tr><th>組</th><th>R</th><th>逃げた馬<br>の3着内</th><th>前の組<br>の3着内</th><th>ペース<br>の当たり</th><th>上がり<br>のずれ</th></tr>${rows}</table></div></div>` : '';
}
function wxRaceM(races) {   // その日：レースごと（たたむ）
  const R = (races || []).filter(x => x && x.wx); if (!R.length) return '';
  const f1 = v => v == null ? '-' : (+v).toFixed(1), PJ = { S: 'スロー', M: 'ミドル', H: 'ハイ' };
  const li = x => { const w = x.wx, sh = x.shape || {};
    const a = [w.t != null ? f1(w.t) + '℃' : '', w.ws != null ? `風 ${esc(w.wd || '')} ${f1(w.ws)}m${w.hd != null ? `（向かい ${w.hd > 0 ? '+' : ''}${f1(w.hd)}）` : ''}` : '', (w.rd || 0) > 0 ? `雨 ${f1(w.rd)}mm` : '',
      w.m != null ? `含水率 ${f1(w.m)}／${f1(w.m4)}%` : '', w.cu != null ? `クッション値 ${f1(w.cu)}` : ''].filter(Boolean);
    const b = [`ペース ${PJ[sh.paceP] || '-'}→<b>${PJ[sh.paceA] || '-'}</b>`, sh.l3Bias != null ? `上がりのずれ ${sh.l3Bias > 0 ? '+' : ''}${(+sh.l3Bias).toFixed(2)}秒` : '',
      w.lead ? `逃げた馬 <b class="${w.lead <= 3 ? 'plus' : ''}">${w.lead}着</b>` : '', Array.isArray(w.fr) ? `前の組の3着内 ${w.fr[0]}/${w.fr[1]}` : '', x.axisFin ? `◎ ${x.axisFin}着` : ''].filter(Boolean);
    return `<li><b>${esc(x.post || '')}</b> ${esc(x.name || '')}<span class="sub">${esc(w.sf || '')}${w.dist ? w.dist + 'm' : ''}${w.go ? '・' + esc(w.go) : ''}</span>` +
      `${a.length ? `<span class="sub">${a.join('・')}</span>` : ''}<span class="sub">${b.join('・')}</span></li>`; };
  return fold('rv.wx', '天気・馬場と結果：レースごと', `${R.length}R`, `<ul class="lst">${R.map(li).join('')}</ul>`, false);
}
var WX_NOTE_M = '<p class="sub">天気・馬場＝判断のとき（無ければ保存した予想）の気象庁の観測（発走の20分前までの1時間）と、JRA の朝の含水率（ゴール前／4角）・芝のクッション値。逃げた馬＝いちばん前の角で1番手。前の組＝その角で前から4分の1。上がりのずれ＝シミュ−実際（＋は予想が遅い）。風なし＝直線の向かい風・追い風が2m/s未満。1つのレースが馬場の組と風の組の両方に入ります。記録だけで、予想には使っていません。</p>';
function wxBlockM(r, rec) {
  const s = (r && r.summary) || {};
  const h = wxSumM(s.wx, 'この日') + wxRaceM(r && r.races) + (rec && rec.wx ? wxSumM(rec.wx, '直近8週') : '');
  return h ? h + WX_NOTE_M : '';
}
// 昔の記録（今は買っていない作り方の答え合わせ）はたたむ（PC の反省会と同じ）
function oldRecM(h) { return h ? fold('rv.old', '昔の記録', '', h, false, '勝負レースW の「好調な日に伸ばしていたら」など、今は買っていない作り方') : ''; }
// アプリ×AIで買わなかったレース：理由ごとに、もし買っていたら（外れも全部。家のPCの反省会と同じ数え方）
function yWouldM(rows) {
  const g = {};
  for (const r of rows || []) { const p = (r.plans || {}).Y; if (!p || p.why == null) continue;
    const L = (p.legs || []).length ? p.legs : ((p.alt || []).length ? p.alt : (p.altM || [])), c = L.reduce((a, l) => a + (+l.y || 0), 0), t = L.reduce((a, l) => a + (+l.r || 0), 0); if (!c) continue;
    const x = g[p.why] || (g[p.why] = { n: 0, hit: 0, cost: 0, ret: 0 }); x.n++; x.cost += c; x.ret += t; x.hit += t > 0 ? 1 : 0; }
  const L = Object.entries(g); if (!L.length) return '';
  return `<div class="tw tbox"><b>アプリ×AIで買わなかったレース（もし買っていたら・外れも全部）</b>` +
    L.map(([w, x]) => `<div class="sub">${esc(w)}：${x.n}R・${x.hit}的中 ${yen(x.cost)}→<b class="${cls(x.ret - x.cost)}">${yen(x.ret)}</b>（${x.cost ? Math.round(x.ret / x.cost * 100) : 0}%）</div>`).join('') + '</div>';
}
// 反省会の目次（起動のときに先に呼ばれても困らないように、上は var と function だけ）（PC と同じ。押すとその見出しへ。たたんだ所は開く）
function rvTocM() {
  const box = $('#review'); if (!box) return;
  const hs = [...box.querySelectorAll(':scope > h3.s, :scope > details.fold')];
  if (hs.length < 3) return;
  // 見出しの名前ごとに1つ（この日→直近8週→これまで全部の順に並んでいるので、最初の所へ飛ぶ）。プランの中の小見出しは入れない（スマホで短く）
  const lab = h => String(h.tagName === 'DETAILS' ? ((h.querySelector('summary .t') || h).firstChild || {}).textContent || '' : h.textContent).split('（')[0].split('：')[0].trim();
  const SUBH = /^(自信の高さごと|買い目の部分ごと|読みの外れ方)$/, seen = new Set(), items = [];
  hs.forEach((h, i) => { h.id = 'rvm' + i; const l = lab(h); if (!l || SUBH.test(l) || seen.has(l)) return; seen.add(l); items.push([h.id, l]); });
  const t = document.createElement('div'); t.className = 'rvtoc';
  t.innerHTML = '<b>目次</b>' + items.map(([id, l]) => `<a href="#${id}" data-rvm="${id}">${esc(l)}</a>`).join('');
  const sb = box.querySelector(':scope > .rsub'); if (sb) sb.after(t); else box.prepend(t);
}
$('#review').addEventListener('click', e => {
  const a = e.target.closest('a[data-rvm]'); if (!a) return;
  e.preventDefault();
  const t = document.getElementById(a.dataset.rvm); if (!t) return;
  if (t.tagName === 'DETAILS') t.open = true;
  const top = $('.bar') ? $('.bar').offsetHeight : 0;
  window.scrollTo({ top: Math.max(0, t.getBoundingClientRect().top + window.scrollY - top - 8), behavior: 'smooth' });
});

// ===================== v50（2026/11/3）：AI の総合予想・展開の読み・パドックの写真（見るだけ。数字は家のPCのもの） =====================
//   起動のときに先に呼ばれても困らないように、上は var と function だけ
// ---- AI の総合予想：ドライブの GATEIN_data/ai_pred/日付.json をそのまま読む（家のPC のアプリと同じ記録） ----
async function ensureAiPred(X) {
  const fresh = X.aip !== undefined && !(X.d === todayStr() && Date.now() - (X.aipAt || 0) > 120000);
  if (fresh) return X.aip;
  if (X._aipP) return X._aipP;
  X._aipP = (async () => {
    try {
      const gid = await folder(CFG.rootFolder || 'GATEIN_data'), pid = gid ? await folder('ai_pred', gid) : null;
      const f = pid ? (await list(pid)).find(x => x.name === X.d + '.json') : null;
      if (!f) X.aip = X.aip || null;
      else if (X.aip && X.aipMod === f.modifiedTime) { /* 変わっていない */ }
      else { const v = await readJson(f.id); X.aip = v && typeof v === 'object' ? v : null; X.aipMod = f.modifiedTime; }
    } catch { X.aip = X.aip || null; }
    X.aipAt = Date.now(); X._aipP = null;
    return X.aip;
  })();
  return X._aipP;
}
var AI_MKM = [['honmei', '◎'], ['taikou', '○'], ['tanana', '▲']];
function aiCutM(s) {   // AI の文：「\n」を改行に・記録の形がくずれて混ざった続き（</…><parameter …・","名前":）から後ろは出さない
  s = String(s ?? '').replace(/\\r\\n|\\n|\\r/g, '\n').replace(/\r\n?/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  const m = s.search(/<\/[A-Za-z_][A-Za-z0-9_]*>\s*<parameter name=|",\s*"[A-Za-z_][A-Za-z0-9_]*"\s*:/);
  return m >= 0 ? s.slice(0, m).trim() : s;
}
function aiRecM(X, k) { const A = X && X.aip, r = A && A[k]; return r && r.pred ? r : null; }
function aiNameM(X, k, no) {
  const f = hs => (hs || []).find(x => +x.no === +no);
  const h = f((X.pd[k] || {}).horses) || f((X.cd[k] || {}).horses);
  return h && h.name ? h.name : '';
}
function aiMarksM(X, k) {   // 予想の表の「AI」の列：AI の印（無い馬は各馬の評価 A〜E）
  const r = aiRecM(X, k); if (!r) return null;
  const mk = r.pred.marks || {}, o = {}, gr = {};
  AI_MKM.forEach(([kk, l]) => { if (mk[kk]) o[+mk[kk]] = l; });
  (mk.renka || []).forEach(no => { if (no && !o[+no]) o[+no] = '△'; });
  if (mk.ana && !o[+mk.ana]) o[+mk.ana] = '☆';
  (r.pred.horses || []).forEach(h => { if (h && h.no != null && h.grade) gr[+h.no] = String(h.grade); });
  return { mk: o, gr };
}
function aiCellM(A, no) { return A.mk[+no] ? `<b class="aimkc">${A.mk[+no]}</b>` : A.gr[+no] ? `<span class="sub">${esc(A.gr[+no])}</span>` : ''; }
function aiBoxM(X, k) {
  const r = aiRecM(X, k); if (!r) return '';
  const p = r.pred, mk = p.marks || {}, c = p.conf && p.conf.p3 != null ? p.conf : null;
  const nm = no => `${esc(no)} ${esc(aiNameM(X, k, no))}`;
  const one = (lab, no, cls) => no ? `<span class="aimk${cls ? ' ' + cls : ''}"><i>${lab}</i>${nm(no)}</span>` : '';
  const ren = (mk.renka || []).filter(Boolean);
  // 印の表（v53・2026/11/23：家のPCの 11/22 の表と同じ中身。スマホの幅なので ◎○▲ のあとに △☆ を1列で。☆が△と同じ馬なら「△☆」）
  const byNo = new Map((p.horses || []).filter(x => x && x.no != null).map(x => [+x.no, x]));
  const mL = AI_MKM.filter(([kk]) => mk[kk]).map(([kk, l]) => ({ l, no: +mk[kk], top: kk === 'honmei' })), mR = ren.map(no => ({ l: '△', no: +no }));
  if (mk.ana) { const j = mR.findIndex(x => x.no === +mk.ana); if (j >= 0) mR[j].l = '△☆'; else mR.push({ l: '☆', no: +mk.ana }); }
  const mAll = [...mL, ...mR], hasTx = mAll.some(x => { const h = byNo.get(x.no); return h && (h.note || h.plus || h.minus); });
  const mRow = x => { const h = byNo.get(x.no) || {}; return `<div class="aimr${x.top ? ' hon' : ''}"><div class="aimh"><i>${x.l}</i>${nm(x.no)}</div>` +
    `${h.note ? `<div class="aimn">${esc(aiCutM(h.note))}</div>` : ''}${h.plus ? `<div class="aimp">＋${esc(aiCutM(h.plus))}</div>` : ''}${h.minus ? `<div class="aimm">−${esc(aiCutM(h.minus))}</div>` : ''}</div>`; };
  const marksT = hasTx ? `<div class="aimt">${mAll.map(mRow).join('')}</div>` : '';
  const marks = AI_MKM.map(([kk, l]) => one(l, mk[kk], kk === 'honmei' ? 'hon' : '')).join('') +
    (ren.length ? `<span class="aimk"><i>△</i>${ren.map(nm).join('・')}</span>` : '') + one('☆', mk.ana, 'ana');
  const lv = c ? Math.max(1, Math.min(10, Math.round(+c.level || c.p3 / 10))) : (typeof p.confidence === 'number' ? p.confidence : null);
  const cf = lv != null ? `<span class="aicf ${lv >= 8 ? 'hi' : lv >= 5 ? 'md' : 'lo'}">自信 <b>${lv}</b>/10</span>` : '';
  const cfd = c ? `<div class="sub">◎の3着内 <b>${c.p3}%</b>（Sonnet の見積もり${c.read != null ? `：展開が読みどおり ${c.read}%・そのとき ${c.hit}%・外れたとき ${c.miss}%` : ''}）</div>` : '';
  const t = p.tenkai || {};
  const tk = (t.pace || t.summary || (t.lead || []).length) ? `<div class="ait"><b>展開の見立て</b>${t.pace ? ` <span class="bd ref">${esc(t.pace)}</span>` : ''}` +
    `${(t.lead || []).length ? `<div class="sub">ハナ争い：${t.lead.map(nm).join('・')}</div>` : ''}${t.summary ? `<div>${esc(aiCutM(t.summary))}</div>` : ''}${t.favored ? `<div class="sub">有利：${esc(aiCutM(t.favored))}</div>` : ''}</div>` : '';
  const lst = (a, lab) => (a || []).length ? `<div class="ait"><b>${lab}</b>${a.map(x => `<div>${nm(x.no)}<span class="sub">：${esc(aiCutM(x.why))}</span></div>`).join('')}</div>` : '';
  const more = tk + lst(p.danger, r.oddsFree ? '危ない上位馬（能力モデルの上位5頭）' : '危ない人気馬') + lst(p.longshots, r.oddsFree ? '能力より走りそう（能力モデルの6番手以下）' : '人気より走りそう') +
    (p.story ? `<div class="ait"><b>なぜこの予想か</b><div>${esc(aiCutM(p.story))}</div></div>` : '');
  const at = String(r.at || '').replace(/^\d{4}-\d{2}-\d{2}\s*/, '').slice(0, 5);
  const lab = r.label || ({ 'claude-sonnet-5-5': 'Sonnet', 'claude-opus-5-5': 'Opus' }[r.model] || r.model || 'AI');
  return `<div class="aib"><div class="aih"><b>AIの総合予想</b>${cf}<small>${esc(lab)}${at ? '・' + esc(at) : ''}${r.oddsFree ? '・オッズなし' : ''}</small></div>` +
    (marksT || `<div class="aims">${marks || '<span class="sub">印なし</span>'}</div>`) + `${cfd}${p.summary ? `<div class="ais">${esc(aiCutM(p.summary))}</div>` : ''}` +
    (more ? fold('r.aimore', 'くわしく', '', more, false, '展開の見立て・危ない馬・なぜこの予想か') : '') +
    '<div class="foot2">自信 n/10 は Sonnet が自分で見積もった◎の3着内です。自動投票の「アプリ×AI」の自信（能力＋シミュ）とは別の数です。</div></div>';
}
// ---- 展開の読み（家のPCのシミュ。PC の展開のタブと同じ数：1角の位置の組の割合とその組の3着内・前に行ければ） ----
var TK_GM = ['逃げ', '先行', '中団', '後方'];
// 1角の位置の組の割合の直し（2026/11/3 資料49。PC の tkCal・ai_pred.py の tk_cal と同じ式）：シミュの割合は前の割合が低めで平ら。
//   実際の1角は並んだ馬が同じ順位になるので、前から4分の1以内の馬はシミュより約14%多い。逃げ＝ハナの直し・前（逃げ＋先行）と中団より前は傾きと合計をそろえる
var TK_CALM = [[1.138, 1.144], [0.956, 1.060]], TK_HANAM = [1.163, 1.563];
function tkCalM(hs) {   // 返り値 Map（馬番 → 直した [逃げ, 先行, 中団, 後方]）
  const M = new Map();
  const H = (hs || []).filter(h => h && h.tk && Array.isArray(h.tk.pg) && h.tk.pg.length === 4 && h.tk.pg.every(v => v != null && isFinite(+v)));
  if (H.length < 2) return M;
  const lgc = p => { const q = Math.min(0.998, Math.max(0.002, +p)); return Math.log(q / (1 - q)); }, sg = z => 1 / (1 + Math.exp(-z));
  const z0 = H.map(h => sg(TK_HANAM[0] + TK_HANAM[1] * lgc(h.tk.pg[0]))), t0 = z0.reduce((a, v) => a + v, 0), C = [z0.map(v => v / t0)], n = H.length;
  [1, 2].forEach((lev, i) => {
    const b = TK_CALM[i][0], rho = TK_CALM[i][1], raw = H.map(h => h.tk.pg.slice(0, lev + 1).reduce((a, v) => a + +v, 0)), z = raw.map(v => b * lgc(v));
    const tot = Math.min(n - 0.01, rho * raw.reduce((a, v) => a + v, 0));
    let lo = -20, hi = 20;
    for (let k = 0; k < 50; k++) { const c = (lo + hi) / 2; if (z.reduce((a, v) => a + sg(v + c), 0) > tot) hi = c; else lo = c; }
    const c = (lo + hi) / 2; C.push(z.map(v => sg(v + c)));
  });
  H.forEach((h, i) => {
    const m = Math.min(0.999, Math.max(C[0][i], C[1][i], C[2][i])), f = Math.min(m, Math.max(C[0][i], C[1][i])), a = Math.min(f, C[0][i]);
    M.set(+h.no, [a, f - a, m - f, 1 - m]);
  });
  return M;
}
function tkOfM(h, N, pc) {   // PC の tkOf と同じ：回数の少ない組をそのシミュ全体の3着内へ40回分寄せ、アプリの3着内の高さに合わせる
  const t = h && h.tk; if (!t || !Array.isArray(t.pg) || t.pg.length !== 4 || !Array.isArray(t.c3)) return null;
  let w = 0, b = 0; t.pg.forEach((p, g) => { if (t.c3[g] != null) { w += p; b += p * t.c3[g]; } });
  const base = h.t3s != null ? h.t3s : (w > 0 ? b / w : null); if (base == null || !(base > 0)) return null;
  const lg = p => { const q = Math.min(0.995, Math.max(0.005, p)); return Math.log(q / (1 - q)); }, sg = z => 1 / (1 + Math.exp(-z));
  const fa = h.fa != null ? h.fa : h.fuku, sh = fa != null ? lg(fa) - lg(base) : 0, NN = N || 2000;
  const c3 = t.c3.map((c, g) => { if (c == null) return null; const kk = t.pg[g] * NN; return sg(lg((c * kk + 40 * base) / (kk + 40)) + sh); });
  const P_ = pc || t.pg;   // 直した組の割合（2026/11/3。3着内の寄せ方はシミュの回数なので元の割合）
  return { pg: P_, c3, front: P_[0] + P_[1], fa };
}
function tkGainM(t) {   // 前に行ければ：逃げか先行の回の3着内が、ふだんより20ポイント以上高く、その位置になる割合も15%以上
  if (!t || t.fa == null) return null;
  const js = [0, 1].filter(j => t.c3[j] != null && t.pg[j] >= 0.15 && t.c3[j] - t.fa >= 0.20);
  if (!js.length) return null;
  const g = js.reduce((a, j) => (t.c3[j] > t.c3[a] ? j : a), js[0]);
  return { g, c: t.c3[g], d: t.c3[g] - t.fa };
}
function tenkaiM(X, k) {
  const p = X.pd[k]; if (!p || !(p.horses || []).length) return '';
  const hs = p.horses.filter(h => h.pos != null).slice().sort((a, b) => a.pos - b.pos);
  const pc = p.pace || {}, P0 = v => v == null ? '-' : Math.round(v * 100) + '%', PJ = { S: 'スロー', M: 'ミドル', H: 'ハイ' };
  if (!hs.length && pc.S == null) return '';
  const top = ['S', 'M', 'H'].reduce((a, x) => (pc[x] || 0) > (pc[a] || 0) ? x : a, 'M');
  const CM = tkCalM(p.horses || []), hv = h => CM.has(+h.no) ? CM.get(+h.no)[0] : h.hana;   // 直した割合（ハナも AI の材料と同じ直し）
  const T = hs.map(h => ({ h, t: tkOfM(h, p.N, CM.get(+h.no)) }));
  const hana = hs.filter(h => hv(h) != null).sort((a, b) => hv(b) - hv(a)).slice(0, 3);
  const fr = T.filter(x => x.t && x.t.front >= 0.6).sort((a, b) => b.t.front - a.t.front);
  const gn = T.map(x => ({ ...x, g: tkGainM(x.t) })).filter(x => x.g).sort((a, b) => b.g.d - a.g.d);
  const nm = h => `${esc(h.no)} ${esc(h.name || '')}`;
  const MK = {}; (p.horses || []).forEach((h, i) => { if (i < MARKS.length) MK[+h.no] = MARKS[i]; });   // 予想の表の印と同じ（能力＋シミュの3着内の順）
  const sum = '<div class="tw tbox">' +
    (pc.S != null ? `<div><b>ペース</b> ${['S', 'M', 'H'].map(x => `${PJ[x]} ${x === top ? `<b>${P0(pc[x])}</b>` : P0(pc[x])}`).join('・')}</div>` +
      `<div class="pcbar">${['S', 'M', 'H'].map(x => `<i class="p${x}" style="width:${((pc[x] || 0) * 100).toFixed(1)}%"></i>`).join('')}</div>` : '') +
    (p.f3 && p.f3.lead != null ? `<div class="sub">前半3F（先頭）の見込み <b>${(+p.f3.lead).toFixed(1)}秒</b>（10〜90%：${p.f3.lo != null ? (+p.f3.lo).toFixed(1) : '-'}〜${p.f3.hi != null ? (+p.f3.hi).toFixed(1) : '-'}秒${p.f3.std != null ? `・このコースのふつう ${(+p.f3.std).toFixed(1)}秒` : ''}）</div>` : '') +
    (hana.length ? `<div><b>ハナ</b> ${hana.map(h => `${nm(h)} <b>${P0(hv(h))}</b>`).join('・')}</div>` : '') +
    (fr.length ? `<div><b>前に行けそう</b> ${fr.map(x => `${nm(x.h)} ${P0(x.t.front)}`).join('・')}</div>` : '') +
    (gn.length ? `<div><b>展開に恵まれそう</b> ${gn.map(x => `${nm(x.h)}（${TK_GM[x.g.g]}なら ${P0(x.g.c)}・ふだん ${P0(x.t.fa)}）`).join('・')}</div>` : '') +
    (!hana.length && !T.some(x => x.t) ? '<div class="sub">1角の位置の割合は、家のPCの新しい写し（アプリの再起動のあと）から出ます。</div>' : '') + '</div>';
  const rows = T.map(({ h, t }, i) => `<tr><td>${i + 1}<br><small>${(+h.pos).toFixed(1)}</small></td><td class="mk">${MK[+h.no] || ''}</td><td class="nm">${nm(h)}${h.style ? ` <small>${esc(h.style)}</small>` : ''}</td>` +
    `<td class="tkc">${t ? `<span class="tkb">${t.pg.map((x, j) => `<i class="g${j}" style="width:${(x * 100).toFixed(1)}%"></i>`).join('')}</span><small>前 ${P0(t.front)}</small>` : '-'}</td>` +
    `<td>${h.l3 != null ? (+h.l3).toFixed(1) : '-'}</td></tr>`).join('');
  const tbl = rows ? `<div class="tw"><div class="scroll"><table class="st2 tkm"><tr><th>番手</th><th></th><th style="text-align:left">馬</th><th>1角の位置<br><small>逃げ・先行・中団・後方</small></th><th>上がり<br><small>予想</small></th></tr>${rows}</table></div></div>` : '';
  // 各地点の隊列（v53・2026/11/23：家のPCの展開のタブと同じ。シミュの各回でその地点を通った順の平均で並べ、先頭集団・好位・中団・後方に分ける）
  const cpK = p.cpK, hc = Array.isArray(cpK) && cpK.length ? (p.horses || []).filter(h => Array.isArray(h.cp) && h.cp.length === cpK.length) : [];
  const cpT = hc.length >= 2 ? `<div class="tw"><div class="scroll"><table class="st2 cpt"><tr><th></th>${['先頭集団', '好位', '中団', '後方'].map(t => `<th>${t}</th>`).join('')}</tr>` +
    cpK.map((kk, q) => { const a = hc.filter(h => h.cp[q] != null).sort((x, y) => x.cp[q] - y.cp[q]), g = [[], [], [], []];
      a.forEach((h, z) => { const r = z / Math.max(1, a.length - 1); g[r < .2 ? 0 : r < .45 ? 1 : r < .72 ? 2 : 3].push(h); });
      return `<tr><th>${esc(kk)}</th>${g.map(x => `<td>${x.map(h => `<span class="cpn${MK[+h.no] ? ' m' : ''}">${MK[+h.no] ? `<i>${MK[+h.no]}</i>` : ''}${esc(h.no)}</span>`).join('')}</td>`).join('')}</tr>`; }).join('') +
    `</table></div><p class="sub" style="margin:4px 0 0">← 進行方向。${esc(cpK.join('・'))}：シミュの各回でその地点を通った順の平均（印は予想の表と同じ）。</p></div>` : '';
  return `<div class="sh"><h2>展開の読み</h2><span>シミュ ${(+p.N || 2000).toLocaleString('ja-JP')}回</span></div>` + sum +
    (cpT ? fold('r.tkcp', `各地点の隊列（${cpK.join('・')}）`, `${hc.length}頭`, cpT, true) : '') +
    (tbl ? fold('r.tkrows', '予想の隊列（1角の位置の順）', `${T.length}頭`, tbl, false) : '') +
    '<p class="foot2">家のPCの展開シミュの見込みです（オッズは使いません）。1角の位置の割合とハナは、シミュの割合を過去の実際の1角に合わせて直した値です（並んだ馬は同じ順位）。前に行けそう＝逃げか先行になる割合が60%以上（確かめでは約7割が実際に前から4分の1以内）。展開に恵まれそう＝前に行ければ3着内がふだんより20ポイント以上上がり、その位置になる割合も15%以上。</p>';
}
// ---- パドックの写真：家のPCが写した GATEIN_data/view/paddock_img/日付/レースキー/馬番.jpg（幅480）。開いたときだけ読む ----
function pkPhotoFoldM(X, k) {
  return fold('p.photo', '写真（全頭）', '', `<div class="pph" data-pk="${esc(k)}"><p class="sub">読み込み中…</p></div>`, false, '家のPCが取ったコマ（代表の1枚）');
}
var PPH_URL = {};   // ドライブのファイル → 画像（このページを開いている間だけ）
async function driveBlob(id) {
  await ensureToken();
  const r = await fetch('https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(id) + '?alt=media', { headers: { Authorization: 'Bearer ' + token } });
  if (r.status === 401) { token = null; tokenExp = 0; storeSet('gatein_tok', ''); return driveBlob(id); }
  if (!r.ok) throw new Error('ドライブ ' + r.status);
  return r.blob();
}
async function pkPhotoLoadM(X, k) {
  const box = [...document.querySelectorAll('#race .pph')].find(b => b.dataset.pk === k); if (!box) return;
  const det = box.closest('details');
  if (det && !det.open) { if (!det.dataset.lz) { det.dataset.lz = '1'; det.addEventListener('toggle', () => { if (det.open) pkPhotoLoadM(X, k); }); } return; }
  if (box.dataset.done) return; box.dataset.done = '1';
  try {
    const fid = await viewPath('paddock_img', X.d, k);
    const fs = fid ? await list(fid) : [];
    const ix = fs.find(f => f.name === 'index.json'), meta = ix ? await readJson(ix.id) : null;
    const imgs = fs.filter(f => /^\d{2}\.jpg$/.test(f.name)).sort((a, b) => a.name.localeCompare(b.name));
    if (!imgs.length) { box.innerHTML = '<p class="sub">このレースの写真はまだありません（家のPCがパドックを取ったレースだけ。写しは数分遅れます）。</p>'; return; }
    const H = (meta && meta.horses) || {};
    box.innerHTML = `<div class="ppg">${imgs.map(f => { const no = String(+f.name.slice(0, 2)), h = H[no] || {}; return `<figure><img alt="${esc(no)}番" data-fid="${esc(f.id)}"><figcaption>${esc(no)} ${esc(h.name || aiNameM(X, k, no))}</figcaption></figure>`; }).join('')}</div>` +
      '<p class="foot2">押すと大きく出ます。AI が馬体を見たコマ（無ければ周回の真ん中のコマ）です。</p>';
    for (const im of box.querySelectorAll('img[data-fid]')) {
      const id = im.dataset.fid;
      try { if (!PPH_URL[id]) PPH_URL[id] = URL.createObjectURL(await driveBlob(id)); im.src = PPH_URL[id]; } catch { im.alt = '読めませんでした'; }
    }
  } catch { box.innerHTML = '<p class="sub">写真を読めませんでした。</p>'; delete box.dataset.done; }
}
document.addEventListener('click', e => {
  const ov = e.target.closest('.ppov'); if (ov) { ov.remove(); return; }
  const im = e.target.closest('.pph img[src]'); if (!im) return;
  const d = document.createElement('div'); d.className = 'ppov'; d.innerHTML = `<figure><img src="${im.src}" alt=""><figcaption>${esc((im.closest('figure') || {}).innerText || '')}</figcaption></figure>`;
  document.body.appendChild(d);
});
// ---- レースの画面を描いたあと：AI の記録を読んで描き直す・パドックの写真を読む ----
var _raceHtml0 = raceHtml;
raceHtml = function (X, k) {
  const h = _raceHtml0(X, k);
  setTimeout(() => { try { afterRaceM(X, k); } catch (e) { console.error(e); } }, 0);
  return h;
};
function afterRaceM(X, k) {
  const el = $('#race'); if (!el || !k) return;
  const need = X.aip === undefined || (X.d === todayStr() && Date.now() - (X.aipAt || 0) > 120000);
  if (need && !X._aipP) {
    const had = JSON.stringify((aiRecM(X, k) || {}).at || '');
    ensureAiPred(X).then(() => {
      const now = JSON.stringify((aiRecM(X, k) || {}).at || '');
      if (now !== had && S.tab === 'race' && S.D[S.day] === X && el.dataset.k === k) el.innerHTML = raceHtml(X, k);
    });
  }
  pkPhotoLoadM(X, k);
}
