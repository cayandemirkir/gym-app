// Languages. The app is written in English; t('English text') returns the translation for the chosen language.
// Missing translations simply show the English text, so nothing can break.
// Exercise names and how-to tips stay in English (that's how they are named on most gym machines).

export const LANGS = [{ id: 'en', name: 'English' }, { id: 'tr', name: 'Türkçe' }];
let lang = 'en';
export const setLang = (l) => { lang = LANGS.some(x => x.id === l) ? l : 'en'; };
export const locale = () => (lang === 'tr' ? 'tr-TR' : 'en-GB');

const fill = (s, vars) => (vars ? s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? '')) : s);
export function t(s, vars) {
  const tr = lang === 'tr' ? TR[s] : null;
  return fill(tr ?? s.replace(/^nav:/, ''), vars); // 'nav:' marks a word that means something else elsewhere (Back button vs. Back muscles)
}

/** Texts made by the program engine (targets, wins), translated by pattern. */
const DYN = [
  [/^First time: pick a weight you could lift ~(\d+)×, stop at (\d+)$/, 'İlk sefer: ~$1 kez kaldırabileceğin bir ağırlık seç, $2\'de dur'],
  [/^↑ You hit (\d+) reps last time\. Weight up!$/, '↑ Geçen sefer $1 tekrara ulaştın. Ağırlığı artır!'],
  [/^↑ (\d+) reps two sessions in a row\. Small step up: \+([\d.]+) kg$/, '↑ Üst üste iki seans $1 tekrar. Küçük bir artış: +$2 kg'],
  [/^New record on (.+)$/, '$1: yeni rekor'],
  [/^(.+) → Level (\d+) unlocked$/, (m, a, b) => `${t(a)} → Seviye ${b} açıldı`],
  [/^Badge: (\d+) core sessions? done$/, 'Rozet: $1 core seansı tamamlandı'],
  [/^(.+) · Level (\d+)( \(easy day\))?$/, (m, a, b, c) => `${t(a)} · Seviye ${b}${c ? ' (kolay gün)' : ''}`],
];
export function tDyn(s) {
  if (lang !== 'tr' || !s) return s;
  if (TR[s]) return TR[s];
  for (const [re, out] of DYN) if (re.test(s)) return s.replace(re, out);
  return s;
}

