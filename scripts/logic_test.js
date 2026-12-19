// Mantık testleri: Leitner tekrarı, gün hesabı, bildirim planı, formül widget sırası, ücretsiz sınır, istatistik.
// Kullanım: node scripts/logic_test.js   (hata varsa çıkış kodu 1)
const { ROOT, load, mem } = require('./_loader');
let fails = 0, passes = 0;
const ok = (c, m) => { if (c) passes++; else { fails++; console.log('KALDI  ' + m); } };

const L = load(ROOT + '/src/leitner.ts');
const D = load(ROOT + '/src/dates.ts');
const Q = load(ROOT + '/src/questions.ts');
const P = load(ROOT + '/src/plan.ts');
const S = load(ROOT + '/src/storage.ts');
const LIM = load(ROOT + '/src/limits.ts');
const ST = load(ROOT + '/src/stats.ts');
const G = load(ROOT + '/src/pageGrid.ts');
const PNG = load(ROOT + '/src/png.ts');
const LAY = load(ROOT + '/src/layout.ts');
const DK = load(ROOT + '/src/decks/index.ts');

// ---- Leitner
{
  const t = 1000;
  let s = L.initial(t);
  ok(s.box === 1 && s.due === t + 1 && !s.learned, 'yeni soru 1. kutuda, ertesi gün');
  s = L.review(s, true, t + 1); ok(s.box === 2 && s.due === t + 4, '1→2, 3 gün sonra');
  s = L.review(s, true, t + 4); ok(s.box === 3 && s.due === t + 11, '2→3, 7 gün sonra');
  s = L.review(s, true, t + 11); ok(s.box === 4 && s.due === t + 25, '3→4, 14 gün sonra');
  s = L.review(s, true, t + 25); ok(s.box === 5 && s.due === t + 55, '4→5, 30 gün sonra');
  s = L.review(s, true, t + 55); ok(s.learned, '5. kutuda doğru → öğrenildi');
  const w = L.review({ box: 4, due: 0, learned: false }, false, t); ok(w.box === 1 && w.due === t + 1, 'yanlış → 1. kutu, yarın');
  const u = L.unlearn(t); ok(u.box === 3 && !u.learned && u.due === t + 1, 'arşivden geri alma');
}

// ---- Sayfadan çoklu soru (ızgara ve sürükleme)
{
  const near = (a, b) => Math.abs(a - b) < 1e-9;
  const g = G.gridCells(2, 2);
  ok(g.length === 4, '2×2 ızgara 4 çerçeve');
  ok(g[0].x < g[2].x && g[0].y < g[1].y && near(g[0].x, g[1].x), 'sıra: önce sol sütun yukarıdan aşağı, sonra sağ');
  ok(g.every((c) => c.x >= 0 && c.y >= 0 && c.x + c.w <= 1 + 1e-9 && c.y + c.h <= 1 + 1e-9), 'çerçeveler sayfa içinde');
  ok(g.every((c, i) => g.every((d, j) => i === j || c.x + c.w <= d.x + 1e-9 || d.x + d.w <= c.x + 1e-9 || c.y + c.h <= d.y + 1e-9 || d.y + d.h <= c.y + 1e-9)), 'çerçeveler çakışmaz');
  const c = g[0];
  const q = G.questionRect(c), sol = G.solutionRect(c);
  ok(near(q.h + sol.h, c.h) && near(sol.y, q.y + q.h), 'soru + çözüm = çerçeve');
  ok(G.solutionRect({ ...c, split: null }) === null && near(G.questionRect({ ...c, split: null }).h, c.h), 'çözüm yoksa tamamı soru');
  const m = G.dragCell(c, 'move', 5, 5); ok(m.x + m.w <= 1 + 1e-9 && m.y + m.h <= 1 + 1e-9, 'taşıma sayfa dışına çıkmaz');
  const l = G.dragCell(c, 'left', 1, 0); ok(l.w >= G.MIN_SIZE - 1e-9 && near(l.x + l.w, c.x + c.w), 'sol kenar sağ kenarı geçmez');
  const r = G.dragCell(c, 'right', 0.1, 0); ok(near(r.w, c.w + 0.1) && near(r.x, c.x), 'sağ kenar genişletir');
  const t = G.dragCell(c, 'top', 0, -1); ok(near(t.y, 0) && near(t.y + t.h, c.y + c.h), 'üst kenar en üste kadar');
  const sp = G.dragCell(c, 'split', 0, c.h * 0.2); ok(near(sp.split, 0.6), 'ayırma çizgisi kayar');
  ok(near(G.dragCell(c, 'split', 0, 10).split, 0.9), 'ayırma çizgisi sınırda durur');
  ok(G.PRESETS.find((p) => p.id === '2x3').cols * 3 === G.gridCells(2, 3).length, '2×3 ızgara 6 çerçeve');
}

