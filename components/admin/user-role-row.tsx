"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { changeUserRoleAction } from "@/app/(admin)/admin/users/actions";
import type { Role } from "@prisma/client";
import { useTr } from "@/lib/i18n/locale-provider";

const ROLES: Role[] = ["STUDENT", "TEACHER", "ADMIN"];

export function UserRoleRow({
  user,
  isSelf,
}: {
  user: { id: string; name: string | null; email: string; role: Role; emailVerified: Date | null };
  isSelf: boolean;
}) {
  const tr = useTr();
  const ROLE_LABEL: Record<Role, string> = {
    STUDENT: tr("Siswa", "Student"),
    TEACHER: tr("Guru", "Teacher"),
    ADMIN: "Admin",
  };
  const [role, setRole] = useState(user.role);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleChange(next: string | null) {
    if (!next) return;
    const newRole = next as Role;
    const previous = role;
    setRole(newRole);
    setSaving(true);
    setError(null);
    changeUserRoleAction(user.id, newRole)
      .then((result) => {
        if (result?.error) {
          setError(result.error);
          setRole(previous);
        }
      })
      .finally(() => setSaving(false));
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
      <div className="min-w-0">
        <p className="truncate font-medium">{user.name ?? "—"}</p>
        <p className="text-muted-foreground truncate text-xs">{user.email}</p>
        {error ? <p className="text-destructive text-xs">{error}</p> : null}
      </div>
      <div className="flex items-center gap-2">
        {!user.emailVerified ? (
          <Badge variant="outline" className="text-xs">
            {tr("Belum verifikasi", "Unverified")}
          </Badge>
        ) : null}
        {isSelf ? (
          <Badge variant="secondary">
            {ROLE_LABEL[role]} ({tr("Anda", "you")})
          </Badge>
        ) : (
          <Select value={role} onValueChange={handleChange} disabled={saving}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ROLES.map((r) => (
                <SelectItem key={r} value={r}>
                  {ROLE_LABEL[r]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>
    </div>
  );
}
