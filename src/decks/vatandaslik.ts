import type { Deck } from './types';

// Vatandaşlık destesi (KPSS). 2017 anayasa değişikliğinden sonraki hâl (6771 sayılı Kanun).
// Anayasa değişirse bu deste gözden geçirilmeli. Kart sırası değiştirilmez (types.ts).

export const VATANDASLIK: Deck[] = [
  {
    id: 'vat-anayasa',
    subject: 'Vatandaşlık',
    title: '1982 Anayasası Temel Bilgiler',
    exams: ['KPSS'],
    cards: [
      ['Yürürlükteki anayasa', '1982 Anayasası (2017\'de Cumhurbaşkanlığı Hükümet Sistemi\'ne geçildi)'],
      ['Cumhuriyetin nitelikleri (2. madde)', 'Demokratik, lâik ve sosyal bir hukuk devleti'],
      ['Devletin bütünlüğü, resmî dili, bayrağı, milli marşı, başkenti', '3. madde: dili Türkçe, bayrağı ay yıldızlı al bayrak, milli marşı İstiklal Marşı, başkenti Ankara'],
      ['Değiştirilemeyecek maddeler', 'İlk üç madde (4. madde gereği değiştirilmesi teklif dahi edilemez)'],
      ['Yasama, yürütme ve yargı yetkisi', 'Yasama: TBMM · Yürütme: Cumhurbaşkanı · Yargı: bağımsız mahkemeler'],
      ['TBMM üye sayısı', '600 milletvekili'],
      ['Milletvekili seçilme yaşı', '18'],
      ['Seçmen yaşı', '18'],
      ['TBMM ve Cumhurbaşkanlığı seçimleri', '5 yılda bir, aynı gün yapılır'],
      ['Cumhurbaşkanı adaylık şartları', '40 yaşını doldurmuş, yükseköğrenim yapmış, milletvekili seçilme yeterliliğine sahip Türk vatandaşı'],
      ['Cumhurbaşkanının görev süresi', '5 yıl; bir kişi en fazla iki kez seçilebilir'],
      ['Cumhurbaşkanı nasıl seçilir?', 'Doğrudan halk tarafından; ilk turda geçerli oyların salt çoğunluğu gerekir'],
      ['Kanun teklif etme yetkisi', 'Milletvekillerine aittir'],
      ['Bütçe kanun teklifini hazırlayıp TBMM\'ye sunan', 'Cumhurbaşkanı'],
      ['Kanunların yayımlanması', 'Cumhurbaşkanı 15 gün içinde yayımlar ya da yeniden görüşülmek üzere TBMM\'ye geri gönderir'],
      ['Olağanüstü hal ilan yetkisi', 'Cumhurbaşkanı; karar TBMM\'nin onayına sunulur'],
      ['Anayasa Mahkemesi üye sayısı', '15 üye; görev süresi 12 yıl'],
      ['Hâkimler ve Savcılar Kurulu (HSK) üye sayısı', '13 üye; Adalet Bakanı kurulun başkanı'],
      ['Adli yargıda en üst mahkeme', 'Yargıtay'],
      ['İdari yargıda en üst mahkeme', 'Danıştay'],
      ['Adli ve idari yargı arasındaki görev ve hüküm uyuşmazlıklarını çözen', 'Uyuşmazlık Mahkemesi'],
      ['Seçimlerin genel yönetimini ve denetimini yapan', 'Yüksek Seçim Kurulu (YSK)'],
      ['TBMM adına kamu harcamalarını denetleyen', 'Sayıştay'],
      ['Kamu Denetçiliği Kurumu (Ombudsman)', 'TBMM Başkanlığına bağlı; idarenin işleyişiyle ilgili şikâyetleri inceler'],
      ['Anayasa değişikliği teklifi', 'TBMM üye tamsayısının en az üçte biri (200) ile teklif edilir'],
      ['Anayasa değişikliğinin kabulü', '3/5 (360) ile 2/3 (400) arası oyla kabul edilirse halkoylamasına gider; 2/3 ve üzerinde Cumhurbaşkanı yayımlayabilir ya da halkoyuna sunabilir'],
      ['Temel hak ve hürriyetlerin sınırlanması', 'Yalnızca kanunla ve Anayasa\'da belirtilen sebeplere bağlı olarak'],
      ['Türk vatandaşlığı (66. madde)', 'Türk Devletine vatandaşlık bağı ile bağlı olan herkes Türktür'],
      ['Yasama sorumsuzluğu', 'Milletvekilleri meclis çalışmalarındaki oy ve sözlerinden dolayı sorumlu tutulamaz'],
      ['Milli Güvenlik Kurulu\'nun başkanı', 'Cumhurbaşkanı'],
    ],
  },
];
