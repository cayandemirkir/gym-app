// How to do each exercise right: what you must do (do) and must not do (dont), by exercise id.
// Every line is [English, Turkish]. src: the pages it was checked against, at least two expert sources for each exercise
// (certified trainers' organisations, physiotherapists, clinics). Look an exercise up one by one before you write or change a line.
// Keep it short: 3–4 do, 2–3 dont, one idea per line. No personal injuries here: the repo is public.

const ACE = 'https://www.acefitness.org/resources/everyone/exercise-library/', NASM = 'https://www.nasm.org/resource-center/';

export const GUIDE = {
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
};
