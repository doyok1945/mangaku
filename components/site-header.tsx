import { getAvatarUrl, getCurrentUser } from "@/lib/auth";
import { getUnreadNotificationCount } from "@/services/notifications";
import { HeaderClient, type HeaderUser } from "@/components/header-client";

export async function SiteHeader() {
  const session = await getCurrentUser();

  let user: HeaderUser = null;
  let unreadCount = 0;

  if (session) {
    const [avatarUrl, unread] = await Promise.all([
      getAvatarUrl(session.profile?.avatar_url ?? null),
      getUnreadNotificationCount(session.user.id),
    ]);

    user = {
      username: session.profile?.username ?? "pembaca",
      fullName: session.profile?.full_name ?? null,
      role: session.profile?.role ?? "user",
      avatarUrl,
    };
    unreadCount = unread;
  }

  return <HeaderClient user={user} unreadCount={unreadCount} />;
}
