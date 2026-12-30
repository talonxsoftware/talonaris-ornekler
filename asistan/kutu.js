// Site asistanı, "balon" görünümü (ayar.json'da görünüm yazılmazsa bu): köşede düğme, basınca açılan sohbet penceresi.
// Siteye tek satır: <script src="https://asistan.alanadi.com/kutu.js" defer></script>
// Tek sayfa uygulaması (React) ile anlaşma, hepsi isteğe bağlı:
//   window "site-asistani:git" {adres}  karta basıldı. Site preventDefault() derse geçişi kendisi yapar, demezse düz bağlantı gibi açılır.
//   window "site-asistani:sayfa"        site bunu adres değişince yollar; hazır sorular ve gizli sayfalar güncellenir.
//   sessionStorage "site-asistani-ozet" Keşif özeti; form sayfası okur ve siler. Düz sitede <textarea data-asistan-ozet> kendiliğinden dolar.
// Kendi gölge ağacında çalışır. Gelen her metin yazı olarak basılır, HTML olarak değil.
(() => {
  'use strict';
  const kaynak = document.currentScript && document.currentScript.src;
  if (!kaynak || window.__siteAsistani) return;
  window.__siteAsistani = true;
  const taban = new URL('.', kaynak), uc = (y) => new URL(y, taban).href;
  const DEPO = 'site-asistani', OZET = 'site-asistani-ozet', GUN = 864e5;

  const YAZI = {
    tr: {
      ac: 'Bize sorun', alt: 'Yapay zeka yanıtlar', kapat: 'Kapat', akis: 'Yazışma', siz: 'Siz: ', asistan: 'Asistan: ', bekle: 'Yanıt hazırlanıyor', yer: 'Sorunuzu yazın', soru: 'Sorunuz', gonder: 'Gönder',
      yasal: 'Yanıtlar hatalı olabilir. Kişisel bilgi yazmayın.', gizlilik: 'Gizlilik', cok: 'Kısa sürede çok soru geldi. Lütfen bize doğrudan yazın.', yok: 'Şu anda yanıt veremiyorum. Lütfen bize doğrudan yazın.',
      form: 'İletişim formu', wp: 'WhatsApp’tan yazın', ara: 'Bizi arayın', posta: 'E-posta gönderin',
      kesfe: 'Size uygun hizmeti bulun', sonuc: 'Size uygun olabilecek hizmetler bunlar. Seçimlerinizi forma ben yazarım, adınızı ve e-postanızı siz ekleyip gönderirsiniz.', formAc: 'Formu açın', bas: 'Baştan başlayın', bakilan: 'Baktığımız hizmetler',
    },
    en: {
      ac: 'Ask us', alt: 'Answered by AI', kapat: 'Close', akis: 'Conversation', siz: 'You: ', asistan: 'Assistant: ', bekle: 'Preparing the answer', yer: 'Type your question', soru: 'Your question', gonder: 'Send',
      yasal: 'Answers can be wrong. Do not enter personal data.', gizlilik: 'Privacy', cok: 'Too many questions in a short time. Please write to us directly.', yok: 'I cannot answer right now. Please write to us directly.',
      form: 'Contact form', wp: 'Write on WhatsApp', ara: 'Call us', posta: 'Send an email',
      kesfe: 'Find the right service', sonuc: 'These services may suit you. I will add your choices to the form; you enter your name and email and send it.', formAc: 'Open the form', bas: 'Start over', bakilan: 'Services we looked at',
    },
  };

  // ---- küçük yardımcılar
  const el = (ad, ozellik = {}, ...cocuk) => {
    const e = document.createElement(ad);
    for (const [k, v] of Object.entries(ozellik)) if (v !== null && v !== undefined && v !== false) e.setAttribute(k, v === true ? '' : v);
    e.append(...cocuk.filter((c) => c !== null && c !== undefined && c !== false));
    return e;
  };
  const NS = 'http://www.w3.org/2000/svg';
  const svg = (ozellik, ...yollar) => {
    const s = document.createElementNS(NS, 'svg'); s.setAttribute('aria-hidden', 'true');
    for (const [k, v] of Object.entries(ozellik)) s.setAttribute(k, v);
    for (const [d, renk] of yollar) { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); if (renk) p.setAttribute('fill', renk); s.append(p); }
    return s;
  };
  const simge = (d) => svg({ viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 2.1, 'stroke-linejoin': 'round' }, [d]);
  const ok = () => simge('M4 12h15M13 6l6 6-6 6');
  const uyu = (t) => new Promise((r) => setTimeout(r, t));
  const kimlik = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');
  const yol = () => location.pathname.replace(/\/+$/, '') || '/';
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const kar = (a, b, t) => { const x = rgb(a), y = rgb(b); return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')}`; };
  // Rengin üstünde okunan yazı (WCAG parlaklık): hangisinin karşıtlığı yüksekse
  const ustRenk = (h) => {
    const [r, g, b] = rgb(h).map((v) => v / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)), l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    return 1.05 / (l + 0.05) >= (l + 0.05) / 0.05 ? '#ffffff' : '#000000';
  };

  // Depolama kapalıysa (gizli sekme, engel) konuşma yalnız sayfa açıkken sürer
  let hafiza = null;
  const oku = () => { try { return JSON.parse(localStorage.getItem(DEPO)) || hafiza; } catch { return hafiza; } };
  const yaz = (v) => { hafiza = v; try { localStorage.setItem(DEPO, JSON.stringify(v)); } catch { /* bellekte kalır */ } };

  // ---- lif (yalnız temada varsa): başlığın altındaki üç kollu burgu. Her kol üç derinlik katında çizilir, kesişme her yerde doğru sırada görünür
  const DALGA = [0, .16, -.1, .12, -.14, .1, 0, .14, -.08, .1, -.12, .06, -.04, .08, 0], LIF_BOY = 16, LIF_EN = 93;
  function parca(k, kat, [koyu, acik]) {
    const D = Math.min(3, Math.max(2, devicePixelRatio)), t = document.createElement('canvas'), c = t.getContext('2d');
    const W = t.width = Math.round(LIF_EN * D), B = t.height = Math.round(LIF_BOY * D), A = B * .262, r = B * .205, g = B * .1, N = 24, tel = DALGA.length * 2 - 1;
    const [alt, ust] = [[-1, -.49], [-.51, .51], [.49, 1]][kat], govde = [], golge = [];
    for (let i = 0; i <= N; i++) {                                     // derinlik basamağı başına bir dikey geçiş
      const z = i / N * 2 - 1, d = c.createLinearGradient(0, -r, 0, r), s = c.createLinearGradient(0, -r - g, 0, r + g);
      for (let n = 0; n < tel; n++) {
        const o = n / (tel - 1) * 2 - 1, isik = Math.max(0, 1 - Math.abs(o + .35) * .95) + (n % 2 ? -.1 : DALGA[n / 2]), kenar = Math.max(0, Math.abs(o) - .78) * 1.5;
        d.addColorStop(n / (tel - 1), kar(koyu, acik, Math.min(1, Math.max(0, isik * (.68 + .36 * z) - kenar))));
      }
      const p = .42 * (kat === 2 ? Math.min(1, Math.max(0, (z - .5) * 3)) : kat ? Math.max(0, Math.min(1, (z + .5) * 3, (.5 - z) * 3)) : 0);
      for (const [y, e] of [[0, 0], [.09, .3], [.18, 1], [.8, 1], [.9, .45], [1, 0]]) s.addColorStop(y, `rgb(10 21 32 / ${p * e})`);
      govde.push(d); golge.push(s);
    }
    for (let x = 0; x < W; x++) {
      const f = 2 * Math.PI * (x / W + k / 3), z = Math.cos(f); if (z < alt || z > ust) continue;
      const i = Math.round((z + 1) / 2 * N), R = 1 + .07 * z, y = B / 2 + A * Math.sin(f);
      if (kat) { c.setTransform(1, 0, 0, R, 0, y + g * .12); c.fillStyle = golge[i]; c.fillRect(x, -r - g, 1, 2 * (r + g)); }
      c.setTransform(1, 0, 0, R, 0, y); c.fillStyle = govde[i]; c.fillRect(x, -r, 1, 2 * r);
      if (z > -.2) { c.fillStyle = `rgb(255 255 255 / ${(.12 + .34 * z).toFixed(2)})`; c.fillRect(x, -r * .4, 1, r * .1); }
    }
    return `url(${t.toDataURL()})`;
  }

  // ---- renkler: ayardaki `tema`, yoksa işletmenin tek renginden türetilir
  function temaKur(A) {
    const t = A.tema || {}, r = A.renk, z = (t.zeminler || {})[t.zemin] || { z: '#ffffff', y: '#14181d', y2: '#454c55', dugme: r, dugmeY: ustRenk(r) };
    return { yazi: t.yazi, katman: t.katman ?? 2147483000, gizli: t.gizli || [], amblem: t.amblem, z };
  }

  const STIL = `
:host{all:initial;position:fixed;right:0;bottom:0;width:0;height:0}
*{box-sizing:border-box;min-width:0}
[hidden]{display:none!important}
.kok{--yay:cubic-bezier(.22,1,.36,1);--yan:clamp(16px,2vw,32px);--dip:env(safe-area-inset-bottom,0px);font:400 16px/1.46 var(--yazi);color:var(--y);-webkit-text-size-adjust:100%;text-size-adjust:100%}
button,textarea{font:inherit;color:inherit}
button{cursor:pointer;background:none;border:0;padding:0;margin:0;text-align:left}
a{color:inherit;text-decoration:none}
button,a{-webkit-tap-highlight-color:transparent}
svg{flex:none;width:20px;height:20px}
:focus{outline:none}
:focus-visible{outline:3px solid var(--y);outline-offset:2px;box-shadow:0 0 0 2px var(--z)}
.gizli{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.ac{position:fixed;bottom:calc(var(--alt) + var(--dip));height:60px;padding:0 24px 0 20px;border-radius:30px;background:var(--renk);color:var(--ust);display:flex;align-items:center;gap:11px;font-weight:620;font-stretch:106%;white-space:nowrap;box-shadow:0 0 0 2px var(--z),0 10px 28px rgb(0 0 0/.26);transition:transform .3s var(--yay),opacity .2s,visibility 0s}
.ac:focus-visible{outline-color:var(--dugme);box-shadow:0 0 0 2px var(--z)}
.ac svg{width:25px;height:25px}
.sag{right:var(--yan)}.sol{left:var(--yan)}
.acik .ac{opacity:0;transform:scale(.8);visibility:hidden;transition:transform .2s,opacity .2s,visibility 0s .2s}
.perde{display:none}
.pen{position:fixed;bottom:calc(max(var(--alt),20px) + var(--dip));width:404px;height:min(660px,calc(100vh - var(--alt) - 40px));height:min(660px,calc(100dvh - max(var(--alt),20px) - 20px));background:var(--z);border-radius:16px;overflow:hidden;display:flex;flex-direction:column;box-shadow:0 0 0 1px rgb(0 0 0/.1),0 24px 70px rgb(0 0 0/.3);transform-origin:100% 100%;transition:transform .42s var(--yay),opacity .22s,visibility 0s}
.pen.sol{transform-origin:0 100%}
.pen.sakli{opacity:0;transform:translateY(18px) scale(.94);visibility:hidden;transition:transform .22s,opacity .18s,visibility 0s .22s}
.bas{background:var(--renk);color:var(--ust);display:flex;align-items:center;gap:13px;padding:11px 8px 11px 18px}
.lifli .bas{padding-bottom:20px}
.amblem{width:42px;height:32px}
.bas div{flex:1}.bas b{display:block;font-size:17px;font-weight:640;font-stretch:110%;line-height:1.25;overflow-wrap:anywhere}.bas small{display:block;font-size:14px;line-height:1.3;opacity:.82}
.bas button{width:44px;height:44px;display:grid;place-items:center;border-radius:8px}.bas button svg{width:22px;height:22px}
.bas button:focus-visible{outline-color:var(--ust);outline-offset:-3px;box-shadow:none}
.lif{position:relative;height:0;z-index:2}
.lif div{position:absolute;inset:-8px 0 auto;height:16px;overflow:hidden}
.lif i{position:absolute;inset:0 0 0 -93px;background-size:93px 16px;animation:ak 1.5s linear infinite paused}
.bekler .lif i{animation-play-state:running}
@keyframes ak{to{transform:translateX(93px)}}
.akis{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:22px 18px 14px;display:flex;flex-direction:column;gap:10px;position:relative;scrollbar-width:thin;scrollbar-color:var(--cerceve) transparent}
.akis:focus-visible{outline-offset:-3px;box-shadow:none}
.akis>*,.tur>*{flex:none}
.tur{display:flex;flex-direction:column;gap:10px}
.m{max-width:88%;padding:11px 15px;white-space:pre-line;overflow-wrap:anywhere;border-radius:14px}
.o{align-self:flex-start;background:var(--balon);border-bottom-left-radius:4px}
.b{align-self:flex-end;background:var(--renk);color:var(--ust);border-bottom-right-radius:4px;margin-top:6px}
.gir{animation:gir .38s var(--yay) both}
@keyframes gir{from{opacity:0;transform:translateY(10px)}}
.nokta{display:flex;gap:7px;padding:17px 16px}.nokta i{width:9px;height:9px;border-radius:50%;animation:at 1.1s infinite}.nokta i:nth-of-type(2){animation-delay:.15s}.nokta i:nth-of-type(3){animation-delay:.3s}
@keyframes at{0%,60%,100%{transform:none}30%{transform:translateY(-6px)}}
.sec{display:flex;flex-wrap:wrap;gap:8px;margin-top:4px}
.sec button{min-height:44px;padding:8px 15px;border-radius:22px;box-shadow:inset 0 0 0 1.5px var(--cerceve);font-size:15.5px;font-weight:560;line-height:1.25}
.sec .ana{background:var(--dugme);color:var(--dugme-y);box-shadow:none;font-weight:620;display:inline-flex;align-items:center;gap:8px}.sec .ana svg{width:18px;height:18px}
.kartlar{border-radius:12px;border:1.5px solid var(--cizik);background:var(--kutu);overflow:hidden}
.kart{display:flex;align-items:center;gap:13px;padding:10px 14px 10px 15px;min-height:62px}
.kart+.kart{border-top:1.5px solid var(--cizik)}
.kart:focus-visible{outline-offset:-3px;box-shadow:none}
.kart div{flex:1}.kart b{display:block;font-weight:620;line-height:1.3}.kart span{display:block;font-size:14.4px;line-height:1.38;color:var(--y2)}
.kart svg{transition:transform .3s var(--yay)}
form{display:flex;gap:8px;padding:10px 14px 0;align-items:end;margin:0}
textarea{flex:1;resize:none;height:50px;max-height:122px;margin:0;padding:12px 14px;border:1.5px solid var(--cerceve);border-radius:10px;background:var(--kutu);line-height:1.45;-webkit-appearance:none;appearance:none}
textarea::placeholder{color:var(--y2);opacity:1}
.git{width:50px;height:50px;border-radius:10px;background:var(--dugme);color:var(--dugme-y);display:grid;place-items:center;flex:none}.git svg{width:22px;height:22px}
.git:disabled{opacity:.45;cursor:default}
.yasal{margin:0;padding:0 16px calc(3px + var(--dip));font-size:12.8px;line-height:1.4;color:var(--y2)}
.yasal a{display:inline-block;padding:14px 5px;margin-inline:-5px;text-decoration:underline;text-underline-offset:3px}
@media (hover:hover){.ac:hover{transform:translateY(-2px)}.kart:hover svg{transform:translateX(4px)}.sec button:not(.ana):hover{background:var(--balon)}}
@media (max-width:520px),(max-height:480px){
.ac{width:56px;height:56px;padding:0;justify-content:center;bottom:calc(var(--alt-dar) + var(--dip))}
.ac span{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
}
@media (max-width:520px){
.pen,.pen.sol{left:0;right:0;bottom:var(--klavye,0px);width:auto;height:calc(100vh - 44px);height:calc(var(--gorunen,100dvh) - var(--pay,44px));border-radius:16px 16px 0 0;transform-origin:50% 100%}
.perde{display:block;position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;touch-action:none;transition:opacity .25s}
.acik .perde{opacity:.5;pointer-events:auto}
}
@media (max-height:480px){.pen{height:calc(100vh - 16px);height:calc(var(--gorunen,100dvh) - var(--pay,16px));bottom:var(--klavye,8px)}.bas{padding-block:4px}.lifli .bas{padding-bottom:12px}.akis{padding-top:16px}}
@media (prefers-reduced-motion:reduce){.lif i,.nokta i{animation:none}.pen,.ac,.kart svg{transition-duration:.01s!important}.gir{animation-duration:.01s}}
@media (forced-colors:active){.ac,.pen,.git,.sec button,.m{border:1px solid ButtonText}}
@media print{.kok{display:none}}`;

  // ---- durum: arayüz yeniden kurulsa da (dil değişti) konuşma sürer
  let konusma = null, basladi = 0, turlar = [], acikti = false, sokum = null, bitti = () => {}, kuyruk = Promise.resolve();
  const eski = oku();
  if (eski && Date.now() - eski.zaman < GUN && Array.isArray(eski.turlar)) {
    turlar = eski.turlar.filter((t) => t && typeof t.soru === 'string' && typeof t.yanit === 'string'); basladi = eski.zaman; konusma = typeof eski.konusma === 'string' ? eski.konusma : null;
  } else if (eski) { hafiza = null; try { localStorage.removeItem(DEPO); } catch { /* zaten yok */ } }      // aydınlatma metni: 24 saatten eski konuşma ilk ziyarette silinir
  const sakla = () => yaz({ konusma, zaman: basladi, turlar: turlar.filter((t) => t.yanit !== null).slice(-20).map(({ soru, yanit, kart, ulas }) => ({ soru, yanit, kart, ulas })) });
  const bekliyor = () => turlar.some((t) => t.yanit === null);

  const gonder = async (govde) => {
    const d = new AbortController(), t = setTimeout(() => d.abort(), 75000);
    try {
      const r = await fetch(uc('sor'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(govde), signal: d.signal });
      return { kod: r.status, v: await r.json().catch(() => ({})) };
    } finally { clearTimeout(t); }
  };
  // Sorular sırayla gider: hazır yanıtlı soru da gider ki ardından yazılan soru konuyu hatırlasın
  const iste = (soru, dil, sayfa = location.pathname) => (kuyruk = kuyruk.then(async () => {
    const govde = { soru, istek: kimlik(), konusma, sayfa, dil };
    let y;
    // Ağ koparsa bir kez daha; aynı `istek` kimliğiyle gittiği için sunucu soruyu iki kez işlemez
    try { y = await gonder(govde); } catch (h) { if (h.name !== 'AbortError') { await uyu(1500); y = await gonder(govde).catch(() => null); } }
    // İlk deneme sunucuda sürüyorsa 409 gelir: yanıtı hazır olana kadar sorulur
    for (let i = 0; y && y.kod === 409 && i < 8; i++) { await uyu(4000); y = await gonder(govde).catch(() => null); }
    if (y && y.kod === 200 && y.v.ok === true && typeof y.v.yanit === 'string') { konusma = y.v.konusma; sakla(); return y.v; }
    return { hata: y && y.kod === 429 ? 'cok' : 'yok' };
  }));

  function kur(A) {
    const dil = A.dil === 'en' || (!A.dil && document.documentElement.lang.startsWith('en')) ? 'en' : 'tr', T = YAZI[dil], tema = temaKur(A), z = tema.z;
    const kartlar = Object.fromEntries((A.kartlar || []).map((k) => [k.kimlik, k])), hazir = A.hazir || [];
    const sade = (s) => s.toLocaleLowerCase('tr').replace(/ı/g, 'i').replace(/[\s?!.’']+/g, ' ').trim();
    const dar = matchMedia('(max-width:520px)'), az = matchMedia('(prefers-reduced-motion: reduce)');

    // ---- ağaç
    const ev = el('div', { 'data-site-asistani': '' }), golge = ev.attachShadow({ mode: 'open' });
    ev.style.zIndex = tema.katman;
    // Yapıcı stil sayfası sitenin güvenlik kuralına (CSP style-src) takılmaz
    try { const s = new CSSStyleSheet(); s.replaceSync(STIL); golge.adoptedStyleSheets = [s]; } catch { golge.append(el('style', {}, STIL)); }
    const dugme = (ozellik, is, ...c) => { const b = el('button', { type: 'button', ...ozellik }, ...c); b.addEventListener('click', is); return b; };
    const yer = A.yer === 'sol' ? 'sol' : 'sag';
    const acD = dugme({ class: `ac ${yer}`, 'aria-expanded': 'false', 'aria-haspopup': 'dialog' }, () => goster(true), simge('M4 4.5h16V16h-8.5L7 20v-4H4zM8 8.7h8M8 12h5'), el('span', {}, T.ac));
    const kapatD = dugme({ 'aria-label': T.kapat }, () => goster(false), simge('M5 5l14 14M19 5L5 19'));
    const akis = el('div', { class: 'akis', role: 'log', 'aria-live': 'polite', tabindex: '0', 'aria-label': T.akis });
    const giris = el('textarea', { id: 'giris', rows: '1', maxlength: A.soruTavan, placeholder: T.yer, enterkeyhint: 'send', autocomplete: 'off' });
    const git = el('button', { type: 'submit', class: 'git', 'aria-label': T.gonder }, ok()), form = el('form', {}, el('label', { for: 'giris', class: 'gizli' }, T.soru), giris, git);
    const lif = z.lif && el('div', { class: 'lif', 'aria-hidden': 'true' }, ...Array.from({ length: 9 }, (_, i) => { const x = el('i'); x.style.backgroundImage = parca(i % 3, Math.floor(i / 3), z.lif[i % 3]); return el('div', {}, x); }));
    const amblem = tema.amblem && svg({ viewBox: tema.amblem.kutu, class: 'amblem' }, ...tema.amblem.yollar);
    const pen = el('section', { class: `pen sakli ${yer}${lif ? ' lifli' : ''}`, role: 'dialog', 'aria-label': A.ad },
      el('div', { class: 'bas' }, amblem, el('div', {}, el('b', {}, A.ad), el('small', {}, T.alt)), kapatD), lif, akis, form, el('p', { class: 'yasal' }, `${T.yasal} `, baglanti(A.aydinlatma, {}, T.gizlilik)));
    const perde = el('div', { class: 'perde' }), kok = el('div', { class: 'kok', lang: dil }, perde, acD, pen);
    for (const [k, v] of Object.entries({ '--yazi': `${tema.yazi ? `"${tema.yazi}",` : ''}system-ui,-apple-system,"Segoe UI",Roboto,sans-serif`, '--renk': A.renk, '--ust': ustRenk(A.renk), '--z': z.z, '--y': z.y, '--y2': z.y2, '--dugme': z.dugme, '--dugme-y': z.dugmeY,
      '--balon': kar(z.z, z.y, .09), '--cizik': kar(z.z, z.y, .2), '--cerceve': kar(z.z, z.y, .6), '--kutu': '#ffffff', '--alt': `${A.altBosluk}px`, '--alt-dar': `${(A.tema || {}).altBoslukDar ?? A.altBosluk}px` })) kok.style.setProperty(k, v);
    golge.append(kok); document.body.append(ev);

    // ---- bağlantılar: site içi olan siteye sorulur, dışarısı yeni sekmede açılır
    function baglanti(adres, ozellik, ...c) {
      const icerde = adres.startsWith('/'), a = el('a', { href: adres, ...ozellik, ...(/^https:/.test(adres) && { target: '_blank', rel: 'noopener' }) }, ...c);
      if (icerde) a.addEventListener('click', (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;   // yeni sekmede açmak tarayıcıya kalır
        if (siteyeSor(adres)) e.preventDefault();
      });
      return a;
    }
    // Bilgisayarda pencere açık kalır, konuşma yeni sayfada sürer; telefonda sayfayı örttüğü için kapanır
    function siteyeSor(adres) {
      if (dispatchEvent(new CustomEvent('site-asistani:git', { cancelable: true, detail: { adres } }))) return false;
      if (dar.matches) goster(false, false);
      return true;
    }
    const kartCiz = (k) => baglanti(k.adres, { class: 'kart' }, el('div', {}, el('b', {}, k.baslik), (k.sure || k.alt) && el('span', {}, k.sure || k.alt)), ok());
    const kartListe = (l) => l.length > 0 && el('div', { class: 'kartlar gir' }, ...l.map(kartCiz));
    function ulasim(soru) {                                            // yanıt yoksa ya da kart kalmadıysa: işletmeye giden yol
      const i = A.iletisim || {}, v = [];
      if (i.whatsapp) v.push({ baslik: T.wp, adres: `https://wa.me/${i.whatsapp}?text=${encodeURIComponent(soru)}` });
      if (i.form && i.form !== yol()) v.push(Object.values(kartlar).find((k) => k.adres === i.form) || { baslik: T.form, adres: i.form });
      if (i.telefon) v.push({ baslik: T.ara, alt: i.telefon, adres: `tel:${i.telefon.replace(/[^+\d]/g, '')}` });
      if (!v.length && i.eposta) v.push({ baslik: T.posta, alt: i.eposta, adres: `mailto:${i.eposta}` });
      return v.slice(0, 2);
    }
    function turKartlari(t) {                                          // bulunulan sayfaya kart verilmez
      const hepsi = (t.kart || []).map((k) => kartlar[k]).filter(Boolean), kalan = hepsi.filter((k) => k.adres !== yol()).slice(0, 2);
      return kalan.length ? kalan : t.ulas || hepsi.length ? ulasim(t.soru) : [];
    }

    // ---- yazışma
    // Yalnız https bağlantısı tıklanır olur; kalan her şey düz metin
    const metin = (s) => s.split(/(https:\/\/[^\s<>"']+[^\s<>"'.,;:!?)])/).map((p) => (p.startsWith('https://') ? el('a', { href: p, target: '_blank', rel: 'noopener nofollow', style: 'text-decoration:underline' }, p) : p));
    const balon = (kim, s) => el('div', { class: `m ${kim} gir` }, el('span', { class: 'gizli' }, kim === 'b' ? T.siz : T.asistan), ...(kim === 'b' ? [s] : metin(s)));
    // Yeni yanıtın başı görünür kalır: uzun yanıtta akış sona atlamaz, sorunun hemen altında durur
    const kaydir = (e) => akis.scrollTo({ top: Math.max(0, e.offsetTop - 14), behavior: az.matches ? 'auto' : 'smooth' });
    const secSil = () => akis.querySelectorAll('.sec').forEach((s) => s.remove());
    const secenek = (...l) => { const s = el('div', { class: 'sec gir' }, ...l.filter(Boolean).map(([ad, is, ana]) => dugme({ class: ana && 'ana' }, is, ad, ana && ok()))); akis.append(s); return s; };
    const kesfe = () => A.kesif && [T.kesfe, () => { akis.append(balon('b', T.kesfe)); kesif([]); }, true];
    const nokta = () => el('div', { class: 'm o nokta gir' }, el('span', { class: 'gizli' }, T.bekle), ...[0, 1, 2].map((i) => { const n = el('i'); n.style.background = z.lif ? kar(...z.lif[i], .45) : z.y2; return n; }));
    const dugumler = new Map();
    function turCiz(t) {
      const d = dugumler.get(t);
      if (d) { d.lastElementChild.replaceWith(...[balon('o', t.yanit), kartListe(turKartlari(t))].filter(Boolean)); return d; }
      const y = el('div', { class: 'tur' }, balon('b', t.soru), ...(t.yanit === null ? [nokta()] : [balon('o', t.yanit), kartListe(turKartlari(t))].filter(Boolean)));
      dugumler.set(t, y); akis.append(y); return y;
    }
    function hazirSorular() {
      const s = hazir.filter((h) => h.sayfa.includes(yol())).map((h) => h.soru), l = s.length ? s : (A.ornekSorular || []).length ? A.ornekSorular : hazir.slice(0, 3).map((h) => h.soru);
      return l.slice(0, 4);
    }
    let bosta = false;                                                 // yalnız karşılama duruyor: sayfa değişince hazır sorular da değişir
    function basla() {
      akis.replaceChildren(balon('o', A.karsilama)); dugumler.clear(); bosta = !turlar.length;
      turlar.forEach(turCiz);
      if (bosta) secenek(kesfe(), ...hazirSorular().map((s) => [s, () => sor(s)])); else if (!bekliyor()) secenek(kesfe());
      mesgul(); requestAnimationFrame(() => { akis.scrollTop = bosta ? 0 : akis.scrollHeight; });
    }
    const mesgul = () => { git.disabled = bekliyor(); pen.classList.toggle('bekler', bekliyor()); };

    async function sor(soru) {
      if (!soru || bekliyor()) return;
      const h = hazir.find((x) => sade(x.soru) === sade(soru)), t = { soru, yanit: null, kart: h ? h.kart : [], ulas: false };
      if (!basladi || Date.now() - basladi >= GUN) { basladi = Date.now(); konusma = null; turlar = []; }
      turlar.push(t); bosta = false; secSil(); kaydir(turCiz(t)); mesgul();
      const istek = iste(soru, dil);
      if (h) { await uyu(650); t.yanit = h.yanit; } else {
        const [v] = await Promise.all([istek, uyu(650)]);
        t.kart = (v.kartlar || []).map((k) => k.kimlik); t.ulas = !!v.hata || (v.sonuc !== 'yanit' && !t.kart.length); t.yanit = v.hata ? T[v.hata] : v.yanit;
      }
      sakla(); bitti(t);                                               // bu arada dil değiştiyse yanıtı yeni arayüz çizer
    }
    bitti = (t) => { const alttaydi = akis.lastElementChild === dugumler.get(t), y = turCiz(t); mesgul(); if (alttaydi) kaydir(y); };

    // ---- Keşif sohbetin içinde: asistan sorar, ziyaretçi seçer. Kural ayarda, model yok
    function kesif(secim) {
      const S = A.kesif.sorular, i = secim.length; bosta = false; secSil();
      if (i < S.length) {
        const m = balon('o', S[i].soru), once = akis.lastElementChild; akis.append(m);
        secenek(...S[i].secenekler.map((o) => [o.ad, () => { akis.append(balon('b', o.ad)); kesif([...secim, o]); }]));
        kaydir(once || m);
      } else {
        const p = {}; secim.forEach((o) => Object.entries(o.puan).forEach(([k, v]) => { p[k] = (p[k] || 0) + v; }));
        const s = Object.entries(p).sort((a, b) => b[1] - a[1]), iyi = s.filter((x) => x[1] >= 3).slice(0, 3), son = (iyi.length < 2 ? s.slice(0, 2) : iyi).map((x) => kartlar[x[0]]).filter(Boolean);
        const ozet = [...S.map((x, n) => (x.ozet ? `${x.ozet}: ${secim[n].ad}` : `${x.soru} ${secim[n].ad}`)), `${T.bakilan}: ${son.map((k) => k.baslik).join(', ')}`].join('\n'), once = akis.lastElementChild;
        akis.append(balon('o', T.sonuc), kartListe(son) || '');
        secenek([T.formAc, () => {
          try { sessionStorage.setItem(OZET, ozet); } catch { /* depolama kapalı: form boş açılır */ }
          if (!siteyeSor(A.kesif.adres)) location.assign(A.kesif.adres);
        }, true], [T.bas, () => kesif([])]);
        kaydir(once);
      }
      const ilk = akis.lastElementChild.querySelector('button'); if (golge.activeElement === null || golge.activeElement === document.body) (matchMedia('(pointer:fine)').matches ? ilk : akis).focus({ preventScroll: true });
    }

    // ---- açma, kapama
    const gizliSayfa = () => tema.gizli.includes(yol()), acikMi = () => !pen.classList.contains('sakli');
    function goster(acik, odak = true) {
      if (acik === acikMi()) return;
      acikti = acik; kok.classList.toggle('acik', acik); pen.classList.toggle('sakli', !acik); acD.setAttribute('aria-expanded', String(acik));
      if (acik) {
        if (dar.matches) pen.setAttribute('aria-modal', 'true'); else pen.removeAttribute('aria-modal');
        if (!akis.childElementCount) basla();
        // Dokunmatikte kutuya odaklanmak klavyeyi açar ve yazışmayı örter
        if (odak) (matchMedia('(pointer:fine)').matches ? giris : akis).focus({ preventScroll: true });
      } else { giris.blur(); if (odak && !gizliSayfa()) acD.focus({ preventScroll: true }); }
    }
    const d = new AbortController(), dinle = (k, tur, is, o) => k.addEventListener(tur, is, { ...o, signal: d.signal });
    const boyla = () => { giris.style.height = '50px'; giris.style.height = `${Math.min(giris.scrollHeight + 3, 122)}px`; };
    giris.addEventListener('input', boyla);
    giris.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); } });
    form.addEventListener('submit', (e) => { e.preventDefault(); const s = giris.value.trim(); if (s && !bekliyor()) { giris.value = ''; boyla(); sor(s); } });
    perde.addEventListener('click', () => goster(false));
    perde.addEventListener('touchmove', (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
    pen.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); goster(false); }
      if (e.key !== 'Tab' || !dar.matches) return;                     // telefonda sayfayı örter: odak içeride döner. Bilgisayarda sayfa da kullanılır
      const o = [...pen.querySelectorAll('button,a,textarea,.akis')].filter((x) => !x.disabled && x.offsetParent !== null), i = o.indexOf(golge.activeElement);
      if (e.shiftKey ? i <= 0 : i === o.length - 1) { e.preventDefault(); o[e.shiftKey ? o.length - 1 : 0].focus(); }
    });
    // Telefon klavyesi ekranın altını örter: pencere görünen alana sığar
    if (window.visualViewport) {
      const v = visualViewport, olc = () => {
        const var_ = golge.activeElement === giris && v.scale < 1.05 && innerHeight - v.height > 120;
        for (const [ad, deger] of [['--klavye', `${Math.max(0, innerHeight - v.height - v.offsetTop)}px`], ['--gorunen', `${v.height}px`], ['--pay', '8px']]) if (var_) pen.style.setProperty(ad, deger); else pen.style.removeProperty(ad);
      };
      dinle(v, 'resize', olc); dinle(v, 'scroll', olc);
    }
    let sayfa = yol();
    const sayfaBak = () => {
      if (yol() === sayfa) return;
      sayfa = yol(); acD.hidden = gizliSayfa();
      if (gizliSayfa()) goster(false, false);
      if (bosta) basla();
    };
    dinle(window, 'popstate', () => setTimeout(sayfaBak)); dinle(window, 'site-asistani:sayfa', sayfaBak);
    acD.hidden = gizliSayfa();

    if (A.kesif && A.kesif.adres === yol()) {                          // düz sitede özeti forma kendimiz yazarız
      const m = document.querySelector('textarea[data-asistan-ozet]');
      try { const o = sessionStorage.getItem(OZET); if (m && o && !m.value) { m.value = o; sessionStorage.removeItem(OZET); } } catch { /* depolama kapalı */ }
    }
    if (acikti && !gizliSayfa()) goster(true, false);                  // dil değişti: açık pencere açık kalır
    sokum = () => { d.abort(); ev.remove(); };
  }

  // ---- açılış. Asistan yoksa site etkilenmez, düğme hiç görünmez. Sayfanın dili değişince o dilin ayarıyla yeniden kurulur
  let istenen = null;
  function dilBak() {
    const dil = (document.documentElement.lang || '').slice(0, 2);
    if (dil === istenen) return;
    istenen = dil;
    fetch(uc(`ayar?dil=${encodeURIComponent(dil)}`)).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`ayar ${r.status}`)))).then((A) => { if (dil !== istenen) return; if (sokum) sokum(); kur(A); })
      .catch((h) => { if (dil === istenen) istenen = null; console.warn('Site asistanı açılamadı:', h.message); });
  }
  const hazirla = () => { dilBak(); new MutationObserver(dilBak).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] }); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hazirla); else hazirla();
})();
