import { render } from "preact";
import { App as CapApp } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";
import { App } from "./app";
import { getIndex } from "./lib/data";
import { applyTheme, syncReminder } from "./lib/native";
import { flush, getState } from "./lib/store";
import { canLeave, goBack, TAB_ROOTS } from "./lib/router";
import "./styles.css";

applyTheme();

// Katalog dimuat sedini mungkin, paralel dengan render pertama.
void getIndex();

render(<App />, document.getElementById("app")!);

if (Capacitor.isNativePlatform()) {
  // Tombol Kembali Android: mundur satu halaman; di Beranda → keluar aplikasi.
  void CapApp.addListener("backButton", () => {
    const path = (location.hash.replace(/^#/, "") || "/").split("?")[0];
    if (path === "/") {
      flush();
      void CapApp.exitApp();
    } else if (TAB_ROOTS.includes(path)) {
      if (canLeave()) location.replace("#/");
    } else goBack();
  });
  void CapApp.addListener("pause", flush);
  // Jadwalkan ulang pengingat (mis. setelah HP dinyalakan ulang / aplikasi diperbarui).
  if (getState().settings.reminder) void syncReminder();
}