const TR = {
  // tabs & headings
  'Today': 'Bugün', 'History': 'Geçmiş', 'Core': 'Core', 'Library': 'Kütüphane', 'Settings': 'Ayarlar',
  'Chest + Back': 'Göğüs + Sırt', 'Legs + Core': 'Bacak + Core', 'Shoulders + Arms': 'Omuz + Kol', 'Core workout': 'Core antrenmanı',
  'All': 'Tümü', 'Chest': 'Göğüs', 'Back': 'Sırt', 'nav:Back': 'Geri', 'Legs': 'Bacak', 'Shoulders': 'Omuz', 'Arms': 'Kol', 'Cardio': 'Kardiyo',
  'Dark · orange': 'Koyu · turuncu', 'Light · green': 'Açık · yeşil',
  // core skills
  'Bracing': 'Karın sıkılığı', 'Keeps your belly tight under load. The base of everything.': 'Yük altında karnını sıkı tutar. Her şeyin temeli.',
  'Crunch strength': 'Mekik gücü', 'The classic "six-pack" muscle, trained safely.': 'Klasik "six-pack" kası, güvenli şekilde.',
  'Anti-rotation': 'Dönmeye karşı', 'Resisting twisting: protects the lower back, sharpens the waist.': 'Dönmeye direnmek: bel bölgesini korur, beli inceltir.',
  'Side core': 'Yan karın', 'Obliques: posture and a stable trunk when carrying things.': 'Yan karın kasları: duruş ve yük taşırken sağlam bir gövde.',
  'Lower abs': 'Alt karın', 'The lower part of the belly and hip control. Flat-back, wrist-free moves.': 'Karnın alt kısmı ve kalça kontrolü. Sırt düz, bileksiz hareketler.',
  'Cable external rotation: 1 × 15 each arm, very light': 'Kabloyla dış rotasyon: her kol 1 × 15, çok hafif',
  'Face pull: 1 × 15, light': 'Face pull: 1 × 15, hafif',
  'Arm circles: 10 forward, 10 backward': 'Kol çevirme: 10 ileri, 10 geri',
  // engine notes
  'Top of the range! Do it once more at this weight, then it goes up': 'Aralığın tepesindesin! Bu ağırlıkla bir kez daha yap, sonra ağırlık artacak',
  'Light weight, smooth reps': 'Hafif ağırlık, akıcı tekrarlar', 'Slightly lighter, own the reps': 'Biraz daha hafif, tekrarlara hâkim ol',
  'Same weight, beat last time by 1 rep': 'Aynı ağırlık, geçen seferi 1 tekrar geç', 'Same weight, aim for the bottom of the range': 'Aynı ağırlık, aralığın alt sınırını hedefle',
  'Extra core move: log what you do': 'Ek core hareketi: ne yaptıysan kaydet',
  // app
  '(best set)': '(en iyi set)', '(estimated 1-rep max)': '(tahmini 1 tekrar maksimum)', '(incl. {n} core)': '({n} core dahil)',
  '+ Add core exercise': '+ Core hareketi ekle', '+ Set': '+ Set', '− Set': '− Set',
  '<b>Install the app:</b> tap <b>Share</b> → <b>Add to Home Screen</b>, then always open it from that icon (it keeps your data separate from Safari).': '<b>Uygulamayı yükle:</b> <b>Paylaş</b> → <b>Ana Ekrana Ekle</b>, sonra hep o simgeden aç (verilerini Safari\'den ayrı tutar).',
  '<b>Pick an exercise</b> below and open it.': 'Aşağıdan <b>bir hareket seç</b> ve aç.',
  'A = Chest + Back, B = Legs + Core, C = Shoulders + Arms.': 'A = Göğüs + Sırt, B = Bacak + Core, C = Omuz + Kol.',
  'A-C-A-C-B has fewer leg days. If you pick a different workout on the day, the pattern carries on from the one you did.': 'A-C-A-C-B\'de bacak günü daha az. O gün başka bir antrenman seçersen düzen, yaptığın antrenmandan devam eder.',
  'Add a core exercise': 'Core hareketi ekle', 'Again': 'Tekrar', 'Age': 'Yaş', 'All sessions': 'Tüm seanslar',
  'All sessions, core levels and notes will be deleted from this phone. Export a backup first if unsure.': 'Tüm seanslar, core seviyeleri ve notlar bu telefondan silinir. Emin değilsen önce yedek al.',
  'All workouts': 'Tüm antrenmanlar',
  'Animations: ExerciseDB media © Gym visual (gymvisual.com) · Photos: free-exercise-db (public domain) · Anatomy map: react-body-highlighter (MIT, © 2020 GV79) · Fonts: OFL.': 'Animasyonlar: ExerciseDB medya © Gym visual (gymvisual.com) · Fotoğraflar: free-exercise-db (kamu malı) · Anatomi haritası: react-body-highlighter (MIT, © 2020 GV79) · Fontlar: OFL.',
  'Anything you want to remember for this exercise next time, like the seat height or pin number on the machine. It shows up inside your workout.': 'Bu hareket için bir dahaki sefere hatırlamak istediğin her şey, örneğin koltuk yüksekliği ya da makinedeki pim numarası. Antrenman sırasında görünür.',
  'Appearance': 'Görünüm', 'Auto': 'Otomatik', 'Auto (pattern)': 'Otomatik (düzen)', 'Backup': 'Yedek', 'Badges': 'Rozetler',
  'Calories = activity MET (2024 Compendium: weight training 3.5, core 2.8, cardio warm-up 4–9) × your resting burn × minutes. With sex set, resting burn uses the Harris-Benedict formula with your age and height.': 'Kalori = aktivite MET değeri (2024 Compendium: ağırlık antrenmanı 3,5, core 2,8, kardiyo ısınma 4–9) × dinlenirken yaktığın kalori × dakika. Cinsiyet seçiliyse dinlenme değeri yaşın ve boyunla Harris-Benedict formülünden hesaplanır.',
  'Calories on the treadmill use the ACSM walking/running equations (speed, incline, your weight). Other machines: MET × your resting burn × minutes.': 'Koşu bandında kalori ACSM yürüme/koşu denklemleriyle hesaplanır (hız, eğim, kilon). Diğer makinelerde: MET × dinlenme yakımı × dakika.',
  'Cancel': 'Vazgeç', 'Core & holds': 'Core ve süreli', 'Could not import, your data was not changed: ': 'İçe aktarılamadı, verilerin değişmedi: ',
  'Danger zone': 'Tehlikeli bölge', 'Delete': 'Sil', 'Delete session?': 'Seans silinsin mi?', 'Delete this session': 'Bu seansı sil',
  'Discard this workout?': 'Bu antrenman silinsin mi?', 'Discard workout': 'Antrenmanı sil', "Discard, don't save": 'Sil, kaydetme',
  'Distance (km)': 'Mesafe (km)', 'Do your sets and enter the reps (or use the <b>timer</b> for holds like the plank).': 'Setlerini yap ve tekrarları gir (plank gibi süreli hareketlerde <b>zamanlayıcıyı</b> kullan).',
  'Done': 'Tamam', 'Each skill starts at an easy level 1.': 'Her beceri kolay bir 1. seviyeden başlar.', 'Easy day': 'Kolay gün',
  'Enter the distance from the machine to see your average speed and pace.': 'Ortalama hızını ve temponu görmek için makinedeki mesafeyi gir.',
  'Erase all': 'Hepsini sil', 'Erase all data': 'Tüm verileri sil', 'Erase everything?': 'Her şey silinsin mi?',
  'Every finished set counts. Stopping a hold early is fine: write the seconds you did.': 'Biten her set sayılır. Süreli bir hareketi erken bırakmak sorun değil: yaptığın saniyeyi yaz.',
  'Exercise names and how-to tips stay in English.': 'Hareket adları ve nasıl yapılır ipuçları İngilizce kalır.',
  'Exercises': 'Hareketler', 'Export backup': 'Yedeği dışa aktar', 'Extra core move': 'Ek core hareketi', 'Female': 'Kadın',
  'Finish workout': 'Antrenmanı bitir', 'Finish workout?': 'Antrenman bitsin mi?', 'Finisher': 'Bitiriş', 'Finisher · 2 rounds, light & quick': 'Bitiriş · 2 tur, hafif ve hızlı',
  'Font': 'Yazı tipi', 'Free run': 'Serbest', 'Free run: start and stop yourself. Timed: pick the minutes, a sound plays at the end.': 'Serbest: kendin başlat ve durdur. Süreli: dakikayı seç, sonunda ses çalar.',
  'Full page, history & setup notes ›': 'Tam sayfa, geçmiş ve ayar notları ›', 'Get ready': 'Hazırlan',
  "Goes into the workout you're doing now.": 'Şu an yaptığın antrenmana eklenir.', 'Sound at the end of a timer': 'Süre bitince çalan ses', 'Hear how it sounds': 'Nasıl duyulduğunu dinle',
  'Timer beeps (beep-beep-beep-beeep)': 'Zamanlayıcı bip sesi (bip-bip-bip-biiip)', 'Boxing bell (ding-ding-ding)': 'Boks zili (ding-ding-ding)', 'Soft chime': 'Yumuşak çan',
  'The order of your workouts is set in Settings → Workout pattern.': 'Antrenmanlarının sırası Ayarlar → Antrenman düzeni bölümünden ayarlanır.',
  'Great work. Save this session?': 'Harika iş. Bu seans kaydedilsin mi?', 'Height (cm)': 'Boy (cm)',
  'Hit the target in <b>2 sessions in a row</b> and the next level unlocks.': 'Hedefi <b>üst üste 2 seansta</b> tuttur, sonraki seviye açılır.',
  'How the ladder works': 'Seviye merdiveni nasıl çalışır', 'How to': 'Nasıl yapılır', 'How-to': 'Nasıl yapılır',
  'Import': 'İçe aktar', 'Import backup': 'Yedeği içe aktar', 'Import backup?': 'Yedek içe aktarılsın mı?', 'Incline %': 'Eğim %',
  "It's added at the end of today's workout.": 'Bugünkü antrenmanın sonuna eklenir.',
  "It's been a while since your last backup. Tap to export your data.": 'Son yedeğinden bu yana epey zaman geçti. Verilerini dışa aktarmak için dokun.',
  'Keep screen on during a workout': 'Antrenman sırasında ekran açık kalsın', 'Language': 'Dil', 'Level {n}': 'Seviye {n}',
  'Log {n} set': '{n} seti kaydet', 'Log {n} sets': '{n} seti kaydet', 'M T W T F S S': 'P S Ç P C C P',
  'Main block': 'Ana bölüm', 'Main lifts': 'Ana hareketler',
  'Main lifts are the first heavy exercises of each workout. Other exercises are the accessories. The finisher keeps its short 40 s rest.': 'Ana hareketler her antrenmanın ilk ağır hareketleridir. Diğerleri yardımcı hareketlerdir. Bitiriş bölümü kısa 40 sn dinlenmesini korur.',
  'Main lifts rotate after you have done that workout {n} times (about 4 weeks); accessories rotate every session.': 'Ana hareketler o antrenmanı {n} kez yaptıktan sonra değişir (yaklaşık 4 hafta); yardımcı hareketler her seansta değişir.',
  'Main lifts rotate after you have done that workout {n} times; accessories rotate every session.': 'Ana hareketler o antrenmanı {n} kez yaptıktan sonra değişir; yardımcı hareketler her seansta değişir.',
  'Make my own': 'Kendim oluşturayım', 'Male': 'Erkek', 'Me': 'Ben', 'Minutes': 'Dakika', 'More core moves': 'Diğer core hareketleri',
  'More core moves: free choice, no levels, just log what you do.': 'Diğer core hareketleri: serbest seçim, seviye yok, ne yaptıysan kaydet.',
  'More info': 'Bilgi', 'More moves': 'Diğer hareketler', 'Muscles': 'Kaslar', 'Muscles worked': 'Çalışan kaslar', 'My note:': 'Notum:', 'My notes': 'Notlarım',
  'Next up:': 'Sıradaki:', 'Next workout': 'Sıradaki antrenman', 'No backup yet': 'Henüz yedek yok', 'No history yet: today is the baseline.': 'Henüz geçmiş yok: bugün başlangıç noktası.',
  'No sound? Check the silent switch and the volume.': 'Ses yok mu? Sessiz düğmesini ve ses seviyesini kontrol et.',
  'Not available in my gym': 'Salonumda yok', 'Not in my gym': 'Salonumda olmayanlar', 'Not set': 'Seçilmedi',
  'Nothing excluded. Mark an exercise from its page or from the Swap sheet.': 'Çıkarılan hareket yok. Bir hareketi kendi sayfasından ya da Değiştir menüsünden işaretleyebilirsin.',
  'Nothing from this session will be saved. Your earlier workouts stay as they are.': 'Bu seanstan hiçbir şey kaydedilmez. Önceki antrenmanların olduğu gibi kalır.',
  'OK': 'Tamam', 'Off': 'Kapalı', 'Or choose:': 'Ya da seç:', 'Other exercises': 'Diğer hareketler',
  'Phase 1 (sessions 1–15): 5 exercises · Phase 2 (16–30): 6 · Phase 3 (31+): 7.': 'Faz 1 (seans 1–15): 5 hareket · Faz 2 (16–30): 6 · Faz 3 (31+): 7.',
  'Previous sessions': 'Önceki seanslar', 'Program': 'Program', 'Progress': 'Gelişim', 'Rest': 'Dinlen', 'Rest times': 'Dinlenme süreleri',
  'Rest well, drink your protein shake. 💪': 'İyi dinlen, protein shake\'ini iç. 💪', 'Restore': 'Geri al',
  'Same muscles, same safety rules.': 'Aynı kaslar, aynı güvenlik kuralları.', 'Save': 'Kaydet', 'Save workout': 'Antrenmanı kaydet',
  "Saved to today's workout in History (a new core session if you haven't trained today).": 'Geçmiş\'te bugünkü antrenmana kaydedilir (bugün antrenman yapmadıysan yeni bir core seansı olarak).',
  'Screen & sound': 'Ekran ve ses', 'Screen stays on': 'Ekran açık kalır', 'Search exercises…': 'Hareket ara…',
  'Session': 'Seans', 'Sessions': 'Seanslar', 'Set': 'Set', 'Set {n}': 'Set {n}', 'Sex': 'Cinsiyet',
  'Shoulder prep (right shoulder care)': 'Omuz hazırlığı (sağ omuz için)', 'Shoulder-friendly': 'Omuz dostu', 'Shoulder: go careful': 'Omuz: dikkatli ol',
  'Skill ladders': 'Seviye merdivenleri', 'Skip': 'Geç', 'Start': 'Başlat', 'Start workout': 'Antrenmanı başlat',
  'Start → 3, 2, 1 → the time counts down → a sound plays and the set is ticked. Stop early and the seconds you held are logged.': 'Başlat → 3, 2, 1 → süre geri sayar → ses çalar ve set işaretlenir. Erken durdurursan dayandığın saniye kaydedilir.',
  'Start, then stop when you are done.': 'Başlat, bitince durdur.', 'Started {d}': 'Başlangıç {d}', 'Stop': 'Durdur', 'Stop & log': 'Durdur ve kaydet',
  'Storage not yet marked persistent: install to Home Screen and keep backups.': 'Depolama henüz kalıcı değil: Ana Ekrana ekle ve yedek al.',
  'Swap': 'Değiştir', 'Swipe for muscles ›': 'Kaslar için kaydır ›',
  "Tap <b>Log</b>. It's saved in the workout you're doing now.": '<b>Kaydet</b>\'e dokun. Şu an yaptığın antrenmana kaydedilir.',
  "Tap <b>Log</b>. It's saved in today's workout, or as a new core session in History if you haven't trained today.": '<b>Kaydet</b>\'e dokun. Bugünkü antrenmana, bugün antrenman yapmadıysan Geçmiş\'te yeni bir core seansı olarak kaydedilir.',
  'Tap A, B or C to build your order': 'Sıranı oluşturmak için A, B ya da C\'ye dokun', 'Tap any exercise to do it and log it.': 'Yapmak ve kaydetmek için bir harekete dokun.',
  'Test': 'Dene', 'The app suggests a time from your level. Use −10 s / +10 s to change it before you start.': 'Uygulama seviyene göre bir süre önerir. Başlamadan önce −10 sn / +10 sn ile değiştirebilirsin.',
  'The coloured letters show your workout pattern; the highlighted one is next. Change it in Settings.': 'Renkli harfler antrenman düzenini gösterir; vurgulu olan sıradaki. Ayarlar\'dan değiştirebilirsin.',
  'The sound uses the media volume. If the ring/silent switch is on silent, iPhone may mute it.': 'Ses medya ses seviyesini kullanır. Zil/sessiz düğmesi sessizdeyse iPhone sesi kısabilir.',
  'The order your workouts come in.': 'Antrenmanlarının sırası.', 'The rest timer starts when you tick a set.': 'Dinlenme sayacı bir seti işaretleyince başlar.',
  'Theme': 'Tema', 'This iPhone does not support it yet (needs iOS 18.4 or newer).': 'Bu iPhone henüz desteklemiyor (iOS 18.4 veya üstü gerekir).',
  'This removes it from your history permanently.': 'Bu, seansı geçmişinden kalıcı olarak siler.',
  "This replaces the data on this phone with the backup from {d} ({n} sessions). If you're not sure, export a backup of the current data first.": 'Bu, telefondaki verileri {d} tarihli yedekle değiştirir ({n} seans). Emin değilsen önce mevcut verilerin yedeğini al.',
  'Tick a set to log it': 'Kaydetmek için bir set işaretle', 'Tick ✓ for each set you did. Change the number first if you did more or less.': 'Yaptığın her set için ✓ işaretle. Daha fazla ya da az yaptıysan önce sayıyı değiştir.',
  'Time': 'Süre', 'Time left': 'Kalan süre', 'Time! {x} · {s} s logged': 'Süre doldu! {x} · {s} sn kaydedildi', 'Timed': 'Süreli', 'Timer': 'Zamanlayıcı',
  "Today's plan": 'Bugünün planı', 'Top level 🏆': 'En üst seviye 🏆', 'Undo': 'Geri al',
  'Used only to estimate calories. Stays on this phone.': 'Yalnızca kalori tahmini için kullanılır. Bu telefonda kalır.',
  'Warm-up': 'Isınma', 'Warm-up done ✓': 'Isınma tamam ✓', 'Warm-up time is up! Enter the distance if you like.': 'Isınma süresi doldu! İstersen mesafeyi gir.',
  'Warm-up · {m} exercises{c} · finisher · about 60 min.': 'Isınma · {m} hareket{c} · bitiriş · yaklaşık 60 dk.', 'Weight (kg)': 'Kilo (kg)',
  'While a workout or timer is running the screen stays on. iPhone home-screen apps support this from iOS 18.4.': 'Antrenman ya da zamanlayıcı çalışırken ekran açık kalır. iPhone ana ekran uygulamaları bunu iOS 18.4\'ten itibaren destekler.',
  'While resting, +15s adds time and Skip ends the rest.': 'Dinlenirken +15s süre ekler, Geç dinlenmeyi bitirir.',
  'Wins': 'Kazanımlar', 'Workout done 🎉': 'Antrenman bitti 🎉', 'Workout pattern': 'Antrenman düzeni', 'Workout {k} · Session {n} · Phase {p}': 'Antrenman {k} · Seans {n} · Faz {p}',
  'Wrist-free': 'Bilek yükü yok', 'Wrist-friendly': 'Bilek dostu', 'Wrist: use tip': 'Bilek: ipucuna uy',
  'You never get moved down. A shorter hold is never a failure: log what you did.': 'Asla seviye düşmezsin. Daha kısa dayanmak başarısızlık değildir: ne yaptıysan kaydet.',
  'Your data lives only on this iPhone. Export a backup now and then (save it to Files / iCloud Drive).': 'Verilerin yalnızca bu iPhone\'da. Arada bir yedek al (Dosyalar / iCloud Drive\'a kaydet).',
  'Your finished workouts will appear here.': 'Bitirdiğin antrenmanlar burada görünür.', 'Your ladders': 'Merdivenlerin', 'Your sets today': 'Bugünkü setlerin',
  'avg': 'ort.', 'best est. 1RM': 'en iyi tahmini 1RM', 'best streak': 'en iyi seri', 'calories are an estimate for {w} kg': 'kalori {w} kg için tahmindir',
  'core sessions': 'core seansı', 'core streak': 'core serisi', 'e.g. seat 4, back pad 2, use the left machine': 'ör. koltuk 4, sırt pedi 2, soldaki makine',
  'each side': 'her taraf', 'kcal burned': 'kcal yakıldı', 'legs {b} of {n}': '{n} günde {b} bacak', 'marked not in gym': 'salonda yok olarak işaretli',
  'min': 'dk', 'min/km': 'dk/km', 'next exercise': 'sıradaki hareket', 'next hold': 'sıradaki set', 'next: set {n}': 'sıradaki: set {n}',
  'not in gym': 'salonda yok', 'reps': 'tekrar', 'running': 'çalışıyor', 'sec': 'sn', 'sessions': 'seans', 'sets': 'set', 'shoulder prep': 'omuz hazırlığı',
  'skipped': 'atlandı', 'streak': 'seri', 'suggested {s}': 'öneri {s}', 'this week': 'bu hafta', 'today': 'bugün', '{a}/{b} sets': '{a}/{b} set',
  '{n} exercises · all wrist & shoulder screened': '{n} hareket · hepsi bilek ve omuz için kontrol edildi',
  '{n} session': '{n} seans', '{n} sessions': '{n} seans', '{n} set': '{n} set', '{n} sets': '{n} set',
  "{n} set(s) are not ticked. They'll be saved as skipped, and that's fine.": '{n} set işaretlenmedi. Atlandı olarak kaydedilecek, sorun değil.',
  '{n} total': 'toplam {n}', '{n} training day': '{n} antrenman günü', '{n} training days': '{n} antrenman günü', '{n} workout': '{n} antrenman', '{n} workouts': '{n} antrenman',
  '{w}/2 wins to next level': 'sonraki seviyeye {w}/2', '{x} logged as a new core session ✓': '{x} yeni core seansı olarak kaydedildi ✓',
  "{x} logged in today's workout ✓": '{x} bugünkü antrenmana kaydedildi ✓', '{x} logged in your workout ✓': '{x} antrenmanına kaydedildi ✓',
  "“{x}” isn't in my gym": '“{x}” salonumda yok', '✓ Marked as not in my gym (tap to restore)': '✓ Salonumda yok olarak işaretli (geri almak için dokun)',
  "🔒 Storage is persistent: iOS won't clear it automatically.": '🔒 Depolama kalıcı: iOS kendiliğinden silmez.',
};
