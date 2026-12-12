"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  updateNotificationSettingsAction,
  type NotificationSettingsInput,
} from "@/app/(app)/profil/actions";
import { useTr } from "@/lib/i18n/locale-provider";

export function NotificationSettingsForm({ initial }: { initial: NotificationSettingsInput }) {
  const tr = useTr();
  const [settings, setSettings] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function update<K extends keyof NotificationSettingsInput>(
    key: K,
    value: NotificationSettingsInput[K],
  ) {
    setSettings((prev) => ({ ...prev, [key]: value }));
  }

  function handleSave() {
    setSaving(true);
    setError(null);
    setMessage(null);
    updateNotificationSettingsAction(settings)
      .then((result) => {
        if ("error" in result) {
          setError(result.error);
          return;
        }
        setMessage(tr("Preferensi tersimpan.", "Preferences saved."));
      })
      .finally(() => setSaving(false));
  }

  return (
    <div className="space-y-4 text-sm">
      <div className="flex items-center justify-between gap-2">
        <div>
          <Label htmlFor="reminderEnabled">{tr("Pengingat belajar harian", "Daily study reminder")}</Label>
          <p className="text-muted-foreground text-xs">
            {tr(
              "Email pengingat dikirim sekali sehari saat Anda membuka dashboard.",
              "A reminder email is sent once a day when you open the dashboard.",
            )}
          </p>
        </div>
        <Switch
          id="reminderEnabled"
          checked={settings.reminderEnabled}
          onCheckedChange={(checked) => update("reminderEnabled", checked === true)}
        />
      </div>

      {settings.reminderEnabled ? (
        <div className="flex items-center justify-between gap-2 pl-4">
          <Label htmlFor="reminderTime">{tr("Jam pengingat (24 jam)", "Reminder time (24-hour)")}</Label>
          <Input
            id="reminderTime"
            type="time"
            className="w-32"
            value={settings.reminderTime ?? ""}
            onChange={(e) => update("reminderTime", e.target.value || null)}
          />
        </div>
      ) : null}

      <div className="flex items-center justify-between gap-2">
        <div>
          <Label htmlFor="reviewDueReminderEnabled">
            {tr("Pengingat review Buku Kesalahan", "Mistake Book review reminder")}
          </Label>
          <p className="text-muted-foreground text-xs">
            {tr(
              "Banner di dashboard saat ada soal yang siap direview.",
              "A dashboard banner when questions are ready for review.",
            )}
          </p>
        </div>
        <Switch
          id="reviewDueReminderEnabled"
          checked={settings.reviewDueReminderEnabled}
          onCheckedChange={(checked) => update("reviewDueReminderEnabled", checked === true)}
        />
      </div>

      <div className="flex items-center justify-between gap-2">
        <div>
          <Label htmlFor="streakRiskReminderEnabled">
            {tr("Pengingat streak akan putus", "Streak-at-risk reminder")}
          </Label>
          <p className="text-muted-foreground text-xs">
            {tr(
              "Banner di dashboard saat streak Anda berisiko putus hari ini.",
              "A dashboard banner when your streak is at risk of breaking today.",
            )}
          </p>
        </div>
        <Switch
          id="streakRiskReminderEnabled"
          checked={settings.streakRiskReminderEnabled}
          onCheckedChange={(checked) => update("streakRiskReminderEnabled", checked === true)}
        />
      </div>

      <div className="flex items-center justify-between gap-2">
        <div>
          <Label htmlFor="leaderboardOptIn">{tr("Ikut leaderboard", "Join the leaderboard")}</Label>
          <p className="text-muted-foreground text-xs">
            {tr(
              "Nama samaran Anda (bukan nama asli/email) tampil di leaderboard XP.",
              "Your alias (not your real name or email) is shown on the XP leaderboard.",
            )}
          </p>
        </div>
        <Switch
          id="leaderboardOptIn"
          checked={settings.leaderboardOptIn}
          onCheckedChange={(checked) => update("leaderboardOptIn", checked === true)}
        />
      </div>

      {settings.leaderboardOptIn ? (
        <div className="flex items-center justify-between gap-2 pl-4">
          <Label htmlFor="leaderboardAlias">{tr("Nama samaran", "Alias")}</Label>
          <Input
            id="leaderboardAlias"
            className="w-40"
            value={settings.leaderboardAlias ?? ""}
            onChange={(e) => update("leaderboardAlias", e.target.value)}
            placeholder={tr("mis. Elang Biru", "e.g. Blue Falcon")}
          />
        </div>
      ) : null}

      <div className="flex items-center justify-between gap-2">
        <div>
          <Label htmlFor="analyticsOptOut">{tr("Analitik penggunaan", "Usage analytics")}</Label>
          <p className="text-muted-foreground text-xs">
            {tr(
              "Kunjungan halaman dicatat anonim untuk perbaikan aplikasi (lihat Kebijakan Privasi). Matikan untuk berhenti sepenuhnya.",
              "Page visits are recorded anonymously to improve the app (see the Privacy Policy). Turn this off to stop completely.",
            )}
          </p>
        </div>
        <Switch
          id="analyticsOptOut"
          checked={!settings.analyticsOptOut}
          onCheckedChange={(checked) => update("analyticsOptOut", checked !== true)}
        />
      </div>

      {error ? <p className="text-destructive text-sm">{error}</p> : null}
      {message ? <p className="text-success text-sm">{message}</p> : null}

      <Button type="button" size="sm" onClick={handleSave} disabled={saving}>
        {saving ? tr("Menyimpan...", "Saving...") : tr("Simpan Preferensi", "Save Preferences")}
      </Button>
    </div>
  );
}
