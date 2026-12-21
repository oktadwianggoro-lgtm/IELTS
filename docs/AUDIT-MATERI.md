# Audit materi

Diperiksa Desember 2026. Setiap soal lama dikerjakan ulang dari teks atau
transkripnya, lalu hasilnya dibandingkan dengan kunci, pembahasan, dan jawaban
alternatif. Kunci hanya diubah bila teksnya membuktikan kunci itu salah.

## Ringkasan

| Bagian | Soal diperiksa | Benar | Salah | Ambigu | Tidak relevan | Pembahasan kurang | Butuh referensi | Soal baru ditambah |
| --- | --: | --: | --: | --: | --: | --: | --: | --: |
| Pelajaran A1–A2 | 187 | 169 | 3 | 11 | 0 | 4 | 0 | 78 |
| Pelajaran B1–B2 | 181 | 171 | 0 | 10 | 0 | 0 | 0 | 78 |
| Pelajaran C1 dan pengayaan | 175 | 158 | 0 | 11 | 0 | 3 | 3 | 75 |
| Jalur khusus dan Starter | 208 | 183 | 0 | 24 | 0 | 1 | 0 | 87 |
| Lab dan mini-mock | 139 | 131 | 0 | 7 | 0 | 1 | 0 | 0 |
| **Jumlah** | **890** | **812** | **3** | **63** | **0** | **9** | **3** | **318** |

"Ambigu" sebagian besar berarti jawaban yang sah, misalnya variasi penulisan
jam atau ejaan, sebelumnya ditolak penilai.

## 30 paket tryout

2.400 soal Listening dan Reading dikerjakan tanpa melihat kunci lalu dibandingkan
(`scripts/content/compare-blind.ts`): 2.399 cocok. Aturan struktur diperiksa oleh
`npx tsx scripts/content/check-packs.ts`.

## Yang masih terbuka

- **STRAT-001**: ketersediaan IELTS berbasis kertas berubah per negara. Cek ulang
  ke situs penyelenggara sebelum dipakai sebagai pegangan.
- **STRAT-004**: padanan CEFR dan band adalah perkiraan.
- **B2-READ-001**: satu contoh NO / NOT GIVEN masih bisa diperdebatkan.
- Di beberapa pelajaran, kunci pilihan ganda terlalu sering jatuh di opsi B.
- Fakta di bacaan paket ditulis dari pengetahuan umum penyusun dan belum dicek
  satu per satu ke sumber. Data grafik Writing Task 1 adalah data latihan buatan.

## Rincian temuan

### Pelajaran A1–A2

