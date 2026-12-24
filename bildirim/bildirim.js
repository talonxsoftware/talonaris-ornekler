import { mesaj, ozet } from './mantik.mjs';
const A = JSON.parse(document.getElementById('akis').textContent), $ = (i) => document.getElementById(i), kayit = [];
const iki = (n) => String(n).padStart(2, '0');
const YOL = { telegram: 'Telegram', eposta: 'E-posta' };
const kart = (ust, metin) => { const d = document.createElement('div'), s = document.createElement('small'); d.className = 'mesaj'; s.textContent = ust; d.append(s, metin); return d; };
$('form').addEventListener('submit', (e) => {
  e.preventDefault();
  const v = Object.fromEntries([...new FormData(e.target)].map(([a, x]) => [a, x.trim()])), t = new Date(), saat = `${iki(t.getHours())}:${iki(t.getMinutes())}`;
  const m = mesaj(A, v), yollar = [...new Set(m.hedef.map((h) => YOL[h.split(':')[0]]))];
  $('gelen').querySelector('.bos')?.remove();
  $('gelen').prepend(kart(`${yollar.join(' + ')} · ${saat}`, `${m.konu}\n\n${m.metin}`));
  kayit.push({ saat, kural: m.kural, v });
  const o = ozet(A, `${iki(t.getDate())}.${iki(t.getMonth() + 1)}.${t.getFullYear()}`, kayit);
  $('ozet').replaceChildren(kart('Telegram · 20:00', `${o.konu}\n\n${o.metin}`)); $('ozet-b').hidden = false;
  $('t').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
});
