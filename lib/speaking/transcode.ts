import "server-only";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import ffmpeg from "@ffmpeg-installer/ffmpeg";

const execFileAsync = promisify(execFile);

/** What `transcodeToOpus()` always produces — callers store this as the
 * recording's new `mimeType` rather than trusting the browser's original. */
export const TRANSCODED_MIME_TYPE = "audio/webm;codecs=opus";

/**
 * Re-encodes an uploaded Speaking recording to mono Opus/WebM at a
 * voice-appropriate bitrate — the untranscoded upload is whatever the
 * browser's MediaRecorder produced (~44KB/s observed, D-037/D-042), far
 * more than spoken audio needs. Returns `null` on any failure (corrupt
 * input, missing binary, etc.) so the caller can fall back to storing the
 * original bytes untouched — a failed transcode must never block a
 * submission.
 */
export async function transcodeToOpus(input: Buffer): Promise<Buffer | null> {
  const dir = await mkdtemp(join(tmpdir(), "ielts-speaking-"));
  const inputPath = join(dir, "in");
  const outputPath = join(dir, "out.webm");
  try {
    await writeFile(inputPath, input);
    await execFileAsync(ffmpeg.path, [
      "-y",
      "-i",
      inputPath,
      "-vn",
      "-ac",
      "1",
      "-c:a",
      "libopus",
      "-b:a",
      "32k",
      "-f",
      "webm",
      outputPath,
    ]);
    return await readFile(outputPath);
  } catch {
    return null;
  } finally {
    await rm(dir, { recursive: true, force: true }).catch(() => {});
  }
}
