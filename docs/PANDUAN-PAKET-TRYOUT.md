# Panduan menulis paket tryout (content/paket/paket-NN.json)

Satu file berisi satu tes IELTS Academic lengkap: Listening, Reading, Writing, Speaking.
Bentuk data ditentukan di `lib/content/pack-schema.ts` (kunci asing ditolak).
Periksa dengan `npx tsx scripts/content/check-packs.ts NN` sampai tanda ✓.

## Aturan mutu

1. **Orisinal.** Jangan menyalin atau memparafrase soal Cambridge, IDP, British Council, atau
   situs lain. Tokoh, perusahaan, dan tempat lokal adalah rekaan. Fakta ilmiah/sejarah harus
   benar dan mapan; jangan mengarang statistik presisi atau kutipan tokoh nyata.
2. **Satu jawaban benar.** Uji setiap soal seolah Anda peserta. Pengecoh harus masuk akal
   tetapi jelas salah menurut teks.
3. **Parafrase.** Soal tidak menyalin kalimat teks; kata isian tetap kata persis dari teks.
4. **Urutan.** Dalam satu kelompok, soal mengikuti urutan informasi di teks (kecuali
   matching headings/information/features).
5. **`ev`** adalah kutipan _persis_ dari naskah/bacaan (tanpa nama pembicara). Boleh memakai
   ` ... ` di antara dua potongan. Untuk NOT GIVEN, kutip kalimat terdekat yang menjebak.
6. **`ex`** dalam Bahasa Indonesia, 1–3 kalimat: mengapa kunci benar dan mengapa pengecoh
   utama salah.
7. Petunjuk (`instructions`) dalam bahasa Inggris gaya ujian, mis.
   `Complete the notes below. Write ONE WORD AND/OR A NUMBER for each answer.` `limit` adalah
   jumlah kata maksimum (nomor+kata: `limit: 2`; TWO WORDS AND/OR A NUMBER: `limit: 3`).
8. Ejaan Inggris Britania. Kunci pilihan ganda tersebar (jangan A semua).

## Struktur

- `level`: FOUNDATION→A2, PRE_INTERMEDIATE→B1, INTERMEDIATE→B1, UPPER_INTERMEDIATE→B2,
  ADVANCED→C1_ENRICHMENT, EXPERT→C1_ENRICHMENT. `targetBand` berturut-turut:
  `4.0–5.0`, `5.0–5.5`, `5.5–6.0`, `6.0–7.0`, `7.0–8.0`, `8.0–9.0`.
- `title`: `Paket NN — <tema singkat>`; `description`: 1–2 kalimat Bahasa Indonesia.
- `topic` (listening/reading) harus salah satu: personal-information, everyday-services,
  academic-discussion, environment, workplace, education, technology, health,
  travel-tourism, society-culture, media, cities-housing, science, economy-business,
  government-law.
- **listening[4]**, masing-masing tepat **10 soal**, naskah **550–850 kata**:
  1. percakapan sehari-hari 2 orang (formulir/catatan, ejaan nama, angka, distraktor koreksi);
  2. monolog informasi umum; 3. diskusi akademik 2–3 orang; 4. kuliah satu dosen.
  Naskah dibacakan mesin: tulis angka, tanggal, jam, harga, dan singkatan seperti
  **diucapkan** (`fifteenth of June`, `ninety-five pounds`, ejaan `T, H, O, R, N`).
  Untuk kunci angka, tulis bentuk digit di `key` dan bentuk kata di `alt`, atau sebaliknya.
  `script`: `[["Pembicara","ucapan"], ...]`; `voices`: `{"Pembicara":"m"|"f"}`. Monolog dipecah
  4–8 giliran oleh pembicara yang sama. Part 2–4 dibuka pengantar singkat pembicara.
- **reading[3]**, soal **13 + 13 + 14**, bacaan **700–950 kata**, 6–9 paragraf (label A, B, C…
  dibuat otomatis; jangan tulis labelnya di teks). Passage 3 paling sulit dan argumentatif.
- Tipe soal: MULTIPLE_CHOICE, GAP_FILL (notes/table/sentence/flow-chart completion),
  SUMMARY_COMPLETION, SHORT_ANSWER, MATCHING (headings: id romawi `i`, `ii`…, beri 2+ judul
  lebih; information: id huruf paragraf dengan teks `Paragraph A`; features/people/sentence
  endings: id A, B, C…), TRUE_FALSE_NOT_GIVEN, YES_NO_NOT_GIVEN (hanya untuk pendapat penulis).
  Setiap paket memakai sedikitnya 6 tipe berbeda; variasikan antarpaket.
- `heading` untuk judul catatan/ringkasan (`Notes on …`). Setiap `q` isian memuat tepat satu
  `____` dan harus bisa dipahami sendiri.
