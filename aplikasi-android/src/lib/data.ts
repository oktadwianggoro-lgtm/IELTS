import type {
  BankQuestion,
  ContentIndex,
  LessonFile,
  PackFile,
  ListeningFile,
  ReadingFile,
  SpeakingFile,
  WritingFile,
} from "./types";

// Materi dibaca dari file di dalam APK sesuai kebutuhan, dengan cache kecil
// (LRU) agar memori tetap rendah: index.json (~50 KB) disimpan selamanya,
// file lain paling banyak 8 sekaligus.
const MAX_CACHE = 8;
const cache = new Map<string, Promise<unknown>>();

function load<T>(path: string): Promise<T> {
  const hit = cache.get(path);
  if (hit) {
    cache.delete(path);
    cache.set(path, hit);
    return hit as Promise<T>;
  }
  const p = fetch(`./data/${path}`).then((r) => {
    if (!r.ok) throw new Error(`Gagal memuat ${path} (${r.status})`);
    return r.json() as Promise<T>;
  });
  p.catch(() => cache.delete(path));
  cache.set(path, p);
  if (cache.size > MAX_CACHE + 1) {
    for (const key of cache.keys()) {
      if (key !== "index.json") {
        cache.delete(key);
        break;
      }
    }
  }
  return p;
}

let indexPromise: Promise<ContentIndex> | null = null;
export function getIndex(): Promise<ContentIndex> {
  indexPromise ??= fetch("./data/index.json").then((r) => r.json() as Promise<ContentIndex>);
  return indexPromise;
}

export const getQbank = () => load<BankQuestion[]>("qbank.json");
export const getLesson = (code: string) => load<LessonFile>(`lessons/${code}.json`);
export const getListening = (code: string) => load<ListeningFile>(`listening/${code}.json`);
export const getReading = (code: string) => load<ReadingFile>(`reading/${code}.json`);
export const getWriting = (code: string) => load<WritingFile>(`writing/${code}.json`);
export const getSpeaking = (code: string) => load<SpeakingFile>(`speaking/${code}.json`);
export const getPack = (code: string) => load<PackFile>(`packs/${code}.json`);
