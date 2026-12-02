// src/components/settings/TeamMembersTable.tsx
"use client";

import React from "react";
import { toast } from "sonner";
import { useAuthStore } from "@/stores/authStore";
import { Avatar } from "@/components/common/Avatar";
import { Badge } from "@/components/common/Badge";
import { Tooltip } from "@/components/common/Tooltip";
import { formatDate } from "@/lib/utils";
import { UserRole } from "@/lib/types/database";
import { Trash2, Shield, UserCheck, Eye, Mail } from "lucide-react";

export function TeamMembersTable() {
  const { teamMembers, membership, user, updateMemberRole, removeMember } = useAuthStore();
  const isAdmin = membership?.role === "admin";

  const handleRoleChange = async (memberId: string, newRole: UserRole) => {
    if (!isAdmin) return;
    const res = await updateMemberRole(memberId, newRole);
    if (!res.success) {
      toast.error(res.error || "Failed to update role");
    } else {
      toast.success(`Role updated to ${newRole.replace("_", " ")}`);
    }
  };

  const handleRemove = async (memberId: string, memberEmail: string) => {
    if (!isAdmin) return;
    if (confirm(`Are you sure you want to remove ${memberEmail} from the workspace?`)) {
      const res = await removeMember(memberId);
      if (!res.success) {
        toast.error(res.error || "Failed to remove member");
      } else {
        toast.success(`Removed ${memberEmail}`);
      }
    }
  };

  return (
    <div className="bg-surface border border-border rounded-lg overflow-hidden">
      <div className="p-4 border-b border-border">
        <h3 className="text-sm font-semibold text-foreground">Workspace Members & Permissions</h3>
        <p className="text-xs text-muted-foreground mt-0.5">
          Admins can change roles or remove members. Changes take effect instantly in database RLS.
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-border/80 bg-surface-subtle text-muted-foreground">
              <th className="py-2.5 px-4 font-medium">Teammate</th>
              <th className="py-2.5 px-4 font-medium">Email</th>
              <th className="py-2.5 px-4 font-medium">Status</th>
              <th className="py-2.5 px-4 font-medium">Role</th>
              <th className="py-2.5 px-4 font-medium">Joined / Invited</th>
              {isAdmin && <th className="py-2.5 px-4 font-medium text-right">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/40">
            {teamMembers.map((member) => {
              const name = member.profile?.full_name || member.email.split("@")[0];
              const isCurrentUser = member.user_id === user?.id;

              return (
                <tr key={member.id} className="hover:bg-surface-elevated/40 transition-colors">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={name} src={member.profile?.avatar_url} size="xs" />
                      <div>
                        <p className="font-medium text-foreground">
                          {name} {isCurrentUser && <span className="text-[10px] text-brand-teal">(You)</span>}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="py-3 px-4 font-mono text-muted-foreground">
                    {member.email}
                  </td>

                  <td className="py-3 px-4">
                    {member.status === "active" ? (
                      <Badge variant="teal" size="sm">
                        Active
                      </Badge>
                    ) : (
                      <Badge variant="amber" size="sm" className="flex items-center gap-1 w-fit">
                        <Mail className="w-2.5 h-2.5" /> Pending Invite
                      </Badge>
                    )}
                  </td>

                  <td className="py-3 px-4">
                    {isAdmin && !isCurrentUser ? (
                      <select
                        value={member.role}
                        onChange={(e) => handleRoleChange(member.id, e.target.value as UserRole)}
                        className="bg-surface-elevated border border-border rounded px-2 py-1 text-xs text-foreground focus:outline-none focus:border-brand-teal capitalize"
                      >
                        <option value="admin">Admin</option>
                        <option value="member">Member</option>
                        <option value="client_viewer">Client Viewer</option>
                      </select>
                    ) : (
                      <Badge
                        variant={member.role === "admin" ? "teal" : member.role === "member" ? "violet" : "amber"}
                        size="sm"
                        className="capitalize"
                      >
                        {member.role === "admin" && <Shield className="w-2.5 h-2.5 mr-1 inline" />}
                        {member.role === "member" && <UserCheck className="w-2.5 h-2.5 mr-1 inline" />}
                        {member.role === "client_viewer" && <Eye className="w-2.5 h-2.5 mr-1 inline" />}
                        {member.role.replace("_", " ")}
                      </Badge>
                    )}
                  </td>

                  <td className="py-3 px-4 font-mono text-muted-foreground text-[11px]">
                    {formatDate(member.created_at)}
                  </td>

                  {isAdmin && (
                    <td className="py-3 px-4 text-right">
                      {!isCurrentUser && (
                        <Tooltip label="Remove from team">
                          <button
                            type="button"
                            onClick={() => handleRemove(member.id, member.email)}
                            aria-label={`Remove ${member.email} from team`}
                            className="min-w-[32px] min-h-[32px] inline-flex items-center justify-center hover:bg-surface rounded text-muted-foreground hover:text-red-400 motion-fast focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-teal"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </Tooltip>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
