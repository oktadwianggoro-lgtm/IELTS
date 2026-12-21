import type { Bilingual } from "./band-descriptors";

/**
 * Contoh jawaban Band 5–9 yang ditulis khusus untuk aplikasi ini. Band-nya
 * perkiraan penyusun berdasarkan deskriptor publik, bukan nilai dari examiner.
 * Tanpa impor framework agar dipakai juga oleh aplikasi Android.
 */
export type BandExample = {
  band: 5 | 6 | 7 | 8 | 9;
  text: string;
  strengths: Bilingual;
  weaknesses: Bilingual;
  /** Empat kriteria, urutannya sama dengan `criteria` pada set-nya. */
  analysis: [Bilingual, Bilingual, Bilingual, Bilingual];
  advice: Bilingual;
};
export type BandExampleSet = {
  key: "task1" | "task2" | "speaking";
  title: string;
  prompt: string;
  criteria: [string, string, string, string];
  examples: BandExample[];
};

const t = (id: string, en: string): Bilingual => ({ id, en });

const TASK2: BandExampleSet = {
  key: "task2",
  title: "Writing Task 2",
  prompt:
    "Some people think that children should start learning a foreign language at primary school. Others believe it is better to wait until secondary school. Discuss both views and give your own opinion.",
  criteria: [
    "Task Response",
    "Coherence & Cohesion",
    "Lexical Resource",
    "Grammatical Range & Accuracy",
  ],
  examples: [
    {
      band: 5,
      text: `Nowadays many people learn foreign language. Some people think children should learn in primary school and other people think secondary school is better. I will discuss both.

Firstly, children in primary school can learn language very fast. They have good memory and they are not shy to speak. For example my cousin learn English when he was 7 years old and now he can speak English very good. Also if they start early they have many years for learn. So it is good for their future because English is important for get a job.

On the other hand, some people think it is better wait until secondary school. Because children in primary school have many subject already, like maths and their own language. If they learn a foreign language too, they will be confuse and tired. In secondary school the student are more mature and they can understand grammar. Also some primary school don't have teacher who can speak good English.

In my opinion, I think children should learn foreign language in primary school. Because it is easy for them and they have fun with song and game. But the school must have good teacher.

In conclusion, there are advantages and disadvantages of both. I think primary school is better because children learn fast.`,
      strengths: t(
        "Kedua pandangan disebut, ada pendapat pribadi, dan paragrafnya terpisah.",
        "Both views are mentioned, an opinion is given and paragraphs are separated.",
      ),
      weaknesses: t(
        "Gagasan pendek dan kurang dikembangkan; kesalahan dasar sering muncul (“my cousin learn”, “for get a job”, “will be confuse”).",
        "Ideas are short and undeveloped; basic errors are frequent (“my cousin learn”, “for get a job”, “will be confuse”).",
      ),
      analysis: [
        t(
          "Soal terjawab, tetapi alasan hanya didaftar dan contohnya sangat pribadi.",
          "The task is addressed, but reasons are listed and the example is purely personal.",
        ),
        t(
          "Memakai Firstly/On the other hand/In conclusion secara mekanis; gagasan dalam paragraf tidak saling membangun.",
          "Linkers such as Firstly and On the other hand are mechanical; ideas do not build on each other.",
        ),
        t(
          "Kata yang sama berulang (learn, language, good); “speak very good” salah bentuk.",
          "The same words repeat (learn, language, good); “speak very good” is the wrong form.",
        ),
        t(
          "Kalimat sederhana dominan; kesesuaian subjek–verba, jamak, dan bentuk setelah preposisi sering salah.",
          "Mostly simple sentences; agreement, plurals and forms after prepositions are often wrong.",
        ),
      ],
      advice: t(
        "Kembangkan satu alasan per paragraf (alasan → akibat → contoh), lalu periksa akhiran -s dan bentuk verba sebelum selesai.",
        "Develop one reason per paragraph (reason → result → example), then check -s endings and verb forms before you finish.",
      ),
    },
    {
      band: 6,
      text: `Learning a foreign language is important in the modern world. Some people believe that children should begin at primary school, while others think that secondary school is a better time. This essay will discuss both views and give my opinion.

On the one hand, there are several reasons to start early. Young children are good at copying sounds, so they can develop a natural accent more easily than teenagers. In addition, they are usually not afraid of making mistakes, which means they practise more. If they begin at six or seven, they will also have more years of learning before they finish school.

On the other hand, some people argue that it is better to wait. Primary pupils are still learning to read and write in their first language, and an extra language might be too difficult for some of them. Moreover, many primary schools do not have enough trained language teachers, so the lessons may be low quality. Older students can understand grammar rules and they often learn faster because of this.

In my opinion, starting at primary school is better, but the lessons should be simple and enjoyable. For example, children can learn with songs, stories and games instead of grammar exercises. This will make them interested in the language and prepare them for secondary school.

In conclusion, although there are some problems with teaching languages to young children, I believe that the benefits are bigger if the school uses suitable methods.`,
      strengths: t(
        "Posisi jelas, kedua sisi dibahas seimbang, dan maknanya selalu bisa dipahami.",
        "The position is clear, both sides are balanced and meaning is never in doubt.",
      ),
      weaknesses: t(
        "Alasan masih umum dan sebagian tidak didukung; kosakata aman tetapi biasa.",
        "Reasons stay general and some lack support; vocabulary is safe but ordinary.",
      ),
      analysis: [
        t(
          "Semua bagian soal terjawab; paragraf pendapat relevan, tetapi pengaruh keterbatasan guru tidak ditanggapi.",
          "All parts are answered; the opinion paragraph is relevant but never deals with the teacher shortage.",
        ),
        t(
          "Susunan logis dengan penghubung yang benar, meski polanya mudah ditebak.",
          "Logical order with correct but predictable linking.",
        ),
        t(
          "Cukup untuk topiknya (develop a natural accent, trained teachers); “benefits are bigger” kurang alami.",
          "Adequate for the topic (develop a natural accent, trained teachers); “benefits are bigger” is unnatural.",
        ),
        t(
          "Ada campuran kalimat sederhana dan kompleks dengan sedikit kesalahan.",
          "A mix of simple and complex sentences with few errors.",
        ),
      ],
      advice: t(
        "Jelaskan mengapa sebuah alasan penting, dan tanggapi argumen lawan di paragraf pendapat. Latih kolokasi seperti “outweigh the drawbacks”.",
        "Explain why each reason matters, and answer the opposing argument in your opinion paragraph. Practise collocations such as “outweigh the drawbacks”.",
      ),
    },
    {
      band: 7,
      text: `The question of when children should begin a foreign language divides parents and teachers. While some feel that primary school is the ideal starting point, others would prefer to wait until pupils are older. Although both positions have merit, I believe that an early start is worthwhile provided that it is properly planned.

Supporters of early learning point out that young children imitate sounds with little effort and are rarely embarrassed by their mistakes. As a result, they tend to speak more freely and often acquire better pronunciation than those who begin as teenagers. An early start also gives them additional years of exposure, which matters because languages are learned gradually rather than in a single intensive course.

Those who favour secondary school, however, raise practical concerns. Many primary timetables are already full, and pupils who are struggling to read in their mother tongue may find a second language discouraging. Furthermore, older students can analyse grammar and use learning strategies, so they frequently make faster progress per hour of teaching.

In my view, these concerns relate mainly to how languages are taught rather than to the age of the learner. Two or three short sessions a week, based on songs and stories, would add little pressure to the timetable, yet they would build confidence and curiosity. More formal study could then begin at secondary school, when pupils are ready for it. Without qualified teachers, though, even this modest programme is unlikely to succeed.

In conclusion, older learners do have certain advantages, but a light and enjoyable introduction at primary school gives children a foundation that later lessons can build on.`,
      strengths: t(
        "Posisi konsisten dari awal sampai akhir, argumen lawan ditanggapi, dan alurnya jelas.",
        "The position is consistent throughout, the opposing case is answered and progression is clear.",
      ),
      weaknesses: t(
        "Beberapa klaim masih umum tanpa contoh nyata; variasi kalimat pembuka paragraf terbatas.",
        "Some claims stay general without a concrete example; paragraph openings vary little.",
      ),
      analysis: [
        t(
          "Tugas terjawab penuh dengan posisi bersyarat yang jelas (“provided that”).",
          "The task is fully addressed with a clear, qualified position (“provided that”).",
        ),
        t(
          "Setiap paragraf punya satu gagasan pokok; rujukan seperti “these concerns” mengikat paragraf.",
          "Each paragraph has one central idea; references such as “these concerns” tie them together.",
        ),
        t(
          "Kolokasi mulai tepat (acquire better pronunciation, raise practical concerns).",
          "Collocation is increasingly precise (acquire better pronunciation, raise practical concerns).",
        ),
        t(
          "Banyak klausa kompleks bebas salah; tanda baca terkendali.",
          "Many error-free complex clauses with controlled punctuation.",
        ),
      ],
      advice: t(
        "Tambahkan satu contoh spesifik per paragraf utama dan perdalam konsekuensinya, bukan menambah alasan baru.",
        "Add one specific example to each main paragraph and deepen its consequences instead of adding new reasons.",
      ),
    },
    {
      band: 8,
      text: `Few parents would dispute the value of a second language, yet there is genuine disagreement about when children should first encounter one. Some argue for the earliest years of primary school; others maintain that adolescence is soon enough. I side with the former, although only on the condition that quantity is not mistaken for quality.

The case for waiting deserves to be taken seriously. Teenagers bring to the classroom a well-developed first language and the ability to notice patterns, which allows them to cover in months what a seven-year-old may need years to absorb. In schools where the timetable is crowded and specialist teachers are scarce, postponing the subject can also prevent it from being taught badly by someone who barely speaks the language.

Nevertheless, speed is not the only measure of success. Young learners have an openness that is difficult to recover later: they will happily repeat a strange sound, sing in an unfamiliar tongue or guess at meaning without worrying about looking foolish. Attitudes formed at this stage tend to last, and a child who regards another language as something ordinary is far more likely to persevere when the grammar becomes demanding.

What matters, therefore, is matching the method to the age. A primary programme built around stories, games and brief daily contact exploits precisely those strengths, whereas a diluted version of a secondary course would waste them. Where competent teachers are not yet available, recorded materials and shared staff can bridge the gap until they are.

To conclude, older pupils may well learn faster, but early contact shapes how willing they are to learn at all. For that reason, I would introduce languages at primary level, modestly but well.`,
      strengths: t(
        "Argumen bernuansa, pandangan lawan diperlakukan adil, dan kosakatanya presisi.",
        "Nuanced argument, fair treatment of the other side and precise vocabulary.",
      ),
      weaknesses: t(
        "Sebagian klaim (sikap yang bertahan lama) masih bisa didukung lebih kuat.",
        "Some claims (that attitudes last) could be supported more strongly.",
      ),
      analysis: [
        t(
          "Semua bagian terjawab dengan gagasan yang dikembangkan baik dan posisi yang berimbang.",
          "All parts are covered with well-developed ideas and a balanced position.",
        ),
        t(
          "Alur mengalir lewat gagasan (“speed is not the only measure”), bukan lewat daftar penghubung.",
          "Flow comes from ideas (“speed is not the only measure”), not from a list of linkers.",
        ),
        t(
          "Pilihan kata luwes: persevere, exploits precisely those strengths, bridge the gap.",
          "Flexible word choice: persevere, exploits precisely those strengths, bridge the gap.",
        ),
        t(
          "Struktur beragam dan hampir seluruhnya bebas salah.",
          "A wide range of structures, almost entirely error-free.",
        ),
      ],
      advice: t(
        "Pertajam bukti untuk klaim terbesar dan pangkas kalimat yang hanya mengulang.",
        "Sharpen the evidence behind your biggest claim and cut sentences that only restate.",
      ),
    },
    {
      band: 9,
      text: `Whether a foreign language belongs in the primary classroom is usually framed as a question about age. I would suggest that it is really a question about purpose, and that once the purpose is clear, the case for starting early becomes persuasive.

If the aim is efficiency, those who recommend waiting have the stronger argument. Adolescents can compare grammatical systems, manage their own revision and draw on a mature vocabulary in their first language; hour for hour, they generally outperform younger beginners. There is, moreover, an honest worry about fairness. A primary school without a competent language teacher will offer its pupils little more than colours and numbers, year after year, and some will arrive at secondary school already convinced that languages are dull.

Yet efficiency is a narrow ambition for education. What younger children gain is less a body of knowledge than a relationship with another way of speaking. A six-year-old who greets a classmate in Spanish or chants a Japanese counting rhyme is not mastering a syllabus, but is learning that meaning can travel in unfamiliar sounds, and that not understanding everything is no cause for alarm. That tolerance of uncertainty is exactly what older beginners so often lack.

It follows that the two stages should do different jobs. Primary lessons ought to be short, frequent and largely spoken, leaving explicit grammar to the years in which pupils can profit from it. Such an arrangement also eases the staffing problem, since it calls for confident speakers with good stories rather than for specialists in syntax.

In short, those who would wait are right about how quickly teenagers learn, but mistaken in concluding that nothing of value can happen sooner. I would begin early, and ask of those first years only what they do best.`,
      strengths: t(
        "Soal dibingkai ulang dengan cerdas, setiap paragraf memajukan argumen, dan bahasanya alami sepenuhnya.",
        "The question is reframed intelligently, every paragraph advances the argument and the language is fully natural.",
      ),
      weaknesses: t(
        "Tidak ada kelemahan yang berarti untuk esai 40 menit.",
        "No significant weakness for a 40-minute essay.",
      ),
      analysis: [
        t(
          "Kedua pandangan ditimbang mendalam dan posisi muncul dari penalarannya.",
          "Both views are weighed in depth and the position grows out of the reasoning.",
        ),
        t(
          "Kohesi nyaris tak terasa; paragraf saling menjawab (“Yet efficiency is a narrow ambition”).",
          "Cohesion is almost invisible; paragraphs answer one another (“Yet efficiency is a narrow ambition”).",
        ),
        t(
          "Kosakata presisi dan alami tanpa terkesan dipaksakan.",
          "Precise, natural vocabulary that never feels forced.",
        ),
        t(
          "Rentang struktur penuh dengan akurasi menyeluruh.",
          "A full range of structures used with complete accuracy.",
        ),
      ],
      advice: t(
        "Pertahankan: rencanakan 5 menit agar pembingkaian seperti ini tetap menjawab soal secara langsung.",
        "Keep it up: spend five minutes planning so a reframing like this still answers the question directly.",
      ),
    },
  ],
};

