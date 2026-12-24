// Randevu örneği: randevu-panel ekranlarının (sablonlar/*.html, panel.css) sunucusuz denemesi. Kayıtlar yalnız bu telefonda durur,
// her gün baştan kurulur. Gerçek panelde aynı işleri sunucu ve veritabanı yapar (giriş, roller, çift randevu kilidi).
(() => {
  'use strict';
  const GUNLER = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'], KISA = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
  const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  const DURUM = { bekliyor: 'Onay bekliyor', onayli: 'Onaylı', geldi: 'Geldi', gelmedi: 'Gelmedi', iptal: 'İptal' };
  const ISLETME = 'Örnek Kuaför', ADIM = 15, CALISMA = [[540, 750], [810, 1140]];           // 09.00–12.30, 13.30–19.00; pazar kapalı
  const KISI = ['Ayşe Yılmaz', 'Burak Şen', 'Ceren Aydınoğlu'];
  const HIZMET = [{ ad: 'Saç kesimi', sure: 30, fiyat: 400 }, { ad: 'Boya ve bakım', sure: 90, fiyat: 1500 }, { ad: 'Fön', sure: 15, fiyat: 250 }];
  const DEPO = 'ornek-randevu';

  const e = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const iki = (n) => String(n).padStart(2, '0');
  const saat = (d) => `${iki(Math.floor(d / 60))}:${iki(d % 60)}`;
  const gunNesne = (i) => { const [y, a, g] = i.split('-').map(Number); return new Date(y, a - 1, g); };
  const iso = (d) => `${d.getFullYear()}-${iki(d.getMonth() + 1)}-${iki(d.getDate())}`;
  const ekle = (i, n) => { const d = gunNesne(i); d.setDate(d.getDate() + n); return iso(d); };
  const gunAd = (i) => { const d = gunNesne(i); return `${d.getDate()} ${AYLAR[d.getMonth()]} ${d.getFullYear()}, ${GUNLER[d.getDay()]}`; };
  const kisaGun = (i) => { const d = gunNesne(i); return `${d.getDate()} ${AYLAR[d.getMonth()].slice(0, 3)} ${KISA[d.getDay()]}`; };
  const para = (n) => `${n.toLocaleString('tr-TR')} TL`;
  const telYaz = (t) => `0${t.slice(3, 6)} ${t.slice(6, 9)} ${t.slice(9, 11)} ${t.slice(11)}`;
  const bugun = () => iso(new Date());
  const simdiDk = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
  const calisir = (g) => gunNesne(g).getDay() !== 0;
  const isGunu = (g) => { while (!calisir(g)) g = ekle(g, 1); return g; };

  // ---------- kayıtlar ----------
  let D;
  const yaz = () => { try { localStorage.setItem(DEPO, JSON.stringify(D)); } catch { /* sayfa açıkken bellekte durur */ } };
  const cakisir = (kisi, gun, bas, sure, haric = 0) => D.r.some((r) => r.no !== haric && r.durum !== 'iptal' && r.kisi === kisi && r.gun === gun && bas < r.bas + r.sure && r.bas < bas + sure)
    || D.kapali.some((k) => k.kisi === kisi && k.gun === gun && bas < k.son && k.bas < bas + sure);
  const icinde = (bas, sure) => CALISMA.some(([a, b]) => bas >= a && bas + sure <= b);
  function kur() {
    let t = 7; const z = () => { t = (t * 1103515245 + 12345) % 2147483648; return t / 2147483648; };
    const AD = ['Veli Kaya', 'Zeynep Karahasanoğlu', 'Ece Demir', 'Can Öz', 'Selin Ak', 'Murat Tunç', 'Derya Uslu', 'Hakan Er', 'Nil Sezer', 'Onur Baş'];
    const b = bugun(), ilk = isGunu(b);
    D = { gun: b, sonraki: 1, r: [], kapali: [{ kisi: 2, gun: ilk, bas: 900, son: 1050, neden: 'Eğitim' }] };
    for (let g = 0; g < 7; g++) {
      const gun = ekle(b, g); if (!calisir(gun)) continue;
      for (let k = 0; k < 3; k++) for (const bas of [570, 615, 675, 840, 930, 1035]) {
        if (z() > (g < 3 ? 0.62 : 0.3)) continue;
        const h = Math.floor(z() * 3), m = Math.floor(z() * AD.length), sure = HIZMET[h].sure;
        if (!icinde(bas, sure) || cakisir(k, gun, bas, sure)) continue;
        const gecti = gun === b && bas + sure <= simdiDk();
        D.r.push({ no: D.sonraki++, gun, bas, sure, hizmet: h, kisi: k, ad: AD[m], tel: `+9050000000${iki(m + 1)}`, not: '', durum: gecti ? (z() < 0.12 ? 'gelmedi' : 'geldi') : 'onayli', kaynak: 'panel', olusma: Date.now() });
      }
    }
    const y = isGunu(ekle(b, 1)), h = HIZMET[0], bas = bosSaatler(0, 1, y)[0]?.bas;               // siteden gelmiş, onay bekleyen bir talep
    if (bas !== undefined) D.r.push({ no: D.sonraki++, gun: y, bas, sure: h.sure, hizmet: 0, kisi: 1, ad: 'Gizem Alkan', tel: '+905000000021', not: 'İlk kez geleceğim.', durum: 'bekliyor', kaynak: 'site', olusma: Date.now() - 18e5 });
    yaz();
  }
  function bosSaatler(hizmet, kisi, gun) {                                                          // kisi null: fark etmez
    if (!calisir(gun) || gun < bugun()) return [];
    const sure = HIZMET[hizmet].sure, enErken = gun === bugun() ? simdiDk() + 60 : 0, s = [];
    for (const [a, b] of CALISMA) for (let bas = a; bas + sure <= b; bas += ADIM) {
      if (bas < enErken) continue;
      const k = (kisi === null ? [0, 1, 2] : [kisi]).find((x) => !cakisir(x, gun, bas, sure));
      if (k !== undefined) s.push({ bas, kisi: k });
    }
    return s;
  }
  try { D = JSON.parse(localStorage.getItem(DEPO)); } catch { D = null; }
  if (!D || D.gun !== bugun() || !Array.isArray(D.r)) kur();

  // ---------- ekranlar ----------
  const ekran = document.getElementById('ekran');
  let hafta = 0, mesaj = '', hata = '', form = {};
  const not = (m) => `<div class="ornek-not"><span>${m}</span><button type="button" data-is="sifirla">Örneği baştan başlat</button></div>`;
  const kabuk = (icerik, yan, dip) => `${yan === 'al'
    ? `<header class="ust"><span class="marka">${ISLETME}</span></header>`
    : `<header class="ust"><a class="marka" href="#/takvim">${ISLETME}</a><nav aria-label="Panel menüsü"><a href="#/takvim" ${yan === 'takvim' ? 'aria-current="page"' : ''}>Takvim</a><a href="#/talepler" ${yan === 'talepler' ? 'aria-current="page"' : ''}>Talepler${bekleyen().length ? ` <b class="sayi">${bekleyen().length}<span class="gizli"> bekleyen</span></b>` : ''}</a><a href="#/musteriler" ${yan === 'musteriler' ? 'aria-current="page"' : ''}>Müşteriler</a></nav></header>`}
<main id="icerik" tabindex="-1">${mesaj ? `<p class="bilgi" role="status">${e(mesaj)}</p>` : ''}${hata ? `<p class="uyari" role="alert">${e(hata)}</p>` : ''}${icerik}${not(dip)}</main>`;
  const bekleyen = () => D.r.filter((r) => r.durum === 'bekliyor').sort((a, b) => (a.gun + saat(a.bas)).localeCompare(b.gun + saat(b.bas)));
  const bul = (no) => D.r.find((r) => r.no === Number(no));
  const DIP_M = 'Müşterinizin göreceği ekran. Yazdıklarınız yalnız bu telefonda durur.', DIP_I = 'Sizin göreceğiniz ekran. Kişiler uydurmadır.';

  const E = {
    al(h, k, g) {
      if (!HIZMET[h]) return kabuk(`<h1>Randevu al</h1><h2>Hangi hizmet?</h2><ul class="secim">${HIZMET.map((x, i) => `<li><a href="#/al/${i}"><strong>${x.ad}</strong><span>${x.sure} dk · ${para(x.fiyat)}</span></a></li>`).join('')}</ul>`, 'al', DIP_M);
      const kisi = KISI[k] ? Number(k) : null, ks = kisi === null ? 'x' : kisi, H = HIZMET[h];
      const bas = ekle(bugun(), hafta * 7), gunler = Array.from({ length: 7 }, (_, i) => { const x = ekle(bas, i); return { gun: x, saatler: bosSaatler(h, kisi, x) }; });
      const secili = gunler.find((x) => x.gun === g && x.saatler.length) || gunler.find((x) => x.saatler.length);
      return kabuk(`<h1>Randevu al</h1><p class="secilen"><strong>${H.ad}</strong> · ${H.sure} dk · ${para(H.fiyat)} <a href="#/al">Değiştir</a></p>
<h2 id="kim">Kiminle?</h2><div class="cipler" role="group" aria-labelledby="kim"><a href="#/al/${h}/x" ${kisi === null ? 'aria-current="true"' : ''}>Fark etmez</a>${KISI.map((x, i) => `<a href="#/al/${h}/${i}" ${kisi === i ? 'aria-current="true"' : ''}>${x}</a>`).join('')}</div>
<h2 id="hangi">Hangi gün?</h2><div class="gunler" role="group" aria-labelledby="hangi">${gunler.map((x) => { const d = gunNesne(x.gun), ic = `<span>${KISA[d.getDay()]}</span><b>${d.getDate()}</b>`; return x.saatler.length ? `<a href="#/al/${h}/${ks}/${x.gun}" ${x === secili ? 'aria-current="true"' : ''}>${ic}<small>${x.saatler.length} boş</small></a>` : `<span class="dolu">${ic}<small>yok</small></span>`; }).join('')}</div>
<p class="gecis">${hafta ? '<a href="#" data-is="hafta-geri">← Önceki günler</a>' : ''}${hafta < 3 ? '<a href="#" data-is="hafta-ileri">Sonraki günler →</a>' : ''}</p>
${secili ? `<form class="form" data-is="iste" data-gun="${secili.gun}" data-hizmet="${h}" data-kisi="${ks}"><fieldset><legend>${gunAd(secili.gun)}, saat</legend><div class="saatsec">${secili.saatler.map((s) => `<label><input type="radio" name="saat" value="${s.bas}" required><span>${saat(s.bas)}</span></label>`).join('')}</div></fieldset>
<label>Adınız soyadınız <input name="ad" autocomplete="off" required minlength="2" maxlength="100" value="${e(form.ad)}"></label>
<label>Cep telefonunuz <input type="tel" name="telefon" autocomplete="off" required maxlength="30" placeholder="0532 111 22 33" value="${e(form.telefon)}"></label>
<label>Not <small>isteğe bağlı; sağlık bilgisi yazmayın</small> <textarea name="not" rows="2" maxlength="500">${e(form.not)}</textarea></label>
<label class="tik"><input type="checkbox" name="kvkk" value="1" required> Aydınlatma metnini okudum</label>
<button class="ana">Randevu iste</button><p class="alt">Talebiniz işletme onaylayınca kesinleşir.</p></form>` : '<p class="bos-durum">Bu günlerde boş yer yok.</p>'}`, 'al', DIP_M);
    },
    tamam() {
      return kabuk(`<h1>Talebiniz ulaştı</h1><p>Uygunluk kontrol edilip size telefonla dönülecek. Randevu, onaydan sonra kesinleşir.</p><p><a class="dugme ana" href="#/talepler">Şimdi işletmenin ekranına bakın</a></p>`, 'al', DIP_M);
    },
    takvim(g) {
      const gun = /^\d{4}-\d\d-\d\d$/.test(g || '') ? g : bugun();
      const sutun = KISI.map((ad, k) => {
        const dolu = [...D.r.filter((r) => r.kisi === k && r.gun === gun && r.durum !== 'iptal').map((r) => ({ bas: r.bas, son: r.bas + r.sure, r })), ...D.kapali.filter((x) => x.kisi === k && x.gun === gun).map((x) => ({ bas: x.bas, son: x.son, x }))].sort((a, b) => a.bas - b.bas);
        const o = [];
        if (calisir(gun)) for (const [a, b] of CALISMA) { let c = a; for (const d of dolu.filter((y) => y.bas >= a && y.bas < b)) { if (d.bas > c) o.push({ bas: c, son: d.bas }); o.push(d); c = Math.max(c, d.son); } if (c < b) o.push({ bas: c, son: b }); }
        return `<section class="kisi" aria-labelledby="k${k}"><h2 class="kisi-ad" id="k${k}">${ad}</h2>${o.length ? '' : '<p class="calismiyor">Bu gün çalışmıyor.</p>'}<ol class="satirlar">${o.map(({ bas, son, r, x }) => { const z = `<span class="zaman">${saat(bas)}–${saat(son)}</span>`; return `<li>${r ? `<a class="r ${r.durum}" href="#/randevu/${r.no}">${z} <strong>${e(r.ad)}</strong> <span class="alt">${HIZMET[r.hizmet].ad}${r.durum !== 'onayli' ? ` · ${DURUM[r.durum]}` : ''}</span></a>` : x ? `<span class="kap">${z} Kapalı: ${x.neden}</span>` : `<span class="b">${z} boş</span>`}</li>`; }).join('')}</ol></section>`;
      });
      return kabuk(`<div class="takvim-ust"><h1>${gunAd(gun)}</h1><div class="araclar"><a class="dugme" href="#/takvim/${ekle(gun, -1)}"><span aria-hidden="true">←</span><span class="gizli">Önceki gün</span></a><a class="dugme" href="#/takvim">Bugün</a><a class="dugme" href="#/takvim/${ekle(gun, 1)}"><span aria-hidden="true">→</span><span class="gizli">Sonraki gün</span></a></div></div><div class="izgara-ornek">${sutun.join('')}</div>`, 'takvim', DIP_I);
    },
    talepler() {
      const l = bekleyen();
      return kabuk(`<h1>Onay bekleyen talepler</h1>${l.length ? '' : '<p class="bos-durum">Bekleyen talep yok. Siteden gelen randevular burada görünür.</p>'}<ul class="kartlar">${l.map((r) => `<li><div><p class="buyuk"><a href="#/randevu/${r.no}">${gunAd(r.gun)}, ${saat(r.bas)}</a></p><p><strong>${e(r.ad)}</strong> · ${telYaz(r.tel)}</p><p class="alt">${HIZMET[r.hizmet].ad} · ${KISI[r.kisi]}</p>${r.not ? `<p class="notu">${e(r.not)}</p>` : ''}</div><div class="ikili"><button class="ana" data-is="durum" data-no="${r.no}" data-durum="onayli" data-don="talepler">Onayla</button><button data-is="durum" data-no="${r.no}" data-durum="iptal" data-don="talepler" data-sor="Bu talep reddedilsin mi? Saat yeniden boşalır.">Reddet</button></div></li>`).join('')}</ul><p class="alt">Onay ya da ret müşteriye kendiliğinden bildirilmez; telefonla haber verin.</p>`, 'talepler', DIP_I);
    },
    randevu(no) {
      const r = bul(no); if (!r) return E.takvim();
      const d = (durum, ad, sinif = '', sor = '') => `<button class="${sinif}" data-is="durum" data-no="${r.no}" data-durum="${durum}" ${sor ? `data-sor="${sor}"` : ''}>${ad}</button>`;
      return kabuk(`<p><a class="geri" href="#/takvim/${r.gun}">← ${gunAd(r.gun)}</a></p><h1>${e(r.ad)}</h1><dl class="ozet"><div><dt>Zaman</dt><dd>${kisaGun(r.gun)}, ${saat(r.bas)}–${saat(r.bas + r.sure)}</dd></div><div><dt>Hizmet</dt><dd>${HIZMET[r.hizmet].ad} · ${para(HIZMET[r.hizmet].fiyat)}</dd></div><div><dt>Personel</dt><dd>${KISI[r.kisi]}</dd></div><div><dt>Telefon</dt><dd>${telYaz(r.tel)}</dd></div><div><dt>Durum</dt><dd><strong>${DURUM[r.durum]}</strong>${r.kaynak === 'site' ? ' · siteden geldi' : ''}</dd></div>${r.not ? `<div><dt>Not</dt><dd class="notu">${e(r.not)}</dd></div>` : ''}</dl>
<div class="ikili">${['bekliyor', 'iptal'].includes(r.durum) ? d('onayli', r.durum === 'iptal' ? 'İptali geri al' : 'Onayla', 'ana') : ''}${['onayli', 'gelmedi'].includes(r.durum) ? d('geldi', 'Geldi') : ''}${['onayli', 'geldi'].includes(r.durum) ? d('gelmedi', 'Gelmedi') : ''}${r.durum !== 'iptal' ? d('iptal', 'İptal et', 'tehlike', 'Randevu iptal edilsin mi? Saat yeniden boşalır.') : ''}</div>
<h2>Taşı ya da değiştir</h2><form class="form" data-is="tasi" data-no="${r.no}"><div class="yan"><label>Tarih <input type="date" name="gun" required value="${r.gun}"></label><label>Saat <input type="time" name="saat" step="300" required value="${saat(r.bas)}"></label></div><div class="yan"><label>Personel <select name="kisi">${KISI.map((x, i) => `<option value="${i}" ${i === r.kisi ? 'selected' : ''}>${x}</option>`).join('')}</select></label><label>Hizmet <select name="hizmet">${HIZMET.map((x, i) => `<option value="${i}" ${i === r.hizmet ? 'selected' : ''}>${x.ad} (${x.sure} dk)</option>`).join('')}</select></label></div><button>Değişikliği kaydet</button></form>`, 'takvim', DIP_I);
    },
    musteriler() {
      const m = new Map(); for (const r of D.r) { const x = m.get(r.tel) || { ad: r.ad, tel: r.tel, n: 0 }; x.n++; m.set(r.tel, x); }
      return kabuk(`<h1>Müşteriler</h1><ul class="kartlar">${[...m.values()].sort((a, b) => a.ad.localeCompare(b.ad, 'tr')).map((x) => `<li><div><p><strong>${e(x.ad)}</strong></p><p class="alt">${telYaz(x.tel)}</p></div><p class="alt">${x.n} randevu</p></li>`).join('')}</ul><p class="alt">Gerçek panelde liste ve randevular Excel dosyası olarak da iner.</p>`, 'musteriler', DIP_I);
    },
  };

  const ciz = (odak) => {
    const [ad, ...p] = location.hash.replace(/^#\/?/, '').split('/');
    const g = Object.hasOwn(E, ad) ? ad : 'al', m = g === 'al' || g === 'tamam';
    ekran.innerHTML = E[g](...p); mesaj = hata = '';
    for (const [id, v] of [['s-m', m], ['s-i', !m]]) { const a = document.getElementById(id); if (v) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }
    if (odak) { scrollTo(0, 0); document.getElementById('icerik').focus({ preventScroll: true }); }
  };
  const git = (yol) => { if (location.hash === `#/${yol}`) ciz(true); else location.hash = `#/${yol}`; };
  let sonAd = '';
  addEventListener('hashchange', () => { const ad = location.hash.split('/')[1]; const ayni = ad === sonAd && ad === 'al'; sonAd = ad; const y = scrollY; ciz(!ayni); if (ayni) scrollTo(0, y); });

  ekran.addEventListener('click', (o) => {
    const d = o.target.closest('[data-is]'); if (!d || d.tagName === 'FORM') return;
    const is = d.dataset.is;
    if (is.startsWith('hafta')) { o.preventDefault(); hafta += is === 'hafta-ileri' ? 1 : -1; const y = scrollY; ciz(false); scrollTo(0, y); }
    if (is === 'sifirla') { kur(); hafta = 0; form = {}; mesaj = 'Örnek baştan başladı.'; git(location.hash.startsWith('#/al') || !location.hash || location.hash === '#/tamam' ? 'al' : 'takvim'); }
    if (is === 'durum') {
      if (d.dataset.sor && !confirm(d.dataset.sor)) return;
      const r = bul(d.dataset.no); if (!r) return;
      if (r.durum === 'iptal' && cakisir(r.kisi, r.gun, r.bas, r.sure, r.no)) { hata = 'İptal geri alınamadı: bu saate başka randevu verilmiş.'; return ciz(true); }
      r.durum = d.dataset.durum; yaz(); mesaj = 'Kaydedildi.'; git(d.dataset.don || `randevu/${r.no}`);
    }
  });
  ekran.addEventListener('submit', (o) => {
    o.preventDefault();
    const f = o.target, v = Object.fromEntries(new FormData(f));
    if (f.dataset.is === 'iste') {
      form = v;
      const rakam = v.telefon.replace(/\D/g, '').replace(/^(90|0)/, ''), hizmet = Number(f.dataset.hizmet);
      if (!/^[2-5]\d{9}$/.test(rakam)) { hata = 'Telefon numarası eksik ya da hatalı. Örnek: 0532 111 22 33'; return ciz(true); }
      const s = bosSaatler(hizmet, f.dataset.kisi === 'x' ? null : Number(f.dataset.kisi), f.dataset.gun).find((x) => x.bas === Number(v.saat));
      if (!s) { hata = 'Bu saat az önce doldu. Başka bir saat seçin.'; return ciz(true); }
      D.r.push({ no: D.sonraki++, gun: f.dataset.gun, bas: s.bas, sure: HIZMET[hizmet].sure, hizmet, kisi: s.kisi, ad: v.ad.trim(), tel: `+90${rakam}`, not: v.not.trim(), durum: 'bekliyor', kaynak: 'site', olusma: Date.now() });
      yaz(); form = {}; git('tamam');
    }
    if (f.dataset.is === 'tasi') {
      const r = bul(f.dataset.no), [sa, dk] = v.saat.split(':').map(Number), bas = sa * 60 + dk, hizmet = Number(v.hizmet), kisi = Number(v.kisi), sure = HIZMET[hizmet].sure;
      if (!calisir(v.gun) || !icinde(bas, sure)) hata = 'Bu saat çalışma saatlerinin dışında. Randevu taşınmadı.';
      else if (r.durum !== 'iptal' && cakisir(kisi, v.gun, bas, sure, r.no)) hata = 'Bu saatte personelin başka randevusu var. Randevu taşınmadı.';
      else { Object.assign(r, { gun: v.gun, bas, sure, hizmet, kisi }); yaz(); mesaj = 'Kaydedildi.'; }
      git(`randevu/${r.no}`);
    }
  });
  sonAd = location.hash.split('/')[1] || 'al';
  ciz(false);
})();
