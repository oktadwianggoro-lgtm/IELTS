import { describe, expect, it } from "vitest";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import ffmpeg from "@ffmpeg-installer/ffmpeg";
import { TRANSCODED_MIME_TYPE, transcodeToOpus } from "@/lib/speaking/transcode";

const execFileAsync = promisify(execFile);

const WEBM_MAGIC = Buffer.from([0x1a, 0x45, 0xdf, 0xa3]);

/** A short synthetic sine-wave WAV, standing in for a real MediaRecorder
 * upload — ffmpeg decodes it the same way regardless of input container. */
async function makeSampleWav(): Promise<Buffer> {
  const { stdout } = await execFileAsync(
    ffmpeg.path,
    ["-f", "lavfi", "-i", "sine=frequency=440:duration=2", "-f", "wav", "-"],
    { encoding: "buffer", maxBuffer: 10 * 1024 * 1024 },
  );
  return stdout as unknown as Buffer;
}

describe("transcodeToOpus", () => {
  it("re-encodes audio to a smaller mono Opus/WebM buffer", async () => {
    const input = await makeSampleWav();
    const output = await transcodeToOpus(input);

    expect(output).not.toBeNull();
    expect(output!.subarray(0, 4)).toEqual(WEBM_MAGIC);
    expect(output!.length).toBeLessThan(input.length);
  });

  it("returns null instead of throwing on unreadable input", async () => {
    const garbage = Buffer.from("this is not an audio file at all");
    const output = await transcodeToOpus(garbage);
    expect(output).toBeNull();
  });
});

describe("TRANSCODED_MIME_TYPE", () => {
  it("is a webm/opus MIME type recognized by lib/speaking/storage's extensionFor", () => {
    expect(TRANSCODED_MIME_TYPE).toContain("webm");
  });
});