| Kode | Jenis | Masalah | Tindakan |
| --- | --- | --- | --- |
| A1-LIST-002-Q2 | salah | Kunci "between the bookshop and the cinema" terdiri dari 6 kata, melanggar batas soal 5 kata. | diperbaiki: batas dan wordLimit menjadi 6 kata |
| A2-LIST-001-Q3 | salah | Jawaban alternatif "Wednesday the fourteenth" (3 kata) diterima padahal melanggar batas 2 kata. | diperbaiki: alternatif dihapus, pembahasan menjelaskan batas kata |
| A2-READ-002-Q6 | salah | Jawaban alternatif "the first 30 minutes" (3 kata + angka) diterima padahal melanggar batas 2 kata. | diperbaiki: alternatif dihapus |
| A1-GRAM-001-Q3 | ambigu | "She is working in a hospital" juga perbaikan yang gramatikal. | diperbaiki: instruksi menyebut pekerjaan tetap |
| A1-LIST-002-Q4 | ambigu | "Pass the supermarket and turn right" juga benar. | diperbaiki: ditambahkan ke acceptedAnswers dan dijelaskan |
| A1-SPEAK-001-Q2 | ambigu | Gap kedua tanpa kata kerja petunjuk; drove/travelled juga cocok. | diperbaiki: ditambah petunjuk (go) |
| A1-SPEAK-002-Q7 | ambigu | "find/get books" juga masuk akal untuk perpustakaan. | diperbaiki: konteks "and return them two weeks later", pembahasan disesuaikan, "read" tidak lagi diterima |
| A1-WRIT-001-Q4 | ambigu | "and" juga gramatikal pada kalimat ini. | diperbaiki: instruksi meminta konjungsi yang paling jelas menunjukkan sebab-akibat |
| A1-WRIT-001-Q6 | ambigu | Urutan "Because ..., I like my school." benar tetapi ditolak. | diperbaiki: ditambahkan ke acceptedAnswers |
| A1-WRIT-002-Q4 | ambigu | Urutan B-C-D-A juga bisa dibaca logis. | diperbaiki: instruksi menyebut paragraf ditutup concluding sentence |
| A2-GRAM-002-Q3 | ambigu | "will melt" juga gramatikal tanpa petunjuk jenis conditional. | diperbaiki: instruksi menyebut fakta umum (zero conditional) |
| A2-VOCAB-001-Q4 | ambigu | "took/got a lot of exercise" juga dipakai penutur asli. | diperbaiki: pilihan kata kerja dibatasi do/take/have, "took" diterima |
| A2-WRIT-001-Q2 | ambigu | Urutan B-A-D-C juga koheren. | diperbaiki: instruksi menyebut pola topic sentence, support, example, concluding sentence |
| A2-WRIT-001-Q4 | ambigu | "Because it is quiet and clean, many people like this park." benar tetapi ditolak. | diperbaiki: ditambahkan ke acceptedAnswers |
| A1-LIST-002-Q1 | pembahasan-kurang | Pembahasan tidak menjelaskan mengapa opsi lain salah. | diperbaiki: penjelasan pengecoh ditambahkan |
| A1-VOCAB-001-Q6 | pembahasan-kurang | Pembahasan tidak menjelaskan mengapa opsi lain salah. | diperbaiki: penjelasan pengecoh ditambahkan |
| A1-WRIT-002-Q6 | pembahasan-kurang | Pembahasan tidak menjelaskan mengapa opsi lain salah. | diperbaiki: penjelasan pengecoh ditambahkan |
| A2-VOCAB-001-Q2 | pembahasan-kurang | Tidak menjelaskan mengapa adjective "educated" salah. | diperbaiki: beda educational dan educated dijelaskan |
| A1-GRAM-003-Q4, A1-LIST-001-Q4, A1-SPEAK-002-Q3, A1-SPEAK-002-Q6, A2-GRAM-001-Q5, A2-GRAM-003-Q3, A2-WRIT-002-Q5, A2-WRIT-002-Q6 | variasi-jawaban | Kunci benar, tetapi beberapa variasi jawaban wajar belum diterima (dihitung sebagai benar). | diperbaiki: acceptedAnswers ditambah |
| A1-LIST-001 | teks-pelajaran | Tabel memberi kesan hanya seventy yang 3 suku kata (seventeen juga 3), dan "fifdy" bukan pelafalan fifty yang wajar. | diperbaiki: dua sel tabel |
| A1-GRAM-003 | teks-pelajaran | Aturan comparative 2 suku kata bertentangan dengan contoh "quieter" di lesson yang sama. | diperbaiki: pengecualian quiet/narrow ditambahkan |
| A1-VOCAB-001 | teks-pelajaran | "eat breakfast" disebut kurang natural, padahal benar dan umum. | diperbaiki: kalimat dilunakkan |
| A2-GRAM-001 | teks-pelajaran | Contoh "I have never tasted such good gudeg before!" janggal di dalam cerita masa lalu. | diperbaiki: menjadi "in my life" |
| A2-LIST-002 | teks-pelajaran | "I'm calling about..." bukan sinyal khusus "to inform"; bisa membuka keluhan atau permintaan. | diperbaiki: menjadi "I'm calling to tell you that..." |
| A2-SPEAK-002-Q6 | catatan | Instruksi meminta "really", tetapi jawaban benar tanpa "really" tetap diterima. | dibiarkan: kelonggaran tidak merugikan peserta |
| A1-LIST-001-Q7 | catatan | "34,99" (koma desimal gaya Indonesia) diterima walaupun bukan format Inggris. | dibiarkan: kelonggaran penilaian |
| A1-VOCAB-002-Q4 | catatan | "round trip ticket" tanpa tanda hubung diterima walaupun terhitung 3 kata. | dibiarkan: kelonggaran ejaan untuk "round-trip ticket" |

