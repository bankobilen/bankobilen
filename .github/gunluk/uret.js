// Gunluk mac sayfalari: node .github/gunluk/uret.js [site koku]
// tr/bugunku-maclar, en/football-predictions-today, fr/pronostics-foot-du-jour + sitemap-maclar.xml
// Mac kaynagindan yalniz program ve gecmis skorlar okunur (oran, arma, hazir metin alinmaz).
// Ucretsiz tahmin: girissiz web ziyaretcisine zaten acik olan mac. VIP verisine dokunulmaz.
// Kaynak okunamazsa hicbir dosya degismez, eski sayfa kalir.
const fs = require('fs'), path = require('path');
const D = require('./diller.js');
const KOK = process.argv[2] || path.join(__dirname, '../..');
const SIMDI = process.env.SIMDI ? Date.parse(process.env.SIMDI) : Date.now(); // deneme icin
const K = 'https://f20cdn.macsonuclari1.net/', A = 'https://bankobilenapp.com/';
const UCRETSIZ = 'https://bet-predict-backend-production.up.railway.app/api/free_match';
const ONE = 8, LIGDE = 3, ANALIZ_LIG = 16, EN_COK = 30; // one cikan, bir ligden en cok, analiz aranan ilk lig sayisi, istek siniri
const DIL = ['tr', 'en', 'fr'], LIGNO = new Map(D.LIG.map((x, i) => [x[0], i]));
const h = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const dur = ms => new Promise(r => setTimeout(r, ms));
const gun = (ms, dilim) => new Date(ms).toLocaleDateString('sv-SE', { timeZone: dilim });
const TR = 'Europe/Istanbul';

// Kaynak hizli istekte 429 veriyor: aralikli sor, 429'da bekleyip yeniden dene
async function al(u) {
  for (let i = 1; ; i++) {
    await dur(1500 * i * i);
    const r = await fetch(K + u, { headers: { Referer: 'https://www.macsonuclari1.net/' }, signal: AbortSignal.timeout(20000) });
    if (r.ok) return r.json();
    if (r.status !== 429 || i > 3) throw new Error(u + ' ' + r.status);
  }
}

// ---- mac gecmisi -> sayilar (dilsiz)
function gecmis(j, yan, once) {
  const t = j[yan].team;
  return j[yan].all.filter(m => m.t < once && !/haz[ıi]rl[ıi]k|friendl/i.test(m.lg || '')).sort((a, b) => b.t - a.t).map(m => {
    const r = /^(\d+)-(\d+)$/.exec(m.ss || ''), ev = m.h === t;
    if (!r || (!ev && m.a !== t)) return null;
    const a = +r[ev ? 1 : 2], y = +r[ev ? 2 : 1];
    return { a, y, ev, s: a > y ? 'G' : a < y ? 'M' : 'B' };
  }).filter(Boolean);
}
const top = (l, k) => l.reduce((n, m) => n + m[k], 0);
function formu(l) {
  const ilk = s => { const i = l.findIndex(x => x.s === s); return i < 0 ? l.length : i; };
  let n = 0; while (l[n] && l[n].s === l[0].s) n++;
  if (n > 2 && l[0].s !== 'B') return [l[0].s, n];
  if (ilk('M') >= 5) return ['yenilmez', ilk('M')];
  if (ilk('G') >= 4) return ['kazanamaz', ilk('G')];
  return ['g', l.slice(0, 5).filter(x => x.s === 'G').length];
}
// en belirgin gol bilgisi (5 macta 6-7 gol olagan)
const belirgin = l => [['cok', top(l, 'a') - 7, 'a'], ['az', 6 - top(l, 'a'), 'a'], ['yer', top(l, 'y') - 7, 'y'], ['yemez', 6 - top(l, 'y'), 'y']].sort((a, b) => b[1] - a[1]).map(x => [x[0], top(l, x[2])])[0];
function incele(m, j) {
  const E = gecmis(j, 'home', m.t), P = gecmis(j, 'away', m.t);
  if (E.length < 10 || P.length < 10) return null;
  const e = E.slice(0, 10), d = P.slice(0, 10), iki = [...e, ...d], ei = E.filter(x => x.ev).slice(0, 5), dd = P.filter(x => !x.ev).slice(0, 5);
  const ust = iki.filter(x => x.a + x.y > 2).length, kg = iki.filter(x => x.a && x.y).length;
  const tablo = (j.standings?.data?.overall || []).map(x => x.data).find(x => x?.some(y => y.team === j.home.team) && x.some(y => y.team === j.away.team)) || [];
  const taraf = (l, y) => ({ form: formu(l), son: l.slice(0, 5).map(x => x.s).reverse(), a: top(l.slice(0, 10), 'a') / 10, y: top(l.slice(0, 10), 'y') / 10, sira: y?.pos, puan: y?.po });
  const o = (j.h2h?.all || []).filter(x => /^\d+-\d+$/.test(x.ss || '') && x.t < m.t && m.t - x.t < 3 * 31536e3).sort((a, b) => b.t - a.t)[0];
  return { e: taraf(E, tablo.find(y => y.team === j.home.team)), d: taraf(P, tablo.find(y => y.team === j.away.team)),
    ev: ei.length === 5 ? belirgin(ei) : null, dep: dd.length === 5 ? belirgin(dd) : null,
    gol: ust >= 13 ? ['ust', ust] : ust <= 8 ? ['alt', 20 - ust] : kg >= 12 ? ['kg', kg] : kg <= 8 ? ['kgYok', 20 - kg] : null,
    h2h: o ? { t: o.t, h: o.h, a: o.a, s: o.ss } : null };
}

