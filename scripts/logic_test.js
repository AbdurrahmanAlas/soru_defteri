// Mantık testleri: Leitner tekrarı, gün hesabı, bildirim planı, kart widget sırası, ücretsiz sınır, istatistik, hazır desteler.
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
  ok(DK.decksFor('YKS_EA').some((d) => d.subject === 'Tarih') && !DK.decksFor('YKS_EA').some((d) => d.subject === 'Vatandaşlık'), 'eşit ağırlık / sözel önerisi');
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

// ---- Kart deposu + plan
(async () => {
  const today = D.dayOf(new Date(2027, 0, 10, 8, 0));
  const base = { thumb: null, topic: '', tag: 'onemli', image: '', answer: null, solutionImage: null, note: '', kind: 'kart' };
  const k1 = await Q.addQuestion({ ...base, title: 'Türev', back: 'Anlık değişim oranı', subject: 'Matematik' }, today - 1, 'a');
  const k2 = await Q.addQuestion({ ...base, title: 'Kinematik', back: 'Hareketin matematiği', subject: 'Fizik' }, today - 1, 'b');
  const k3 = await Q.addQuestion({ ...base, title: 'İntegral', back: 'Alan hesabı', subject: 'Matematik' }, today, 'c');
  const k4 = await Q.addQuestion({ ...base, title: 'Harita', back: '', image: 'x.jpg', subject: 'Coğrafya' }, today, 'd');
  ok(k1.no === 1 && k2.no === 2 && k4.no === 4, 'kart numaraları sırayla artar');
  let all = await Q.loadQuestions();
  ok(Q.dueOn(all, today).map((x) => x.id).join() === 'a,b', 'bugün dünden eklenenler bekler');
  ok(Q.dueOn(all, today, ['Fizik']).map((x) => x.id).join() === 'b', 'ders süzgeci');
  ok(Q.displayName(k1) === 'Türev', 'görünen ad kartın ön yüzü');
  ok(Q.isTextCard(k1) && !Q.isTextCard(k4), 'yazıyla kart tanınır (fotoğraf-only kart değil)');
  ok(P.reminderText(k1).title.includes('Türev') && P.reminderText(k1).body === 'Cevap: Anlık değişim oranı', 'bildirimde soru başlıkta, cevap altında');

  await Q.recordAnswer('a', true, today);
  all = await Q.loadQuestions();
  const a = all.find((x) => x.id === 'a');
  ok(a.box === 2 && a.due === today + 3 && a.history.length === 1, 'cevap kaydı Leitner kutusunu günceller');

  // Fotoğraflı sorular da yüklenir (kind'i olmayan eski kayıt soru sayılır)
  const raw = JSON.parse(mem['questions.v1']);
  raw.push({ ...raw[0], id: 'eski', kind: 'soru', tag: 'yanlis', image: 's.jpg', solutionImage: 'c.jpg', title: '', back: '' }, { ...raw[0], id: 'eski2', kind: undefined });
  mem['questions.v1'] = JSON.stringify(raw);
  all = await Q.reloadQuestions();
  ok(all.length === 6 && all.find((x) => x.id === 'eski2').kind === 'soru', 'sorular ve kartlar birlikte yüklenir');
  const sq = all.find((x) => x.id === 'eski');
  ok(Q.displayName(sq) === `Soru ${sq.no}`, 'sorunun adı "Soru N"');
  ok(P.reminderText(sq).title.includes(`Soru ${sq.no}`) && P.reminderText(sq).body.startsWith('Yanlış soru'), 'soru bildirimi');
  ok(P.widgetItems(all, S.DEFAULTS, today).some((x) => x.id === 'eski'), 'widget sorularla da döner');
  raw.splice(4, 2); mem['questions.v1'] = JSON.stringify(raw); all = await Q.reloadQuestions();

  // Bildirim planı
  const s = { ...S.DEFAULTS, enabled: true, intervalMin: 60, startMin: 17 * 60, endMin: 20 * 60, fillCards: true, notifySubjects: [] };
  ok(P.slotsOfDay(s).join() === '1020,1080,1140,1200', 'gün saatleri: 17,18,19,20');
  ok(P.slotsOfDay({ ...s, startMin: 17 * 60 + 30, endMin: 18 * 60 + 30, intervalMin: 15 }).length === 5, '15 dakikada bir, dakikalı başlangıç');
  const now = new Date(2027, 0, 10, 8, 0);
  const plan = P.planReminders(all, s, now);
  const day0 = plan.filter((r) => D.dayOf(r.at) === today);
  ok(day0.length === 4, `bugün 4 bildirim (${day0.length})`);
  ok(day0[0].q.id === 'b' && day0[0].at.getHours() === 17 && day0[0].at.getMinutes() === 0, 'önce zamanı gelen kart, 17:00');
  ok(day0.length === 4 && day0.every((r) => r.q.kind === 'kart'), 'tekrar bitince kalan saatlerde diğer kartlar');
  const noFill = P.planReminders(all, { ...s, fillCards: false }, now).filter((r) => D.dayOf(r.at) === today);
  ok(noFill.length === 1, 'kart doldurma kapalıyken yalnız tekrarı gelen kartlar');
  ok(P.planReminders(all, { ...s, enabled: false }, now).length === 0, 'kapalıyken plan boş');
  const late = P.planReminders(all, s, new Date(2027, 0, 10, 19, 30)).filter((r) => D.dayOf(r.at) === today);
  ok(late.length === 1 && late[0].at.getHours() === 20, 'geçmiş saatler planlanmaz');
  const dense = P.planReminders(all, { ...s, intervalMin: 10, startMin: 0, endMin: 23 * 60 + 45 }, now);
  ok(dense.length <= P.MAX_PLANNED, `plan en fazla ${P.MAX_PLANNED} bildirim (${dense.length})`);
  ok(plan.every((r, i) => i === 0 || r.at >= plan[i - 1].at), 'plan zamana göre sıralı');

  // Kart widget'ı
  const ws = { ...S.DEFAULTS, widgetIntervalMin: 30, widgetSubjects: [] };
  const t0 = 30 * 60000 * 1000;
  const w0 = P.widgetCard(all, ws, t0, 0), w1 = P.widgetCard(all, ws, t0 + 30 * 60000, 0);
  ok(w0.total === 4 && w0.card && w1.card && w0.card.id !== w1.card.id, 'kart her aralıkta değişir');
  ok(P.widgetCard(all, ws, t0, 1).card.id === w1.card.id, 'ok ile sıradaki kart');
  ok(P.widgetCard(all, ws, t0, -3).index >= 0, 'negatif kaydırma güvenli');
  ok(P.widgetCard(all, { ...ws, widgetSubjects: ['Fizik'] }, t0, 0).card.id === 'b', 'widget ders süzgeci');
  ok(P.widgetCard([], ws, t0, 0).card === null, 'kart yoksa boş');
  const items = P.widgetItems(all, ws, today);
  ok(items[0].due <= today && items[items.length - 1].due > today - 1, 'widget: önce bugün tekrar bekleyenler');

  // Ücretsiz sınır
  ok(LIM.canAdd(39, false, 0) && !LIM.canAdd(40, false, 0), 'ücretsiz 40 kendi kart');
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
  ok(stats[0].subject === 'Matematik' && fiz.total === 1 && fiz.wrongRate === 1, 'ders istatistiği');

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
  ok(Q.dueOn(allQ, today).filter((x) => x.deck).length === Q.NEW_PER_DAY, `ilk gün (bugün) ${Q.NEW_PER_DAY} yeni kart`);
  ok(Math.max(...deckCards.map((x) => x.due)) === today + Math.ceil(d0.cards.length / Q.NEW_PER_DAY) - 1, 'kartlar günlere yayılır');
  ok((await Q.removeDeck(d0.id)) === d0.cards.length && (await Q.loadQuestions()).length === before, 'deste kaldırılır');

  console.log(`${passes} geçti, ${fails} kaldı`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
