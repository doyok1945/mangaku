import type { Metadata } from "next";
import Link from "next/link";

import { AdminPageHeader } from "@/components/admin/page-header";
import { updateReportStatusAction } from "@/actions/admin";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth";
import { getAdminReports } from "@/services/admin";
import { formatRelativeDate } from "@/lib/utils";
import { reportStatusLabels } from "@/lib/site";

export const metadata: Metadata = {
  title: "Laporan",
};

export default async function AdminReportsPage() {
  await requireAdmin();
  const reports = await getAdminReports();

  return (
    <div>
      <AdminPageHeader
        kicker="Komunitas"
        title="Laporan pembaca"
        description="Tinjau laporan komentar atau manga. Status laporan tidak menghapus konten secara otomatis."
      />

      {reports.length === 0 ? (
        <div className="mt-8 rounded-lg border border-dashed border-border px-6 py-12 text-center">
          <p className="font-display text-2xl font-semibold">Tidak ada laporan</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            Laporan dari pembaca akan muncul di sini.
          </p>
        </div>
      ) : (
        <ul className="mt-6 divide-y divide-border border-y border-border">
          {reports.map((report) => {
            const reporter =
              report.reporter?.full_name || report.reporter?.username || "Pembaca";
            return (
              <li key={report.id} className="py-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium">{report.reason}</p>
                      <Badge
                        variant={
                          report.status === "open"
                            ? "destructive"
                            : report.status === "reviewed"
                              ? "muted"
                              : "outline"
                        }
                      >
                        {reportStatusLabels[report.status]}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Dilaporkan oleh {reporter} · {formatRelativeDate(report.created_at)}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {report.status !== "reviewed" ? (
                      <form action={updateReportStatusAction}>
                        <input type="hidden" name="report_id" value={report.id} />
                        <input type="hidden" name="status" value="reviewed" />
                        <Button type="submit" variant="outline" size="sm">
                          Tandai ditinjau
                        </Button>
                      </form>
                    ) : null}
                    {report.status !== "dismissed" ? (
                      <form action={updateReportStatusAction}>
                        <input type="hidden" name="report_id" value={report.id} />
                        <input type="hidden" name="status" value="dismissed" />
                        <Button type="submit" variant="ghost" size="sm">
                          Tolak
                        </Button>
                      </form>
                    ) : null}
                    {report.status !== "open" ? (
                      <form action={updateReportStatusAction}>
                        <input type="hidden" name="report_id" value={report.id} />
                        <input type="hidden" name="status" value="open" />
                        <Button type="submit" variant="ghost" size="sm">
                          Buka kembali
                        </Button>
                      </form>
                    ) : null}
                  </div>
                </div>

                {report.details ? (
                  <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed">
                    {report.details}
                  </p>
                ) : null}

                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                  {report.manga ? (
                    <Link href={`/manga/${report.manga.slug}`} className="link-underline">
                      Manga: {report.manga.title}
                    </Link>
                  ) : null}
                  {report.commentContent ? (
                    <span className="max-w-full truncate">
                      Komentar: &ldquo;{report.commentContent.slice(0, 160)}&rdquo;
                    </span>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {reports.length >= 100 ? (
        <p className="mt-4 text-xs text-muted-foreground">
          Menampilkan 100 laporan terbaru. Laporan lama tetap tersimpan.
        </p>
      ) : null}
    </div>
  );
}