### Pelajaran B1–B2

| Kode | Jenis | Masalah | Tindakan |
| --- | --- | --- | --- |
| B1-GRAM-001-Q4 | ambigu | 'had left already' juga gramatikal tetapi dinilai salah. | diperbaiki: ditambahkan ke acceptedAnswers |
| B1-GRAM-003-Q4 | ambigu | 'talked about the new timetable' juga memperbaiki kalimat dengan benar. | diperbaiki: ditambahkan ke acceptedAnswers |
| B1-VOCAB-001-Q4 | ambigu | Noun 'advancements' dan 'developments' juga benar tetapi tidak diterima. | diperbaiki: ditambahkan ke acceptedAnswers |
| B1-VOCAB-001-Q7 | ambigu | Collocation lain dengan 'attention' (give greater / focus more / devote more) tidak diterima. | diperbaiki: ditambahkan ke acceptedAnswers |
| B1-WRIT-002-Q2 | ambigu | 'jumped', 'surged', dan 'soared' juga berarti naik tajam. | diperbaiki: ditambahkan ke acceptedAnswers |
| B2-SPEAK-001-Q6 | ambigu | 'While we walked' juga gramatikal; instruksi tidak meminta past continuous. | diperbaiki: instruksi meminta 2 kata untuk aksi latar yang sedang berlangsung |
| B2-SPEAK-002-Q4 | ambigu | 'yet' juga penghubung kontras yang benar. | diperbaiki: ditambahkan ke acceptedAnswers |
| B2-VOCAB-001-Q2 | ambigu | 'increase/build/promote awareness' juga alami; pembahasan terlalu singkat. | diperbaiki: acceptedAnswers dan pembahasan dilengkapi |
| B2-VOCAB-001-Q6 | ambigu | Pengecoh 'step' bisa dibela karena 'keep step with' ada dalam bahasa Inggris. | diperbaiki: opsi C diganti 'track' dan pembahasan dilengkapi |
| B2-VOCAB-002-Q5 | ambigu | 'came upon', 'stumbled on', dan 'happened on' juga berarti menemukan tanpa sengaja. | diperbaiki: ditambahkan ke acceptedAnswers |
| B2-LIST-001 | materi | Alasan contoh mengutip kata 'now' yang tidak ada di ucapan tutor. | diperbaiki: merujuk ke 'originally' dan 'but' |
| B2-LIST-002 | materi | Contoh jamak memakai 'specie/species', padahal bentuk tunggal dan jamaknya sama-sama 'species'. | diperbaiki: diganti 'method/methods' |
| B2-SPEAK-001 | materi | Petunjuk latihan memakai 'had already started 20 minutes earlier' yang janggal. | diperbaiki: 'already' dihapus |
| B1-WRIT-001 | materi | Spasi hilang sebelum teks tebal Task Achievement. | diperbaiki: spasi ditambahkan |
| B2-READ-001 | materi | Contoh 'may widen access' vs 'will guarantee equal access for all' diberi jawaban NO; sebagian pengajar akan memilih NOT GIVEN. | dibiarkan: tidak memengaruhi soal, dan materi sudah menjelaskan bahwa kasus ini bisa NO atau NOT GIVEN |

### Pelajaran C1 dan pengayaan

