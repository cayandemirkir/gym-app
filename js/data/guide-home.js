// How to do the exercises for home, yoga and cardio without machines: same form and rules as guide.js (read its header first).
// Each one was looked up on its own in the pages under src.
export const GUIDE_HOME = {
  // ───────── STRENGTH ─────────
  push_up: {
    do: [
      ['Hands under your shoulders or slightly wider, fingers forward.', 'Ellerin omuzlarının altında ya da biraz daha açık, parmaklar öne baksın.'],
      ['Tighten belly and glutes: one straight line from head to heels.', 'Karnını ve kalçanı sık: baştan topuğa tek bir düz çizgi ol.'],
      ['Lower slowly until your chest is almost on the floor, elbows about 45° from your body.', 'Göğsün yere çok yaklaşana kadar yavaşça in; dirseklerin gövdeden yaklaşık 45° açık olsun.'],
      ['Push the floor away and breathe out. Too hard? Put your hands on a bench.', 'Yeri iterek kalk ve nefes ver. Zor gelirse ellerini bir sehpaya koy.'],
    ],
    dont: [
      ['Do not let your hips sag or push them up.', 'Kalçanı düşürme, yukarı da kaldırma.'],
      ['Do not let your elbows point straight out to the sides.', 'Dirseklerini tam yanlara açma.'],
      ['Do not bounce at the bottom.', 'Aşağıda zıplayarak kalkma.'],
    ],
    src: ['https://www.nasm.org/resource-center/exercise-library/push-up', 'https://www.hingehealth.com/gb/en/resources/articles/push-ups/'],
  },
  incline_push_up: {
    do: [
      ['Use something heavy that cannot slip: a bench, a sofa or a kitchen counter.', 'Kaymayacak, sağlam bir şey kullan: sehpa, koltuk ya da mutfak tezgâhı.'],
      ['Hands slightly wider than your shoulders, step back until your body is a straight line.', 'Ellerin omuzlarından biraz geniş; vücudun düz bir çizgi olana kadar geriye adım at.'],
      ['Bring your chest to the edge, elbows about 45° from your body.', 'Göğsünü kenara yaklaştır, dirseklerin gövdeden yaklaşık 45° açık olsun.'],
      ['The higher the surface, the easier it is.', 'Yüzey ne kadar yüksekse hareket o kadar kolaydır.'],
    ],
    dont: [
      ['Do not stand too close: your back would arch.', 'Çok yakın durma: belin çukurlaşır.'],
      ['Do not let your lower back sag.', 'Belini aşağı düşürme.'],
      ['Do not let your elbows point straight out to the sides.', 'Dirseklerini tam yanlara açma.'],
    ],
    src: ['https://www.nasm.org/resource-center/exercise-library/incline-push-up', 'https://www.healthline.com/health/incline-pushups'],
  },
  db_floor_press: {
    do: [
      ['Lie on your back, knees bent, feet flat on the floor.', 'Sırtüstü yat, dizlerini bük, ayakların yere tam bassın.'],
      ['Shoulder blades back, elbows about 45° from your body.', 'Kürek kemikleri geride, dirsekler gövdeden yaklaşık 45° açık.'],
      ['Lower slowly until your upper arms touch the floor lightly, pause, then press up.', 'Üst kolların yere hafifçe değene kadar yavaşça indir, kısa bekle, sonra yukarı it.'],
    ],
    dont: [
      ['Do not bounce your elbows off the floor.', 'Dirseklerini yerden sektirme.'],
      ['Do not let your shoulders roll forward at the top.', 'Yukarıda omuzlarını öne düşürme.'],
      ['Do not twist your body when one side is weaker.', 'Bir taraf zayıfsa gövdeni döndürme.'],
    ],
    src: ['https://www.garagegymreviews.com/floor-press-exercise', 'https://barbend.com/Floor-Press'],
  },
  db_row: {
    do: [
      ['Put one hand on a bench or a stable chair, right under your shoulder.', 'Bir elini sehpaya ya da sağlam bir sandalyeye, tam omzunun altına koy.'],
      ['Keep your back flat and your head in line with it.', 'Sırtını düz, başını da sırtınla aynı hizada tut.'],
      ['Pull the dumbbell towards your hip, elbow close to your body.', 'Dambılı kalçana doğru çek, dirseğin gövdene yakın olsun.'],
      ['Lower it slowly until your arm is long.', 'Kolun uzayana kadar yavaşça indir.'],
    ],
    dont: [
      ['Do not turn your body to lift more.', 'Daha çok kaldırmak için gövdeni döndürme.'],
      ['Do not round or arch your back.', 'Sırtını yuvarlama, belini çukurlaştırma.'],
      ['Do not let your shoulder drop forward at the bottom.', 'Aşağıda omzunu öne düşürme.'],
    ],
    src: ['https://www.acefitness.org/education-and-resources/lifestyle/exercise-library/126/single-arm-row', 'https://www.coachweb.com/dumbbell-exercises/7380/how-to-do-the-one-arm-dumbbell-row'],
  },
  superman: {
    do: [
      ['Lie face down, arms long in front of you, forehead towards the mat.', 'Yüzüstü yat, kolların önde uzun, alnın mata baksın.'],
      ['Lift arms, chest and legs only a little, a few centimetres is enough.', 'Kollarını, göğsünü ve bacaklarını az kaldır, birkaç santim yeter.'],
      ['Squeeze your glutes, hold for a moment, then lower slowly.', 'Kalçanı sık, kısa bir an tut, sonra yavaşça indir.'],
    ],
    dont: [
      ['Do not look up: keep your neck long.', 'Yukarı bakma: boynun uzun kalsın.'],
      ['Do not jerk your body up.', 'Kendini savurarak kaldırma.'],
      ['Do not go on with back pain, and see a doctor if a leg hurts or feels numb.', 'Belin ağrıyorsa devam etme; bacağında ağrı ya da uyuşma varsa doktora git.'],
    ],
    src: ['https://health.clevelandclinic.org/got-back-pain-how-the-superman-exercise-can-help', 'https://hingehealth.com/resources/articles/superman-exercise'],
  },
  bird_dog: {
    do: [
      ['Hands under your shoulders, knees under your hips, back flat.', 'Ellerin omuzlarının, dizlerin kalçanın altında; sırtın düz.'],
      ['Tighten your belly, then reach out with one arm and the opposite leg.', 'Karnını sık, sonra bir kolunu ve karşı bacağını uzat.'],
      ['Keep your hips level, as if a glass of water stood on your back.', 'Kalçan düz kalsın, sırtında bir bardak su varmış gibi.'],
      ['Move slowly and look at the floor.', 'Yavaş hareket et, yere bak.'],
    ],
    dont: [
      ['Do not lift your arm or leg higher than your body.', 'Kolunu ya da bacağını gövdenden yukarı kaldırma.'],
      ['Do not let your lower back sink.', 'Belini çökertme.'],
      ['Do not turn your hips to the side.', 'Kalçanı yana döndürme.'],
    ],
    src: ['https://www.health.harvard.edu/exercise-and-fitness/bird-dog-exercise-for-your-core-how-to-do-it-safely', 'https://www.nasm.org/resource-center/exercise-library/bird-dog'],
  },
  glute_bridge: {
    do: [
      ['Feet hip-width apart, heels close to your glutes.', 'Ayakların kalça genişliğinde, topukların kalçana yakın olsun.'],
      ['Tighten your belly and push through your heels.', 'Karnını sık ve topuklarından it.'],
      ['At the top shoulders, hips and knees are in one line. Hold for a second.', 'Yukarıda omuz, kalça ve diz tek çizgide olsun. Bir saniye tut.'],
      ['Lower slowly.', 'Yavaşça indir.'],
    ],
    dont: [
      ['Do not lift with your lower back or arch it at the top.', 'Belinle kaldırma, yukarıda belini çukurlaştırma.'],
      ['Do not put your feet far away from your body.', 'Ayaklarını gövdenden çok uzağa koyma.'],
    ],
    src: ['https://health.clevelandclinic.org/glute-bridges', 'https://www.nasm.org/resource-center/blog/training/why-the-glute-bridge-belongs-in-almost-every-client-program'],
  },
  clamshell: {
    do: [
      ['Lie on your side, hips on top of each other, knees bent about 45°, feet together.', 'Yan yat; kalçaların üst üste, dizlerin yaklaşık 45° bükük, ayakların bitişik.'],
      ['Tighten your belly and lift only the top knee.', 'Karnını sık ve sadece üstteki dizini kaldır.'],
      ['Pause at the top, then lower slowly.', 'Yukarıda kısa bekle, sonra yavaşça indir.'],
    ],
    dont: [
      ['Do not roll your top hip backwards.', 'Üstteki kalçanı geriye devirme.'],
      ['Do not let your feet come apart.', 'Ayaklarını birbirinden ayırma.'],
    ],
    src: ['https://www.goodrx.com/well-being/movement-exercise/clamshell-exercise', 'https://www.healthline.com/health/fitness-exercise/the-clamshell-exercise'],
  },
  reverse_lunge: {
    do: [
      ['Step back about 60 cm and lower until both knees are bent about 90°.', 'Yaklaşık 60 cm geriye adım at ve iki dizin de yaklaşık 90° olana kadar in.'],
      ['Front knee above the ankle, most of your weight on the front leg.', 'Öndeki diz bileğin üstünde, ağırlığının çoğu ön bacakta olsun.'],
      ['Chest up, push back up through the front leg.', 'Göğsün dik, ön bacağından iterek kalk.'],
      ['Unsteady? Hold on to a wall or a chair.', 'Dengen bozuluyorsa duvara ya da sandalyeye tutun.'],
    ],
    dont: [
      ['Do not let your front knee fall inwards.', 'Öndeki dizini içe düşürme.'],
      ['Do not bend forward at the waist.', 'Belden öne eğilme.'],
      ['Do not step back onto one narrow line.', 'Ayaklarını tek bir çizgi üzerine dizme.'],
    ],
    src: ['https://health.clevelandclinic.org/lunges-muscles-worked', 'https://www.onepeloton.com/blog/reverse-lunge'],
  },
  tempo_squat: {
    do: [
      ['Feet shoulder-width apart, toes slightly out.', 'Ayakların omuz genişliğinde, uçları hafif dışa baksın.'],
      ['Take 3 seconds down, hips back as if onto a chair, then pause for 1 second.', 'Kalçanı sandalyeye oturur gibi geriye vererek 3 saniyede in, 1 saniye bekle.'],
      ['Knees follow your toes, chest up, whole feet on the floor.', 'Dizlerin ayak uçlarını takip etsin, göğsün dik, tabanların yerde kalsın.'],
      ['Go only as deep as it feels good.', 'Sadece rahat hissettiğin yere kadar in.'],
    ],
    dont: [
      ['Do not drop down fast or bounce at the bottom.', 'Hızla düşme, aşağıda zıplama.'],
      ['Do not let your knees fall inwards.', 'Dizlerini içe düşürme.'],
      ['Do not round your lower back.', 'Belini yuvarlama.'],
    ],
    src: ['https://www.puregym.com/exercises/legs/quad-exercises/squats/tempo-squat/', 'https://health.clevelandclinic.org/proper-squat-form'],
  },
  calf_raise: {
    do: [
      ['Feet hip-width apart, one hand on a wall or a chair.', 'Ayakların kalça genişliğinde, bir elin duvarda ya da sandalyede.'],
      ['Push through the balls of your feet and rise as high as you can.', 'Ayağının ön kısmından it ve olabildiğince yüksel.'],
      ['Hold for 1 to 2 seconds, then lower more slowly than you went up.', '1–2 saniye tut, sonra kalktığından daha yavaş in.'],
    ],
    dont: [
      ['Do not bounce or rush.', 'Zıplama, acele etme.'],
      ['Do not let your ankles roll outwards.', 'Ayak bileklerini dışa devirme.'],
    ],
    src: ['https://www.hingehealth.com/gb/en/resources/articles/calf-raises/', 'https://www.onepeloton.com/blog/calf-raises'],
  },
  db_curl: {
    do: [
      ['Stand tall, shoulder blades back and down.', 'Dik dur, kürek kemiklerin geride ve aşağıda olsun.'],
      ['Elbows stay next to your ribs, wrists straight.', 'Dirseklerin kaburgalarının yanında, bileklerin düz kalsın.'],
      ['Lift all the way, then take about 3 seconds down until your arms are long.', 'Sonuna kadar kaldır, sonra kolların uzayana kadar yaklaşık 3 saniyede indir.'],
    ],
    dont: [
      ['Do not swing your body.', 'Gövdeni sallama.'],
      ['Do not let your elbows move forward.', 'Dirseklerini öne kaydırma.'],
      ['Do not lean back or arch your lower back.', 'Geriye yaslanma, belini çukurlaştırma.'],
    ],
    src: ['https://www.acefitness.org/acefit/exercise-library-details/0/10/', 'https://www.onepeloton.com/blog/biceps-curl'],
  },
  db_triceps_lying: {
    do: [
      ['Lie on your back, upper arms straight up, palms facing each other.', 'Sırtüstü yat, üst kolların yukarı baksın, avuçların birbirine dönük.'],
      ['Elbows shoulder-width apart; only your forearms move.', 'Dirseklerin omuz genişliğinde; sadece ön kolların hareket etsin.'],
      ['Lower slowly beside your head, then straighten your arms smoothly.', 'Yavaşça başının yanına indir, sonra kollarını yumuşakça uzat.'],
      ['Start light: the weight is above your head.', 'Hafif başla: ağırlık başının üstünde.'],
    ],
    dont: [
      ['Do not let your elbows drift apart.', 'Dirseklerini dışa açma.'],
      ['Do not swing your upper arms.', 'Üst kollarını sallama.'],
      ['Do not lower further when your elbows hurt.', 'Dirseğin ağrıyorsa daha aşağı inme.'],
    ],
    src: ['https://www.ritfitsports.com/blogs/article/how-to-do-lying-triceps-extensions', 'https://sportskeeda.com/health-and-fitness/what-are-lying-triceps-extensions-tips-technique-correct-form-benefits-common-mistakes'],
  },
  // ───────── CARDIO ─────────
  jumping_jack: {
    do: [
      ['Stand tall and keep your belly tight.', 'Dik dur, karnını sıkı tut.'],
      ['Land softly on the balls of your feet, knees slightly bent.', 'Ayağının ön kısmına, dizlerin hafif bükük, yumuşak in.'],
      ['Find a steady pace you can keep.', 'Sürdürebileceğin sabit bir tempo bul.'],
    ],
    dont: [
      ['Do not land with straight knees.', 'Dizlerin dümdüzken yere inme.'],
      ['Do not jump when your joints hurt: step to the side instead.', 'Eklemlerin ağrıyorsa zıplama: onun yerine yana adım at.'],
    ],
    src: ['https://www.nasm.org/resource-center/exercise-library/jumping-jacks', 'https://www.healthline.com/health/fitness-exercise/jumping-jacks'],
  },
  step_jack: {
    do: [
      ['Step one foot to the side while both arms go up.', 'Bir ayağını yana atarken iki kolunu da yukarı kaldır.'],
      ['Come back to the middle, then the other foot.', 'Ortaya dön, sonra öbür ayağa geç.'],
      ['Keep a steady pace and stay tall.', 'Tempon sabit, duruşun dik olsun.'],
    ],
    dont: [
      ['Do not jump: one foot is always on the floor.', 'Zıplama: bir ayağın hep yerde kalsın.'],
      ['Do not lean to the side.', 'Yana eğilme.'],
    ],
    src: ['https://www.goodrx.com/well-being/movement-exercise/benefits-of-jumping-jacks', 'https://www.healthline.com/health/fitness-exercise/jumping-jacks'],
  },
  high_knees: {
    do: [
      ['Stand tall, chest open, belly tight.', 'Dik dur, göğsün açık, karnın sıkı.'],
      ['Lift your knees to about hip height, the opposite arm swings along.', 'Dizlerini kalça hizasına kadar kaldır, karşı kolun da sallansın.'],
      ['Land softly on the balls of your feet.', 'Ayağının ön kısmına yumuşak in.'],
      ['Too much? March on the spot.', 'Fazla gelirse yerinde yürü.'],
    ],
    dont: [
      ['Do not lean back or slouch.', 'Geriye yaslanma, kamburlaşma.'],
      ['Do not land on your heels.', 'Topuklarının üstüne inme.'],
    ],
    src: ['https://www.healthline.com/health/fitness/high-knees-benefits', 'https://marathonhandbook.com/high-knees-exercise-guide/'],
  },
  skater: {
    do: [
      ['Bend your knee a little and hop to the side.', 'Dizini biraz bük ve yana doğru sıçra.'],
      ['Land softly on one leg, knee above the foot, chest up.', 'Tek bacağının üstüne yumuşak in; dizin ayağının üstünde, göğsün dik.'],
      ['Find your balance before the next hop.', 'Sıradaki sıçrayıştan önce dengeni bul.'],
      ['Start with small hops.', 'Küçük sıçrayışlarla başla.'],
    ],
    dont: [
      ['Do not let your knee fall inwards when you land.', 'İnerken dizini içe düşürme.'],
      ['Do not land on a straight leg.', 'Dümdüz bacakla inme.'],
      ['Do not jump further than you can control.', 'Kontrol edebileceğinden uzağa sıçrama.'],
    ],
    src: ['https://experiencelife.lifetime.life/article/the-skater-jump/', 'https://ucalgary.ca/shred-injuries/all-sports/soccer/skate-jumps'],
  },
  shadow_box: {
    do: [
      ['One foot in front, knees soft, fists beside your face.', 'Bir ayağın önde, dizlerin yumuşak, yumrukların yüzünün yanında.'],
      ['Punch straight out and bring the hand right back.', 'Düz vur ve elini hemen geri getir.'],
      ['Turn hip and shoulder with the back hand, wrist straight.', 'Arka elinle vururken kalçanı ve omzunu da çevir, bileğin düz kalsın.'],
      ['Breathe out with every punch.', 'Her yumrukta nefes ver.'],
    ],
    dont: [
      ['Do not snap your elbow straight.', 'Dirseğini sertçe kilitleme.'],
      ['Do not drop the other hand.', 'Öbür elini aşağı düşürme.'],
      ['Do not lean forward into the punch.', 'Vururken öne yatma.'],
    ],
    src: ['https://scienceinsights.org/how-to-shadow-box-properly-for-beginners/', 'https://pressbooks.cuny.edu/homefitness/chapter/basic-boxing-punches-for-beginners/'],
  },
  mountain_climber: {
    do: [
      ['Start as in a push-up, hands under your shoulders.', 'Şınav pozisyonunda başla, ellerin omuzlarının altında.'],
      ['Belly tight, body in one line.', 'Karnın sıkı, gövden tek çizgide olsun.'],
      ['Bring one knee towards your chest, then change legs at a steady pace.', 'Bir dizini göğsüne doğru çek, sonra sabit tempoyla bacak değiştir.'],
    ],
    dont: [
      ['Do not push your hips up or swing them from side to side.', 'Kalçanı yukarı kaldırma, sağa sola sallama.'],
      ['Do not let your lower back or your head hang.', 'Belini ve başını aşağı sarkıtma.'],
    ],
    src: ['https://barbend.com/mountain-climbers/', 'https://www.onepeloton.com/en-GB/blog/mountain-climbers'],
  },
  // ───────── YOGA AND RECOVERY ─────────
  warrior_2: {
    do: [
      ['Wide stance: front foot points forward, back foot turned slightly in.', 'Geniş dur: ön ayağın ileri baksın, arka ayağın hafif içe dönük olsun.'],
      ['Bend the front knee above the ankle, in line with the toes.', 'Ön dizini bileğinin üstünde, ayak uçlarıyla aynı yönde bük.'],
      ['Arms long at shoulder height, shoulders relaxed.', 'Kolların omuz hizasında uzun, omuzların rahat.'],
      ['Press the outer edge of the back foot into the floor.', 'Arka ayağının dış kenarını yere bastır.'],
    ],
    dont: [
      ['Do not let the front knee fall inwards.', 'Öndeki dizini içe düşürme.'],
      ['Do not lean your body over the front leg.', 'Gövdeni ön bacağına doğru yatırma.'],
      ['Do not force your hips to turn all the way open.', 'Kalçanı sonuna kadar açmak için zorlama.'],
    ],
    src: ['https://yogainternational.com/article/view/the-five-most-common-alignment-mistakes-in-warrior-ii', 'https://yogauonline.com/yoga-poses/warrior-ii-pose/'],
  },
  triangle: {
    do: [
      ['Feet about a leg length apart, front foot forward.', 'Ayaklarının arası yaklaşık bir bacak boyu, ön ayağın ileri baksın.'],
      ['Tip over from your hips and keep both sides of your body long.', 'Kalçandan yana eğil, gövdenin iki yanı da uzun kalsın.'],
      ['Rest the hand on your shin or on a book, other arm up.', 'Elini kaval kemiğine ya da bir kitaba koy, öbür kolun yukarıda.'],
      ['Look where your neck feels comfortable.', 'Boynunun rahat ettiği yere bak.'],
    ],
    dont: [
      ['Do not lock the front knee.', 'Öndeki dizini kilitleme.'],
      ['Do not put your weight on the lower hand.', 'Ağırlığını alttaki eline verme.'],
      ['Do not force your neck to look up.', 'Yukarı bakmak için boynunu zorlama.'],
    ],
    src: ['https://yogauonline.com/yoga-poses/triangle-pose/', 'https://yogainternational.com/article/view/triangle-pose'],
  },
  chair_pose: {
    do: [
      ['Feet hip-width apart, sit back as if onto a chair.', 'Ayakların kalça genişliğinde; sandalyeye oturur gibi geriye otur.'],
      ['Weight in your heels, belly gently tight.', 'Ağırlığın topuklarında, karnın hafifçe sıkı.'],
      ['Arms up beside your ears, or forward if that feels better.', 'Kolların kulaklarının yanında yukarıda; rahat değilse önde.'],
    ],
    dont: [
      ['Do not arch your lower back a lot.', 'Belini fazla çukurlaştırma.'],
      ['Do not pull your shoulders up to your ears.', 'Omuzlarını kulaklarına çekme.'],
      ['Do not tip your head back.', 'Başını geriye atma.'],
    ],
    src: ['https://www.yogajournal.com/practice/beginners/how-to/chair-pose/?scope=anon', 'https://onepeloton.com/blog/chair-pose'],
  },
  tree_pose: {
    do: [
      ['Put one foot on the inside of the calf or the thigh of the other leg.', 'Bir ayağını öbür bacağının baldırının ya da uyluğunun iç yanına koy.'],
      ['Look at one point that does not move.', 'Hareket etmeyen bir noktaya bak.'],
      ['Stand tall, belly tight. A wall next to you is fine.', 'Dik dur, karnın sıkı. Yanında duvar olması iyidir.'],
    ],
    dont: [
      ['Do not press your foot against the knee.', 'Ayağını dizine dayama.'],
      ['Do not lean into the standing leg.', 'Yerdeki bacağının üstüne çökme.'],
      ['Do not hold your breath.', 'Nefesini tutma.'],
    ],
    src: ['https://www.onepeloton.com/blog/tree-pose', 'https://eat-move-save.extension.illinois.edu/move/exercise/tree-pose'],
  },
  forward_fold: {
    do: [
      ['Bend from your hips with soft knees.', 'Dizlerin yumuşak, kalçandan öne eğil.'],
      ['Let your head and neck hang relaxed.', 'Başın ve boynun gevşekçe sarksın.'],
      ['Hands on the floor, your shins or your elbows, whatever you reach.', 'Ellerin yerde, kaval kemiğinde ya da dirseklerinde; nereye yetişiyorsan.'],
      ['Come up slowly, so you do not get dizzy.', 'Başın dönmesin diye yavaşça kalk.'],
    ],
    dont: [
      ['Do not lock your knees.', 'Dizlerini kilitleme.'],
      ['Do not pull your head to your knees.', 'Başını dizlerine çekme.'],
      ['Do not do it with a back injury before you ask a doctor.', 'Belinde bir sorun varsa doktora sormadan yapma.'],
    ],
    src: ['https://webmd.com/fitness-exercise/how-to-do-an-uttanasana-yoga-pose', 'https://yogainternational.com/article/view/4-forward-fold-mistakes-and-how-to-correct-them/'],
  },
  seated_fold: {
    do: [
      ['Sit tall. If your back rounds, sit on a folded blanket.', 'Dik otur. Sırtın yuvarlanıyorsa katlanmış bir battaniyenin üstüne otur.'],
      ['Bend forward from your hips, chest towards your feet.', 'Kalçandan öne eğil, göğsün ayaklarına doğru gitsin.'],
      ['Bent knees are fine. Breathe calmly.', 'Dizlerin bükük olabilir. Sakince nefes al.'],
    ],
    dont: [
      ['Do not round your back just to reach your feet.', 'Ayaklarına yetişmek için sırtını yuvarlama.'],
      ['Do not bounce or pull hard.', 'Yaylanma, sertçe çekme.'],
      ['Do not do it with a disc problem before you ask a doctor.', 'Bel fıtığın varsa doktora sormadan yapma.'],
    ],
    src: ['https://yogauonline.com/yoga-poses/seated-forward-bend-pose/', 'https://www.drweil.com/health-wellness/balanced-living/seated-forward-bend-pose/'],
  },
  butterfly: {
    do: [
      ['Put the soles of your feet together and sit tall.', 'Ayak tabanlarını birleştir ve dik otur.'],
      ['Hold your ankles and let your knees sink by themselves.', 'Bileklerini tut, dizlerin kendi ağırlığıyla insin.'],
      ['Feet further away from you makes it easier.', 'Ayaklarını kendinden uzaklaştırırsan kolaylaşır.'],
    ],
    dont: [
      ['Do not push your knees down.', 'Dizlerini aşağı bastırma.'],
      ['Do not bounce.', 'Dizlerini çırpma.'],
      ['Do not round your lower back.', 'Belini yuvarlama.'],
    ],
    src: ['https://www.nasm.org/resource-center/exercise-library/static-butterfly-stretch', 'https://www.healthline.com/health/butterfly-stretch'],
  },
  seated_twist: {
    do: [
      ['Put one foot on the outside of the other leg and sit tall.', 'Bir ayağını öbür bacağının dışına koy ve dik otur.'],
      ['Turn from your ribs, with your elbow on the outside of the knee.', 'Kaburgalarından dön, dirseğin dizinin dışında olsun.'],
      ['Get taller when you breathe in, turn a little more when you breathe out.', 'Nefes alırken uza, verirken biraz daha dön.'],
    ],
    dont: [
      ['Do not pull yourself around with your arm.', 'Kendini kolunla zorla çevirme.'],
      ['Do not turn only your neck.', 'Sadece boynunu çevirme.'],
      ['Do not round your back or lean backwards.', 'Sırtını yuvarlama, geriye yaslanma.'],
    ],
    src: ['https://experiencelife.lifetime.life/article/break-it-down-the-seated-twist/', 'https://yogauonline.com/yoga-poses/half-lord-of-the-fishes-pose/'],
  },
  thread_needle: {
    do: [
      ['On hands and knees, hips above your knees.', 'Ellerin ve dizlerin yerde, kalçan dizlerinin üstünde.'],
      ['Slide one arm under the other, palm up, until your shoulder rests on the mat.', 'Bir kolunu avucun yukarı bakarak öbürünün altından geçir, omzun mata yaslansın.'],
      ['Rest the side of your head on the mat and breathe.', 'Başının yanını mata koy ve nefes al.'],
    ],
    dont: [
      ['Do not put your weight on your neck.', 'Ağırlığını boynuna verme.'],
      ['Do not let your hips slide away from above your knees.', 'Kalçanı dizlerinin üstünden kaydırma.'],
      ['Do not turn further than it feels good.', 'Rahat hissettiğinden fazla dönme.'],
    ],
    src: ['https://liforme.com/blogs/blog/how-to-do-thread-the-needle-stretch', 'https://www.hingehealth.com/gb/en/resources/articles/thread-the-needle/'],
  },
  legs_up_wall: {
    do: [
      ['Lie with your hips a few centimetres from the wall, legs up against it.', 'Kalçan duvardan birkaç santim uzakta olacak şekilde yat, bacaklarını duvara yasla.'],
      ['Knees soft, arms relaxed, breathe slowly.', 'Dizlerin yumuşak, kolların gevşek, yavaş nefes al.'],
      ['Come out slowly: bend your knees and roll to your side first.', 'Yavaş çık: önce dizlerini bük ve yan dön.'],
    ],
    dont: [
      ['Do not do it with glaucoma, high blood pressure or heart, kidney or liver disease before you ask a doctor.', 'Göz tansiyonun, yüksek tansiyonun ya da kalp, böbrek veya karaciğer hastalığın varsa doktora sormadan yapma.'],
      ['Do not stand up fast afterwards.', 'Sonrasında hızla ayağa kalkma.'],
    ],
    src: ['https://health.clevelandclinic.org/benefits-of-legs-up-the-wall', 'https://www.healthline.com/health/exercise-fitness/legs-up-the-wall'],
  },
  savasana: {
    do: [
      ['Lie on your back, legs and arms a little apart, palms up.', 'Sırtüstü yat, bacakların ve kolların biraz açık, avuçların yukarı baksın.'],
      ['A pillow under your knees is good for your back.', 'Dizlerinin altına yastık koymak beline iyi gelir.'],
      ['Breathe slowly. At the end roll to your side before you sit up.', 'Yavaş nefes al. Sonunda oturmadan önce yan dön.'],
    ],
    dont: [
      ['Do not pull your shoulders up or tip your head back.', 'Omuzlarını yukarı çekme, başını geriye atma.'],
      ['Do not jump up afterwards.', 'Sonrasında birden kalkma.'],
      ['Do not lie flat on your back late in a pregnancy.', 'Hamileliğin son dönemindeysen düz sırtüstü yatma.'],
    ],
    src: ['https://webmd.com/fitness-exercise/how-to-corpse-yoga-pose', 'https://experiencelife.lifetime.life/article/how-to-do-savasana/'],
  },
  neck_side: {
    do: [
      ['Sit or stand tall and look straight ahead.', 'Dik otur ya da dik dur, tam karşıya bak.'],
      ['Move your ear slowly towards your shoulder.', 'Kulağını yavaşça omzuna doğru götür.'],
      ['Keep the other shoulder down and breathe.', 'Öbür omzunu aşağıda tut ve nefes al.'],
    ],
    dont: [
      ['Do not pull your head with your hand.', 'Başını elinle çekme.'],
      ['Do not lift your shoulder to your ear.', 'Omzunu kulağına kaldırma.'],
      ['Do not turn your face to the side.', 'Yüzünü yana çevirme.'],
    ],
    src: ['https://uofmhealth.org/health-library/acm8563', 'https://www.ummhealth.org/health-library/head-tilt-upper-trapezius-stretch'],
  },
};