- **writing**: Task 1 dengan `visual` sesuai matriks dan data rekaan yang konsisten; prompt
  diakhiri `Summarise the information by selecting and reporting the main features, and make
  comparisons where relevant.` + `Write at least 150 words.` Task 2 diakhiri `Give reasons for
  your answer and include any relevant examples from your own knowledge or experience.` +
  `Write at least 250 words.` `sampleAnswer` kualitas tinggi (Task 1 160–210 kata, Task 2
  265–330 kata; angka harus cocok dengan data); `sampleNotes` (Bahasa Indonesia) menjelaskan
  kekuatannya menurut empat kriteria.
- **speaking**: Part 1 dua–tiga topik @4 pertanyaan + contoh jawaban lisan untuk beberapa
  pertanyaan; Part 2 cue card 4 poin + contoh 230–300 kata; Part 3 5–6 pertanyaan terkait
  Part 2 + contoh jawaban untuk dua pertanyaan. Gaya lisan alami.
- Tingkat kesulitan nyata: FOUNDATION memakai kosakata umum, kalimat pendek, distraktor
  sederhana; EXPERT memakai argumen berlapis, parafrase jauh, dan inferensi.

## Contoh kelompok soal

```json
{ "type": "GAP_FILL", "instructions": "Complete the form below. Write ONE WORD AND/OR A NUMBER for each answer.",
  "heading": "Library membership form", "limit": 2,
  "items": [{ "q": "Surname: ____", "key": "Harwell", "ex": "…", "ev": "H, A, R, W, E, L, L" }] }
{ "type": "MATCHING", "instructions": "Which paragraph contains the following information?",
  "options": [["A", "Paragraph A"], ["B", "Paragraph B"], ["C", "Paragraph C"]],
  "items": [{ "q": "a reason for …", "key": "B", "ex": "…", "ev": "…" }] }
```

`visual`: `{type:"table",title,headers,rows}` · `{type:"bar"|"line",title,unit,categories,series:[{name,values}]}`
· `{type:"pie",title,unit:"%",charts:[{title,slices:[["A",40]]}]}` · `{type:"process",title,steps,cyclical?}` ·
`{type:"map",title,maps:[{title,features:[{label,kind,x,y,w,h}]}]}` (kanvas 100×70, utara di atas; dua peta
untuk sebelum/sesudah; kotak bangunan jangan bertumpuk).

## Matriks topik (jangan memakai topik milik paket lain)