// ---- PNG çözücü (Node zlib ile üretilen küçük PNG)
{
  const zlib = require('zlib');
  const w = 3, h = 2, rows = [];
  for (let y = 0; y < h; y++) { rows.push(Buffer.from([y === 0 ? 0 : 2])); for (let x = 0; x < w; x++) rows.push(Buffer.from(y === 0 ? [x * 100, 50, 200, 255] : [1, 1, 1, 0])); }
  const chunk = (t, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length, 0); b.write(t, 4, 'ascii'); d.copy(b, 8); return b; };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(Buffer.concat(rows))), chunk('IEND', Buffer.alloc(0))]);
  const img = PNG.decodePNG(PNG.base64ToBytes(png.toString('base64')));
  ok(img.width === 3 && img.height === 2, 'PNG boyutu');
  ok(img.data[4] === 100 && img.data[6] === 200, 'PNG piksel (filtre 0)');
  ok(img.data[12 + 4] === 101 && img.data[12 + 5] === 51, 'PNG piksel (filtre 2: yukarıdaki + fark)');
}

// ---- Sayfadan soruları kendiliğinden bulma (yapay test sayfası)
{
  // Koyu ekran çerçevesi içinde beyaz kâğıt; üstte iki sütunu kesen başlık çubuğu; her sütunda 2 soru:
  // gri "basılı" satırlar (soru + şıklar), altında pembe "el yazısı" satırlar
  const W = 600, H = 900, data = new Uint8Array(W * H * 4);
  const fill = (x0, y0, x1, y1, r, g, b) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const p = (y * W + x) * 4; data[p] = r; data[p + 1] = g; data[p + 2] = b; data[p + 3] = 255; } };
  fill(0, 0, W, H, 25, 25, 30);           // telefon ekranı / tarayıcı
  fill(40, 120, 560, 860, 250, 250, 250);  // kâğıt
  fill(60, 140, 540, 160, 40, 140, 200);   // başlık çubuğu (iki sütunu keser)
  fill(299, 170, 301, 840, 200, 200, 200); // ortadaki ince ayırma çizgisi
  const question = (x0, x1, y) => {
    for (let i = 0; i < 3; i++) fill(x0, y + i * 22, x1 - (i === 2 ? 60 : 0), y + i * 22 + 10, 60, 60, 60);   // soru satırları
    for (let c = 0; c < 5; c++) fill(x0 + c * 45, y + 75, x0 + c * 45 + 28, y + 85, 70, 70, 70);            // şıklar
    for (let i = 0; i < 3; i++) for (let x = x0 + 10; x < x1 - 30; x += 9) fill(x, y + 105 + i * 26, x + 5, y + 117 + i * 26, 225, 80, 160); // el yazısı
  };
  question(70, 280, 190); question(70, 280, 500); question(320, 530, 190); question(320, 530, 500);
  const cells = LAY.detectQuestions({ width: W, height: H, data });
  ok(cells.length === 4, `4 soru bulundu (${cells.length})`);
  const px = (c) => ({ x0: c.x * W, y0: c.y * H, x1: (c.x + c.w) * W, y1: (c.y + c.h) * H, s: c.split == null ? null : c.y * H + c.h * H * c.split });
  const P4 = cells.map(px);
  ok(P4.length === 4 && P4[0].x1 < 300 && P4[1].x1 < 300 && P4[2].x0 > 300 && P4[3].x0 > 300, 'sütunlar doğru: önce sol, sonra sağ');
  ok(P4.length === 4 && P4[0].y1 < P4[1].y0 && P4[2].y1 < P4[3].y0, 'sorular üst üste binmiyor');
  ok(P4.every((c) => c.y0 > 160), 'başlık çubuğu ve ekran çerçevesi dışarıda');
  ok(P4.every((c, i) => c.s != null && c.s > [190, 500, 190, 500][i] + 85 && c.s < [190, 500, 190, 500][i] + 105), 'çözüm çizgisi şıkların altında, el yazısının üstünde');
  // Renkli yazı yoksa çözüm kısmı yok; boş sayfada soru yok
  fill(40, 120, 560, 860, 250, 250, 250);
  question(70, 280, 190);
  fill(70, 290, 280, 400, 250, 250, 250);
  const one = LAY.detectQuestions({ width: W, height: H, data });
  ok(one.length === 1 && one[0].split === null, 'el yazısı olmayan tek soru');
  fill(40, 120, 560, 860, 250, 250, 250);
  ok(LAY.detectQuestions({ width: W, height: H, data }).length === 0, 'boş sayfada soru yok');
}

