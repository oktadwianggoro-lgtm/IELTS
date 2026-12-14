// Membangun APK Debug, APK Release, dan AAB lalu menyalinnya ke hasil-apk/.
//
//   node scripts/build-android.mjs            → debug + release + aab
//   node scripts/build-android.mjs debug      → hanya APK debug
//
// Butuh JDK 21 dan Android SDK (platform 37). Lokasi diambil dari JAVA_HOME /
// ANDROID_HOME; bila kosong, dicoba D:/AndroidTools (lihat ANDROID_SETUP.md).
// Signing rilis dibaca Gradle dari android/keystore.properties (tidak di Git).
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ANDROID = join(ROOT, "android");
const OUT = join(ROOT, "hasil-apk");
const win = process.platform === "win32";
const only = process.argv[2];

function findJdk() {
  if (process.env.JAVA_HOME && existsSync(process.env.JAVA_HOME)) return process.env.JAVA_HOME;
  const base = "D:/AndroidTools/jdk";
  if (!existsSync(base)) return null;
  const d = readdirSync(base).find((n) => n.startsWith("jdk-21"));
  return d ? join(base, d) : null;
}
const env = { ...process.env };
const jdk = findJdk();
if (!jdk) throw new Error("JDK 21 tidak ditemukan. Set JAVA_HOME (lihat ANDROID_SETUP.md).");
env.JAVA_HOME = jdk;
env.ANDROID_HOME ??= existsSync("D:/AndroidTools/sdk") ? "D:/AndroidTools/sdk" : undefined;
if (!env.ANDROID_HOME) throw new Error("Android SDK tidak ditemukan. Set ANDROID_HOME.");
// Windows: pakai penyimpanan sertifikat Windows (mis. proxy kantor dengan CA sendiri).
// Ini TIDAK mematikan validasi SSL — hanya memakai daftar CA tepercaya milik OS.
if (win) env.JAVA_TOOL_OPTIONS = `${env.JAVA_TOOL_OPTIONS ?? ""} -Djavax.net.ssl.trustStoreType=Windows-ROOT`.trim();

function run(cmd, args, cwd) {
  console.log(`\n> ${cmd} ${args.join(" ")}`);
  // Windows: .cmd/.bat butuh shell; argumen di sini konstanta (bukan input pengguna).
  const r = win ? spawnSync([cmd, ...args].join(" "), { cwd, env, stdio: "inherit", shell: true }) : spawnSync(cmd, args, { cwd, env, stdio: "inherit" });
  if (r.status !== 0) process.exit(r.status ?? 1);
}

run("npm", ["run", "build"], ROOT);
run("npx", ["cap", "sync", "android"], ROOT);
const tasks = only === "debug" ? ["assembleDebug"] : ["assembleDebug", "assembleRelease", "bundleRelease"];
run(win ? `"${join(ANDROID, "gradlew.bat")}"` : "./gradlew", [...tasks, "--no-daemon", "--console=plain"], ANDROID);

const version = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")).version;
mkdirSync(OUT, { recursive: true });
const outputs = [
  ["app/build/outputs/apk/debug/app-debug.apk", `OktaGoesToOxford-${version}-debug.apk`],
  ["app/build/outputs/apk/release/app-release.apk", `OktaGoesToOxford-${version}.apk`],
  ["app/build/outputs/apk/release/app-release-unsigned.apk", `OktaGoesToOxford-${version}-unsigned.apk`],
  ["app/build/outputs/bundle/release/app-release.aab", `OktaGoesToOxford-${version}.aab`],
];
console.log("\nHasil:");
for (const [src, name] of outputs) {
  const p = join(ANDROID, src);
  if (!existsSync(p)) continue;
  copyFileSync(p, join(OUT, name));
  console.log(`  hasil-apk/${name}  (${(statSync(p).size / 1048576).toFixed(1)} MB)`);
}
