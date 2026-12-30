// Örnek sitelere (vitrindeki kopyalara) eklenir. Uydurma numaraya giden bağlantı açılmaz; yerine sizde ne olacağı gösterilir.
(() => {
  'use strict';
  const DEMO = /^(?:https:\/\/wa\.me\/|tel:)\+?905000000000|^mailto:/;
  let kutu;
  const goster = (baslik, metin) => {
    if (!kutu) {
      const ev = document.createElement('div'); document.body.append(ev);
      const g = ev.attachShadow({ mode: 'open' });
      g.innerHTML = `<style>
dialog{border:0;padding:0;margin:auto auto 0;width:min(100%,520px);max-width:none;max-height:85dvh;background:#fff;color:#1b1b1f;border-radius:16px 16px 0 0;font:16px/1.5 system-ui,-apple-system,Roboto,sans-serif}
dialog::backdrop{background:rgb(0 0 0/.55)}
div{padding:20px 20px calc(20px + env(safe-area-inset-bottom));overflow-wrap:anywhere}
b{display:block;font-size:17px;margin-bottom:8px}
p{margin:0 0 16px;white-space:pre-line}
p.m{background:#e7f6e4;border-radius:12px;padding:12px 14px;max-height:45dvh;overflow:auto}
button{width:100%;min-height:48px;border:0;border-radius:10px;background:#1b1b1f;color:#fff;font:600 16px system-ui,sans-serif}
button:focus-visible{outline:3px solid #2f6fde;outline-offset:2px}</style><dialog aria-labelledby="b"><div><b id="b"></b><p></p><button>Tamam</button></div></dialog>`;
      kutu = g.querySelector('dialog');
      kutu.addEventListener('click', (e) => { if (e.target === kutu || e.target.tagName === 'BUTTON') kutu.close(); });
    }
    kutu.querySelector('b').textContent = baslik;
    const p = kutu.querySelector('p'); p.textContent = metin; p.className = baslik.startsWith('WhatsApp') ? 'm' : '';
    kutu.showModal();
  };
  const anlat = (u) => {
    if (u.startsWith('tel:')) return goster('Bu örnek bir numara', 'Sizin sitenizde bu düğme doğrudan sizi arar.');
    if (u.startsWith('mailto:')) return goster('Bu örnek bir adres', 'Sizin sitenizde bu bağlantı size e-posta yazdırır.');
    const metin = new URL(u).searchParams.get('text');
    return metin ? goster("WhatsApp'ınıza gelecek mesaj", metin) : goster('Bu örnek bir numara', "Sizin sitenizde bu düğme sizin WhatsApp'ınızı açar.");
  };
  addEventListener('click', (e) => {
    const a = e.composedPath().find((n) => n.tagName === 'A');
    if (a && DEMO.test(a.href)) { e.preventDefault(); e.stopPropagation(); anlat(a.href); }
  }, true);
  const ac = window.open;
  window.open = (u, ...k) => (DEMO.test(String(u)) ? (anlat(String(u)), {}) : ac.call(window, u, ...k)); // null dönerse sayfa pencereyi engellendi sanıp aynı sekmede açar

  // Site asistanı örneği: vitrinden ?asistan ile gelinir, sayfalar arasında sürer; vitrine dönünce kapanır
  const kok = new URL('.', document.currentScript.src);
  let acik = new URLSearchParams(location.search).has('asistan');
  try { if (acik) sessionStorage.setItem('ornek-asistan', '1'); else acik = sessionStorage.getItem('ornek-asistan') === '1'; } catch { /* depolama kapalı: yalnız ilk sayfada görünür */ }
  if (acik && location.pathname.includes('/restoran/') && !location.pathname.includes('/qr/')) {
    const s = document.createElement('script'); s.src = new URL('asistan/asistan.js', kok).href; document.head.append(s);
  }
})();
