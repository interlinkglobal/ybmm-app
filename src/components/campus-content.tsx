import { AppShell, PageHeader } from "./app-shell";
import { card, QueryState, secondary } from "./campus-ui";
import { contentPages, useCampusContent } from "@/lib/campus";
import type { CampusContent, ContentPage } from "@/lib/campus-types";

function PdfActions({ entry }: { entry: CampusContent }) {
  const url = `/api/campus-document/${entry.id}`;
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      <a
        className={secondary}
        href={url}
        target="_blank"
        rel="noopener noreferrer"
      >
        Open PDF
      </a>
      <a
        className={secondary}
        href={url + "?download"}
        download={entry.title + ".pdf"}
      >
        Download PDF
      </a>
    </div>
  );
}

export function ContentScreen({ page }: { page: ContentPage }) {
  const entries = useCampusContent(page);
  return (
    <AppShell>
      <PageHeader title={contentPages[page]} />
      <QueryState
        pending={entries.isPending}
        error={entries.isError}
        empty={!entries.data?.length}
        retry={() => void entries.refetch()}
      />
      <div className="grid gap-3">
        {entries.data?.map((entry) => (
          <article key={entry.id} className={card}>
            <h2 className="text-lg font-bold">{entry.title}</h2>
            {page === "leadership" && (
              <div className="mt-2 text-sm">
                <p>
                  {entry.role} · {entry.area}
                </p>
                <p className="break-words">{entry.contact}</p>
              </div>
            )}
            {entry.starts_at && (
              <time dateTime={entry.starts_at} className="text-sm">
                {new Date(entry.starts_at).toLocaleString("en-ZA", {
                  timeZone: "Africa/Johannesburg",
                })}
              </time>
            )}
            {entry.body && (
              <p className="mt-2 whitespace-pre-wrap break-words text-sm">
                {entry.body}
              </p>
            )}
            {page === "documents" && <PdfActions entry={entry} />}
          </article>
        ))}
      </div>
    </AppShell>
  );
}
