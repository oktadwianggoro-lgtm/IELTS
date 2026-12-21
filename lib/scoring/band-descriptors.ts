import type { CriterionKey } from "./self-assessment";

/**
 * Ringkasan (parafrase, bukan kutipan) deskriptor band publik IELTS Writing dan
 * Speaking untuk band 4–9. Rujukan: lihat docs/SCORING.md. Tanpa impor framework
 * agar dipakai juga oleh aplikasi Android.
 */
export type Bilingual = { id: string; en: string };
type Levels = Record<4 | 5 | 6 | 7 | 8 | 9, Bilingual>;
export const DESCRIBED_BANDS = [9, 8, 7, 6, 5, 4] as const;

const b = (id: string, en: string): Bilingual => ({ id, en });

export const WRITING_DESCRIPTORS: Record<string, Levels> = {
  task1: {
    9: b("Semua tuntutan tugas terpenuhi sepenuhnya dan tepat.", "Every requirement of the task is met fully and appropriately."),
    8: b("Ciri utama dipilih dan digambarkan dengan baik; hanya sesekali ada yang terlewat.", "Key features are well chosen and illustrated, with only occasional omissions."),
    7: b("Ada gambaran umum (overview) yang jelas dan data dikelompokkan dengan tepat, meski bisa lebih lengkap.", "There is a clear overview and the data are grouped well, though they could be developed further."),
    6: b("Ada overview dan ciri utama dibahas, tetapi sebagian detail kurang relevan atau kurang tepat.", "An overview is attempted and key features are covered, but some details are irrelevant or inaccurate."),
    5: b("Detail disebutkan satu per satu tanpa overview yang jelas; data pendukung sering kurang.", "Details are listed mechanically without a clear overview, often with little data in support."),
    4: b("Hanya sedikit ciri utama yang muncul; jawaban bisa keliru memahami gambar.", "Few key features appear and the visual may be misread."),
  },
  task2: {
    9: b("Pertanyaan dijawab tuntas; posisi jelas dan setiap gagasan dikembangkan penuh.", "The question is answered in depth, with a clear position and fully developed ideas."),
    8: b("Semua bagian soal terjawab baik; gagasan relevan dan didukung kuat, dengan sedikit kekurangan.", "All parts are answered well with relevant, well-supported ideas and only small gaps."),
    7: b("Semua bagian utama terjawab dan posisi konsisten, tetapi sebagian gagasan terlalu umum.", "The main parts are answered with a consistent position, though some ideas over-generalise."),
    6: b("Posisi terlihat dan gagasan relevan, tetapi sebagian belum cukup dikembangkan.", "A position is visible and ideas are relevant, but some are not developed enough."),
    5: b("Soal hanya terjawab sebagian; posisi atau kesimpulan kurang jelas dan dukungan terbatas.", "The task is only partly answered; the position or conclusion is unclear and support is limited."),
    4: b("Jawaban melenceng atau minim; posisi sulit ditemukan.", "The answer is minimal or tangential and a position is hard to find."),
  },
  coherence: {
    9: b("Alur sangat mudah diikuti; penghubung nyaris tidak terasa.", "The text flows effortlessly and linking hardly draws attention."),
    8: b("Urutan logis dan paragraf efektif; kekurangan kohesi hanya sesekali.", "Ideas are logically sequenced with effective paragraphs and only occasional lapses."),
    7: b("Ada kemajuan gagasan yang jelas; penghubung bervariasi walau kadang berlebihan atau kurang.", "There is clear progression with varied linking, sometimes over- or under-used."),
    6: b("Susunan umumnya runtut, tetapi penghubung kadang keliru atau terasa mekanis.", "Ideas are generally ordered, but linking can be faulty or mechanical."),
    5: b("Ada susunan, tetapi alurnya terputus; paragraf bisa kurang tepat.", "Some organisation exists, but the flow breaks and paragraphing may be inadequate."),
    4: b("Informasi tidak tersusun dengan jelas; penghubung dasar sering salah.", "Information is not clearly arranged and basic linking is often wrong."),
  },
  lexical: {
    9: b("Kosakata luas, alami, dan tepat; kesalahan sangat jarang.", "Wide, natural and precise vocabulary with very rare slips."),
    8: b("Kosakata luas untuk makna yang tepat, termasuk kata yang kurang umum; kesalahan sesekali.", "A wide range conveys exact meaning, including less common words, with occasional errors."),
    7: b("Cukup fleksibel dan mulai memakai kolokasi; ada beberapa salah pilih kata atau ejaan.", "Flexible use with some awareness of collocation; a few errors in choice or spelling."),
    6: b("Kosakata cukup untuk tugasnya; kesalahan ada tetapi makna tetap jelas.", "Vocabulary is adequate; errors occur but meaning stays clear."),
    5: b("Kosakata terbatas dan berulang; kesalahan bisa menyulitkan pembaca.", "Limited, repetitive vocabulary with errors that can trouble the reader."),
    4: b("Hanya kosakata dasar; kesalahan sering mengaburkan makna.", "Only basic vocabulary, with errors that often obscure meaning."),
  },
  grammar: {
    9: b("Struktur sangat beragam dan akurat; hanya ada kekeliruan kecil yang langka.", "A full range of structures used accurately, with only rare slips."),
    8: b("Sebagian besar kalimat bebas salah dan strukturnya beragam.", "Most sentences are error-free and structures are varied."),
    7: b("Struktur kompleks bervariasi; banyak kalimat bebas salah walau masih ada beberapa kesalahan.", "Varied complex structures; many error-free sentences, though some errors remain."),
    6: b("Campuran kalimat sederhana dan kompleks; kesalahan jarang mengganggu makna.", "A mix of simple and complex sentences; errors rarely block meaning."),
    5: b("Struktur terbatas; kalimat kompleks dicoba tetapi sering salah.", "Limited structures; complex sentences are tried but often wrong."),
    4: b("Hampir selalu kalimat sederhana dan kesalahan mendominasi.", "Mostly simple sentences, with errors dominating."),
  },
};