| Kode | Jenis | Masalah | Tindakan |
| --- | --- | --- | --- |
| C1-GRAM-001-Q3 | ambigu | Urutan normal tanpa inversion juga perbaikan yang sah. | diperbaiki: acceptedAnswers ditambah |
| C1-GRAM-002-Q3 | pembahasanKurang | Pembahasan menyebut "kenaikan sewa" sebagai subjek yang sama, padahal -ing merujuk ke seluruh klausa utama. | diperbaiki: pembahasan ditulis ulang |
| C1-GRAM-002-Q5 | ambigu | Klausa dengan subjek ("After they had analysed…") juga perbaikan yang sah. | diperbaiki: acceptedAnswers ditambah |
| C1-READ-001-Q4 | pembahasanKurang | Pembahasan menyebut opsi C bertentangan dengan teks, padahal contoh sukses hanya disinggung. | diperbaiki: alasan tiap pengecoh dipisah |
| C1-READ-002-Q1 | butuhReferensi | Teks menyebut "carbon dating" hanya dipakai segelintir laboratorium sampai 1970-an; klaim sejarah nyata ini tanpa rujukan dan diragukan. | diperbaiki: nama teknik dihapus sehingga teks tidak lagi membuat klaim tentang teknik nyata; kunci tidak berubah |
| C1-READ-002-Q2 | butuhReferensi | Teks menyebut "carbon dating" hanya dipakai segelintir laboratorium sampai 1970-an; klaim sejarah nyata ini tanpa rujukan dan diragukan. | diperbaiki: nama teknik dihapus sehingga teks tidak lagi membuat klaim tentang teknik nyata; kunci tidak berubah |
| C1-SPEAK-001-Q5 | ambigu | 'That aside' juga mungkin karena petunjuk terlalu umum. | diperbaiki: petunjuk dipersempit |
| C1-SPEAK-002-Q5 | ambigu | 'or actually' juga wajar di celah ini. | diperbaiki: petunjuk makna dan huruf pertama ditambah |
| C1-VOCAB-001-Q3 | ambigu | Verba lain seperti 'accepted' atau 'supported the conclusion' juga gramatikal. | diperbaiki: petunjuk makna ditambah |
| C1-VOCAB-001-Q4 | ambigu | Beberapa perbaikan alami belum diterima (carried out a study, did research, study into). | diperbaiki: acceptedAnswers ditambah |
| C1-VOCAB-001-Q6 | ambigu | Opsi D 'a considerable contrast' cukup wajar sehingga bisa dibela. | diperbaiki: opsi D dan pembahasan diganti |
| C1-GRAM-002 | teksPelajaran | Aturan subjek participle tidak menyebut -ing penanda akibat, padahal contoh pelajaran memakainya. | diperbaiki: pengecualian ditambahkan |
| C1-READ-002 | teksPelajaran | Contoh generalisasi di tabel parafrase terbalik arahnya. | diperbaiki: kolom ditukar |
| ENR-GRAM-001-Q1 | pembahasanKurang | Pembahasan menyatakan 'coral reefs' tanpa 'the' salah, padahal boleh. | diperbaiki: pembahasan dikoreksi |
| ENR-LIST-002-Q2 | butuhReferensi | Klaim Vauban termasuk proporsi anak tertinggi se-Jerman tanpa rujukan. | diperbaiki: klaim dilunakkan; kunci tidak berubah |
| ENR-LIST-002-Q6 | ambigu | Sinonim lain untuk memperpendek belum diterima. | diperbaiki: acceptedAnswers ditambah |
| ENR-VOCAB-001-Q2 | ambigu | 'Remains a serious threat' juga benar dan alami. | diperbaiki: acceptedAnswers ditambah |
| ENR-VOCAB-002-Q7 | ambigu | 'Pass' atau 'give' juga cocok, dan 'loan' (Amerika) belum diterima. | diperbaiki: petunjuk makna dan acceptedAnswers ditambah |
| ENR-WRIT-002-Q4 | ambigu | Noun lain yang cocok belum diterima. | diperbaiki: acceptedAnswers ditambah |
| ENR-VOCAB-001 | teksPelajaran | 'Make a threat' disebut salah, padahal ada (= mengucapkan ancaman). | diperbaiki: contoh diganti |
| ENR-VOCAB-002 | teksPelajaran | Salah ketik: spasi hilang dan 'frustasi' (baku: frustrasi). | diperbaiki: ejaan |