// ---- panel kodu ("2,5 (+)", "1X", "HT: 1,5 (-)", "KG VAR") -> [etiket, aciklama]; taninmazsa null
function secimYaz(ham, ev, dep, S) {
  let m = String(ham || '').trim().toUpperCase().replace(/İ/g, 'I').replace(/Ü/g, 'U'), iy = false, r;
  if ((r = /^(?:HT|IY)\s*[:.\-]?\s*(.+)$/.exec(m))) { iy = true; m = r[1].trim(); }
  if ((r = /^(\d)[,.]5\s*(?:\(?\s*([+\-])\s*\)?|(UST|ALT|OVER|UNDER))$/.exec(m))) {
    const u = r[2] === '+' || r[3] === 'UST' || r[3] === 'OVER', n = +r[1];
    return u ? [S.ust(n, iy), S.ustA(n, iy)] : [S.alt(n, iy), S.altA(n, iy)];
  }
  if (iy) return null;
  if ((r = /^(?:MS\s*[:.]?\s*)?([12X])$/.exec(m))) return [r[1] === 'X' ? S.x : S.ms(r[1] === '1' ? ev : dep), ''];
  if (/^(1\s*-?\s*X|X\s*-?\s*1)$/.test(m)) return [S.cs(ev), ''];
  if (/^(2\s*-?\s*X|X\s*-?\s*2)$/.test(m)) return [S.cs(dep), ''];
  if (/^(1\s*-?\s*2|2\s*-?\s*1)$/.test(m)) return [S.s12, ''];
  if (/^(KG\s*VAR|BTTS(\s*YES)?)$/.test(m)) return [S.kg, ''];
  if (/^(KG\s*YOK|BTTS\s*NO)$/.test(m)) return [S.kgYok, ''];
  return null;
}
// Sunucu saati Turkiye saatini "Z" ile yaziyor: gercek an = deger - 3 saat
async function ucretsizler(dil) {
  try {
    const r = await fetch(UCRETSIZ + '?dil=' + dil, { headers: { Origin: 'https://bankobilenapp.com' }, signal: AbortSignal.timeout(20000) });
    const l = await r.json();
    if (!r.ok || !Array.isArray(l)) throw new Error(r.status);
    return l.filter(m => !m.kilitli && m.free_bet_type && m.free_win_status === 'Başlamadı').map(m => ({ ms: Date.parse(m.free_match_start_date) - 108e5, h: m.free_home_team_name, a: m.free_away_team_name, tur: m.free_bet_type, lig: String(m.lig_etiket || '').replace(/^[^\p{L}\p{N}]+/u, '').replace(' · ', ', ') }))
      .filter(m => m.ms > SIMDI).sort((a, b) => a.ms - b.ms);
  } catch (e) { console.error('Ucretsiz tahmin alinamadi, kutu bos kalir:', e.message); return []; }
}

