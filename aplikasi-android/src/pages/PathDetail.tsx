import { IconCheck, IconOpenBook } from "../components/icons";
import { Badge, ErrorBox, List, Page, ProgressBar, Row, Skeleton, useAsync } from "../components/ui";
import { modulesOfPath, pathProgress } from "../lib/curriculum";
import { getIndex } from "../lib/data";
import { PATH_LEVEL_INFO, SKILL_COLOR, SKILL_LABEL } from "../lib/labels";
import type { Route } from "../lib/router";
import { useAppState } from "../lib/store";

export default function PathDetail({ route }: { route: Route }) {
  const code = route.parts[1] ?? "";
  const s = useAppState();
  const { data: idx, error } = useAsync(getIndex, "index");
  if (error) return <Page title="Jalur"><ErrorBox message={error} /></Page>;
  if (!idx) return <Page title="Jalur"><Skeleton /></Page>;
  const path = idx.paths.find((p) => p.code === code);
  if (!path) return <Page title="Jalur"><ErrorBox message="Jalur tidak ditemukan." /></Page>;

  const mods = modulesOfPath(idx, code);
  const pr = pathProgress(idx, s, code);
  const info = PATH_LEVEL_INFO[code];

  return (
    <Page title={path.title}>
      <div class="card mb-5 p-4">
        {info ? (
          <div class="mb-2 flex gap-1.5">
            <Badge tone="gold">CEFR {info.cefr}</Badge>
            <Badge>Band {info.band}</Badge>
          </div>
        ) : null}
        {path.description ? <p class="text-sm leading-relaxed text-muted">{path.description}</p> : null}
        <div class="mt-3 flex items-center gap-2">
          <ProgressBar value={pr.done} max={pr.total} />
          <span class="shrink-0 text-sm font-semibold tabular-nums text-ox">
            {pr.done}/{pr.total}
          </span>
        </div>
      </div>

      {mods.map(({ module, lessons }) => {
        const done = lessons.filter((l) => s.lessons[l.code]?.done).length;
        return (
          <section key={module.code} class="mb-5">
            <div class="mb-2 flex items-center justify-between px-1">
              <h2 class="flex items-center gap-2 text-[15px] font-bold text-ink">
                <span class="h-2.5 w-2.5 rounded-full" style={{ background: SKILL_COLOR[module.skill] }} />
                {SKILL_LABEL[module.skill]}
              </h2>
              <span class="text-xs tabular-nums text-muted">
                {done}/{lessons.length}
              </span>
            </div>
            {lessons.length === 0 ? (
              <p class="card p-4 text-sm text-muted">Belum ada lesson.</p>
            ) : (
              <List>
                {lessons.map((l) => {
                  const st = s.lessons[l.code];
                  return (
                    <Row
                      key={l.code}
                      href={`/lesson/${l.code}`}
                      icon={st?.done ? <IconCheck size={20} stroke={3} /> : <IconOpenBook size={20} />}
                      iconBg={st?.done ? "bg-ok-soft" : "bg-ox/[0.07]"}
                      iconColor={st?.done ? "text-ok" : "text-ox"}
                      title={l.title}
                      subtitle={st?.done ? `Selesai · skor ${st.best}/${st.total}` : `${l.minutes} menit · ${l.q} soal`}
                    />
                  );
                })}
              </List>
            )}
          </section>
        );
      })}
    </Page>
  );
}