| Paket | Tier | L1 | L2 | L3 | L4 | R1 | R2 | R3 | W1 | W2 | Speaking 2 & 3 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 01 | FOUNDATION | gym membership | city farm visit | poster on sleep | history of the pencil | bamboo as a plant | how umbrellas developed | why people enjoy walking | bar: library visits by age | opinion: school uniforms | a useful object / tools |
| 02 | FOUNDATION | lost property on a bus | new sports centre | survey on breakfast | how honey bees communicate | history of tea drinking | lighthouses | benefits of learning music | table: museum visitors in 4 cities | adv/disadv: living in a big city | a teacher / education |
| 03 | FOUNDATION | renting a bicycle | cookery school tour | plan for a school garden | penguins and cold | salt through history | the invention of the bicycle | friendship across life | line: 3 types of phone use | discuss: online vs classroom | a meal / food |
| 04 | FOUNDATION | booking a dentist | town walking route | project about bridges | volcanic soil and farming | the potato's journey | public parks | handwriting today | pie: household water use 2 yrs | problem/solution: traffic | a park / public space |
| 05 | FOUNDATION | joining a choir | charity shop volunteers | comparing two textbooks | how glass is made | camels | history of postal services | board games | process: making paper from trees | opinion: zoos | a hobby / leisure |
| 06 | PRE_INTERMEDIATE | hiring a hall for a party | nature reserve | field trip report on rivers | the history of chocolate | sea turtles | canals | how children learn to talk | map: village 1990/today | discuss: competition vs cooperation at school | a journey / transport |
| 07 | PRE_INTERMEDIATE | furniture delivery problem | theatre backstage tour | tourism case study | why leaves change colour | silk | the story of zero | smells and memory | bar: transport to work in 3 cities | positive/negative: tourism growth | a building / architecture |
| 08 | PRE_INTERMEDIATE | language course enquiry | community recycling scheme | presentation on advertising | owls and night hunting | coral reefs | early photography | why we yawn and copy others | table: hours of housework | two-part: ageing population | an older person / generations |
| 09 | PRE_INTERMEDIATE | car insurance claim | boat festival | choosing dissertation topic | history of concrete | the desert at night | how clocks changed work | shyness | line: 4 energy sources | opinion: free public transport | an event / festivals |
| 10 | PRE_INTERMEDIATE | reporting a broken heater | allotment gardens | review of student internship | earthworms | ice cream and refrigeration | the history of maps | choice overload | process: water treatment | adv/disadv: working from home teenagers' jobs | a skill / learning at work |
| 11 | INTERMEDIATE | relocating office enquiry | wildlife hospital | seminar on urban noise | the origin of numbers on clocks & time zones | bats | sign languages | consumer reviews online | pie: spending of students in 2 countries | discuss: government vs individual health | a book or film / stories |
| 12 | INTERMEDIATE | conference registration | steam railway | designing a questionnaire | mosses | the Silk Roads' food crops | elevators and tall buildings | sleep and learning | map: university campus plans | problem/solution: plastic waste | an advert / marketing |
| 13 | INTERMEDIATE | summer camp job | marine centre | group work conflict | history of typewriters | fungi networks | desalination | boredom | bar: exports of 4 countries | opinion: museums free | a change / change in society |
| 14 | INTERMEDIATE | catering order | castle visit | experiment on plant growth | sound in the ocean | wool | vaccination history | names and identity | table+trend: airline passengers | positive/negative: single-person households | a decision / decisions |
| 15 | INTERMEDIATE | photography course | city bike scheme | critique of a documentary | sand | migrating birds | the metric system | gossip's social role | line: birth rate in 3 countries | two-part: job satisfaction | a time you helped / volunteering |
| 16 | UPPER_INTERMEDIATE | house survey booking | arts festival volunteers | biomimicry project | soil erosion | wetlands restoration | history of paper money | multitasking | process: recycling glass bottles | discuss: art funding | a piece of news / media |
| 17 | UPPER_INTERMEDIATE | medical appointment abroad | botanical garden | archaeology dig planning | history of the bicycle in health & women's mobility → instead: rubber | seagrass | noise and wildlife | the psychology of queues | bar: internet activities by age group | opinion: gap years | a law or rule / rules |
| 18 | UPPER_INTERMEDIATE | equipment hire for film | co-working space | study of supermarket layout | tides and energy | permafrost | origins of writing | expertise & practice | pie+pie: electricity sources 2 yrs | problem/solution: youth unemployment | an ambition / work |
| 19 | UPPER_INTERMEDIATE | wedding venue | cycling tour briefing | review of teaching placement | octopus intelligence | terraces and farming | standard time & railways | nostalgia | map: coastal town redevelopment | adv/disadv: AI in classrooms | a gadget / technology |
| 20 | UPPER_INTERMEDIATE | subletting an apartment | food bank | statistics assignment | history of anaesthesia | urban foxes | dyes and pigments | how humour works | table: teacher numbers & class size | discuss: prison vs rehabilitation | a quiet place / noise |
| 21 | ADVANCED | insurance for musical instrument | observatory open night | ethics proposal | the acoustics of concert halls | lichens | the shipping container | loss aversion | line: 4 countries' CO2 per head | opinion: economic growth vs environment | a disagreement / conflict |
| 22 | ADVANCED | research participant screening | heritage mill | peer review of article | glacial lakes | cork | the history of quarantine | language and thought | process: geothermal power | two-part: decline of reading | an historical period / history |
| 23 | ADVANCED | corporate training booking | tidal island rules | urban heat field data → instead: rainwater harvesting project | animal navigation | kelp forests | origins of the weekend | placebo effect | bar: R&D spending by sector | discuss: globalisation & culture | a tradition / culture |
| 24 | ADVANCED | house-swap agreement | citizen science launch | comparing translation versions | history of standards for screws | seed banks | cartels? → instead: the history of insurance | moral licensing | map: industrial site → housing | positive/negative: remote communities & internet | a website or app / internet |
| 25 | ADVANCED | archive access request | mountain rescue talk | museum label design | how cities manage storms | mangrove? → instead: peatlands | invention of the lift bridge? → instead: braille | collective memory | table: water consumption by sector | opinion: university for all | a success / success |
| 26 | EXPERT | grant application call | restoration of a theatre | methodology dispute in sociology | prions? → instead: slime moulds | deep-sea vents | the economics of attention | rewilding debate | line: 5 commodity price indices | discuss: space exploration spending | a risk / risk-taking |
| 27 | EXPERT | expert witness booking | seed library | modelling epidemics seminar | the history of colour standards | insect decline | cadastral maps & land ownership | is creativity teachable? | pie×3: land use | two-part: wealth gap | an idea / creativity |
| 28 | EXPERT | translation agency contract | cathedral conservation | replication crisis seminar | acoustic archaeology | cryptic species | how standards of proof emerged in science | the paradox of choice in democracy → instead: nudging & autonomy | process: semiconductor chip manufacture | opinion: privacy vs security | a leader / leadership |
| 29 | EXPERT | laboratory equipment lease | dark-sky park | thesis structure debate | how rivers are given legal rights | tardigrades | the history of time-and-motion study | deception in animals and people | map: airport expansion | adv/disadv: universal basic income | an invention / innovation |
| 30 | EXPERT | auction house valuation | geothermal bathing site history | linguistics fieldwork planning | origin of the elements | invasive species controversy | history of statistics in government | does technology shape language? | bar+line-like bar: health spending & life expectancy | discuss: tradition vs progress in cities | a conversation / communication |

Bila sel memuat "→ instead:", pakai topik setelahnya. Jika topik mirip materi Lab
(perlebahan kota, mangrove, lupa, kota berbasis data, pulau panas kota, perpustakaan,
pondok liburan, lahan basah pusat wisata, limbah kantin), ambil sudut pandang yang berbeda.