### Jalur khusus dan Starter

| Kode | Jenis | Masalah | Tindakan |
| --- | --- | --- | --- |
| GLAB-001 | perbaikan-materi | guidedPractice menyebut kata 'yang digarisbawahi', padahal tidak ada garis bawah. | diperbaiki: kata yang ditanya disebut langsung |
| GLAB-003-Q3 | ambigu | Kalimat benar lain (useful pieces of information; useful information) ditolak. | diperbaiki: varian jawaban ditambahkan ke acceptedAnswers |
| GLAB-004 | perbaikan-materi | Penjelasan mengharuskan gerund/infinitive untuk semua kata kerja kedua, tanpa pengecualian modal. | diperbaiki: ditambah pengecualian modal |
| GLAB-004-Q4 | ambigu | Bentuk 'to + verb' juga bisa dibenarkan. | diperbaiki: instruksi meminta SATU kata |
| GLAB-004-Q5 | ambigu | Versi 'in order to' ditolak. | diperbaiki: varian jawaban ditambahkan ke acceptedAnswers |
| GLAB-005-Q3 | ambigu | Versi dengan 'and', 'as', dan 'since' ditolak. | diperbaiki: varian jawaban ditambahkan ke acceptedAnswers |
| GLAB-005-Q5 | ambigu | Soal huruf kapital tidak bisa dinilai: grader mengabaikan huruf besar/kecil, jadi kalimat yang belum diperbaiki dianggap benar. | diperbaiki: diubah menjadi MULTIPLE_CHOICE |
| PRON-001-Q4 | pembahasan-kurang | Pembahasan menyebut sit/seat hanya berbeda panjang vokal, padahal kualitas vokalnya juga berbeda; pengecoh tidak dibahas. | diperbaiki: pembahasan ditulis ulang |
| PRON-002-Q2 | ambigu | Opsi D 'increASE' juga menunjukkan tekanan di suku kata kedua. | diperbaiki: opsi D diganti |
| PRON-004-Q7 | ambigu | Pertanyaan terbuka; aspek lain (tone, fluency, clarity) juga masuk akal. | diperbaiki: varian jawaban ditambahkan ke acceptedAnswers |
| STRAT-001-Q2 | ambigu | Koma desimal Indonesia (6,0) ditolak. | diperbaiki: varian jawaban ditambahkan ke acceptedAnswers |
| STRAT-001-Q3 | ambigu | Koma desimal Indonesia (7,0) ditolak. | diperbaiki: varian jawaban ditambahkan ke acceptedAnswers |
| STRAT-001-Q7 | ambigu | Koma desimal Indonesia (5,5) ditolak. | diperbaiki: varian jawaban ditambahkan ke acceptedAnswers |
| STRAT-001 | butuh-referensi | Ketersediaan IELTS paper-based dapat berubah menurut waktu dan lokasi. | dibiarkan: perlu dicek ke ielts.org |
| STRAT-002 | perbaikan-materi | Contoh jawaban siswa kurang kata 'about', tidak cocok dengan hitungan kata di penjelasan. | diperbaiki: contoh disesuaikan |
| STRAT-002-Q6 | ambigu | 'About 35 minutes' sebenarnya masih dalam batas kata, tetapi dianggap salah. | diperbaiki: soal, varian jawaban, dan pembahasan |
| STRAT-003-Q5 | ambigu | Cara tulis jam lain ditolak. | diperbaiki: varian jawaban ditambahkan ke acceptedAnswers |
| STRAT-003-Q7 | ambigu | Prediksi lain yang masuk akal ditolak. | diperbaiki: varian jawaban ditambahkan ke acceptedAnswers |
| STRAT-004-Q5 | ambigu | Rephrase/explain/clarify juga cocok. | diperbaiki: varian jawaban dan pembahasan |
| STRAT-004 | butuh-referensi | Perkiraan band per level CEFR bersifat kasar. | dibiarkan: perlu dicocokkan dengan tabel resmi IELTS |
| VBLD-001-Q2 | ambigu | 'Torrential rain' juga collocation yang benar. | diperbaiki: varian jawaban ditambahkan ke acceptedAnswers |
| VBLD-002 | perbaikan-materi | guidedPractice menyebut kata 'yang digarisbawahi', padahal tidak ada. | diperbaiki: kata disebut langsung |
| VBLD-002-Q6 | ambigu | Parafrase formal lain yang benar ditolak. | diperbaiki: varian jawaban ditambahkan ke acceptedAnswers |
| VBLD-003-Q2 | ambigu | 'Carbon dioxide' juga jawaban yang benar. | diperbaiki: kalimat, instruksi, dan pembahasan diubah agar hanya emissions |
| VBLD-003-Q5 | ambigu | Rumpang terbuka untuk beberapa kata. | diperbaiki: arti kata ditambahkan di instruksi |
| VBLD-003-Q8 | ambigu | 'Green areas' ditolak. | diperbaiki: varian jawaban ditambahkan ke acceptedAnswers |
| VBLD-004 | perbaikan-materi | guidedPractice menyebut kata 'yang digarisbawahi', padahal tidak ada. | diperbaiki: kata disebut langsung |
| VBLD-004-Q2 | ambigu | Posisi 'turn the music down' ditolak. | diperbaiki: varian jawaban ditambahkan ke acceptedAnswers |
| VBLD-004-Q6 | ambigu | Versi 'reduce sugar' lain ditolak. | diperbaiki: varian jawaban ditambahkan ke acceptedAnswers |
| STARTER-GRAM-002-Q6 | ambigu | 'My city has a big market' ditolak. | diperbaiki: varian jawaban ditambahkan ke acceptedAnswers |
| STARTER-LISTENING-002-Q2 | ambigu | Pengelompokan digit lain ditolak. | diperbaiki: varian jawaban ditambahkan ke acceptedAnswers |
| STARTER-VOCAB-002-Q2 | ambigu | Beberapa kata kerja cocok (misalnya make, skip). | diperbaiki: arti kalimat ditambahkan di instruksi |