export const SPEAKING_DESCRIPTORS: Record<string, Levels> = {
  fluency: {
    9: b("Lancar; jeda hanya untuk memikirkan isi, bukan mencari kata.", "Fluent; pauses are for ideas, not for words."),
    8: b("Lancar dengan pengulangan atau koreksi diri yang jarang.", "Fluent with only occasional repetition or self-correction."),
    7: b("Bisa bicara panjang tanpa usaha yang terlihat; kadang ragu atau mengulang.", "Speaks at length without noticeable effort, with some hesitation or repetition."),
    6: b("Mau bicara panjang, tetapi alurnya kadang hilang karena ragu atau mengulang.", "Willing to speak at length, but loses coherence at times through hesitation."),
    5: b("Bicara terus tetapi sering lambat, mengulang, dan memakai penghubung yang sama.", "Keeps going but often slowly, with repetition and overused connectives."),
    4: b("Sering berhenti lama; sulit menghubungkan gagasan selain dengan kata sederhana.", "Frequent long pauses; ideas are linked only with simple words."),
  },
  lexical: {
    9: b("Kosakata tepat dan alami untuk semua topik, termasuk idiom.", "Precise, natural vocabulary on any topic, including idiom."),
    8: b("Kosakata luas dan fleksibel; mudah memparafrase.", "Wide, flexible vocabulary and easy paraphrasing."),
    7: b("Bisa membahas beragam topik, memakai sebagian ungkapan yang kurang umum, dan memparafrase dengan baik.", "Discusses varied topics, uses some less common items and paraphrases effectively."),
    6: b("Cukup untuk membahas topik panjang lebar; umumnya berhasil memparafrase.", "Enough to discuss topics at length; paraphrasing generally works."),
    5: b("Cukup untuk topik umum, tetapi kurang fleksibel; parafrase sering gagal.", "Manages familiar topics with limited flexibility; paraphrase is mixed."),
    4: b("Hanya menyampaikan makna dasar di topik yang kurang akrab.", "Conveys only basic meaning on less familiar topics."),
  },
  grammar: {
    9: b("Struktur akurat dan alami secara konsisten.", "Consistently accurate and natural structures."),
    8: b("Struktur beragam; mayoritas kalimat bebas salah.", "A wide range with a majority of error-free sentences."),
    7: b("Struktur kompleks dipakai cukup luwes; kalimat bebas salah sering muncul.", "Complex structures used with some flexibility; error-free sentences are frequent."),
    6: b("Campuran struktur sederhana dan kompleks; kesalahan jarang mengganggu pemahaman.", "A mix of simple and complex forms; errors rarely cause problems."),
    5: b("Kalimat dasar cukup akurat; kalimat kompleks terbatas dan sering salah.", "Basic sentences are fairly accurate; complex ones are limited and often wrong."),
    4: b("Kalimat dasar kadang benar, tetapi anak kalimat jarang dan kesalahan sering.", "Some basic sentences are right, but subordinate clauses are rare and errors frequent."),
  },
  pronunciation: {
    9: b("Sangat mudah dipahami; tekanan dan intonasi dipakai dengan halus.", "Effortless to understand, with subtle use of stress and intonation."),
    8: b("Mudah dipahami sepanjang waktu; logat hampir tidak mengganggu.", "Easy to understand throughout; accent has minimal effect."),
    7: b("Umumnya mudah dipahami dan kontrol fiturnya baik, tetapi belum konsisten seperti band 8.", "Generally easy to understand with good control, but not as consistent as band 8."),
    6: b("Umumnya bisa dipahami; sebagian bunyi atau kata kurang jelas.", "Generally understandable, though some sounds or words are unclear."),
    5: b("Bisa dipahami, tetapi pendengar kadang harus berusaha; kontrol intonasi terbatas.", "Understandable, but the listener sometimes has to work; limited control of features."),
    4: b("Kontrol terbatas; salah ucap sering menyulitkan pendengar.", "Limited control; mispronunciations often cause difficulty."),
  },
};

export function descriptorFor(
  part: "task1" | "task2" | "speaking",
  key: CriterionKey,
  band: number,
): Bilingual | null {
  if (band < 4) return b("Jauh di bawah deskriptor band 4.", "Well below the band 4 description.");
  const table =
    part === "speaking" ? SPEAKING_DESCRIPTORS[key] : WRITING_DESCRIPTORS[key === "task" ? part : key];
  return table?.[band as keyof Levels] ?? null;
}
