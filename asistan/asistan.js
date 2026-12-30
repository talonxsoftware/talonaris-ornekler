// Site asistanı örneği: sohbet kutusu (kutu.js) gerçeğidir, yanıtlar bu örnekte önceden yazılmıştır (site-asistani/ornek/bilgi.md'den).
// Gerçek kurulumda aynı kutu kendi sunucumuzdaki asistana sorar; burada ağa istek gitmez.
(() => {
  'use strict';
  const taban = new URL('.', document.currentScript.src);
  const ILETISIM = { whatsapp: '905000000000', telefon: '+90 500 000 00 00' };
  const AYAR = {
    ad: 'Kırk Kat asistanı', renk: '#b3412a', yer: 'sag', altBosluk: 84, soruTavan: 500, saklamaGun: 90, iletisim: ILETISIM,
    aydinlatma: new URL('../restoran/kvkk/', taban).href,
    karsilama: 'Merhaba, ürünler, saatler ve siparişle ilgili sorularınızı yanıtlayabilirim.\n\nBu bir örnek: yanıtlar önceden yazıldı. Sizin sitenizde yapay zeka, verdiğiniz bilgiden yanıtlar.',
    ornekSorular: ['Pazar günü açık mısınız?', 'Doğum günü pastası kaç günde hazır olur?', 'Glutensiz ürün var mı?', '30 kişilik sipariş ne kadar?'],
  };
  // Sıra önemli: ilk eşleşen yanıt verilir. Üçüncü alan true ise işletmeye yönlendirir.
  const YANIT = [
    [/toplu|(\b[2-9]\d|\b\d{3,}) ?kişi/, 'Toplu siparişin (20 kişi ve üstü) fiyatını işletme veriyor. Aşağıdan doğrudan yazabilir ya da arayabilirsiniz.', true],
    [/bayram|tatil/, 'Resmi tatillerde 09.00 – 18.00 arası açığız. Ramazan ve Kurban Bayramının ilk günü kapalıyız.'],
    [/gluten|alerj|fındık|çölyak/, 'Glutensiz ürünümüz yok. Bütün ürünler aynı mutfakta hazırlanıyor; fındık, süt ve yumurta izi içerebilir.'],
    [/vegan/, 'Vegan seçeneklerimiz: ekşi mayalı ekmek (140 TL) ve zeytinli açma (70 TL).'],
    [/pasta|doğum günü/, "Doğum günü pastası için en az 2 gün önce WhatsApp'tan sipariş vermeniz gerekiyor. 6 kişilik 1.200 TL, 10 kişilik 1.800 TL. Siparişte yarısı peşin alınıyor."],
    [/teslimat|paket servis|\beve\b|gönder|getir/, 'Muratpaşa içine teslimat 80 TL; 1.500 TL üstü siparişte ücretsiz. Başka ilçeye teslimat yapmıyoruz.'],
    [/otopark|park yeri|araba/, 'Dükkanın önünde otopark yok. En yakın otopark 150 metre ilerideki belediye otoparkı.'],
    [/köpek|kedi|evcil|hayvan/, 'Evcil hayvanınızla bahçe bölümüne girebilirsiniz.'],
    [/masa|rezerv|yer ayır/, 'Masa ayırtma 6 kişi ve üstü için, telefonla yapılıyor.', true],
    [/kart|nakit|ödeme|multinet|pluxee/, 'Nakit, kredi kartı ve yemek kartı (Multinet ve Pluxee) geçiyor.'],
    [/wifi|wi-fi|internet|şifre|parola/, 'Kablosuz internet ücretsiz, parolası kasada yazıyor.'],
    [/kahve|latte|filtre|süt/, 'Filtre kahve 90 TL, latte 120 TL. Bitkisel süt farkı 20 TL.'],
    [/kruvasan/, 'Tereyağlı kruvasan 95 TL, çikolatalı kruvasan 110 TL.'],
    [/ekmek/, 'Ekşi mayalı ekmek (800 g) 140 TL.'],
    [/nerede|adres|konum|nasıl gel/, 'Adresimiz: Örnek Caddesi No: 40, Muratpaşa, Antalya.'],
    [/pazar(?!tesi)|cumartesi|hafta sonu/, 'Evet, cumartesi ve pazar 08.00 – 21.00 arası açığız.'],
    [/açık|kapalı|saat|kaçta|kaça kadar/, 'Pazartesi – cuma 07.30 – 20.00, cumartesi ve pazar 08.00 – 21.00 arası açığız.'],
    [/fiyat|kaç para|ne kadar|menü/, 'Kruvasan 95 TL, ekşi mayalı ekmek 140 TL, filtre kahve 90 TL. Hangi ürünü merak ettiğinizi yazarsanız fiyatını söyleyebilirim.'],
    [/^(merhaba|selam|iyi günler|günaydın)/, 'Merhaba, nasıl yardımcı olabilirim?'],
  ];
  const yanitla = (soru) => {
    const s = soru.toLocaleLowerCase('tr');
    const y = YANIT.find(([k]) => k.test(s));
    return y ? { yanit: y[1], sonuc: y[2] ? 'ilet' : 'yanit' } : { yanit: 'Bu konuda bilgim yok, yanlış bir şey söylemek istemem. İşletmeye doğrudan sorabilirsiniz.', sonuc: 'ilet' };
  };
  const json = (v) => new Response(JSON.stringify(v), { status: 200, headers: { 'Content-Type': 'application/json' } });
  const ag = window.fetch;
  window.fetch = async (u, k) => {
    const adres = String(u).split('?')[0];                    // kutu ayarı dil ile ister: ayar?dil=tr
    if (adres === new URL('ayar', taban).href) return json(AYAR);
    if (adres === new URL('sor', taban).href) {
      await new Promise((r) => setTimeout(r, 700));
      return json({ ok: true, konusma: 'ornek', ...yanitla(JSON.parse(k.body).soru) });
    }
    return ag.call(window, u, k);
  };
  const s = document.createElement('script'); s.src = new URL('kutu.js', taban).href; document.head.append(s);
})();
