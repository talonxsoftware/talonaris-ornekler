// tek-akis/akis.py'deki kural seçimi ve mesaj metninin tarayıcı karşılığı. Çıktısı yap.test.mjs'te akis.py --dene ile karşılaştırılır.
export const normal = (s) => String(s ?? '').normalize('NFKC').replace(/İ/g, 'i').toLowerCase().replace(/ı/g, 'i').replace(/\s+/g, ' ').trim();
const uyar = (s, v) => {
  const x = v[s.alan] ?? '';
  if (s.islem === 'dolu') return !!String(x).trim();
  if (s.islem === 'bos') return !String(x).trim();
  if (s.islem === 'esit') return normal(x) === normal(s.deger);
  if (s.islem === 'icerir') return normal(x).includes(normal(s.deger));
  throw new Error(`örnekte olmayan işlem: ${s.islem}`);
};
export const kuralSec = (A, v) => (A.kurallar || []).find((r) => r.eger.every((s) => uyar(s, v))) || A.varsayilan;
const doldur = (t, v) => t.replace(/\{(\w+)\}/g, (_, a) => v[a] || '–');
export const mesaj = (A, v) => {
  const r = kuralSec(A, v);
  return { kural: r.ad || 'varsayılan', hedef: r.hedef, konu: doldur(r.konu, v),
    metin: r.metin ? doldur(r.metin, v) : A.kaynak.alanlar.filter((a) => v[a.ad]).map((a) => `${a.etiket || a.ad}: ${v[a.ad]}`).join('\n') };
};
// akis.py ozet_metni: kayit = [{ saat:'14:05', kural, v }]
export const ozet = (A, tarih, kayit) => {
  const konu = `${A.ad}: ${tarih} özeti`;
  if (!kayit.length) return { konu, metin: 'Son özetten beri yeni kayıt gelmedi. Akış çalışıyor.' };
  const say = new Map(); for (const k of kayit) say.set(k.kural, (say.get(k.kural) || 0) + 1);
  const ilk = A.kaynak.alanlar.slice(0, 3).map((a) => a.ad);
  return { konu, metin: [`Yeni kayıt: ${kayit.length}`, ...[...say].map(([a, n]) => `- ${a}: ${n}`), '',
    ...kayit.map((k) => `${k.saat} · ${ilk.filter((a) => k.v[a]).map((a) => k.v[a].replace(/\s+/g, ' ').slice(0, 60)).join(' · ')}`)].join('\n') };
};
