// How to do each exercise right: what you must do (do) and must not do (dont), by exercise id.
// Every line is [English, Turkish]. src: the pages it was checked against, at least two expert sources for each exercise
// (certified trainers' organisations, physiotherapists, clinics). Look an exercise up one by one before you write or change a line.
// Keep it short: 3–4 do, 2–3 dont, one idea per line. No personal injuries here: the repo is public.

const ACE = 'https://www.acefitness.org/resources/everyone/exercise-library/', NASM = 'https://www.nasm.org/resource-center/', LOG = 'https://www.strengthlog.com/', PT = 'https://learn.athleanx.com/articles/';

import { GUIDE_HOME } from './guide-home.js';

export const GUIDE = {
  ...GUIDE_HOME, // home, yoga and cardio without machines
  // ───────── CHEST ─────────
  chest_press_machine: {
    do: [
      ['Set the seat so the handles are level with the middle of your chest.', 'Koltuğu, tutacaklar göğsünün ortası hizasında olacak şekilde ayarla.'],
      ['Shoulder blades back and down, back on the pad the whole time.', 'Kürek kemiklerini geriye ve aşağı çek; sırtın hep pedde kalsın.'],
      ['Wrists straight, feet flat on the floor.', 'Bileklerin düz, ayakların tam yere bassın.'],
      ['Breathe out as you press, then return slowly until the handles are level with your chest.', 'İterken nefes ver, sonra tutacaklar göğüs hizasına gelene kadar yavaşça dön.'],
    ],
    dont: [
      ['Do not let your shoulders roll forward at the end of the press.', 'İtişin sonunda omuzlarını öne düşürme.'],
      ['Do not snap your elbows straight or arch your lower back off the pad.', 'Dirseklerini sertçe kilitleme, belini pedden kaldırıp kavis yapma.'],
      ['Do not let the handles pull your hands behind your chest.', 'Tutacakların ellerini göğsünün gerisine çekmesine izin verme.'],
    ],
    src: [ACE + '188/seated-chest-press/', 'https://www.garagegymreviews.com/how-to-use-a-chest-press-machine'],
  },
  db_bench_neutral: {
    do: [
      ['Head, shoulder blades and hips stay on the bench, feet flat on the floor.', 'Başın, kürek kemiklerin ve kalçan sehpada, ayakların yerde kalsın.'],
      ['Pull your shoulder blades back and down before the first rep.', 'İlk tekrardan önce kürek kemiklerini geriye ve aşağı çek.'],
      ['Palms face each other, wrists straight above the elbows, upper arms about 45° from your body.', 'Avuçlar birbirine baksın, bilekler düz ve dirseklerin üstünde; üst kollar gövdeden yaklaşık 45° açık.'],
      ['Take about 3 seconds down, only as deep as you control without pain.', 'Yaklaşık 3 saniyede indir; kontrol edebildiğin ve ağrısız olan yere kadar.'],
    ],
    dont: [
      ['Do not flare your elbows out to 90°: that loads the shoulder joint.', 'Dirseklerini 90° yana açma: omuz eklemine fazla yük biner.'],
      ['Do not bounce or drop into the bottom.', 'Altta zıplatma, ağırlığı birden düşürme.'],
      ['Do not bend your wrists back or lift your hips off the bench.', 'Bileklerini geriye bükme, kalçanı sehpadan kaldırma.'],
    ],
    src: [ACE + '19/chest-press/', 'https://health.clevelandclinic.org/bench-press-form', NASM + 'blog/recovery/bench-press-elbow-pain-how-trainers-should-assess-and-adjust'],
  },
  cable_chest_press: {
    do: [
      ['Cables at chest height, one foot in front of the other, both feet steady.', 'Kablolar göğüs hizasında, bir ayak önde, iki ayağın da sağlam bassın.'],
      ['Tighten your belly and glutes: the trunk does not move.', 'Karnını ve kalçanı sık: gövden hiç oynamasın.'],
      ['Wrist, elbow and cable stay in one line; press straight forward.', 'Bilek, dirsek ve kablo aynı çizgide kalsın; dümdüz öne it.'],
      ['Take 2–3 seconds back, until your hands are just in front of your chest.', '2–3 saniyede geri dön; ellerin göğsünün hemen önünde dursun.'],
    ],
    dont: [
      ['Do not shrug your shoulders up to your ears.', 'Omuzlarını kulaklarına doğru kaldırma.'],
      ['Do not sway or throw your body into the press.', 'Sallanma, gövdenle itme.'],
      ['Do not lock your elbows hard at the end.', 'Sonda dirseklerini sertçe kilitleme.'],
    ],
    src: ['https://nfpt.com/standing-cable-presses/', 'https://fitbod.me/exercises/cable-chest-press', ACE + '188/seated-chest-press/'],
  },
  incline_db_press_neutral: {
    do: [
      ['Bench at 30–45°, feet flat, back and head on the pad.', 'Sehpa 30–45°, ayaklar yerde, sırtın ve başın pedde.'],
      ['Shoulder blades back and down, elbows about 45° from your body.', 'Kürek kemikleri geride ve aşağıda, dirsekler gövdeden yaklaşık 45° açık.'],
      ['Elbows stay under your wrists, all the way down and up.', 'İnerken de çıkarken de dirseklerin bileklerinin altında kalsın.'],
      ['Lower slowly to the height of your upper chest and stop just before it.', 'Üst göğüs hizasına kadar yavaşça indir, göğsüne değmeden dur.'],
    ],
    dont: [
      ['Do not set the bench steeper: then the front of the shoulder does the work.', 'Sehpayı daha dik yapma: o zaman işi ön omuz yapar.'],
      ['Do not arch your lower back to lift more.', 'Daha fazla kaldırmak için belini kavislendirme.'],
      ['Do not bounce the weights or drop them at the bottom.', 'Ağırlıkları altta zıplatma ya da düşürme.'],
    ],
    src: [NASM + 'exercise-library/two-arm-incline-dumbbell-chest-press', ACE + '25/incline-chest-press/'],
  },
  incline_chest_press_machine: {
    do: [
      ['Set the seat so the handles start level with your upper chest.', 'Koltuğu, tutacaklar üst göğsünün hizasından başlayacak şekilde ayarla.'],
      ['Head, shoulders, back and hips stay on the pad, feet firm on the floor.', 'Başın, omuzların, sırtın ve kalçan pedde; ayakların yere sağlam bassın.'],
      ['Shoulder blades together, belly tight, elbows about 45° from your body.', 'Kürek kemikleri birbirine yakın, karın sıkı, dirsekler gövdeden yaklaşık 45° açık.'],
      ['Press until your arms are almost straight, then return slowly.', 'Kolların neredeyse düz olana kadar it, sonra yavaşça dön.'],
    ],
    dont: [
      ['Do not sit forward or lift your back off the pad.', 'Öne kayma, sırtını pedden ayırma.'],
      ['Do not let the weight bounce back onto the stack.', 'Ağırlığın geri çarpıp sekmesine izin verme.'],
      ['Do not lock your elbows hard at the end.', 'Sonda dirseklerini sertçe kilitleme.'],
    ],
    src: ['https://fitbod.me/exercises/hammerstrength-incline-chest-press', 'https://www.jefit.com/my-jefit/exercises/178/machine-incline-chest-press', NASM + 'exercise-library/chest-press-machine'],
  },
  pec_deck: {
    do: [
      ['Set the seat so your hands and elbows are level with your chest.', 'Koltuğu, ellerin ve dirseklerin göğüs hizasında olacak şekilde ayarla.'],
      ['Back pressed into the pad, feet flat on the floor.', 'Sırtın pede yaslı, ayakların tam yerde olsun.'],
      ['Keep the same soft bend in your elbows and squeeze your chest for a second at the front.', 'Dirseklerindeki hafif bükümü hiç değiştirme; önde göğsünü 1 saniye sık.'],
      ['Open slowly until your hands are level with your chest.', 'Ellerin göğüs hizasına gelene kadar yavaşça aç.'],
    ],
    dont: [
      ['Do not let the arms of the machine pull your hands behind your body.', 'Makinenin ellerini gövdenin arkasına çekmesine izin verme.'],
      ['Do not rock your body or push off the back pad.', 'Sallanma, sırtını pedden koparma.'],
      ['Do not take so much weight that you have to swing it.', 'Savurmak zorunda kalacağın kadar ağır çalışma.'],
    ],
    src: ['https://www.healthline.com/health/pec-deck', LOG + 'pec-deck/', ACE + '163/standing-incline-cable-flyes/'],
  },
  cable_fly: {
    do: [
      ['Pulleys at head height, one foot forward, belly tight.', 'Makaralar baş hizasında, bir ayak önde, karın sıkı.'],
      ['Elbows slightly bent, and the bend never changes: only your shoulders move.', 'Dirsekler hafif bükük ve büküm hiç değişmesin: sadece omuzdan hareket et.'],
      ['Wrists straight, bring your hands together in front of your lower chest.', 'Bilekler düz; ellerini alt göğsünün önünde birleştir.'],
      ['Open slowly and stop when your hands are in line with your chest.', 'Yavaşça aç, ellerin göğsünle aynı hizaya gelince dur.'],
    ],
    dont: [
      ['Do not let your hands go behind your body line: that strains the shoulder.', 'Ellerini gövde hizasının arkasına bırakma: omzu zorlar.'],
      ['Do not lean far forward; if you have to, the weight is too heavy.', 'Öne fazla eğilme; eğilmek zorundaysan ağırlık fazla.'],
      ['Do not swing with your hips or turn it into a press.', 'Kalçanla savurma, hareketi itişe çevirme.'],
    ],
    src: [ACE + '161/standing-decline-cable-flyes/', LOG + 'standing-cable-chest-fly/', 'https://www.webmd.com/fitness-exercise/how-to-do-standing-cable-flyes'],
  },
  low_cable_fly: {
    do: [
      ['Pulleys between knee and hip height, one foot forward, trunk upright.', 'Makaralar diz ile kalça arasında, bir ayak önde, gövde dik.'],
      ['Soft bend in the elbows, wrists in line with your forearms.', 'Dirsekler hafif bükük, bilekler ön kolla aynı çizgide.'],
      ['Breathe out and bring your hands up and together in front of your face.', 'Nefes verirken ellerini yukarı, yüzünün önünde birleştir.'],
      ['Take your time on the way back down.', 'Geri inerken acele etme.'],
    ],
    dont: [
      ['Do not let your hands drift behind your body at the bottom.', 'Altta ellerin gövdenin arkasına kaymasın.'],
      ['Do not arch your lower back or lean forward to lift the weight.', 'Ağırlığı kaldırmak için belini kavislendirme, öne eğilme.'],
      ['Do not let your wrists bend back.', 'Bileklerini geriye kırma.'],
    ],
    src: [ACE + '163/standing-incline-cable-flyes/', 'https://www.webmd.com/fitness-exercise/how-to-do-standing-cable-flyes'],
  },

  // ───────── BACK ─────────
  lat_pulldown_vbar: {
    do: [
      ['Thighs tight under the roller, feet flat, chest tall.', 'Uyluklar silindirin altında sıkı, ayaklar yerde, göğüs dik.'],
      ['First pull your shoulders down, then drive your elbows down to your ribs.', 'Önce omuzlarını aşağı çek, sonra dirseklerini kaburgalarına doğru indir.'],
      ['Pull the handle to your upper chest; a slight lean back is enough.', 'Tutacağı üst göğsüne çek; hafifçe geriye yatmak yeterli.'],
      ['Let it up slowly until your arms are straight.', 'Kolların düzelene kadar yavaşça yukarı bırak.'],
    ],
    dont: [
      ['Do not pull behind your neck: more strain on shoulder and neck, no extra benefit.', 'Ense arkasına çekme: omuz ve boynu zorlar, ek faydası yok.'],
      ['Do not swing or lean far back to move the weight.', 'Ağırlığı çekmek için sallanma, fazla geriye yatma.'],
      ['Do not shrug or push your head forward.', 'Omuzlarını kaldırma, başını öne uzatma.'],
    ],
    src: [NASM + 'blog/training/the-biomechanics-of-the-lat-pulldown-muscles-grip-and-form', LOG + 'neutral-close-grip-lat-pulldown/'],
  },
  lat_pulldown_underhand: {
    do: [
      ['Palms towards you, hands shoulder-width or a little closer.', 'Avuçlar sana dönük, eller omuz genişliğinde ya da biraz daha dar.'],
      ['Sit tall, belly tight, thighs under the roller.', 'Dik otur, karnını sık, uyluklar silindirin altında.'],
      ['Shoulders down first, then pull the bar to your upper chest with your elbows.', 'Önce omuzlar aşağı, sonra barı dirseklerinle üst göğsüne çek.'],
      ['Let the bar up slowly until you feel the stretch at the sides of your back.', 'Sırtının yanlarında gerilme hissedene kadar barı yavaşça bırak.'],
    ],
    dont: [
      ['Do not yank with your biceps.', 'Pazularınla asılma.'],
      ['Do not lean back so far that momentum does the work.', 'İşi savurma yapacak kadar geriye yatma.'],
      ['Do not let the weight snap the bar up.', 'Ağırlığın barı bir anda yukarı çekmesine izin verme.'],
    ],
    src: ['https://barbend.com/reverse-grip-lat-pulldown/', NASM + 'blog/training/the-biomechanics-of-the-lat-pulldown-muscles-grip-and-form', LOG + 'lat-pulldown-with-supinated-grip/'],
  },
  one_arm_pulldown: {
    do: [
      ['Steady base and tight belly before you pull.', 'Çekmeden önce sağlam dur ve karnını sık.'],
      ['Start with a long arm and feel the stretch at the side of your back.', 'Uzun kolla başla, sırtının yanında gerilmeyi hisset.'],
      ['Shoulder down and back, then bring your elbow to your side.', 'Omzunu aşağı ve geriye al, sonra dirseğini yanına getir.'],
      ['Same weight and same reps on both sides.', 'İki tarafta da aynı ağırlık ve aynı tekrar.'],
    ],
    dont: [
      ['Do not jerk or swing your body.', 'Ani çekme, gövdeni savurma.'],
      ['Do not let your shoulder roll forward at the bottom.', 'Altta omzun öne yuvarlanmasın.'],
      ['Do not go heavier than you can do cleanly with the weaker side.', 'Zayıf tarafının temiz yapabildiğinden daha ağır çalışma.'],
    ],
    src: [PT + 'back-for-men/how-to-do-single-arm-lat-pulldowns', LOG + 'one-handed-lat-pulldown/'],
  },
  pull_up: {
    do: [
      ['Full grip with your thumbs around the bar, hands a little wider than your shoulders.', 'Başparmaklar barı sarsın, eller omuzdan biraz geniş.'],
      ['Shoulders down and belly tight first, then drive your elbows to your sides.', 'Önce omuzlar aşağı ve karın sıkı, sonra dirseklerini yanlarına indir.'],
      ['Chin over the bar, short pause, then lower slowly to straight arms.', 'Çenen barı geçsin, kısa dur, sonra kollar düzelene kadar yavaşça in.'],
      ['Not 5 clean reps yet? Use a band or the assisted machine.', '5 temiz tekrar olmuyorsa lastik ya da destekli makine kullan.'],
      ['The kg field is only for extra weight on a belt.', 'kg alanı sadece kemere taktığın ek ağırlık içindir.'],
    ],
    dont: [
      ['Do not swing or kick with your legs.', 'Sallanma, bacaklarınla tekme atma.'],
      ['Do not drop down at the end of a rep.', 'Tekrarın sonunda kendini aşağı bırakma.'],
      ['Do not stop half-way: short reps train less.', 'Yarım bırakma: kısa tekrarlar daha az çalıştırır.'],
    ],
    src: [NASM + 'exercise-library/pull-up', ACE + '191/pull-ups/', LOG + 'pull-up/'],
  },
  seated_cable_row: {
    do: [
      ['Chest up, knees slightly bent, back straight.', 'Göğüs yukarıda, dizler hafif bükük, sırt düz.'],
      ['Shoulder blades back first, then pull the handle to your lower ribs.', 'Önce kürek kemiklerini geriye al, sonra tutacağı alt kaburgalarına çek.'],
      ['Elbows close to your body.', 'Dirsekler gövdene yakın geçsin.'],
      ['Go back slowly until your arms are straight and your shoulder blades slide forward.', 'Kollar düzelip kürek kemiklerin öne kayana kadar yavaşça dön.'],
    ],
    dont: [
      ['Do not round your back or shoulders.', 'Sırtını ve omuzlarını yuvarlama.'],
      ['Do not rock back and forth with your lower back.', 'Belinle ileri geri sallanma.'],
      ['Do not let the weight stack drop.', 'Ağırlık bloğunu birden bırakma.'],
    ],
    src: [PT + 'back-for-men/how-to-do-seated-cable-rows', LOG + 'cable-close-grip-seated-row/'],
  },
  row_machine: {
    do: [
      ['Set the seat so the top of the chest pad is level with your breastbone.', 'Koltuğu, göğüs pedinin üstü göğüs kemiğin hizasında olacak şekilde ayarla.'],
      ['Keep your chest on the pad, feet firm, wrists straight.', 'Göğsün pedde, ayakların sağlam, bileklerin düz kalsın.'],
      ['Shoulder blades back and down, then pull your elbows past your body and pause.', 'Kürek kemikleri geri ve aşağı, sonra dirsekleri gövdenin gerisine çek ve kısa dur.'],
      ['Return slowly until your arms are straight.', 'Kolların düzelene kadar yavaşça dön.'],
    ],
    dont: [
      ['Do not lean back or arch your lower back to help.', 'Yardım için geriye yatma, belini kavislendirme.'],
      ['Do not shrug your shoulders up.', 'Omuzlarını yukarı kaldırma.'],
      ['Do not let your shoulders collapse forward.', 'Omuzlarının öne çökmesine izin verme.'],
    ],
    src: [ACE + '168/seated-row/', 'https://legionathletics.com/seated-machine-row/', LOG + 'seated-machine-row/'],
  },
  incline_db_row: {
    do: [
      ['Bench at 30–45°, chest and belly on the pad, feet firm on the floor.', 'Sehpa 30–45°, göğüs ve karın pedde, ayaklar yere sağlam bassın.'],
      ['Head in line with your back, belly tight.', 'Baş sırtınla aynı çizgide, karın sıkı.'],
      ['Pull the weights to your lower ribs, elbows close, and squeeze your shoulder blades.', 'Ağırlıkları alt kaburgalarına çek, dirsekler yakın; kürek kemiklerini sık.'],
      ['Lower slowly until your arms are straight.', 'Kolların düzelene kadar yavaşça indir.'],
    ],
    dont: [
      ['Do not lift your chest off the bench or arch your back.', 'Göğsünü sehpadan kaldırma, belini kavislendirme.'],
      ['Do not shrug or flare your elbows out.', 'Omuz silkme, dirseklerini yana açma.'],
      ['Do not jerk the weights up.', 'Ağırlıkları savurarak çekme.'],
    ],
    src: [LOG + 'chest-supported-dumbbell-row/', 'https://www.onepeloton.com/blog/chest-supported-row'],
  },
  straight_arm_pulldown: {
    do: [
      ['Lean slightly forward from the hips, knees soft, chest up.', 'Kalçadan hafifçe öne eğil, dizler yumuşak, göğüs yukarıda.'],
      ['Arms almost straight: sweep down in one arc to the front of your thighs.', 'Kollar neredeyse düz: tek bir yay çizerek uyluklarının önüne indir.'],
      ['Start the pull from your shoulders, not your hands.', 'Çekişi ellerinle değil omuzlarınla başlat.'],
      ['Let it up slowly, only as high as your shoulders feel fine.', 'Yavaşça yukarı bırak; omuzların rahat olduğu yüksekliğe kadar.'],
    ],
    dont: [
      ['Do not bend your elbows: then it becomes a triceps move.', 'Dirseklerini bükme: o zaman arka kol hareketi olur.'],
      ['Do not round or arch your back.', 'Sırtını yuvarlama ya da kavislendirme.'],
      ['Do not let the stack yank your arms up.', 'Ağırlığın kollarını birden yukarı çekmesine izin verme.'],
    ],
    src: [PT + 'back-for-men/how-to-do-a-straight-arm-pulldown', LOG + 'straight-arm-lat-pulldown/'],
  },
  db_shrug: {
    do: [
      ['Stand tall, belly tight, arms long at your sides.', 'Dik dur, karnını sık, kollar yanlarda uzun.'],
      ['Lift your shoulders straight up towards your ears.', 'Omuzlarını dümdüz kulaklarına doğru kaldır.'],
      ['Pause for a moment at the top, then lower slowly.', 'Üstte kısa bir an dur, sonra yavaşça indir.'],
    ],
    dont: [
      ['Do not roll your shoulders: only up and down.', 'Omuzlarını çevirme: sadece yukarı ve aşağı.'],
      ['Do not bend your elbows or pull with your hands.', 'Dirseklerini bükme, ellerinle çekme.'],
      ['Do not take a weight that turns it into a bounce.', 'Zıplatmak zorunda kalacağın ağırlığı alma.'],
    ],
    src: [LOG + 'dumbbell-shrug/', ACE + '72/shrug/'],
  },
  incline_rear_fly: {
    do: [
      ['Bench at 30–45°, chest on the pad, feet on the floor.', 'Sehpa 30–45°, göğüs pedde, ayaklar yerde.'],
      ['Light weights, palms facing each other, elbows softly bent.', 'Hafif ağırlık, avuçlar birbirine dönük, dirsekler hafif bükük.'],
      ['Raise your arms to the sides up to shoulder height and squeeze your shoulder blades.', 'Kollarını yanlara omuz hizasına kadar kaldır ve kürek kemiklerini sık.'],
      ['Lower slowly.', 'Yavaşça indir.'],
    ],
    dont: [
      ['Do not arch your back or lift your chest off the pad.', 'Belini kavislendirme, göğsünü pedden kaldırma.'],
      ['Do not go higher than your shoulders.', 'Omuz hizasından yukarı çıkma.'],
      ['Do not swing the weights.', 'Ağırlıkları savurma.'],
    ],
    src: [ACE + '34/incline-reverse-fly/', LOG + 'reverse-dumbbell-flyes-on-incline-bench/'],
  },
  face_pull: {
    do: [
      ['Rope at face height, step back, knees soft, belly tight.', 'Halat yüz hizasında, bir adım geri, dizler yumuşak, karın sıkı.'],
      ['Lead with high elbows and pull the rope towards your face.', 'Yüksek dirseklerle başla, halatı yüzüne doğru çek.'],
      ['At the end turn your hands back beside your ears and squeeze your shoulder blades.', 'Sonda ellerini kulaklarının yanında geriye çevir ve kürek kemiklerini sık.'],
      ['Light weight, slow way back.', 'Hafif ağırlık, yavaş dönüş.'],
    ],
    dont: [
      ['Do not pull to your chest: that becomes a row.', 'Göğsüne çekme: o zaman kürek hareketi olur.'],
      ['Do not shrug or let your elbows drop.', 'Omuz silkme, dirseklerini düşürme.'],
      ['Do not lean back or jerk the weight.', 'Geriye yaslanma, ağırlığı savurma.'],
    ],
    src: [NASM + 'exercise-library/face-pull', 'https://www.issaonline.com/blogs/training-tips/face-pulls', LOG + 'face-pull/'],
  },
  reverse_pec_deck: {
    do: [
      ['Set the seat so the handles are level with your shoulders.', 'Koltuğu, tutacaklar omuz hizasında olacak şekilde ayarla.'],
      ['Chest on the pad, shoulders low, elbows slightly bent.', 'Göğüs pedde, omuzlar aşağıda, dirsekler hafif bükük.'],
      ['Open your arms until they are in line with your body, then pause.', 'Kollarını gövdenle aynı hizaya gelene kadar aç ve kısa dur.'],
      ['Return slowly and keep the tension.', 'Yavaşça dön, gerginliği kaybetme.'],
    ],
    dont: [
      ['Do not shrug your shoulders up.', 'Omuzlarını yukarı kaldırma.'],
      ['Do not swing or pull your chest off the pad.', 'Savurma, göğsünü pedden ayırma.'],
      ['Do not open further back than your body line.', 'Kollarını gövde hizasından daha geriye açma.'],
    ],
    src: ['https://www.setforset.com/blogs/news/reverse-pec-deck-fly', LOG + 'reverse-machine-fly/'],
  },
  one_arm_cable_row: {
    do: [
      ['Pulley at chest height or a little lower, one foot in front, knees soft.', 'Makara göğüs hizasında ya da biraz altında, bir ayak önde, dizler yumuşak.'],
      ['Belly and glutes tight, hips and shoulders square to the machine.', 'Karın ve kalça sıkı; kalçan ve omuzların makineye düz baksın.'],
      ['Pull your elbow back towards your hip and pause.', 'Dirseğini kalçana doğru geriye çek ve kısa dur.'],
      ['Let your arm go long again, slowly.', 'Kolunu yavaşça tekrar uzat.'],
    ],
    dont: [
      ['Do not turn your trunk to pull harder.', 'Daha güçlü çekmek için gövdeni çevirme.'],
      ['Do not shrug your shoulder up.', 'Omzunu yukarı kaldırma.'],
      ['Do not arch your lower back or jerk the weight.', 'Belini kavislendirme, ağırlığı savurma.'],
    ],
    src: ['https://thebodyblueprint.com/single-arm-standing-cable-row/', ACE + '126/single-arm-row/', LOG + 'one-handed-cable-row/'],
  },
  back_extension: {
    do: [
      ['Set the pad just below your hip bones, so your hips can bend freely.', 'Pedi kalça kemiklerinin hemen altına ayarla ki kalçan rahat bükülsün.'],
      ['Arms crossed on your chest, head in line with your back.', 'Kollar göğüste çapraz, baş sırtınla aynı çizgide.'],
      ['Bend slowly from the hips with a flat back.', 'Sırt düz, kalçadan yavaşça eğil.'],
      ['Squeeze your glutes and come up to one straight line.', 'Kalçanı sık ve tek düz bir çizgi olana kadar kalk.'],
    ],
    dont: [
      ['Do not lean back past the straight line at the top.', 'Üstte düz çizgiyi geçip geriye kavis yapma.'],
      ['Do not swing or move fast.', 'Savurma, hızlı hareket etme.'],
      ['Do not go on if you feel a deep ache in your lower back: use less weight or stop.', 'Belinde derin bir ağrı hissedersen devam etme: ağırlığı azalt ya da bırak.'],
    ],
    src: ['https://www.healthline.com/health/back-extension-exercise', 'https://www.webmd.com/fitness-exercise/how-to-do-back-extensions', LOG + 'back-extension/'],
  },

  // ───────── LEGS ─────────
  leg_press: {
    do: [
      ['Back, hips and head flat on the pad; hold the handles.', 'Sırt, kalça ve baş pede tam yaslı; tutacakları tut.'],
      ['Feet hip- to shoulder-width, whole foot on the plate.', 'Ayaklar kalça ile omuz genişliği arasında, tabanın tamamı plakada.'],
      ['Knees follow your toes, down and up.', 'İnerken ve iterken dizler ayak uçlarını takip etsin.'],
      ['Bend to about 90°, only as deep as your lower back stays on the pad.', 'Yaklaşık 90° bük; belin pedde kaldığı kadar in.'],
    ],
    dont: [
      ['Do not lock your knees at the top.', 'Üstte dizlerini kilitleme.'],
      ['Do not let your hips or lower back lift off the pad.', 'Kalçan ve belin pedden kalkmasın.'],
      ['Do not let your knees fall in or your heels come up.', 'Dizlerin içe düşmesin, topukların kalkmasın.'],
    ],
    src: [ACE + '154/seated-leg-press/', 'https://www.issaonline.com/blogs/training-tips/leg-press-exercise-guide-plus-common-mistakes', LOG + 'leg-press/'],
  },
  hack_squat: {
    do: [
      ['Shoulders firm under the pads, whole back on the pad.', 'Omuzlar pedlerin altında sağlam, sırtın tamamı pedde.'],
      ['Feet about shoulder-width; a little higher on the plate if your heels want to lift.', 'Ayaklar omuz genişliğinde; topukların kalkıyorsa plakada biraz yukarı koy.'],
      ['Belly tight, lower slowly, knees in line with your toes.', 'Karın sıkı, yavaşça in, dizler ayak uçlarıyla aynı çizgide.'],
      ['Push through your whole foot, mostly the heels.', 'Tüm tabanınla, daha çok topuğunla it.'],
    ],
    dont: [
      ['Do not let your heels come up.', 'Topukların kalkmasın.'],
      ['Do not go so deep that your lower back rounds off the pad.', 'Belin yuvarlanıp pedden ayrılacak kadar derine inme.'],
      ['Do not open the safety lock before your feet are firm.', 'Ayakların sağlam basmadan emniyet kilidini açma.'],
    ],
    src: ['https://barbend.com/hack-squat', 'https://www.garagegymreviews.com/hack-squat', LOG + 'hack-squat-machine/'],
  },
  goblet_squat: {
    do: [
      ['Hold the weight upright against your chest, elbows close to your ribs.', 'Ağırlığı göğsüne dayalı dik tut, dirsekler kaburgalarına yakın.'],
      ['Feet hip- to shoulder-width, toes straight or slightly out.', 'Ayaklar kalça ile omuz genişliği arasında, uçlar düz ya da hafif dışa.'],
      ['Take a breath, tighten your belly, sit down between your knees.', 'Nefes al, karnını sık, dizlerinin arasına otur.'],
      ['Chest tall, knees over your toes, heels on the floor.', 'Göğüs dik, dizler ayak uçlarının hizasında, topuklar yerde.'],
    ],
    dont: [
      ['Do not let your knees fall inwards.', 'Dizlerin içe düşmesin.'],
      ['Do not round your lower back; stop just before it starts.', 'Belini yuvarlama; başlamadan hemen önce dur.'],
      ['Do not tip forward with the weight.', 'Ağırlıkla birlikte öne devrilme.'],
    ],
    src: [NASM + 'blog/training/how-to-perform-goblet-squats', ACE + '362/goblet-squat/'],
  },
  leg_extension: {
    do: [
      ['Line up your knees with the pivot of the machine, roller on your lower shins.', 'Dizlerini makinenin dönme noktasıyla hizala, silindir kavalın altında.'],
      ['Back on the pad, belly tight, hands on the handles.', 'Sırt pedde, karın sıkı, eller tutacaklarda.'],
      ['Straighten your legs smoothly and squeeze your thighs for a second.', 'Bacaklarını akıcı şekilde düzelt ve ön bacağını 1 saniye sık.'],
      ['Lower slowly, all the way.', 'Sonuna kadar yavaşça indir.'],
    ],
    dont: [
      ['Do not snap your knees straight at the top.', 'Üstte dizlerini sertçe kilitleme.'],
      ['Do not arch your lower back or lift your hips.', 'Belini kavislendirme, kalçanı kaldırma.'],
      ['Do not swing the weight or let it drop.', 'Ağırlığı savurma, birden bırakma.'],
    ],
    src: [LOG + 'leg-extension/', 'https://barbend.com/leg-extension/'],
  },
  reverse_lunge_db: {
    do: [
      ['Take a big step back and lower straight down.', 'Geriye büyük bir adım at ve dümdüz aşağı in.'],
      ['Front shin upright, whole front foot on the floor.', 'Ön kaval dik, ön ayağın tamamı yerde.'],
      ['Front knee points to your outer toes, chest up.', 'Ön diz dıştaki ayak parmaklarına doğru baksın, göğüs yukarıda.'],
      ['Push yourself up with the front leg.', 'Kendini ön bacağınla yukarı it.'],
    ],
    dont: [
      ['Do not let your front knee fall inwards.', 'Ön dizin içe düşmesin.'],
      ['Do not bend forward from the waist.', 'Belden öne eğilme.'],
      ['Do not let your back knee hit the floor.', 'Arka dizini yere çarpma.'],
    ],
    src: ['https://health.clevelandclinic.org/lunges-muscles-worked', LOG + 'reverse-dumbbell-lunge/'],
  },
  split_squat_db: {
    do: [
      ['Feet hip-width apart like on rails, back heel up. At the bottom both knees are about 90°.', 'Ayaklar ray üstündeymiş gibi kalça genişliğinde, arka topuk havada. Altta iki diz de yaklaşık 90°.'],
      ['Belly tight, ribs over your hips, only a slight lean forward.', 'Karın sıkı, kaburgalar kalçanın üstünde, sadece hafif öne eğim.'],
      ['Move straight up and down; more weight on the front leg.', 'Dümdüz aşağı ve yukarı hareket et; yük daha çok ön bacakta.'],
      ['Stop with the back knee just above the floor.', 'Arka diz yerin hemen üstündeyken dur.'],
    ],
    dont: [
      ['Do not let the front knee fall inwards or the front heel lift.', 'Ön diz içe düşmesin, ön topuk kalkmasın.'],
      ['Do not stand as if on a tightrope: a narrow base makes you wobble.', 'İp üstünde gibi durma: dar duruş dengeni bozar.'],
      ['Do not bang your back knee on the floor.', 'Arka dizini yere vurma.'],
    ],
    src: ['https://barbend.com/split-squat-form/', 'https://repfitness.com/blogs/training/how-to-do-split-squats'],
  },
  step_up_db: {
    do: [
      ['Put your whole foot on the box.', 'Ayağının tamamını kutuya koy.'],
      ['Shoulders back and down, belly tight.', 'Omuzlar geride ve aşağıda, karın sıkı.'],
      ['Knee in line with your second toe while you step up.', 'Çıkarken diz ikinci ayak parmağınla aynı hizada.'],
      ['Stand tall on top, then step down slowly.', 'Üstte dik dur, sonra yavaşça in.'],
    ],
    dont: [
      ['Do not let your foot or knee tip inwards.', 'Ayağın ya da dizin içe yatmasın.'],
      ['Do not throw your upper body forward.', 'Üst gövdeni öne savurma.'],
      ['Do not drop down from the box.', 'Kutudan kendini aşağı bırakma.'],
    ],
    src: [ACE + '28/step-up/', LOG + 'step-up/'],
  },
  seated_leg_curl: {
    do: [
      ['Knees in line with the pivot, roller just above your heels, back on the pad.', 'Dizler dönme noktasıyla hizada, silindir topuğun hemen üstünde, sırt pedde.'],
      ['Belly tight, hold the handles.', 'Karın sıkı, tutacakları tut.'],
      ['Bend your knees as far as you can and squeeze.', 'Dizlerini bükebildiğin kadar bük ve sık.'],
      ['Return slowly and stop just before your legs are straight.', 'Yavaşça dön, bacakların tam düzelmeden hemen önce dur.'],
    ],
    dont: [
      ['Do not swing or jerk the weight.', 'Ağırlığı savurma.'],
      ['Do not let your hips shift or lift.', 'Kalçan kaymasın, kalkmasın.'],
      ['Do not rush the way back.', 'Dönüşte acele etme.'],
    ],
    src: [NASM + 'exercise-library/seated-leg-curl', LOG + 'seated-leg-curl/'],
  },
  lying_leg_curl: {
    do: [
      ['Knees in line with the pivot, roller just above your heels.', 'Dizler dönme noktasıyla hizada, silindir topuğun hemen üstünde.'],
      ['Press your hips into the pad, belly tight.', 'Kalçanı pede bastır, karnını sık.'],
      ['Bring your heels towards your glutes, smoothly.', 'Topuklarını akıcı şekilde kalçana doğru çek.'],
      ['Lower just as slowly and stop just before your legs are straight.', 'Aynı yavaşlıkta indir, bacakların tam düzelmeden hemen önce dur.'],
    ],
    dont: [
      ['Do not lift your hips off the pad: then your back helps.', 'Kalçanı pedden kaldırma: o zaman belin yardım eder.'],
      ['Do not let the weight drop.', 'Ağırlığı birden bırakma.'],
      ['Do not use a weight that only allows half reps.', 'Sadece yarım tekrar yapabildiğin ağırlığı kullanma.'],
    ],
    src: [NASM + 'exercise-library/lying-leg-curl', LOG + 'lying-leg-curl/'],
  },
  db_rdl: {
    do: [
      ['Feet hip-width, knees slightly bent, and they stay that way.', 'Ayaklar kalça genişliğinde, dizler hafif bükük ve hep öyle kalsın.'],
      ['Push your hips straight back, belly tight, back flat.', 'Kalçanı dümdüz geriye it, karın sıkı, sırt düz.'],
      ['Keep the weights close to your legs and your head in line with your back.', 'Ağırlıkları bacaklarına yakın, başını sırtınla aynı çizgide tut.'],
      ['Stop when the back of your thighs feels tight, around mid-shin, then push your hips forward.', 'Arka bacağın gerilince (yaklaşık kaval ortası) dur, sonra kalçanı öne it.'],
    ],
    dont: [
      ['Do not round your back: this is the most important one.', 'Sırtını yuvarlama: en önemli kural bu.'],
      ['Do not turn it into a squat by bending your knees more.', 'Dizlerini fazla büküp squat yapma.'],
      ['Do not lean back at the top.', 'Üstte geriye yaslanma.'],
    ],
    src: [NASM + 'exercise-library/dumbbell-romanian-deadlift', 'https://www.hss.edu/health-library/move-better/lower-back-pain-after-deadlift', LOG + 'dumbbell-romanian-deadlift/'],
  },
  hip_thrust_machine: {
    do: [
      ['Feet flat, about shoulder-width; at the top your shins are upright.', 'Ayaklar tam yerde, omuz genişliğinde; üstte kavalların dik olsun.'],
      ['Put a pad between the weight and your hips.', 'Ağırlık ile kalçan arasına ped koy.'],
      ['Belly tight, push through your heels until knees, hips and shoulders are in one line.', 'Karın sıkı; diz, kalça ve omuz tek çizgi olana kadar topuklarınla it.'],
      ['Squeeze your glutes at the top, then lower slowly.', 'Üstte kalçanı sık, sonra yavaşça indir.'],
    ],
    dont: [
      ['Do not arch your lower back to get higher.', 'Daha yükseğe çıkmak için belini kavislendirme.'],
      ['Do not push through your toes.', 'Parmak uçlarınla itme.'],
      ['Do not let the weight crash down.', 'Ağırlığı birden düşürme.'],
    ],
    src: [PT + 'legs-for-men/how-to-do-hip-thrusts', LOG + 'hip-thrust/'],
  },
  cable_kickback: {
    do: [
      ['Strap on your ankle, hold the frame, lean slightly forward.', 'Kayış bileğinde, makineyi tut, hafifçe öne eğil.'],
      ['Belly tight, hips level and facing the machine.', 'Karın sıkı, kalça düz ve makineye dönük.'],
      ['Push the almost straight leg back with your glute and pause.', 'Neredeyse düz bacağını kalçanla geriye it ve kısa dur.'],
      ['All reps on one side, then the other.', 'Önce bir tarafın bütün tekrarları, sonra diğeri.'],
    ],
    dont: [
      ['Do not arch your lower back to kick higher.', 'Daha yükseğe itmek için belini kavislendirme.'],
      ['Do not turn your hips open.', 'Kalçanı yana açma.'],
      ['Do not swing your leg.', 'Bacağını savurma.'],
    ],
    src: ['https://fitbod.me/exercises/cable-hip-extension', 'https://totalshape.com/training/how-to-do-cable-kickbacks', LOG + 'cable-glute-kickback/'],
  },
  hip_abduction: {
    do: [
      ['Sit all the way back: lower back and hips against the pad.', 'Sonuna kadar geri otur: belin ve kalçan yastığa değsin.'],
      ['Sit tall, tighten your belly and hold the handles lightly.', 'Dik otur, karnını sık, tutacakları hafifçe tut.'],
      ['Push your knees out smoothly and pause for a moment.', 'Dizlerini yumuşakça dışa it, bir an bekle.'],
      ['Let them back in slowly, about twice as long as the push.', 'Yavaşça geri getir: dönüş, itişin iki katı kadar sürsün.'],
    ],
    dont: [
      ['Do not rock your upper body to get the weight moving.', 'Ağırlığı oynatmak için gövdeni sallama.'],
      ['Do not let your hips lift or tilt: that means it is too heavy.', 'Kalçanı kaldırma veya yana yatırma: bu, ağırlığın fazla olduğunu gösterir.'],
      ['Do not let the weights slam down between reps.', 'Tekrarlar arasında ağırlıkları çarptırma.'],
    ],
    src: ['https://fitbod.me/exercises/machine-hip-abductor', LOG + 'hip-abduction-machine/', 'https://biologyinsights.com/how-to-use-the-hip-abduction-machine-properly/'],
  },
  hip_adduction: {
    do: [
      ['Set the start so you feel only a light stretch in your inner thighs.', 'Başlangıcı, iç bacağında sadece hafif bir gerilme hissedecek şekilde ayarla.'],
      ['Sit all the way back and hold the handles to stay still.', 'Sonuna kadar geri otur, sabit kalmak için tutacakları tut.'],
      ['Squeeze your knees together and pause for a second.', 'Dizlerini birbirine doğru sık, bir saniye bekle.'],
      ['Open slowly, for 2 to 3 seconds.', 'Yavaşça aç: 2–3 saniye sürsün.'],
    ],
    dont: [
      ['Do not start too wide: a sharp pull in the groin means move it in.', 'Çok açık başlama: kasıkta keskin bir çekilme varsa açıklığı azalt.'],
      ['Do not let the pads snap open or slam together.', 'Yastıkların birden açılmasına veya çarpmasına izin verme.'],
      ['Do not let your hips slide or lift off the seat.', 'Kalçan koltukta kaymasın, koltuktan kalkmasın.'],
    ],
    src: ['https://fitbod.me/exercises/machine-hip-adductor', 'https://www.puregym.com/exercises/legs/inner-outer-thigh/seated-hip-adduction/', LOG + 'hip-adduction-machine/'],
  },
  seated_calf: {
    do: [
      ['Put the balls of your feet on the step, heels hanging free.', 'Ayak önünü basamağa koy, topukların boşta olsun.'],
      ['Set the pad snug on your thighs, just above the knees.', 'Yastığı dizlerinin hemen üstüne, uyluğuna tam oturt.'],
      ['Lower your heels until you feel a stretch and pause there.', 'Topuklarını gerilme hissedene kadar indir, orada kısa bekle.'],
      ['Then rise as high as you can, with control.', 'Sonra kontrollü şekilde çıkabildiğin kadar yüksel.'],
    ],
    dont: [
      ['Do not bounce at the bottom.', 'Altta yaylanma.'],
      ['Do not use so much weight that you only do half the way.', 'Hareketi yarım yaptıracak kadar ağır yükleme.'],
    ],
    src: ['https://www.hevyapp.com/exercises/seated-calf-raises/', LOG + 'seated-calf-raise/'],
  },
  leg_press_calf: {
    do: [
      ['Put only the front of your feet on the lower edge of the plate.', 'Plakanın alt kenarına sadece ayağının ön kısmını koy.'],
      ['Keep your back and head on the pad.', 'Sırtın ve başın yastıkta kalsın.'],
      ['Press with your toes, then let your heels come back until you feel a light stretch.', 'Ayak ucunla it, sonra topuklarını hafif bir gerilme hissedene kadar geri bırak.'],
    ],
    dont: [
      ['Do not lock your knees back: keep them almost straight and still.', 'Dizlerini geriye kilitleme: neredeyse düz ve sabit kalsınlar.'],
      ['Do not bend and push with your knees.', 'Dizlerini büküp onlarla itme.'],
      ['Do not jerk or bounce the weight.', 'Ağırlığı sarsarak veya yaylanarak oynatma.'],
    ],
    src: [NASM + 'exercise-library/leg-press-calf-raise', LOG + 'calf-raise-in-leg-press/'],
  },

  // ───────── SHOULDERS ─────────
  shoulder_press_machine: {
    do: [
      ['Set the seat so the handles are at shoulder height or just above.', 'Koltuğu, tutacaklar omuz hizasında veya biraz üstünde olacak şekilde ayarla.'],
      ['Use the handles that face each other: elbows point forward, wrists straight.', 'Birbirine bakan tutacakları kullan: dirsekler öne baksın, bilekler düz olsun.'],
      ['Shoulder blades down and back, back on the pad.', 'Kürek kemiklerin aşağıda ve geride, sırtın yastıkta olsun.'],
      ['Press until your arms are almost straight, then lower slowly.', 'Kolların neredeyse düz olana kadar it, sonra yavaşça indir.'],
    ],
    dont: [
      ['Do not lock your elbows at the top.', 'Üstte dirseklerini kilitleme.'],
      ['Do not arch your lower back away from the pad to push more.', 'Daha çok itmek için belini yastıktan ayırma.'],
      ['Do not go lower than your shoulders feel good with: stop if it hurts.', 'Omzunun rahat ettiğinden fazla inme: acırsa bırak.'],
    ],
    src: [ACE + '187/seated-machine-close-grip-shoulder-press/', ACE + '186/seated-shoulder-press/', LOG + 'machine-shoulder-press/'],
  },
  db_shoulder_press_neutral: {
    do: [
      ['Keep your back on the pad, belly tight, feet flat.', 'Sırtın yastıkta, karnın sıkı, ayakların yerde düz olsun.'],
      ['Elbows a little in front of your body, palms facing each other.', 'Dirseklerin gövdenin biraz önünde, avuçların birbirine baksın.'],
      ['Keep your wrists straight above your elbows.', 'Bileklerin düz ve dirseklerinin üstünde kalsın.'],
      ['Stop just before your arms lock, then lower slowly.', 'Kolların kilitlenmeden hemen önce dur, sonra yavaşça indir.'],
    ],
    dont: [
      ['Do not lean back or arch your lower back.', 'Geriye yaslanma, belini çukurlaştırma.'],
      ['Do not bounce at the bottom or push with your legs.', 'Altta yaylanma, bacaklarınla itme.'],
      ['Do not pull your elbows behind your body.', 'Dirseklerini gövdenin arkasına çekme.'],
    ],
    src: [PT + 'shoulders-for-men/seated-dumbbell-press', LOG + 'seated-dumbbell-shoulder-press/', ACE + '186/seated-shoulder-press/'],
  },
  landmine_press: {
    do: [
      ['Squeeze your belly and your glutes before you press.', 'İtmeden önce karnını ve kalçanı sık.'],
      ['Lean slightly into the bar, wrist straight above the elbow.', 'Bara hafifçe yaslan, bileğin düz ve dirseğinin üstünde olsun.'],
      ['Press up and forward along the path of the bar, until the arm is almost straight.', 'Barın yolunu izleyerek yukarı ve öne it, kolun neredeyse düz olana kadar.'],
      ['Lower slowly until your hand is close to your shoulder.', 'Elin omzuna yaklaşana kadar yavaşça indir.'],
    ],
    dont: [
      ['Do not arch your back or lift your ribs to finish the press.', 'İtişi bitirmek için belini bükme, kaburgalarını kaldırma.'],
      ['Do not let your elbow go behind your body.', 'Dirseğin gövdenin arkasına geçmesin.'],
      ['Do not press straight up as in an overhead press.', 'Baş üstü itiş gibi dimdik yukarı itme.'],
    ],
    src: [PT + 'shoulders-for-men/how-to-do-the-landmine-press', 'https://repfitness.com/blogs/training/how-to-landmine-press', LOG + 'one-arm-landmine-press/'],
  },
  cable_lateral: {
    do: [
      ['Stand side-on to the cable and start with your hand slightly in front of your body.', 'Kabloya yan dur, elin gövdenin biraz önünde başlasın.'],
      ['Keep a small bend in the elbow and let the elbow lead.', 'Dirseğin hafif bükük kalsın, hareketi dirseğin yönetsin.'],
      ['Stop at shoulder height.', 'Omuz hizasında dur.'],
      ['Lower it slowly, for about 3 seconds.', 'Yavaşça indir: yaklaşık 3 saniye.'],
    ],
    dont: [
      ['Do not shrug your shoulder up to your ear.', 'Omzunu kulağına doğru kaldırma.'],
      ['Do not swing or lean your body to help.', 'Yardım için gövdeni sallama veya yatırma.'],
      ['Do not use heavy weight: this is a light exercise.', 'Ağır yükleme: bu hafif bir harekettir.'],
    ],
    src: [PT + 'shoulders-for-men/cable-lateral-raises', LOG + 'cable-lateral-raise/'],
  },
  db_lateral: {
    do: [
      ['Stand tall, belly tight, shoulder blades down and back.', 'Dik dur, karnın sıkı, kürek kemiklerin aşağıda ve geride.'],
      ['Keep your elbows slightly bent and let them lead.', 'Dirseklerin hafif bükük kalsın ve hareketi onlar yönetsin.'],
      ['Stop when your arms are level with your shoulders.', 'Kolların omuz hizasına gelince dur.'],
      ['Lower the weights slowly.', 'Ağırlıkları yavaşça indir.'],
    ],
    dont: [
      ['Do not swing or arch your lower back.', 'Sallanma, belini bükme.'],
      ['Do not go above shoulder height.', 'Omuz hizasını geçme.'],
      ['Do not bend your wrists.', 'Bileklerini bükme.'],
    ],
    src: [ACE + '26/lateral-raise/', LOG + 'dumbbell-lateral-raise/'],
  },
  lateral_machine: {
    do: [
      ['Set the seat so the pads lie on the outside of your arms, near the elbows.', 'Koltuğu, yastıklar kollarının dışında, dirseklerine yakın olacak şekilde ayarla.'],
      ['Chest up, back straight.', 'Göğsün yukarıda, sırtın düz olsun.'],
      ['Raise your upper arms until they are level with the floor and pause.', 'Üst kollarını yere paralel olana kadar kaldır, kısa bekle.'],
      ['Lower it slowly.', 'Yavaşça indir.'],
    ],
    dont: [
      ['Do not pull with your hands: the elbows do the pushing.', 'Ellerinle çekme: iten dirseklerin olsun.'],
      ['Do not load it heavy: a light weight is enough here.', 'Ağır yükleme: burada hafif ağırlık yeter.'],
    ],
    src: ['https://fitbod.me/exercises/machine-lateral-raise', LOG + 'machine-lateral-raise/'],
  },
  cable_ext_rotation: {
    do: [
      ['Set the handle at elbow height and stand side-on.', 'Tutacağı dirsek hizasına ayarla, yan dur.'],
      ['Bend your elbow to 90° and keep it close to your side.', 'Dirseğini 90° bük ve gövdene yakın tut.'],
      ['Turn your forearm out slowly and come back slowly.', 'Ön kolunu yavaşça dışa çevir, yavaşça geri gel.'],
      ['Use a very light weight.', 'Çok hafif ağırlık kullan.'],
    ],
    dont: [
      ['Do not let your elbow drift away from your side.', 'Dirseğin gövdenden uzaklaşmasın.'],
      ['Do not go on if it hurts: this exercise should be free of pain.', 'Acırsa devam etme: bu hareket ağrısız olmalı.'],
    ],
    src: ['https://www.orthoinfo.org/bodypart/shoulder/rotator-cuff-and-shoulder-conditioning-program', LOG + 'cable-external-shoulder-rotation/'],
  },
  standing_calf: {
    do: [
      ['Put the balls of your feet on the step, heels hanging free.', 'Ayak önünü basamağa koy, topukların boşta olsun.'],
      ['Lower your heels below the step until your calves stretch and pause.', 'Topuklarını baldırın gerilene kadar basamağın altına indir, kısa bekle.'],
      ['Rise in one smooth motion, as high as you can, and pause again.', 'Tek ve yumuşak bir hareketle çıkabildiğin kadar yüksel, yine bekle.'],
      ['At the top, press through the big toe side of your feet.', 'Üstte ağırlığı ayak başparmağı tarafına ver.'],
    ],
    dont: [
      ['Do not bounce: that loads the Achilles tendon.', 'Yaylanma: bu, Aşil tendonuna yük bindirir.'],
      ['Do not cut the movement short because the weight is heavy.', 'Ağırlık fazla diye hareketi yarım bırakma.'],
      ['Do not sway your body to get up.', 'Yükselmek için gövdeni sallama.'],
    ],
    src: [PT + 'legs-for-men/how-to-do-standing-calf-raises', 'https://experiencelife.lifetime.life/article/break-it-down-the-calf-raise/', LOG + 'standing-calf-raise/'],
  },

  // ───────── ARMS ─────────
  ez_curl: {
    do: [
      ['Hold the angled parts of the bar, palms up, wrists straight.', 'Barın eğimli yerlerinden tut, avuçlar yukarı, bilekler düz.'],
      ['Belly tight, shoulder blades back, elbows close to your sides.', 'Karın sıkı, kürek kemikleri geride, dirsekler gövdeye yakın olsun.'],
      ['Curl to about shoulder height and squeeze for a moment.', 'Yaklaşık omuz hizasına kadar bük, bir an sık.'],
      ['Lower slowly until your arms are long again.', 'Kolların tekrar uzayana kadar yavaşça indir.'],
    ],
    dont: [
      ['Do not swing your body: then the bar is too heavy.', 'Gövdeni sallama: sallıyorsan bar fazla ağır.'],
      ['Do not let your elbows drift forward or back.', 'Dirseklerin öne veya arkaya kaymasın.'],
      ['Do not bend your wrists.', 'Bileklerini bükme.'],
    ],
    src: [PT + 'how-to-do-ez-bar-curls', LOG + 'ez-curl/'],
  },
  rope_hammer_curl: {
    do: [
      ['Take a step back so the cable stays tight.', 'Kablo gergin kalsın diye bir adım geri dur.'],
      ['Thumbs on top, palms facing each other, wrists straight.', 'Başparmaklar üstte, avuçlar birbirine baksın, bilekler düz olsun.'],
      ['Keep your upper arms still and bend only your elbows.', 'Üst kolların sabit kalsın, sadece dirseklerini bük.'],
      ['Lower the rope slowly.', 'İpi yavaşça indir.'],
    ],
    dont: [
      ['Do not let your upper arms move back to cheat the weight up.', 'Hile yapmak için üst kollarını arkaya kaçırma.'],
      ['Do not lean back or swing.', 'Geriye yaslanma, sallanma.'],
    ],
    src: [LOG + 'cable-curl-with-rope/', PT + 'how-to-do-the-cable-curl', ACE + '10/hammer-curl/'],
  },
  db_hammer_curl: {
    do: [
      ['Start with long arms, palms facing your body.', 'Kolların uzun, avuçların gövdene bakar şekilde başla.'],
      ['Belly tight, shoulders down and back.', 'Karnın sıkı, omuzların aşağıda ve geride olsun.'],
      ['Keep your wrists straight, in line with your forearms.', 'Bileklerin düz, ön kolunla aynı çizgide kalsın.'],
      ['Curl with control and lower slowly.', 'Kontrollü bük, yavaşça indir.'],
    ],
    dont: [
      ['Do not swing your elbows forward or your body back.', 'Dirseklerini öne, gövdeni arkaya sallama.'],
      ['Do not shrug your shoulders.', 'Omuzlarını kaldırma.'],
      ['Do not turn your wrists during the lift.', 'Hareket sırasında bileklerini çevirme.'],
    ],
    src: [ACE + '10/hammer-curl/', LOG + 'hammer-curl/'],
  },
  machine_curl: {
    do: [
      ['Set the seat so your upper arms and chest rest on the pad.', 'Koltuğu, üst kolların ve göğsün yastığa oturacak şekilde ayarla.'],
      ['Put your elbows in line with the joint of the machine.', 'Dirseklerini makinenin döndüğü noktayla aynı hizaya koy.'],
      ['Press your upper arms into the pad while you curl.', 'Bükerken üst kollarını yastığa bastır.'],
      ['Lower slowly until your arms are almost straight.', 'Kolların neredeyse düz olana kadar yavaşça indir.'],
    ],
    dont: [
      ['Do not lift your upper arms or your body to help.', 'Yardım için üst kollarını veya gövdeni kaldırma.'],
      ['Do not let the weight drop and pull your elbows straight.', 'Ağırlığı düşürüp dirseklerini birden açtırma.'],
      ['Do not bend your wrists.', 'Bileklerini bükme.'],
    ],
    src: [LOG + 'machine-bicep-curl/', 'https://barbend.com/preacher-curl/', 'https://fitbod.me/exercises/preacher-curl'],
  },
  cable_curl: {
    do: [
      ['Take a step back so the cable stays tight all the way.', 'Kablo hep gergin kalsın diye bir adım geri dur.'],
      ['Stand tall, hands shoulder-width, elbows at your sides.', 'Dik dur, eller omuz genişliğinde, dirsekler yanlarında olsun.'],
      ['Curl with control and hold for a moment at the top.', 'Kontrollü bük, üstte bir an bekle.'],
      ['Lower the bar slowly.', 'Barı yavaşça indir.'],
    ],
    dont: [
      ['Do not lean back or swing.', 'Geriye yaslanma, sallanma.'],
      ['Do not let your elbows flare out or slide back.', 'Dirseklerin dışa açılmasın, arkaya kaymasın.'],
      ['Do not let the cable pull the bar down fast.', 'Kablonun barı hızla aşağı çekmesine izin verme.'],
    ],
    src: [PT + 'how-to-do-the-cable-curl', LOG + 'cable-curl-with-bar/'],
  },
  concentration_curl: {
    do: [
      ['Sit with both feet flat and lean forward from your hips.', 'İki ayağın yere düz basacak şekilde otur, kalçandan öne eğil.'],
      ['Rest the back of your arm against your inner thigh.', 'Kolunun arkasını iç bacağına daya.'],
      ['Curl towards your shoulder and squeeze for a moment.', 'Omzuna doğru bük, bir an sık.'],
      ['Lower slowly until the arm is long.', 'Kolun uzayana kadar yavaşça indir.'],
    ],
    dont: [
      ['Do not use your thigh as a lever to push the weight up.', 'Bacağını, ağırlığı yukarı itmek için kaldıraç gibi kullanma.'],
      ['Do not let your arm leave your thigh.', 'Kolun bacağından ayrılmasın.'],
      ['Do not swing your upper body.', 'Gövdeni sallama.'],
    ],
    src: ['https://www.puregym.com/exercises/arms-and-shoulders/bicep-curl/concentration-curls/', LOG + 'concentration-curl/', PT + 'concentration-curls-arent-working-for-you-heres-why'],
  },
  rope_pushdown: {
    do: [
      ['Stand tall, knees soft, belly tight.', 'Dik dur, dizler hafif bükük, karın sıkı olsun.'],
      ['Keep your elbows close to your sides: only they move.', 'Dirseklerin gövdene yakın kalsın: sadece onlar açılıp kapansın.'],
      ['Push down slowly until your arms are straight.', 'Kolların düz olana kadar yavaşça aşağı it.'],
      ['Let the rope come up with control.', 'İpi kontrollü şekilde yukarı bırak.'],
    ],
    dont: [
      ['Do not hang over the rope with your body weight.', 'Gövde ağırlığınla ipin üstüne abanma.'],
      ['Do not arch your lower back.', 'Belini bükme.'],
      ['Do not use so much weight that you need to swing.', 'Sallanmanı gerektirecek kadar ağır yükleme.'],
    ],
    src: [ACE + '3/triceps-pressdown/', LOG + 'tricep-pushdown-with-rope/'],
  },
  vbar_pushdown: {
    do: [
      ['Feet shoulder-width, belly tight, back straight.', 'Ayaklar omuz genişliğinde, karın sıkı, sırt düz olsun.'],
      ['Keep your elbows pinned to your sides.', 'Dirseklerini gövdene sabitle.'],
      ['Push straight down until your arms are long.', 'Kolların uzayana kadar dümdüz aşağı it.'],
      ['Come back slowly to chest height.', 'Yavaşça göğüs hizasına dön.'],
    ],
    dont: [
      ['Do not push the bar away from your body.', 'Barı gövdenden uzağa itme.'],
      ['Do not arch your back or lean far forward.', 'Belini bükme, fazla öne eğilme.'],
      ['Do not use swing or your legs to help.', 'Sallanarak veya bacaklarınla yardım etme.'],
    ],
    src: [LOG + 'tricep-pushdown-with-bar/', 'https://barbend.com/triceps-pushdown/', ACE + '3/triceps-pressdown/'],
  },
  triceps_machine: {
    do: [
      ['Set the seat so your feet are flat and your upper arms lie on the pad.', 'Koltuğu, ayakların yere düz basacak ve üst kolların yastığa oturacak şekilde ayarla.'],
      ['Sit tall and hold the handles with palms facing in.', 'Dik otur, tutacakları avuçların içe bakacak şekilde tut.'],
      ['Straighten your arms until just before they lock.', 'Kollarını kilitlenmeden hemen öncesine kadar aç.'],
      ['Come back slowly.', 'Yavaşça geri dön.'],
    ],
    dont: [
      ['Do not lock your elbows.', 'Dirseklerini kilitleme.'],
      ['Do not lift your upper arms off the pad.', 'Üst kollarını yastıktan kaldırma.'],
      ['Do not push with your upper body: take less weight instead.', 'Gövdenle itme: bunun yerine ağırlığı azalt.'],
    ],
    src: ['https://fitbod.me/exercises/machine-tricep-extension', 'https://themanual.com/fitness/tricep-extension-machine-guide'],
  },
  db_kickback: {
    do: [
      ['One knee and one hand on the bench, back straight, head in line.', 'Bir dizin ve bir elin sehpada, sırtın düz, başın aynı çizgide olsun.'],
      ['Keep your upper arm close to your body and level with it.', 'Üst kolun gövdene yakın ve onunla paralel kalsın.'],
      ['Straighten your elbow slowly, then bend it back to 90°.', 'Dirseğini yavaşça aç, sonra 90°ye geri bük.'],
      ['Keep your wrist straight.', 'Bileğin düz kalsın.'],
    ],
    dont: [
      ['Do not swing the weight or move your upper arm.', 'Ağırlığı sallama, üst kolunu oynatma.'],
      ['Do not turn your body or let your lower back sag.', 'Gövdeni döndürme, belini çökertme.'],
      ['Do not go on if your shoulder hurts.', 'Omzun acırsa devam etme.'],
    ],
    src: [ACE + '55/triceps-kickback/', 'https://webmd.com/fitness-exercise/how-to-do-triceps-kickbacks'],
  },
  single_arm_pushdown: {
    do: [
      ['Step back until the cable is tight and put the other hand on your hip.', 'Kablo gerilene kadar geri dur, diğer elini beline koy.'],
      ['Keep your upper arm close to your side.', 'Üst kolunu gövdene yakın tut.'],
      ['Move only the elbow and push straight down.', 'Sadece dirseğini oynat ve dümdüz aşağı it.'],
      ['Come back slowly.', 'Yavaşça geri dön.'],
    ],
    dont: [
      ['Do not push the handle away from your body.', 'Tutacağı gövdenden uzağa itme.'],
      ['Do not sway or turn your body to help.', 'Yardım için gövdeni sallama veya döndürme.'],
    ],
    src: ['https://barbend.com/triceps-pushdown/', LOG + 'tricep-pushdown-with-bar/'],
  },

  // ───────── CORE ─────────
  dead_bug: {
    do: [
      ['Keep your lower back on the floor from start to finish.', 'Belin baştan sona yerde kalsın.'],
      ['Arms up, hips and knees at 90°, belly tight.', 'Kollar yukarıda, kalça ve dizler 90°, karın sıkı olsun.'],
      ['Reach out with the opposite arm and leg, slowly, for 2 to 3 seconds.', 'Çapraz kol ve bacağını 2–3 saniyede yavaşça uzat.'],
      ['Keep breathing and stop just above the floor.', 'Nefes almaya devam et, yere değmeden hemen önce dur.'],
    ],
    dont: [
      ['Do not let your lower back arch: reach less far instead.', 'Belinin kalkmasına izin verme: gerekirse daha az uzan.'],
      ['Do not rush.', 'Acele etme.'],
      ['Do not hold your breath.', 'Nefesini tutma.'],
    ],
    src: [NASM + 'exercise-library/dead-bug', 'https://your-pt.com/exercises/dead-bug/'],
  },
  plank_knees: {
    do: [
      ['Keep a straight line from your head to your knees.', 'Başından dizlerine kadar düz bir çizgi ol.'],
      ['Elbows under your shoulders, eyes on the floor.', 'Dirsekler omuzların altında, bakışların yerde olsun.'],
      ['Squeeze your belly and your glutes.', 'Karnını ve kalçanı sık.'],
      ['Breathe calmly and evenly.', 'Sakin ve düzenli nefes al.'],
    ],
    dont: [
      ['Do not let your hips sag or stick up.', 'Kalçan çökmesin, havaya da kalkmasın.'],
      ['Do not hold on once your form is gone: stop and rest.', 'Duruşun bozulunca zorlama: bırak ve dinlen.'],
    ],
    src: ['https://www.harvardhealth.org/blog/straight-talk-on-planking-2019111318304', 'https://www.hingehealth.com/resources/articles/plank/'],
  },
  plank: {
    do: [
      ['Keep a straight line from your head to your heels.', 'Başından topuklarına kadar düz bir çizgi ol.'],
      ['Elbows under your shoulders, push the floor away with your forearms.', 'Dirsekler omuzların altında, ön kollarınla yeri it.'],
      ['Squeeze your belly and your glutes.', 'Karnını ve kalçanı sık.'],
      ['Look down and breathe evenly.', 'Yere bak, düzenli nefes al.'],
    ],
    dont: [
      ['Do not let your hips sag: that loads your lower back.', 'Kalçanı çökertme: bu, beline yük bindirir.'],
      ['Do not push your hips up in the air.', 'Kalçanı havaya dikme.'],
      ['Do not hold for minutes: good form for up to 30 seconds is enough.', 'Dakikalarca durma: iyi duruşla 30 saniyeye kadar yeter.'],
    ],
    src: ['https://www.harvardhealth.org/blog/straight-talk-on-planking-2019111318304', 'https://www.hingehealth.com/resources/articles/plank/'],
  },
  side_plank_knees: {
    do: [
      ['Put your elbow right under your shoulder.', 'Dirseğini tam omzunun altına koy.'],
      ['Push through your knee and forearm and lift your hips.', 'Dizin ve ön kolunla iterek kalçanı kaldır.'],
      ['Keep your head in line with your spine.', 'Başın omurganla aynı çizgide olsun.'],
      ['Belly tight, keep breathing.', 'Karın sıkı, nefes almaya devam et.'],
    ],
    dont: [
      ['Do not roll your hips forward or back.', 'Kalçanı öne veya arkaya döndürme.'],
      ['Do not let your hips or your head drop.', 'Kalçanı ve başını düşürme.'],
    ],
    src: [ACE + '100/side-plank-modified/', 'https://www.hingehealth.com/resources/articles/side-plank/'],
  },
  side_plank: {
    do: [
      ['Forearm on the floor, elbow right under your shoulder.', 'Ön kol yerde, dirsek tam omzunun altında olsun.'],
      ['Legs straight, feet stacked; push your hips up.', 'Bacaklar düz, ayaklar üst üste; kalçanı yukarı it.'],
      ['Look straight ahead so your neck stays long.', 'Boynun uzun kalsın diye karşıya bak.'],
      ['Belly tight, keep breathing.', 'Karın sıkı, nefes almaya devam et.'],
    ],
    dont: [
      ['Do not roll your hips forward or back.', 'Kalçanı öne veya arkaya döndürme.'],
      ['Do not let your hips sink: go to your knees if it is too hard.', 'Kalçanı düşürme: çok zorsa dizlerinin üstüne geç.'],
    ],
    src: ['https://www.hingehealth.com/resources/articles/side-plank/', ACE + '100/side-plank-modified/'],
  },
  ab_crunch_machine: {
    do: [
      ['Set the seat so the pivot is level with your waist.', 'Koltuğu, makinenin dönme noktası bel hizana gelecek şekilde ayarla.'],
      ['Breathe out and roll your ribs towards your hips.', 'Nefes ver ve kaburgalarını kalçana doğru yuvarla.'],
      ['Pause, then go back slowly for 2 to 3 seconds.', 'Kısa bekle, sonra 2–3 saniyede yavaşça geri dön.'],
      ['Hold the handles only lightly.', 'Tutacakları sadece hafifçe tut.'],
    ],
    dont: [
      ['Do not pull with your arms.', 'Kollarınla çekme.'],
      ['Do not just fold at the hips: your back should round.', 'Sadece kalçadan katlanma: sırtın yuvarlanmalı.'],
      ['Do not press your chin hard into your chest.', 'Çeneni göğsüne bastırma.'],
    ],
    src: ['https://gravitus.com/guides/exercises/abdominal-crunch-machine/', LOG + 'machine-crunch/'],
  },
  reverse_crunch: {
    do: [
      ['Start with your knees above your hips, bent at 90°.', 'Dizlerin kalçanın üstünde, 90° bükük başla.'],
      ['Breathe out and roll your hips up towards your ribs.', 'Nefes ver ve kalçanı kaburgalarına doğru yuvarla.'],
      ['Roll back down slowly.', 'Yavaşça geri in.'],
    ],
    dont: [
      ['Do not swing your legs: your belly lifts your hips.', 'Bacaklarını savurma: kalçanı karnın kaldırsın.'],
      ['Do not change the bend of your knees on the way.', 'Yolda diz açını değiştirme.'],
      ['Do not let your knees drop past your hips: that pulls on your lower back.', 'Dönüşte dizlerin kalçandan öteye inmesin: bu, belini zorlar.'],
    ],
    src: [ACE + '76/reverse-crunch/', 'https://stayonprotocol.com/exercises/reverse-crunch'],
  },
  cable_crunch: {
    do: [
      ['Kneel and hold the rope beside your head; your hands stay there.', 'Diz çök, ipi başının yanında tut; ellerin orada kalsın.'],
      ['Keep your hips still and round your back: ribs towards hips.', 'Kalçan sabit kalsın, sırtını yuvarla: kaburgalar kalçaya doğru.'],
      ['Breathe out on the way down.', 'Aşağı inerken nefes ver.'],
      ['Come back slowly, for about 2 seconds.', 'Yaklaşık 2 saniyede yavaşça geri dön.'],
    ],
    dont: [
      ['Do not sit back or fold at the hips.', 'Geriye oturma, kalçadan katlanma.'],
      ['Do not pull the rope down with your arms.', 'İpi kollarınla aşağı çekme.'],
      ['Do not let the cable snap you back up.', 'Kablonun seni birden geri çekmesine izin verme.'],
    ],
    src: [PT + 'abs-for-men/cable-cruches', LOG + 'cable-crunch/'],
  },
  pallof_hold: {
    do: [
      ['Set the cable at chest height and stand side-on to it.', 'Kabloyu göğüs hizasına ayarla ve ona yan dur.'],
      ['Belly and glutes tight, hips and shoulders facing forward.', 'Karın ve kalça sıkı, kalça ve omuzlar öne baksın.'],
      ['Hold your arms straight out and keep breathing.', 'Kollarını dümdüz önde tut, nefes almaya devam et.'],
    ],
    dont: [
      ['Do not let the cable turn you.', 'Kablonun seni döndürmesine izin verme.'],
      ['Do not lift your ribs or arch your lower back.', 'Kaburgalarını kaldırma, belini bükme.'],
      ['Do not pull your shoulders up to your ears.', 'Omuzlarını kulaklarına doğru kaldırma.'],
    ],
    src: ['https://your-pt.com/exercises/pallof-press/', LOG + 'pallof-press/'],
  },
  pallof_press: {
    do: [
      ['Stand side-on, feet shoulder-width, handle at your chest.', 'Yan dur, ayaklar omuz genişliğinde, tutacak göğsünde olsun.'],
      ['Tighten your belly and glutes before you press.', 'İtmeden önce karnını ve kalçanı sık.'],
      ['Press straight out and hold 2 to 3 seconds with long arms.', 'Dümdüz öne it, kolların uzunken 2–3 saniye bekle.'],
      ['Bring it back to your chest slowly.', 'Yavaşça göğsüne geri getir.'],
    ],
    dont: [
      ['Do not turn towards the cable: not turning is the exercise.', 'Kabloya doğru dönme: egzersizin amacı dönmemek.'],
      ['Do not pump your arms in and out fast.', 'Kollarını hızlı hızlı ileri geri götürme.'],
      ['Do not arch your lower back or shrug.', 'Belini bükme, omuzlarını kaldırma.'],
    ],
    src: ['https://your-pt.com/exercises/pallof-press/', LOG + 'pallof-press/'],
  },
};
