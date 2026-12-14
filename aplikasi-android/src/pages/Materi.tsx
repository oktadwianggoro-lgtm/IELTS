import { IconBookmark, IconCheck, IconGrad, IconLayers } from "../components/icons";
import { Badge, Card, cx, ErrorBox, List, ProgressBar, Row, SectionTitle, Skeleton, TabPage, useAsync } from "../components/ui";
import { pathProgress, startPath } from "../lib/curriculum";
import { getIndex } from "../lib/data";
import { LEVEL_LABEL, MAIN_PATHS, PATH_LEVEL_INFO, SKILL_LABEL } from "../lib/labels";
import { navigate } from "../lib/router";
import { useAppState } from "../lib/store";

export default function Materi() {
  const s = useAppState();
  const { data: idx, error } = useAsync(getIndex, "index");
  if (error) return <TabPage title="Belajar"><ErrorBox message={error} /></TabPage>;
  if (!idx) return <TabPage title="Belajar"><Skeleton /></TabPage>;

  const recommended = startPath(s);
  const main = MAIN_PATHS.map((c) => idx.paths.find((p) => p.code === c)).filter((p) => !!p);
  const extra = idx.paths.filter((p) => !(MAIN_PATHS as readonly string[]).includes(p.code));

  return (
    <TabPage title="Belajar">
      <p class="-mt-1 mb-4 px-1 text-sm text-muted">Jalur bertahap dari dasar hingga Band 9. Selesaikan lesson berurutan untuk hasil terbaik.</p>

      <div class="relative">
        {/* Garis jalur */}
        <div class="absolute bottom-6 left-[27px] top-6 w-0.5 bg-line" />
        <div class="space-y-3">
          {main.map((p, i) => {
            const pr = pathProgress(idx, s, p.code);
            const info = PATH_LEVEL_INFO[p.code];
            const complete = pr.total > 0 && pr.done === pr.total;
            const isRec = p.code === recommended;
            return (
              <button key={p.code} type="button" onClick={() => navigate(`/jalur/${p.code}`)} class="press relative flex w-full items-stretch gap-3 text-left">
                <div
                  class={cx(
                    "z-10 grid h-14 w-14 shrink-0 place-items-center rounded-full border-4 border-paper font-serif text-lg font-bold",
                    complete ? "bg-ok text-white" : isRec ? "bg-gold text-ox" : pr.done > 0 ? "bg-ox text-white" : "bg-surface text-ox shadow-[var(--shadow-card)]",
                  )}
                >
                  {complete ? <IconCheck size={22} stroke={3} /> : i + 1}
                </div>
                <div class={cx("card flex-1 p-3.5", isRec && "ring-2 ring-gold")}>
                  <div class="flex items-center gap-1.5">
                    <Badge tone={isRec ? "gold" : "ox"}>{info?.cefr}</Badge>
                    <span class="text-[11px] font-semibold text-muted">Band {info?.band}</span>
                    {isRec ? <span class="ml-auto text-[11px] font-bold text-gold-2">Mulai di sini</span> : null}
                  </div>
                  <p class="mt-1 text-[15px] font-semibold leading-snug text-ink">{p.title.replace(/^[^—]*—\s*/, "")}</p>
                  <div class="mt-2 flex items-center gap-2">
                    <ProgressBar value={pr.done} max={pr.total} color={complete ? "var(--color-ok)" : "var(--color-bar)"} h={6} />
                    <span class="shrink-0 text-xs tabular-nums text-muted">
                      {pr.done}/{pr.total}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {s.bookmarks.length ? (
        <>
          <SectionTitle>Ditandai · {s.bookmarks.length}</SectionTitle>
          <List>
            {s.bookmarks
              .map((c) => idx.lessons.find((x) => x.code === c))
              .filter((x) => !!x)
              .map((x) => (
                <Row
                  key={x.code}
                  href={`/lesson/${x.code}`}
                  icon={<IconBookmark size={20} filled />}
                  iconBg="bg-gold-soft"
                  iconColor="text-gold-2"
                  title={x.title}
                  subtitle={`${LEVEL_LABEL[x.level]} · ${SKILL_LABEL[x.skill]} · ${x.minutes} menit`}
                  done={s.lessons[x.code]?.done}
                />
              ))}
          </List>
        </>
      ) : null}

      <SectionTitle>Jalur pendamping</SectionTitle>
      <div class="grid grid-cols-2 gap-3">
        {extra.map((p) => {
          const pr = pathProgress(idx, s, p.code);
          return (
            <Card key={p.code} onClick={() => navigate(`/jalur/${p.code}`)} class="p-3.5">
              <div class="mb-2 grid h-10 w-10 place-items-center rounded-xl bg-gold-soft text-gold-2">
                {p.code.includes("STRATEGY") ? <IconGrad size={20} /> : <IconLayers size={20} />}
              </div>
              <p class="line-clamp-2 text-[14px] font-semibold leading-snug text-ink">{p.title}</p>
              <p class="mt-1 text-xs text-muted">
                {pr.done}/{pr.total} lesson
              </p>
            </Card>
          );
        })}
      </div>
    </TabPage>
  );
}
