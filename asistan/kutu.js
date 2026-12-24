// Site asistanı sohbet kutusu. Siteye tek satır: <script src="https://asistan.alanadi.com/kutu.js" defer></script>
// Kendi gölge ağacında çalışır; sitenin stiline dokunmaz, sitenin stili de buna. Yanıt yalnız metin olarak basılır (HTML değil).
(() => {
  'use strict';
  const kaynak = document.currentScript && document.currentScript.src;
  if (!kaynak || window.__siteAsistani) return;
  window.__siteAsistani = true;
  const taban = new URL('.', kaynak);
  const uc = (y) => new URL(y, taban).href;
  const DEPO = 'site-asistani';

  // Depolama kapalıysa (gizli sekme, engel) konuşma yalnız sayfa açıkken sürer
  let hafiza = null;
  const oku = () => { try { return JSON.parse(localStorage.getItem(DEPO)) || hafiza; } catch { return hafiza; } };
  const yaz = (v) => { hafiza = v; try { localStorage.setItem(DEPO, JSON.stringify(v)); } catch { /* bellekte kalır */ } };
  const kimlik = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');

  const el = (ad, ozellik = {}, ...cocuk) => {
    const e = document.createElement(ad);
    for (const [k, v] of Object.entries(ozellik)) if (v !== null && v !== undefined) e.setAttribute(k, v);
    e.append(...cocuk);
    return e;
  };
  const NS = 'http://www.w3.org/2000/svg';
  const simge = (d) => {
    const s = document.createElementNS(NS, 'svg');
    for (const [k, v] of Object.entries({ viewBox: '0 0 24 24', width: 24, height: 24, fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' })) s.setAttribute(k, v);
    const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); s.append(p);
    return s;
  };
  // Marka renginin üstünde okunan yazı rengi (WCAG parlaklık): hangisinin karşıtlığı yüksekse
  const ustRenk = (h) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    return 1.05 / (l + 0.05) >= (l + 0.05) / 0.05 ? '#fff' : '#000';
  };

  const STIL = `
:host{all:initial}
*{box-sizing:border-box;margin:0;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
button,a{-webkit-tap-highlight-color:transparent}
.ac{position:fixed;bottom:calc(var(--alt) + env(safe-area-inset-bottom));z-index:2147483000;width:56px;height:56px;border:0;border-radius:50%;background:var(--renk);color:var(--ust);display:grid;place-items:center;cursor:pointer;box-shadow:0 6px 20px rgb(0 0 0/.22)}
.sag{right:16px}.sol{left:16px}
.kutu{position:fixed;bottom:calc(var(--alt) + 68px + env(safe-area-inset-bottom));z-index:2147483000;width:372px;height:min(560px,calc(100dvh - var(--alt) - 92px));background:#fff;color:#1b1b1f;border:1px solid #dcdce0;border-radius:14px;box-shadow:0 18px 50px rgb(0 0 0/.24);display:flex;flex-direction:column;overflow:hidden;transition:opacity .16s,transform .16s}
.kutu[hidden]{display:none}
.bas{display:flex;align-items:center;gap:8px;padding:6px 6px 6px 16px;background:var(--renk);color:var(--ust)}
.bas b{flex:1;font-size:16px;font-weight:600;overflow-wrap:anywhere}
.bas button{width:44px;height:44px;border:0;border-radius:8px;background:none;color:inherit;display:grid;place-items:center;cursor:pointer}
.akis{flex:1;overflow-y:auto;padding:14px 14px 4px;display:flex;flex-direction:column;gap:10px;overscroll-behavior:contain}
.m{max-width:86%;padding:9px 12px;border-radius:12px;font-size:15px;line-height:1.45;white-space:pre-wrap;overflow-wrap:anywhere}
.o{align-self:flex-start;background:#f0f0f3}
.b{align-self:flex-end;background:var(--renk);color:var(--ust)}
.m a{color:inherit}
.yol,.ornek{display:flex;flex-wrap:wrap;gap:8px}
.yol a,.ornek button{min-height:44px;display:inline-flex;align-items:center;padding:8px 14px;border:1px solid #8a8a93;border-radius:10px;background:#fff;color:#1b1b1f;font-size:14px;text-align:left;text-decoration:none;cursor:pointer}
.bekle{color:#5a5a63;font-size:14px;align-self:flex-start;padding:4px 2px}
form{display:flex;gap:8px;padding:10px 12px 8px;border-top:1px solid #e6e6ea}
textarea{flex:1;min-width:0;height:44px;max-height:110px;resize:none;padding:10px 12px;border:1px solid #8a8a93;border-radius:10px;font-size:16px;line-height:1.35;color:#1b1b1f;background:#fff}
.git{width:44px;height:44px;flex:none;border:0;border-radius:10px;background:var(--renk);color:var(--ust);display:grid;place-items:center;cursor:pointer}
.git:disabled{opacity:.5;cursor:default}
.not{padding:0 14px 10px;font-size:12px;line-height:1.4;color:#5a5a63}
.not a{color:inherit}
:focus-visible{outline:3px solid #1b1b1f;outline-offset:2px;box-shadow:0 0 0 2px #fff}
.gizli{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
@media (max-width:480px){.kutu{left:0;right:0;bottom:0;width:auto;height:min(88dvh,640px);border-radius:14px 14px 0 0;padding-bottom:env(safe-area-inset-bottom)}.acikken .ac{visibility:hidden}}
@media (prefers-reduced-motion:reduce){.kutu{transition:none}}
@media print{.kok{display:none}}`;

  const kur = (A) => {
    const ev = el('div', { 'data-site-asistani': '' });
    const golge = ev.attachShadow({ mode: 'open' });
    // Yapıcı stil sayfası sitenin güvenlik kuralına (CSP style-src) takılmaz
    try { const s = new CSSStyleSheet(); s.replaceSync(STIL); golge.adoptedStyleSheets = [s]; } catch { golge.append(el('style', {}, STIL)); }
    const kok = el('div', { class: 'kok' });
    kok.style.setProperty('--renk', A.renk); kok.style.setProperty('--ust', ustRenk(A.renk)); kok.style.setProperty('--alt', `${A.altBosluk}px`);
    const ac = el('button', { type: 'button', class: `ac ${A.yer}`, 'aria-expanded': 'false', 'aria-controls': 'kutu', 'aria-label': `${A.ad}: soru sorun` }, simge('M21 12a8 8 0 0 1-8 8H4l2-3a8 8 0 1 1 15-5z'));
    const kapat = el('button', { type: 'button', 'aria-label': 'Sohbeti kapat' }, simge('M6 6l12 12M18 6L6 18'));
    const akis = el('div', { class: 'akis', role: 'log', 'aria-live': 'polite', tabindex: '0', 'aria-label': 'Yazışma' });
    const giris = el('textarea', { id: 'giris', rows: '1', maxlength: A.soruTavan, placeholder: 'Sorunuzu yazın', enterkeyhint: 'send', autocomplete: 'off' });
    const git = el('button', { type: 'submit', class: 'git', 'aria-label': 'Gönder' }, simge('M5 12h14M13 6l6 6-6 6'));
    const form = el('form', {}, el('label', { for: 'giris', class: 'gizli' }, 'Sorunuz'), giris, git);
    const not = el('p', { class: 'not' }, `Yapay zeka yanıtlar, yanılabilir. Kişisel bilgi yazmayın. Yazışma ${A.saklamaGun} gün saklanır. `,
      el('a', { href: A.aydinlatma, target: '_blank', rel: 'noopener' }, 'Aydınlatma metni'));
    const kutu = el('div', { id: 'kutu', class: `kutu ${A.yer}`, role: 'dialog', 'aria-label': A.ad, hidden: '' }, el('div', { class: 'bas' }, el('b', {}, A.ad), kapat), akis, form, not);
    kok.append(ac, kutu); golge.append(kok); document.body.append(ev);

    const dibe = () => { akis.scrollTop = akis.scrollHeight; };
    // Yalnız https bağlantısı tıklanır olur; kalan her şey düz metin
    const metinBas = (hedef, metin) => {
      for (const p of metin.split(/(https:\/\/[^\s<>"']+[^\s<>"'.,;:!?)])/)) hedef.append(p.startsWith('https://') ? el('a', { href: p, target: '_blank', rel: 'noopener nofollow' }, p) : p);
    };
    const mesaj = (kim, metin) => {
      const m = el('div', { class: `m ${kim}` }, el('span', { class: 'gizli' }, kim === 'b' ? 'Siz: ' : 'Asistan: '));
      metinBas(m, metin); akis.append(m); dibe();
    };
    const yollar = (i, soru) => {
      if (!i) return;
      const y = el('div', { class: 'yol' });
      if (i.whatsapp) y.append(el('a', { href: `https://wa.me/${i.whatsapp}?text=${encodeURIComponent(soru)}`, target: '_blank', rel: 'noopener' }, 'WhatsApp\'tan yaz'));
      if (i.telefon) y.append(el('a', { href: `tel:${i.telefon.replace(/[^+\d]/g, '')}` }, `Ara: ${i.telefon}`));
      akis.append(y); dibe();
    };

    let acildi = false, mesgul = false;
    const ilk = () => {
      acildi = true;
      mesaj('o', A.karsilama);
      const eski = oku();
      if (eski && Date.now() - eski.zaman < 864e5 && Array.isArray(eski.mesajlar)) for (const [k, t] of eski.mesajlar) mesaj(k === 'b' ? 'b' : 'o', String(t));
      else if (A.ornekSorular.length) {
        const o = el('div', { class: 'ornek' });
        for (const s of A.ornekSorular) { const d = el('button', { type: 'button' }, s); d.addEventListener('click', () => { o.remove(); sor(s); }); o.append(d); }
        akis.append(o);
      }
    };
    const goster = (acik) => {
      kutu.hidden = !acik; kok.classList.toggle('acikken', acik); ac.setAttribute('aria-expanded', String(acik));
      if (acik) { if (!acildi) ilk(); giris.focus(); dibe(); } else ac.focus();
    };
    ac.addEventListener('click', () => goster(kutu.hidden));
    kapat.addEventListener('click', () => goster(false));
    kutu.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); goster(false); } });
    giris.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); } });
    giris.addEventListener('input', () => { giris.style.height = '44px'; giris.style.height = `${Math.min(giris.scrollHeight + 2, 110)}px`; });
    form.addEventListener('submit', (e) => { e.preventDefault(); const s = giris.value.trim(); if (s && !mesgul) { giris.value = ''; giris.style.height = '44px'; sor(s); } });

    const iste = async (govde) => {
      const d = new AbortController(), t = setTimeout(() => d.abort(), 75000);
      try {
        const r = await fetch(uc('sor'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(govde), signal: d.signal });
        return { kod: r.status, v: await r.json().catch(() => ({})) };
      } finally { clearTimeout(t); }
    };
    async function sor(soru) {
      if (mesgul) return;
      mesgul = true; git.disabled = true;
      mesaj('b', soru);
      const bekle = el('div', { class: 'bekle' }, 'Yanıt hazırlanıyor…');
      akis.append(bekle); dibe();
      const eski = oku() || {}, taze = Date.now() - (eski.zaman || 0) < 864e5;
      const govde = { soru, istek: kimlik(), konusma: taze ? eski.konusma : null, sayfa: location.pathname };
      let y;
      // Ağ koparsa bir kez daha; aynı `istek` kimliğiyle gittiği için sunucu soruyu iki kez işlemez
      try { y = await iste(govde); } catch (h) { if (h.name !== 'AbortError') { await new Promise((c) => setTimeout(c, 1500)); y = await iste(govde).catch(() => null); } }
      // İlk deneme sunucuda sürüyorsa 409 gelir: yanıtı hazır olana kadar sorulur
      for (let i = 0; y && y.kod === 409 && i < 8; i++) { await new Promise((c) => setTimeout(c, 4000)); y = await iste(govde).catch(() => null); }
      bekle.remove();
      if (y && y.kod === 200 && y.v.ok === true && typeof y.v.yanit === 'string') {
        mesaj('o', y.v.yanit); yollar(y.v.iletisim, soru);
        const gecmis = [...(taze && Array.isArray(eski.mesajlar) ? eski.mesajlar : []), ['b', soru], ['o', y.v.yanit]].slice(-20);
        yaz({ konusma: y.v.konusma, zaman: taze && eski.konusma === y.v.konusma ? eski.zaman : Date.now(), mesajlar: gecmis });
      } else {
        mesaj('o', y && y.kod === 429 ? 'Çok soru geldi. Lütfen işletmeye doğrudan yazın ya da arayın.' : 'Yanıt alınamadı. Lütfen işletmeye doğrudan yazın ya da arayın.');
        yollar(A.iletisim, soru);
      }
      mesgul = false; git.disabled = false;
    }
  };

  const basla = () => fetch(uc('ayar')).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`ayar ${r.status}`)))).then(kur)
    .catch((h) => console.warn('Site asistanı açılamadı:', h.message));   // asistan yoksa site etkilenmez, düğme hiç görünmez
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', basla); else basla();
})();
