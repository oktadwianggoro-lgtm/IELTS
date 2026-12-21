import Link from "next/link";

export function PackBreadcrumb({
  label,
  pack,
  current,
}: {
  label: string;
  pack?: { code: string; title: string };
  current: string;
}) {
  return (
    <nav
      aria-label={label}
      className="text-muted-foreground flex flex-wrap items-center gap-1 text-xs"
    >
      <Link href="/tryout" className="hover:underline">
        Tryout IELTS
      </Link>
      <span aria-hidden>/</span>
      {pack ? (
        <>
          <Link href={`/tryout/paket/${pack.code}`} className="hover:underline">
            {pack.title}
          </Link>
          <span aria-hidden>/</span>
        </>
      ) : null}
      <span>{current}</span>
    </nav>
  );
}
