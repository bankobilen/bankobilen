// Telefonda altta "Uygulamayi indir" seridi (1 Ocak 2027). Tum sayfalar bu tek dosyayi kullanir.
// Sayfadaki magaza dugmeleri ekrandayken gizlenir; kapatilinca 7 gun cikmaz.
// iPhone Safari'de Apple'in hazir seridi cikar (apple-itunes-app etiketi), bu serit cikmaz.
(() => {
const u = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(u), A = 'indirSerit';
if (!ios && !/Android/.test(u) || innerWidth >= 1000) return;
if (ios && /Version\//.test(u) && /Safari\//.test(u) && !/CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|GSA\/|DuckDuckGo|YaBrowser/.test(u)) return;
try { if (Date.now() - localStorage.getItem(A) < 6048e5) return; } catch {}
const M = {"tr":["Gol olunca telefonuna bildirim gelsin","İndir"],"en":["Get goal alerts on your phone","Install"],"de":["Tor-Benachrichtigungen aufs Handy","Laden"],"fr":["Reçois les alertes de but sur ton téléphone","Installer"],"es":["Recibe alertas de gol en tu móvil","Instalar"],"it":["Ricevi le notifiche dei gol sul telefono","Installa"],"pt":["Receba alertas de gol no seu celular","Instalar"],"ar":["تنبيهات الأهداف على هاتفك","تنزيل"],"ru":["Уведомления о голах на телефон","Скачать"],"sw":["Pata arifa za magoli kwenye simu yako","Pakua"],"id":["Notifikasi gol di ponselmu","Instal"],"el":["Ειδοποιήσεις για γκολ στο κινητό σου","Λήψη"],"pl":["Powiadomienia o golach na telefonie","Pobierz"],"ro":["Primește alerte de gol pe telefon","Instalează"],"hr":["Obavijesti o golovima na mobitelu","Preuzmi"],"hu":["Gólértesítések a telefonodra","Letöltés"],"nl":["Doelpuntmeldingen op je telefoon","Installeer"]};
const m = M[document.documentElement.lang] || M.en, kok = new URL('.', document.currentScript.src);
const play = 'https://play.google.com/store/apps/details?id=com.bankobilen.bet_predict&referrer=' + encodeURIComponent('utm_source=site&utm_medium=serit&utm_campaign=tanitim');
const s = document.createElement('style');
s.textContent = '#indirS{position:fixed;inset:auto 0 0;z-index:20;display:flex;align-items:center;gap:10px;padding:10px 12px calc(10px + env(safe-area-inset-bottom));padding-inline-start:2px;background:#12402a;color:#cfe0d4;font-size:13px;line-height:1.3;box-shadow:0 -8px 24px #0005;transition:transform .25s,visibility .25s}#indirS.g{transform:translateY(110%);visibility:hidden}#indirS button{flex:none;width:44px;height:48px;padding:0;border:0;background:none;color:#b9cdbf;font:400 24px/1 system-ui;cursor:pointer}#indirS img{flex:none;width:44px;height:44px;border-radius:11px}#indirS div{flex:1;min-width:0}#indirS b{display:block;color:#fff;font-size:15px}#indirS a{flex:none;display:flex;align-items:center;min-height:44px;padding:0 16px;border-radius:11px;background:#c6f432;color:#0b2016;font-weight:700;font-size:15px;text-decoration:none}@media(prefers-reduced-motion:reduce){#indirS{transition:none}}';
const k = document.createElement('aside');
k.id = 'indirS'; k.className = 'g'; k.setAttribute('aria-label', 'Banko Bilen');
k.innerHTML = '<button type="button" aria-label="×">×</button><img alt="" src="' + kok + 'img/logo.webp"><div><b>Banko Bilen</b><span></span></div><a></a>';
k.querySelector('span').textContent = m[0];
const a = k.querySelector('a'); a.textContent = m[1]; a.href = ios ? 'https://apps.apple.com/app/id1540500099' : play;
document.head.append(s); document.body.append(k);
const gorunen = new Set(), g = new IntersectionObserver(e => { e.forEach(x => x.isIntersecting ? gorunen.add(x.target) : gorunen.delete(x.target)); k.classList.toggle('g', gorunen.size > 0); });
const d = document.querySelectorAll('a.dug[href*="play.google"],a.dug[href*="apps.apple"]');
d.forEach(x => g.observe(x)); if (!d.length) k.classList.remove('g');
document.body.style.paddingBottom = '72px';
k.querySelector('button').onclick = () => { g.disconnect(); k.remove(); document.body.style.paddingBottom = ''; try { localStorage.setItem(A, Date.now()); } catch {} };
})();