// ---- Hazır desteler: kurallar
{
  const ids = new Set();
  let total = 0, bad = [];
  for (const d of DK.DECKS) {
    if (ids.has(d.id)) bad.push('tekrarlanan kimlik ' + d.id);
    ids.add(d.id);
    if (!d.cards.length || !d.title || !d.subject || !d.exams.length) bad.push('eksik alan ' + d.id);
    const fronts = new Set();
    d.cards.forEach(([f, b], i) => {
      total++;
      if (!f || !b || !f.trim() || !b.trim()) bad.push(`${d.id}#${i} boş`);
      if (f.length > 80) bad.push(`${d.id}#${i} ön yüz uzun (${f.length})`);
      if (b.length > 160) bad.push(`${d.id}#${i} arka yüz uzun (${b.length})`);
      if (fronts.has(f)) bad.push(`${d.id}#${i} tekrarlanan ön yüz: ${f}`);
      fronts.add(f);
    });
  }
  bad.forEach((m) => console.log('  ' + m));
  ok(bad.length === 0, 'deste kuralları (kimlik, uzunluk, tekrar)');
  ok(DK.DECKS.length >= 12 && total >= 350, `deste ve kart sayısı (${DK.DECKS.length} deste, ${total} kart)`);
  ok(DK.decksFor('KPSS').some((d) => d.subject === 'Vatandaşlık') && !DK.decksFor('YKS').some((d) => d.subject === 'Vatandaşlık'), 'sınava göre öneri');
  ok(DK.decksFor('OTHER').length === DK.DECKS.length, 'destesi olmayan sınavda hepsi');
}

// ---- Tarih
{
  const d = new Date(2027, 5, 20, 23, 59);
  const n = D.dayOf(d);
  ok(D.dayOf(new Date(2027, 5, 20, 0, 1)) === n, 'aynı günün başı ve sonu aynı gün numarası');
  ok(D.dayOf(new Date(2027, 5, 21, 0, 1)) === n + 1, 'gece yarısından sonra ertesi gün');
  ok(D.startOfDay(n).getDate() === 20 && D.startOfDay(n).getHours() === 0, 'startOfDay yerel gece yarısı');
  ok(D.parseTrDate('20.06.2027') === n, 'GG.AA.YYYY okunur');
  ok(D.parseTrDate('31.02.2027') === null && D.parseTrDate('abc') === null, 'geçersiz tarih reddedilir');
  ok(D.formatTrDate(n) === '20.06.2027', 'tarih yazımı');
}