const TASK1: BandExampleSet = {
  key: "task1",
  title: "Academic Writing Task 1",
  prompt:
    "The table shows how employees of one company travelled to work in 2005 and 2020 (percentage of staff): car 62 → 41; bus 20 → 18; bicycle 6 → 24; on foot 12 → 17. Summarise the information by selecting and reporting the main features, and make comparisons where relevant. (Data untuk latihan / practice data.)",
  criteria: [
    "Task Achievement",
    "Coherence & Cohesion",
    "Lexical Resource",
    "Grammatical Range & Accuracy",
  ],
  examples: [
    {
      band: 5,
      text: `The table show how the staff go to work in 2005 and 2020. There are four transport: car, bus, bicycle and on foot.

In 2005 car is 62 percent and in 2020 car is 41 percent. So it is decrease. Bus is 20 percent in 2005 and 18 percent in 2020. It is decrease a little. Bicycle is 6 percent in 2005 and it increase to 24 percent in 2020. On foot is 12 percent and then 17 percent.

People use bicycle more because it is healthy and cheap. Car is still the most popular in the two years. The company should give more place for bicycle because many people like it now.

In conclusion, the transport of the staff is change between 2005 and 2020. Some go up and some go down.`,
      strengths: t(
        "Semua angka disebut dengan benar dan ciri utama (mobil terbanyak) muncul.",
        "All figures are correct and one key feature (cars are most common) appears.",
      ),
      weaknesses: t(
        "Angka hanya didaftar, tidak ada overview yang jelas, dan ada pendapat yang tidak diminta.",
        "Figures are simply listed, there is no clear overview, and it adds opinions nobody asked for.",
      ),
      analysis: [
        t(
          "Data dibacakan satu per satu; alasan dan saran tidak ada di tabel.",
          "Data are read out one by one; the reasons and advice are not in the table.",
        ),
        t("Urutan ada, tetapi tidak ada pengelompokan.", "There is an order but no grouping."),
        t(
          "Terbatas pada go up/go down, increase, decrease.",
          "Limited to go up/go down, increase, decrease.",
        ),
        t(
          "“The table show”, “it is decrease”, “is change” salah.",
          "“The table show”, “it is decrease” and “is change” are wrong.",
        ),
      ],
      advice: t(
        "Tulis dua kalimat overview tanpa angka, lalu kelompokkan yang naik dan yang turun. Buang alasan dan saran.",
        "Write a two-sentence overview without figures, then group what rose and what fell. Remove reasons and advice.",
      ),
    },
    {
      band: 6,
      text: `The table shows how the employees of a company travelled to work in two years, 2005 and 2020.

Overall, the car was the most common way to travel in both years, but fewer people used it in 2020. Cycling became much more popular.

In 2005, 62% of the staff went to work by car. This number decreased to 41% in 2020. The bus was used by 20% of employees in 2005 and this fell slightly to 18% in 2020.

On the other hand, the percentage of people who cycled increased from 6% to 24%, which was the biggest increase. Walking also increased, from 12% in 2005 to 17% in 2020. In 2020, more people went by bicycle than by bus.

In 2005 cycling was the least popular way, but in 2020 walking was the least popular.`,
      strengths: t(
        "Ada overview, data dikelompokkan, dan ada perbandingan antarkategori.",
        "There is an overview, the data are grouped and categories are compared.",
      ),
      weaknesses: t(
        "Kosakata perubahan berulang dan kalimat terakhir terasa ditempel.",
        "Change vocabulary repeats and the last sentence feels added on.",
      ),
      analysis: [
        t("Ciri utama tercakup dengan data yang akurat.", "Key features are covered with accurate data."),
        t("Pengelompokan jelas, penghubung sederhana.", "Clear grouping with simple linking."),
        t(
          "“increased” dan “decreased” berulang; “This number” seharusnya “This proportion”.",
          "“increased” and “decreased” repeat; “This number” should be “This proportion”.",
        ),
        t("Akurat, tetapi strukturnya aman.", "Accurate, but the structures are safe."),
      ],
      advice: t(
        "Variasikan bahasa perubahan (quadrupled, fell by about a third) dan gabungkan perbandingan dalam satu kalimat.",
        "Vary the language of change (quadrupled, fell by about a third) and combine comparisons in one sentence.",
      ),
    },
    {
      band: 7,
      text: `The table compares the ways in which a company's employees travelled to work in 2005 and 2020.

Overall, although the car remained the most widely used form of transport, its share declined considerably over the period. By contrast, cycling grew more than any other method.

In 2005, almost two thirds of staff (62%) drove to work, but by 2020 this figure had fallen to 41%. Bus use changed very little, slipping from 20% to 18%.

The opposite trend can be seen in the two active forms of travel. The proportion of employees who cycled rose from just 6% to 24%, which meant that the bicycle moved from last place to second. Walking also became more common, although its growth, from 12% to 17%, was more modest.

By the end of the period, therefore, roughly two in five employees were travelling to work without a motor vehicle.`,
      strengths: t(
        "Overview jelas, pengelompokan bermakna, dan ada hitungan gabungan yang relevan (24% + 17%).",
        "Clear overview, meaningful grouping and a relevant combined figure (24% + 17%).",
      ),
      weaknesses: t(
        "Beberapa rumusan standar (“The opposite trend can be seen”).",
        "A few stock phrases (“The opposite trend can be seen”).",
      ),
      analysis: [
        t("Tren utama dan perbandingan disorot dengan baik.", "Main trends and comparisons are well highlighted."),
        t("Progresi logis; rujukan “its share”, “this figure” tepat.", "Logical progression with accurate reference (“its share”, “this figure”)."),
        t("Variasi yang baik: slipping, more modest, form of transport.", "Good range: slipping, more modest, form of transport."),
        t("Klausa kompleks bebas salah.", "Error-free complex clauses."),
      ],
      advice: t(
        "Padatkan kalimat dan gunakan rasio (quadrupled, a third fewer) agar perbandingan lebih tajam.",
        "Tighten sentences and use ratios (quadrupled, a third fewer) to sharpen comparisons.",
      ),
    },
    {
      band: 8,
      text: `The table sets out how staff at one company commuted in 2005 and in 2020.

Overall, driving lost ground but was still the leading choice in both years, while active travel, and cycling in particular, expanded markedly. Bus use was largely unchanged.

In 2005 the car dominated, carrying 62% of employees, over three times as many as the bus, its nearest rival at 20%. Fifteen years later its share had shrunk by about a third to 41%, whereas the bus had slipped only marginally to 18%.

Most of the difference was taken up by the bicycle. Used by a mere 6% of staff in 2005, it had been the least common option; by 2020 the proportion had quadrupled to 24%, putting it ahead of the bus. Walking rose too, though less sharply, from 12% to 17%. Taken together, these two methods accounted for 41% of journeys in 2020, exactly matching the car, compared with only 18% at the start of the period.`,
      strengths: t(
        "Menemukan perbandingan yang tersirat (sepeda + jalan kaki = mobil) dan memakai rasio dengan tepat.",
        "Finds an implicit comparison (cycling + walking = car) and uses ratios precisely.",
      ),
      weaknesses: t(
        "“journeys” sedikit berbeda dari “staff” yang diukur tabel.",
        "“journeys” is slightly different from the “staff” the table measures.",
      ),
      analysis: [
        t("Ciri utama dipilih dan diilustrasikan dengan baik.", "Key features are well selected and illustrated."),
        t("Informasi tersusun mulus dengan rujukan yang beragam.", "Information is smoothly sequenced with varied reference."),
        t("Luwes dan tepat: lost ground, shrunk by about a third, nearest rival.", "Flexible and exact: lost ground, shrunk by about a third, nearest rival."),
        t("Beragam (participle clause, past perfect) dan akurat.", "Varied (participle clauses, past perfect) and accurate."),
      ],
      advice: t(
        "Periksa apakah kata benda yang dipakai persis sama dengan yang diukur datanya.",
        "Check that your nouns match exactly what the data measure.",
      ),
    },
    {
      band: 9,
      text: `The table compares how a company's employees got to work in 2005 and 2020.

The overall picture is of a workforce that became markedly less dependent on the car. Although driving was still the single most common option in 2020, its lead had narrowed dramatically as more staff took to cycling and, to a lesser extent, walking.

At the start of the period, 62% of employees drove, more than all the other groups combined. By 2020 this had dropped to 41%. Hardly any of that fall can be explained by a switch to public transport: the bus, which had been the second most popular choice at 20%, actually edged down to 18%.

It was the bicycle that saw the most striking change. Cyclists, who made up a mere 6% of staff in 2005, had quadrupled their share to 24% and overtaken bus users. The proportion of people walking also grew, from 12% to 17%. As a result, those travelling under their own power went from fewer than one in five to 41%, on a par with those who drove.`,
      strengths: t(
        "Overview menafsirkan data tanpa berspekulasi, dan setiap angka mendukung satu cerita.",
        "The overview interprets the data without speculating, and every figure serves one story.",
      ),
      weaknesses: t("Tidak ada kelemahan yang berarti.", "No significant weakness."),
      analysis: [
        t("Semua tuntutan terpenuhi dengan pemilihan data yang tajam.", "All requirements are met with sharp selection of data."),
        t("Alur nyaris tanpa penghubung eksplisit.", "It flows with hardly any explicit linkers."),
        t("Alami dan presisi: edged down, on a par with, under their own power.", "Natural and precise: edged down, on a par with, under their own power."),
        t("Rentang penuh dan akurat (cleft sentence, relative clause).", "Full, accurate range (cleft sentence, relative clauses)."),
      ],
      advice: t(
        "Jaga waktu: jawaban seperti ini tetap harus selesai dalam sekitar 20 menit.",
        "Watch the clock: an answer like this still has to be finished in about 20 minutes.",
      ),
    },
  ],
};

