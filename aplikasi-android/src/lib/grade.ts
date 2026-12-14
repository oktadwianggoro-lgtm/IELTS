// Disalin dari ../lib/content/grade-answer.ts aplikasi web (tanpa "server-only")
// agar penilaian di HP sama persis dengan versi web.
import type { Option, Question } from "./types";

function normalize(s: string): string {
  return s
    .replace(/[‘’ʼ]/g, "'")
    .replace(/[“”]/g, '"')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/\s*[.!?]+$/, "");
}

function stringMatches(submitted: string, answerKey: string, accepted?: string[]): boolean {
  const candidates = [answerKey, ...(accepted ?? [])].map(normalize);
  return candidates.includes(normalize(submitted));
}

function arrayMatchesByOptionText(submitted: string[], keyIds: string[], options: Option[]): boolean {
  if (submitted.length !== keyIds.length) return false;
  const idToText = new Map(options.map((o) => [o.id, o.text]));
  return submitted.every((s, i) => {
    const id = keyIds[i];
    const expected = idToText.get(id) ?? id;
    return normalize(s) === normalize(expected) || normalize(s) === normalize(id);
  });
}

function compact(s: string): string {
  return s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
}

/** Jawaban yang diharapkan, dalam bentuk yang bisa dibaca. */
export function describeExpectedAnswer(q: Pick<Question, "type" | "answerKey" | "options">): string {
  const idToText = new Map((q.options ?? []).map((o) => [o.id, o.text]));
  if (q.type === "ORDERING" || q.type === "MATCHING") {
    const key = Array.isArray(q.answerKey) ? q.answerKey : [String(q.answerKey ?? "")];
    return key.map((id) => idToText.get(id) ?? id).join(", ");
  }
  if (q.type === "MULTIPLE_CHOICE") {
    const key = Array.isArray(q.answerKey) ? q.answerKey[0] : q.answerKey;
    const text = idToText.get(key ?? "");
    return text ? `${key}. ${text}` : (key ?? "");
  }
  return Array.isArray(q.answerKey) ? q.answerKey.join(", ") : String(q.answerKey ?? "");
}

/** Nilai yang dikirim UI → bentuk yang dinilai (ORDERING: daftar dipisah koma). */
export function toSubmitted(q: Pick<Question, "type">, raw: string): string | string[] {
  return q.type === "ORDERING" ? raw.split(",").map((s) => s.trim()) : raw;
}

export function gradeAnswer(
  q: Pick<Question, "type" | "answerKey" | "acceptedAnswers" | "options">,
  submitted: string | string[],
): boolean {
  const accepted = q.acceptedAnswers;
  const options = q.options ?? [];
  switch (q.type) {
    case "MATCHING": {
      const key = Array.isArray(q.answerKey) ? q.answerKey : [String(q.answerKey ?? "")];
      const sub = Array.isArray(submitted) ? submitted : [submitted];
      return arrayMatchesByOptionText(sub, key, options);
    }
    case "ORDERING": {
      const sub = Array.isArray(submitted) ? submitted : [submitted];
      if (Array.isArray(q.answerKey)) return arrayMatchesByOptionText(sub, q.answerKey, options);
      const joined = compact(sub.join(","));
      if (!joined) return false;
      return [String(q.answerKey ?? ""), ...(accepted ?? [])].some((k) => compact(k) === joined);
    }
    default: {
      const key = Array.isArray(q.answerKey) ? q.answerKey[0] : q.answerKey;
      const sub = Array.isArray(submitted) ? submitted[0] : submitted;
      return stringMatches(sub ?? "", key ?? "", accepted);
    }
  }
}

/** Menilai dari string mentah UI. Jawaban kosong selalu salah. */
export function gradeRaw(q: Question, raw: string): boolean {
  if (!raw.trim()) return false;
  return gradeAnswer(q, toSubmitted(q, raw));
}
