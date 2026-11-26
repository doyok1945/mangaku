import type { Metadata } from "next";

import { AdminPageHeader } from "@/components/admin/page-header";
import { UserRoleForm } from "@/components/admin/user-role-form";
import { Pagination } from "@/components/pagination";
import { Badge } from "@/components/ui/badge";
import { requireAdmin } from "@/lib/auth";
import { getAdminUsers } from "@/services/admin";
import { formatDate, formatRelativeDate } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Pengguna",
};

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const session = await requireAdmin();
  const params = await searchParams;
  const page = Math.max(Number(params.page ?? 1) || 1, 1);
  const { users, total } = await getAdminUsers(page);

  const totalPages = Math.ceil(total / 50);

  return (
    <div>
      <AdminPageHeader
        kicker="Komunitas"
        title="Kelola pengguna"
        description="Ubah role pembaca menjadi admin. Role admin hanya dapat diubah dari dashboard dan backend memvalidasi setiap permintaan."
      />

      <p className="mt-4 text-sm text-muted-foreground">{total} akun terdaftar</p>

      <ul className="mt-4 divide-y divide-border border-y border-border">
        {users.map((user) => {
          const name = user.full_name?.trim() || user.username;
          const isSelf = session.user.id === user.id;
          return (
            <li key={user.id} className="py-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium">{name}</p>
                    <p className="text-xs text-muted-foreground">@{user.username}</p>
                    <Badge variant={user.role === "admin" ? "default" : "muted"}>
                      {user.role === "admin" ? "Admin" : "Pembaca"}
                    </Badge>
                    {isSelf ? <Badge variant="outline">Akun Anda</Badge> : null}
                  </div>
                  <p className="mt-1 break-all text-sm text-muted-foreground">
                    {user.email ?? "Email tidak tersedia"}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Bergabung {formatDate(user.created_at, false)}
                    {" · "}
                    {user.lastSignInAt
                      ? `Terakhir masuk ${formatRelativeDate(user.lastSignInAt)}`
                      : "Belum pernah masuk"}
                  </p>
                </div>
                <UserRoleForm
                  userId={user.id}
                  role={user.role}
                  disabled={isSelf}
                  label={name}
                />
              </div>
            </li>
          );
        })}
      </ul>

      <Pagination
        currentPage={page}
        totalPages={totalPages}
        pathname="/admin/users"
        params={{}}
      />
    </div>
  );
}