// ---- Soru deposu + plan
(async () => {
  const today = D.dayOf(new Date(2027, 0, 10, 8, 0));
  const base = { title: '', back: '', thumb: null, topic: '', tag: 'yanlis', image: 'x.jpg', answer: 'C', solutionImage: null, note: '' };
  const q1 = await Q.addQuestion({ ...base, kind: 'soru', subject: 'Matematik' }, today - 1, 'a');
  const q2 = await Q.addQuestion({ ...base, kind: 'soru', subject: 'Fizik' }, today - 1, 'b');
  const q3 = await Q.addQuestion({ ...base, kind: 'soru', subject: 'Matematik' }, today, 'c');
  const k1 = await Q.addQuestion({ ...base, kind: 'kart', title: 'Türev', subject: 'Matematik', answer: null }, today, 'k1');
  const k2 = await Q.addQuestion({ ...base, kind: 'kart', title: 'Kinematik', subject: 'Fizik', answer: null }, today, 'k2');
  ok(q1.no === 1 && q2.no === 2 && k2.no === 5, 'soru numaraları sırayla artar');
  let all = await Q.loadQuestions();
  ok(Q.dueOn(all, today).map((x) => x.id).join() === 'a,b', 'bugün dünden eklenenler bekler');
  ok(Q.dueOn(all, today, ['Fizik']).map((x) => x.id).join() === 'b', 'ders süzgeci');
  ok(Q.displayName(k1) === 'Türev' && Q.displayName(q1) === 'Soru 1', 'görünen ad');
  const t1 = { ...k1, back: '1071 · Alparslan', title: 'Malazgirt Savaşı', image: '' };
  ok(Q.isTextCard(t1) && !Q.isTextCard(k1) && !Q.isTextCard(q1), 'yazıyla kart tanınır');
  ok(P.reminderText(t1).title.includes('Malazgirt') && P.reminderText(t1).body.includes('Cevabını'), 'yazıyla kart bildirimi');

  await Q.recordAnswer('a', true, today);
  all = await Q.loadQuestions();
  const a = all.find((x) => x.id === 'a');
  ok(a.box === 2 && a.due === today + 3 && a.history.length === 1, 'cevap kaydı Leitner kutusunu günceller');

  // Eski kayıt (kind alanı yok) "soru" sayılır
  const raw = JSON.parse(mem['questions.v1']); delete raw[0].kind; mem['questions.v1'] = JSON.stringify(raw);
  all = await Q.reloadQuestions();
  ok(all[0].kind === 'soru' && all[0].title === '' && all.every((x) => x.back === ''), 'eski kayıt geçişi');

  // Bildirim planı
  const s = { ...S.DEFAULTS, enabled: true, intervalMin: 60, startMin: 17 * 60, endMin: 20 * 60, fillCards: true, notifySubjects: [] };
  ok(P.slotsOfDay(s).join() === '1020,1080,1140,1200', 'gün saatleri: 17,18,19,20');
  ok(P.slotsOfDay({ ...s, startMin: 17 * 60 + 30, endMin: 18 * 60 + 30, intervalMin: 15 }).length === 5, '15 dakikada bir, dakikalı başlangıç');
  const now = new Date(2027, 0, 10, 8, 0);
  const plan = P.planReminders(all, s, now);
  const day0 = plan.filter((r) => D.dayOf(r.at) === today);
  ok(day0.length === 4, `bugün 4 bildirim (${day0.length})`);
  ok(day0[0].q.id === 'b' && day0[0].at.getHours() === 17 && day0[0].at.getMinutes() === 0, 'önce zamanı gelen soru, 17:00');
  ok(day0.slice(1).every((r) => r.q.kind === 'kart'), 'tekrar bitince kalan saatlerde kartlar');
  ok(new Set(day0.filter((r) => r.q.kind === 'soru').map((r) => r.q.id)).size === day0.filter((r) => r.q.kind === 'soru').length, 'aynı gün aynı soru iki kez yok');
  const noFill = P.planReminders(all, { ...s, fillCards: false }, now).filter((r) => D.dayOf(r.at) === today);
  ok(noFill.length === 1, 'kart doldurma kapalıyken yalnız tekrar soruları');
  ok(P.planReminders(all, { ...s, enabled: false }, now).length === 0, 'kapalıyken plan boş');
  const late = P.planReminders(all, s, new Date(2027, 0, 10, 19, 30)).filter((r) => D.dayOf(r.at) === today);
  ok(late.length === 1 && late[0].at.getHours() === 20, 'geçmiş saatler planlanmaz');
  const dense = P.planReminders(all, { ...s, intervalMin: 10, startMin: 0, endMin: 23 * 60 + 45 }, now);
  ok(dense.length <= P.MAX_PLANNED, `plan en fazla ${P.MAX_PLANNED} bildirim (${dense.length})`);
  ok(plan.every((r, i) => i === 0 || r.at >= plan[i - 1].at), 'plan zamana göre sıralı');
  ok(P.reminderText(k1).title.includes('Türev') && P.reminderText(q1).title.includes('Soru 1'), 'bildirim metni');

  // Formül widget'ı
  const ws = { ...S.DEFAULTS, widgetIntervalMin: 30, widgetSubjects: [], widgetContent: 'kartlar' };
  const t0 = 30 * 60000 * 1000;
  const w0 = P.widgetCard(all, ws, t0, 0), w1 = P.widgetCard(all, ws, t0 + 30 * 60000, 0);
  ok(w0.total === 2 && w0.card && w1.card && w0.card.id !== w1.card.id, 'kart her aralıkta değişir');
  ok(P.widgetCard(all, ws, t0, 1).card.id === w1.card.id, 'ok ile sıradaki kart');
  ok(P.widgetCard(all, ws, t0, -3).index >= 0, 'negatif kaydırma güvenli');
  ok(P.widgetCard(all, { ...ws, widgetSubjects: ['Fizik'] }, t0, 0).card.id === 'k2', 'widget ders süzgeci');
  ok(P.widgetCard([], ws, t0, 0).card === null, 'kart yoksa boş');
  const onlyQ = P.widgetItems(all, { ...ws, widgetContent: 'sorular' }, today);
  ok(onlyQ.length === 3 && onlyQ.every((x) => x.kind === 'soru'), 'widget: yalnız sorular');
  ok(onlyQ[0].due <= today && onlyQ[onlyQ.length - 1].due > today, 'widget: önce bugün tekrar bekleyenler');
  ok(P.widgetItems(all, { ...ws, widgetContent: 'hepsi' }, today).length === 5, 'widget: sorular ve kartlar birlikte');

  // Ücretsiz sınır
  ok(LIM.canAdd(39, false, 0) && !LIM.canAdd(40, false, 0), 'ücretsiz 40 soru');
  ok(LIM.canAdd(45, false, 10) && LIM.canAdd(10000, true, 0), 'ödül hakkı ve Pro');
  await LIM.addBonus(); ok((await LIM.loadBonus()) === 10, 'reklam ödülü +10');

  // Seri
  ok(S.bumpStreak({ last: 5, count: 3 }, 6).count === 4 && S.bumpStreak({ last: 4, count: 3 }, 6).count === 1, 'seri');
  ok(S.liveStreak({ last: 4, count: 3 }, 6) === 0 && S.liveStreak({ last: 5, count: 3 }, 6) === 3, 'kopan seri 0 görünür');
  ok(S.hhmm(17 * 60 + 5) === '17:05', 'saat yazımı');

  // İstatistik
  await Q.recordAnswer('b', false, today);
  const stats = ST.subjectStats(await Q.loadQuestions());
  const fiz = stats.find((x) => x.subject === 'Fizik');
  ok(stats[0].subject === 'Matematik' && fiz.cards === 1 && fiz.yanlis === 1 && fiz.wrongRate === 1, 'ders istatistiği');

  // Hazır deste ekleme: tekrar eklenmez, günlere yayılır, ücretsiz sınıra sayılmaz, kaldırılabilir
  const before = (await Q.loadQuestions()).length;
  const ownBefore = Q.ownCount(await Q.loadQuestions());
  const d0 = DK.DECKS[0];
  const n1 = await Q.addDecks([d0], today);
  const n2 = await Q.addDecks([d0], today);
  let allQ = await Q.loadQuestions();
  ok(n1 === d0.cards.length && n2 === 0 && allQ.length === before + d0.cards.length, 'deste bir kez eklenir');
  ok(Q.ownCount(allQ) === ownBefore, 'hazır kartlar ücretsiz sınıra sayılmaz');
  const deckCards = allQ.filter((x) => x.deck === d0.id);
  ok(deckCards.every((x) => Q.isTextCard(x) && x.subject === d0.subject), 'hazır kart yazıyla kart olur');
  ok(Q.dueOn(allQ, today + 1).filter((x) => x.deck).length === Q.NEW_PER_DAY, `ilk gün ${Q.NEW_PER_DAY} yeni kart`);
  ok(Math.max(...deckCards.map((x) => x.due)) === today + Math.ceil(d0.cards.length / Q.NEW_PER_DAY), 'kartlar günlere yayılır');
  ok((await Q.removeDeck(d0.id)) === d0.cards.length && (await Q.loadQuestions()).length === before, 'deste kaldırılır');

  console.log(`${passes} geçti, ${fails} kaldı`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