const SPEAKING: BandExampleSet = {
  key: "speaking",
  title: "Speaking Part 2",
  prompt:
    "Describe a skill you would like to learn. You should say: what the skill is, why you want to learn it, how you would learn it, and explain how it would be useful to you.",
  criteria: ["Fluency & Coherence", "Lexical Resource", "Grammatical Range & Accuracy", "Pronunciation"],
  examples: [
    {
      band: 5,
      text: `I want to talk about... cooking. I want to learn cooking because, er, I like to eat and I live alone now. So every day I buy food outside and it is... it is expensive. And not healthy.

I think I will learn from YouTube, because it's free and there is many video. Also my mother, she can cook very well. When I go home she can teach me the, er... how to say... the spice. Indonesian food have many spice.

It is useful for me because I can save money. And also I can cook for my friends, and they will be happy. Er... and when I study in another country, I can cook Indonesian food because maybe there is no Indonesian restaurant. So... yes. I think cooking is important skill for everyone.`,
      strengths: t(
        "Semua poin kartu dijawab dan pendengar bisa mengikuti maksudnya.",
        "Every point on the card is answered and the listener can follow the message.",
      ),
      weaknesses: t(
        "Sering berhenti mencari kata, penghubung “because/and/so” berulang, kesalahan dasar.",
        "Frequent pauses to find words, repeated “because/and/so”, basic errors.",
      ),
      analysis: [
        t("Terus berbicara, tetapi dengan jeda dan pengulangan.", "Keeps going, but with pauses and repetition."),
        t("Cukup untuk topik akrab; gagal memparafrase “bumbu”.", "Enough for a familiar topic; cannot paraphrase “spice”."),
        t("“there is many video”, “food have” salah; kalimat kompleks sedikit.", "“there is many video” and “food have” are wrong; few complex sentences."),
        t("Tidak bisa dinilai dari teks. Pada band ini pendengar kadang harus berusaha memahami.", "Cannot be judged from text. At this band the listener sometimes has to work."),
      ],
      advice: t(
        "Latih bicara 2 menit dari catatan kata kunci, dan siapkan cara memparafrase: “it's a kind of…”, “the thing you use to…”.",
        "Practise two-minute talks from keywords, and prepare ways to paraphrase: “it's a kind of…”, “the thing you use to…”.",
      ),
    },
    {
      band: 6,
      text: `A skill I'd really like to learn is swimming. I know most people learn it when they are children, but where I grew up there wasn't a swimming pool nearby, so I never had the chance.

There are two main reasons. The first one is safety, because my country has a lot of beaches and I sometimes go there with my friends, and I always feel a bit nervous when we take a boat. The second is my health. I sit in front of a computer all day and, um, my doctor told me I should do more exercise.

I'm planning to take a beginner class at a pool near my office. I think it's better to have a teacher because he can correct my movement. Maybe I will go twice a week, in the morning before work.

I think it will be useful because I can join my friends when they go snorkelling, instead of just waiting on the beach and, you know, looking after the bags. And also it will make me more confident in general, because it's something I've been afraid of for a long time.`,
      strengths: t(
        "Panjang cukup, runtut, dan detail pribadinya meyakinkan.",
        "Good length, orderly, with convincing personal detail.",
      ),
      weaknesses: t(
        "Ada keraguan dan sebagian struktur berulang (“I think… because”).",
        "Some hesitation and repeated patterns (“I think… because”).",
      ),
      analysis: [
        t("Mau bicara panjang; penanda (“The first one”, “And also”) sederhana.", "Willing to speak at length; markers (“The first one”, “And also”) are simple."),
        t("Makna jelas; “correct my movement” kurang alami (technique).", "Meaning is clear; “correct my movement” is unnatural (technique)."),
        t("Campuran sederhana dan kompleks; kesalahan jarang mengganggu.", "A mix of simple and complex forms; errors rarely matter."),
        t("Tidak bisa dinilai dari teks; umumnya bisa dipahami walau ada bunyi kurang jelas.", "Cannot be judged from text; generally clear despite some unclear sounds."),
      ],
      advice: t(
        "Tambah variasi pembuka (“What really appeals to me is…”) dan pakai conditional untuk manfaat di masa depan.",
        "Vary openings (“What really appeals to me is…”) and use conditionals for future benefits.",
      ),
    },
    {
      band: 7,
      text: `The skill I've been meaning to pick up for years is playing the guitar. My uncle used to play at family gatherings, and I still remember how the whole atmosphere changed as soon as he started. Everybody would join in, even my grandfather, who hardly ever sang.

What appeals to me isn't really performing. It's more that I spend most of my day staring at a screen, and I'd love to have something that uses a completely different part of my brain. I've tried listening to music to relax, but I tend to end up checking my phone at the same time.

As for how I'd go about it, I'd probably start with a few lessons in person, because I've heard that it's easy to develop bad habits if you're self-taught. After that I could follow online courses and practise for, say, twenty minutes every evening.

I suppose the main benefit would be stress relief, but there's a social side to it as well. If I moved abroad to study, being able to play a few songs would be a nice way of getting to know people. And to be honest, I'd like to prove to myself that I can stick with something difficult.`,
      strengths: t(
        "Mengalir tanpa usaha yang terlihat, idiom ringan tepat, dan gagasannya terhubung.",
        "Flows without visible effort, light idiom is accurate and ideas connect.",
      ),
      weaknesses: t(
        "Sebagian ungkapan masih aman; belum banyak nuansa.",
        "Some expressions are still safe; limited nuance.",
      ),
      analysis: [
        t("Panjang dan koheren dengan penanda beragam (“As for how I'd go about it”).", "Long and coherent with varied markers (“As for how I'd go about it”)."),
        t("Ungkapan kurang umum: pick up, self-taught, stick with something.", "Less common items: pick up, self-taught, stick with something."),
        t("“used to/would”, conditional, dan relative clause akurat.", "Accurate “used to/would”, conditionals and relative clauses."),
        t("Tidak bisa dinilai dari teks; umumnya mudah dipahami sepanjang waktu.", "Cannot be judged from text; generally easy to understand throughout."),
      ],
      advice: t(
        "Tambahkan refleksi atau kontras yang lebih spesifik, dan rekam diri untuk memeriksa tekanan kata.",
        "Add more specific reflection or contrast, and record yourself to check word stress.",
      ),
    },
    {
      band: 8,
      text: `I'd love to learn sign language, and I can actually pinpoint the moment that put the idea in my head. I was in a café, and there were two people at the next table having what was clearly a hilarious conversation without making a sound. It struck me that they were probably the only ones in the room who could hear each other properly, so to speak.

Since then I've read up on it a little, and one thing that surprised me is that it isn't a single universal language at all. Each country tends to have its own, with its own grammar, so you can't simply learn a list of gestures and hope for the best.

Ideally, I'd learn it from a deaf teacher rather than from an app. You can memorise the signs from a video, but so much of the meaning is carried by the face, and I doubt I'd notice my own mistakes there. There's a community centre near me that runs evening courses, so I really have no excuse.

In terms of usefulness, I work with the public, and every so often someone comes in who's deaf and has to write everything down. It would make a real difference if I could just greet them and ask what they need. It might not come up every day, but when it does, it matters a great deal to that person.`,
      strengths: t(
        "Cerita spesifik, humor alami, dan argumen kegunaan yang bernuansa.",
        "A specific story, natural humour and a nuanced point about usefulness.",
      ),
      weaknesses: t(
        "Hampir tidak ada; sesekali detailnya bisa lebih ringkas.",
        "Very little; a few details could be tighter.",
      ),
      analysis: [
        t("Lancar; gagasan berkembang wajar dari satu ke yang lain.", "Fluent; ideas grow naturally out of one another."),
        t("Luas dan idiomatis: pinpoint the moment, hope for the best, so to speak.", "Wide and idiomatic: pinpoint the moment, hope for the best, so to speak."),
        t("Struktur beragam dan hampir selalu bebas salah.", "Varied structures, almost always error-free."),
        t("Tidak bisa dinilai dari teks; mudah dipahami sepanjang waktu.", "Cannot be judged from text; easy to understand throughout."),
      ],
      advice: t(
        "Latih intonasi untuk menonjolkan kontras dan humor.",
        "Work on intonation to bring out contrast and humour.",
      ),
    },
    {
      band: 9,
      text: `Well, this may sound a bit old-fashioned, but the skill I'd most like to have is mending things. I don't mean anything grand, just being able to fix a wobbly chair or sew a button back on without it looking as though a child had done it.

I think it comes from my grandmother, who never threw anything away. There was a radio in her kitchen that must have been repaired half a dozen times, and she was prouder of it than of anything new. I, on the other hand, belong to a generation that replaces a kettle because the lid has come loose, and every time I do it I feel faintly ashamed.

As to how I'd learn, there's something called a repair café in my town. Volunteers sit with you while you work on whatever you've brought in, so you're not handed a finished job; you leave having done it yourself, usually rather badly the first time. That suits me, because I've never been one for manuals.

Would it be useful? Financially, not enormously, if I'm honest. What it would change is how I look at objects. Once you've taken something apart, you stop seeing it as a sealed box and start seeing it as a set of decisions somebody made. And I suspect that habit of mind, of assuming a problem can be understood, would turn out to be worth far more than the chair.`,
      strengths: t(
        "Sepenuhnya alami, terstruktur halus, dan penutupnya bermakna.",
        "Completely natural, subtly structured, with a meaningful ending.",
      ),
      weaknesses: t("Tidak ada kelemahan yang berarti.", "No significant weakness."),
      analysis: [
        t("Jeda hanya untuk isi; topik dikembangkan penuh.", "Pauses would be for content only; the topic is fully developed."),
        t("Tepat dan idiomatis: faintly ashamed, never been one for manuals.", "Exact and idiomatic: faintly ashamed, never been one for manuals."),
        t("Rentang penuh dan akurat secara konsisten.", "A full range, consistently accurate."),
        t("Tidak bisa dinilai dari teks; pada band ini mudah dipahami tanpa usaha.", "Cannot be judged from text; at this band it is effortless to understand."),
      ],
      advice: t(
        "Jangan menghafal contoh ini; ambil cara mengembangkan satu cerita kecil menjadi gagasan.",
        "Don't memorise this; borrow the way one small story is developed into an idea.",
      ),
    },
  ],
};

