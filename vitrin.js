// Vitrin ana sayfası. Çevrimdışı kullanım isteğe bağlı: adresin sonuna ?indir yazılıp bir kez açılınca bütün örnekler telefona iner.
(() => {
  'use strict';
  // Sıradaki müşteri önceki denemenin izini görmesin
  const temizle = () => { try { sessionStorage.removeItem('ornek-asistan'); localStorage.removeItem('site-asistani'); } catch { /* depolama kapalı */ } };
  temizle(); addEventListener('pageshow', temizle);

  const durum = document.getElementById('durum'), yaz = (m) => { durum.hidden = false; durum.textContent = m; };
  const ON = 'talonaris-vitrin-';
  async function indir(S, ad) {
    const yeni = await caches.open(ad), sira = [...S.dosyalar]; let n = 0;
    const isci = async () => { for (let y; (y = sira.shift()) !== undefined;) { const r = await fetch(y, { cache: 'reload' }); if (!r.ok) throw new Error(`${y} ${r.status}`); await yeni.put(y, r); yaz(`Örnekler telefona iniyor: ${++n} / ${S.dosyalar.length}`); } };
    const biten = await Promise.allSettled([1, 2, 3, 4].map(() => isci().catch((h) => { sira.length = 0; throw h; })));   // biri düşerse kalan iş bırakılır
    const hata = biten.find((b) => b.status === 'rejected');
    if (hata) { await caches.delete(ad); throw hata.reason; }                                       // yarım sürüm iz bırakmaz, eskisi yerinde
    for (const k of await caches.keys()) if (k.startsWith(ON) && k !== ad) await caches.delete(k);   // eskisi ancak yenisi tamamsa silinir
  }
  (async () => {
    const istendi = new URLSearchParams(location.search).has('indir');
    if (!('serviceWorker' in navigator) || !('caches' in window)) { if (istendi) yaz('Bu tarayıcı örnekleri telefona indiremiyor. İnternetle açılır.'); return; }
    const var_ = (await caches.keys()).filter((k) => k.startsWith(ON));
    if (!istendi && !var_.length) return;
    let S;
    try { const r = await fetch('surum.json', { cache: 'no-store' }); if (!r.ok) throw new Error(r.status); S = await r.json(); } catch { if (istendi) yaz('İnternet yok, örnekler indirilemedi.'); return; }
    const ad = ON + S.surum;
    try {
      const taze = localStorage.getItem('vitrin-hazir') === ad && var_.includes(ad);
      if (!taze) { await indir(S, ad); localStorage.setItem('vitrin-hazir', ad); }
      await navigator.serviceWorker.register('sw.js');
      if (!taze && !istendi) return location.reload();                                   // yeni sürüm indi, ekrandaki eskiydi
      if (istendi) yaz('Hazır. Örnekler bu telefonda internetsiz de açılır.'); else durum.hidden = true;
    } catch (h) { console.warn(h); yaz('Örneklerin hepsi inmedi. İnternetle açılmaya devam eder; indirmek için sayfayı yenileyin.'); }
  })();
})();