// ---- sayfa
const slug = s => s.toLowerCase().replace(/[ıİ]/g, 'i').replace(/ø/g, 'o').replace(/ł/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
function sayfa(dil, maclar, analiz, bedava) {
  const L = D[dil], di = DIL.indexOf(dil), bu = gun(SIMDI, L.dilim);
  const adi = s => dil === 'tr' ? s : Object.entries(D.AD).reduce((x, [k, v]) => x.replace(new RegExp(`(^|\\s)${k}(?=\\s|$)`, 'g'), (_, b) => b + v[di - 1]), s).replace(/\b(BK|KF|FK) Copenhagen/, 'Copenhagen');
  const lig = m => D.LIG[LIGNO.get(m.l)][di + 1];
  const saat = ms => new Date(ms).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: L.dilim });
  const zaman = ms => `<time datetime="${new Date(ms).toISOString()}">${saat(ms)}</time>`;
  const bugun = maclar.filter(m => gun(m.t * 1000, L.dilim) === bu), kim = m => slug(adi(m.h) + ' ' + adi(m.a));
  // one cikanlar: her ligin siralamasi en yuksek takimlari, ligler sirayla
  const iyi = x => Math.min(x.v.e.sira || 99, x.v.d.sira || 99);
  const aday = bugun.filter(m => m.s !== '13' && analiz.get(m.id)).map(m => ({ ...m, v: analiz.get(m.id) }));
  const grup = D.LIG.map(([l]) => aday.filter(x => x.l === l).sort((a, b) => iyi(a) - iyi(b)).slice(0, LIGDE)), sec = [];
  for (let i = 0; i < LIGDE; i++) for (const g of grup) if (g[i] && sec.length < ONE) sec.push(g[i]);
  sec.sort((a, b) => a.t - b.t);
  const ort = x => x.toFixed(1).replace('.', L.ondalik);
  const cumle = m => {
    const e = adi(m.h), d = adi(m.a), v = m.v, f = (a, x) => x[0] === 'g' && !x[1] ? L.f.kazanamaz(a, 5) : L.f[x[0]](a, x[1]), ayni = v.e.form.join() === v.d.form.join();
    const c = [ayni ? L.f.ikisi(f('', v.e.form)) + '.' : f(e, v.e.form) + L.f.ve + f(d, v.d.form) + '.'];
    if (v.ev) c.push(L.ev[v.ev[0]](e, v.ev[1])); if (v.dep) c.push(L.dep[v.dep[0]](d, v.dep[1])); if (v.gol) c.push(L.gol[v.gol[0]](v.gol[1]));
    if (v.h2h) c.push(L.h2h(new Date(v.h2h.t * 1000).toLocaleDateString(L.yerel, { month: 'long', year: 'numeric', timeZone: TR }), L.skor(adi(v.h2h.h), v.h2h.s, adi(v.h2h.a))));
    return c.join(' ');
  };
  const takim = (a, x) => `<div><h4>${h(a)}</h4><ul class="form" aria-label="${h(L.form)}">${x.son.map(s => `<li class="${s}"><abbr title="${L.harf[s][1]}">${L.harf[s][0]}</abbr></li>`).join('')}</ul><dl>${x.sira ? `<div><dt>${L.yer}</dt><dd>${h(L.yerDeger(x.sira, x.puan))}</dd></div>` : ''}<div><dt>${L.atti}</dt><dd>${ort(x.a)}</dd></div><div><dt>${L.yedi}</dt><dd>${ort(x.y)}</dd></div></dl></div>`;
  // lig adi bizim listeden (sunucu Ligue 1'i Ingilizcede "League 1" yaziyor); mac bulunamazsa sunucununki
  const bedavaLig = m => { const x = maclar.find(k => k.t * 1000 === m.ms && (slug(k.h) === slug(m.h) || slug(k.a) === slug(m.a))); return x ? lig(x) : m.lig; };
  const u = bedava.map(m => ({ ...m, lig: bedavaLig(m), y: secimYaz(m.tur, m.h, m.a, L.secim) })).find(m => m.y && gun(m.ms, L.dilim) === bu);
  const tarih = new Date(bu + 'T12:00:00Z').toLocaleDateString(L.yerel, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).replace(/^1 (?=\S+ \d{4}$)/, dil === 'fr' ? '1er ' : '1 '), gunAd = new Date(bu + 'T12:00:00Z').toLocaleDateString(L.yerel, { weekday: 'long', timeZone: 'UTC' });
  const url = d => `${A}${d}/${D[d].yol}/`, veri = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'WebPage', '@id': url(dil), url: url(dil), name: L.baslik(tarih), description: L.aciklama(tarih), inLanguage: dil, dateModified: new Date(SIMDI).toISOString(), isPartOf: { '@type': 'WebSite', name: 'Banko Bilen', url: A } },
    { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: L.ana, item: `${A}${dil}/` }, { '@type': 'ListItem', position: 2, name: L.h1, item: url(dil) }] }] };
  const V = { dil, L_bolum: L.bolum, baslik: h(L.baslik(tarih)), aciklama: h(L.aciklama(tarih)), url: url(dil), A, tamTarih: dil === 'tr' ? `${tarih}, ${gunAd}` : `${gunAd[0].toUpperCase() + gunAd.slice(1)}${dil === 'en' ? ',' : ''} ${tarih}`, h1: L.h1, giris: L.giris, saat: L.saat, saatYerel: h(L.saatYerel), yerelMi: dil === 'tr' ? '0' : '1',
    alternatif: DIL.map(d => `<link rel="alternate" hreflang="${d}" href="${url(d)}">`).join('\n') + `\n<link rel="alternate" hreflang="x-default" href="${url('en')}">`,
    veri: JSON.stringify(veri).replace(/</g, '\\u003c'),
    menu: [['tahmin', 0], sec.length && ['analizler', 1], ['program', 2]].filter(Boolean).map(([i, n]) => `<a href="#${i}">${L.menu[n]}</a>`).join(''), dilAd: L.dil, indir: L.indir,
    diller: DIL.map(d => `<a href="../../${d}/${D[d].yol}/" lang="${d}" hreflang="${d}"${d === dil ? ' aria-current="true"' : ''}>${{ tr: 'Türkçe', en: 'English', fr: 'Français' }[d]}</a>`).join(''),
    pano: sec.length ? `<ul class="pano">${sec.map(m => `<li><a href="#${kim(m)}">${zaman(m.t * 1000)}<span><b>${h(adi(m.h))}</b><b>${h(adi(m.a))}</b><small>${lig(m)}</small></span></a></li>`).join('')}</ul>` : '',
    tahmin: u ? `<div class="en tahmin"><div><h2>${L.tahmin}</h2><p class="gir">${L.tahminAlt}</p></div><div class="kart"><p>${h(u.lig)} <span>${zaman(u.ms)}</span></p><h3>${h(u.h)} - ${h(u.a)}</h3><strong>${h(u.y[0])}</strong>${u.y[1] ? `<p>${h(u.y[1])}</p>` : ''}</div></div>`
      : `<div class="en tahmin"><h2>${L.tahmin}</h2><div><p>${L.tahminYok}</p><a class="dug koyuD" href="#indir">${L.indir}</a></div></div>`,
    analiz: sec.length ? `<section class="bant ac" id="analizler"><div class="en"><h2>${L.analizler}</h2><p class="gir">${L.analizAlt}</p><div class="analiz">\n${sec.map(m => `<article id="${kim(m)}"><header><p>${lig(m)}, ${zaman(m.t * 1000)}</p><h3>${h(L.mac(adi(m.h), adi(m.a)))}</h3></header><p>${h(cumle(m))}</p><div class="iki">${takim(adi(m.h), m.v.e)}${takim(adi(m.a), m.v.d)}</div></article>`).join('\n')}\n</div></div></section>` : '',
    program: L.program, programAlt: L.programAlt(bugun.length),
    liste: D.LIG.map(([l]) => bugun.filter(x => x.l === l)).filter(x => x.length).map(x => `<section><h3>${lig(x[0])}</h3><ul>${x.map(m => `<li>${zaman(m.t * 1000)}<span>${h(adi(m.h))} - ${h(adi(m.a))}</span>${m.s === '13' ? `<em>${L.ert}</em>` : m.skor ? `<b>${m.skor}</b>` : ''}</li>`).join('')}</ul></section>`).join('\n'),
    sss: L.sss.map(([a, b]) => `<div><h3>${a}</h3><p>${b}</p></div>`).join(''), son: L.son, sonAlt: L.sonAlt, gp: L.gp, indK: L.indK, w1: L.w1, w2: L.w2, as: L.as, alt: L.alt, gizlilik: L.gizlilik, yil: bu.slice(0, 4) };
  const s = fs.readFileSync(path.join(__dirname, 'sablon.html'), 'utf8').replace(/\{\{(\w+)\}\}/g, (_, k) => { if (V[k] === undefined) throw new Error('sablon: ' + k); return V[k]; });
  return { s, ozet: `${dil} ${bu}: ${bugun.length} mac, ${sec.length} analiz, tahmin ${u ? 'var' : 'yok'}`, url: url(dil), yol: path.join(KOK, dil, L.yol, 'index.html') };
}