export const BAND_EXAMPLES: BandExampleSet[] = [TASK1, TASK2, SPEAKING];

/** Nama band mengikuti skala 9 band IELTS; uraian kemampuan diparafrase. */
export const BAND_SCALE: { band: number; name: string; ability: Bilingual }[] = [
  { band: 9, name: "Expert user", ability: t("Menguasai bahasa sepenuhnya: tepat, akurat, lancar, dan paham sempurna. Contoh: memimpin diskusi akademik tanpa kesulitan bahasa.", "Full command: appropriate, accurate, fluent, with complete understanding. Example: leads an academic discussion with no language difficulty.") },
  { band: 8, name: "Very good user", ability: t("Menguasai bahasa dengan kekeliruan kecil yang jarang; menangani argumen rumit. Contoh: menulis laporan kerja panjang yang meyakinkan.", "Full operational command with rare slips; handles complex argument. Example: writes a long, persuasive work report.") },
  { band: 7, name: "Good user", ability: t("Umumnya menangani bahasa kompleks dengan baik, walau sesekali keliru. Contoh: mengikuti kuliah dan bertanya dengan jelas.", "Generally handles complex language well, with occasional errors. Example: follows lectures and asks clear questions.") },
  { band: 6, name: "Competent user", ability: t("Efektif secara umum meski ada kekeliruan; paham bahasa cukup kompleks di situasi yang dikenal. Contoh: menjelaskan pekerjaan dan membaca artikel umum.", "Generally effective despite errors; understands fairly complex language in familiar situations. Example: explains a job and reads general articles.") },
  { band: 5, name: "Modest user", ability: t("Menangkap makna umum di banyak situasi, tetapi banyak kesalahan. Contoh: mengurus sewa kamar dengan beberapa pengulangan.", "Copes with overall meaning in most situations, with many mistakes. Example: arranges to rent a room, with some repetition.") },
  { band: 4, name: "Limited user", ability: t("Terbatas pada situasi yang sangat dikenal; sering sulit memahami. Contoh: memesan makanan dan menanyakan arah.", "Limited to very familiar situations; often struggles to understand. Example: orders food and asks for directions.") },
  { band: 3, name: "Extremely limited user", ability: t("Hanya makna umum di situasi yang sangat dikenal; komunikasi sering terputus.", "Conveys only general meaning in very familiar situations; communication often breaks down.") },
  { band: 2, name: "Intermittent user", ability: t("Sangat sulit memahami bahasa lisan dan tulisan.", "Has great difficulty understanding spoken and written English.") },
  { band: 1, name: "Non-user", ability: t("Tidak bisa memakai bahasanya selain beberapa kata lepas.", "Cannot use the language beyond a few isolated words.") },
  { band: 0, name: "Did not attempt the test", ability: t("Peserta tidak menjawab soal.", "The candidate did not answer the questions.") },
];
