import type { Metadata } from "next";
import Link from "next/link";
import { Bell, Check } from "@phosphor-icons/react/dist/ssr";

import { ConfigNotice } from "@/components/config-notice";
import { EmptyState } from "@/components/empty-state";
import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/actions/library";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { chapterPath, formatChapterNumber, formatRelativeDate } from "@/lib/utils";
import { getNotifications, getUnreadNotificationCount } from "@/services/notifications";

export const metadata: Metadata = {
  title: "Notifikasi",
  description: "Pemberitahuan chapter baru dari judul yang ada di perpustakaan Anda.",
};

export default async function NotificationsPage() {
  if (!isSupabaseConfigured) return <ConfigNotice />;

  const session = await requireUser("/notifications");
  const [notifications, unread] = await Promise.all([
    getNotifications(session.user.id),
    getUnreadNotificationCount(session.user.id),
  ]);

  return (
    <div className="container-page py-10 sm:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <span className="h-px w-7 bg-primary" aria-hidden="true" />
            Pemberitahuan
          </p>
          <h1 className="mt-3 font-display text-4xl font-semibold leading-tight sm:text-5xl">
            Notifikasi
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Chapter baru dari judul yang Anda simpan. Notifikasi dibuat saat chapter diterbitkan.
          </p>
        </div>
        {unread > 0 ? (
          <form action={markAllNotificationsReadAction}>
            <Button type="submit" variant="outline" size="sm">
              <Check className="size-4" aria-hidden="true" />
              Tandai semua dibaca
            </Button>
          </form>
        ) : null}
      </div>

      {notifications.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            title="Belum ada notifikasi"
            description="Simpan judul ke perpustakaan. Saat chapter baru diterbitkan, pemberitahuannya akan muncul di sini."
            actionHref="/explore"
            actionLabel="Jelajahi katalog"
          />
        </div>
      ) : (
        <ul className="mt-7 divide-y divide-border border-y border-border">
          {notifications.map((notification) => {
            const href =
              notification.manga && notification.chapter
                ? chapterPath(notification.manga.slug, notification.chapter.chapter_number)
                : notification.manga
                  ? `/manga/${notification.manga.slug}`
                  : "/notifications";

            return (
              <li key={notification.id} className="py-4">
                <div className="flex gap-3">
                  <div
                    className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground"
                    aria-hidden="true"
                  >
                    <Bell className="size-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link href={href} className="font-medium hover:text-primary">
                        {notification.title}
                      </Link>
                      {!notification.is_read ? <Badge>Baru</Badge> : null}
                      <time
                        dateTime={notification.created_at}
                        className="text-xs text-muted-foreground"
                      >
                        {formatRelativeDate(notification.created_at)}
                      </time>
                    </div>
                    {notification.body ? (
                      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                        {notification.body}
                      </p>
                    ) : null}
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      {notification.manga ? (
                        <Link
                          href={href}
                          className="inline-flex min-h-11 items-center text-xs font-medium text-primary link-underline"
                        >
                          {notification.chapter
                            ? `Baca chapter ${formatChapterNumber(notification.chapter.chapter_number)}`
                            : "Buka detail manga"}
                        </Link>
                      ) : null}
                      {!notification.is_read ? (
                        <form action={markNotificationReadAction}>
                          <input type="hidden" name="notification_id" value={notification.id} />
                          <Button type="submit" variant="ghost" size="sm">
                            Tandai dibaca
                          </Button>
                        </form>
                      ) : null}
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {notifications.length >= 50 ? (
        <p className="mt-5 text-xs text-muted-foreground">
          Menampilkan 50 notifikasi terbaru. Notifikasi lama tetap tersimpan.
        </p>
      ) : null}
    </div>
  );
}