async function calis() {
  // dillerin gunleri farkli dilimde; gereken kaynak gunleri (Turkiye gunu) toplanir
  const gunler = new Set();
  for (const d of DIL) { const g = Date.parse(gun(SIMDI, D[d].dilim) + 'T00:00:00Z') - (D[d].dilim === TR ? 108e5 : 0); gunler.add(gun(g, TR)).add(gun(g + 864e5 - 1, TR)); }
  const maclar = new Map();
  for (const g of gunler) {
    const p = await al('iddaa26.asp?sports=78&order=tarih&tarih=' + g.replace(/-/g, '/'));
    if (!Array.isArray(p.m)) throw new Error('program bicimi degismis');
    for (const x of p.m) if (LIGNO.has(x.l) && x.h && x.a && x.t) { const s = String(x.u?.s ?? ''); maclar.set(x.id, { id: x.id, h: x.h, a: x.a, l: x.l, t: x.t, s, skor: s === '4' && /^\d+$/.test(x.u.evs) && /^\d+$/.test(x.u.deps) ? `${x.u.evs}-${x.u.deps}` : '' }); }
  }
  const hepsi = [...maclar.values()].sort((a, b) => a.t - b.t), sayfaGunleri = DIL.map(d => [D[d].dilim, gun(SIMDI, D[d].dilim)]);
  const gunluk = hepsi.filter(m => m.s !== '13' && sayfaGunleri.some(([z, g]) => gun(m.t * 1000, z) === g));
  // buyuk liglerde az mac varsa (hafta ici) analiz icin diger liglere de bakilir
  const buyuk = gunluk.filter(m => LIGNO.get(m.l) < ANALIZ_LIG), gerek = buyuk.length < ONE * 2 ? gunluk : buyuk;
  const kuyruk = []; // ligler sirayla, istek siniri icin
  for (let i = 0; kuyruk.length < Math.min(EN_COK, gerek.length); i++) for (const [l] of D.LIG) { const m = gerek.filter(x => x.l === l)[i]; if (m && kuyruk.length < EN_COK) kuyruk.push(m); }
  const analiz = new Map(); let hata = 0;
  for (const m of kuyruk) try { analiz.set(m.id, incele(m, await al('stats26.asp?id=' + m.id))); } catch (e) { hata++; console.error('Analiz atlandi:', m.h, '-', m.a, e.message); }
  if (kuyruk.length > 2 && hata > kuyruk.length / 2) throw new Error('analizlerin cogu okunamadi, eski sayfa kaliyor');
  const cikti = []; for (const d of DIL) cikti.push(sayfa(d, hepsi, analiz, await ucretsizler(d)));
  for (const c of cikti) { fs.mkdirSync(path.dirname(c.yol), { recursive: true }); fs.writeFileSync(c.yol, c.s); console.log(c.ozet); }
  fs.writeFileSync(path.join(KOK, 'sitemap-maclar.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${cikti.map(c => `<url><loc>${c.url}</loc><lastmod>${new Date(SIMDI).toISOString()}</lastmod></url>`).join('\n')}\n</urlset>\n`);
}
module.exports = { incele, secimYaz, formu, belirgin, sayfa };
if (require.main === module) calis().catch(e => { console.error(e.message); process.exit(1); });