### Lab dan mini-mock

| Kode | Jenis | Masalah | Tindakan |
| --- | --- | --- | --- |
| LISTENING-S1-001-Q5 | ambigu | Variasi penulisan jam 3 ditolak. | diperbaiki: varian jawaban ditambahkan ke acceptedAnswers |
| LISTENING-S2-002-Q6 | ambigu | Variasi penulisan 2 p.m. ditolak. | diperbaiki: varian jawaban ditambahkan ke acceptedAnswers |
| LISTENING-S3-001-Q3 | ambigu | Singkatan mins/min ditolak. | diperbaiki: varian jawaban ditambahkan ke acceptedAnswers |
| LISTENING-S3-001-Q5 | ambigu | Variasi penulisan tanggal ditolak. | diperbaiki: varian jawaban ditambahkan ke acceptedAnswers |
| LISTENING-S3-002-Q10 | ambigu | Bentuk dengan artikel dan sample size ditolak. | diperbaiki: varian jawaban ditambahkan ke acceptedAnswers |
| READING-AC-001-Q9 | ambigu | Bee stings / getting stung ditolak. | diperbaiki: varian jawaban ditambahkan ke acceptedAnswers |
| READING-AC-002-Q10 | pembahasan-kurang | Pembahasan menyebut D bertentangan dengan teks, padahal keuntungan kayu tidak disebut. | diperbaiki: pembahasan opsi D |
| READING-GT-001-Q5 | ambigu | Satu acceptedAnswers berisi 4 kata, melebihi batas 3 kata. | diperbaiki: varian itu dihapus |
