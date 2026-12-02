// src/components/settings/InviteMemberModal.tsx
"use client";

import React, { useState } from "react";
import { toast } from "sonner";
import { Modal } from "@/components/common/Modal";
import { useAuthStore } from "@/stores/authStore";
import { UserRole } from "@/lib/types/database";

interface InviteMemberModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function InviteMemberModal({ isOpen, onClose }: InviteMemberModalProps) {
  const { inviteMember } = useAuthStore();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<UserRole>("member");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;

    setIsSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    const res = await inviteMember(email.trim(), role);
    if (!res.success) {
      const msg = res.error || "Failed to invite teammate";
      setErrorMsg(msg);
      toast.error(msg);
    } else {
      const msg = res.message || "Invitation sent! Teammate can now sign in.";
      setSuccessMsg(msg);
      toast.success(msg);
      setEmail("");
      setTimeout(() => {
        onClose();
        setSuccessMsg(null);
      }, 1200);
    }
    setIsSubmitting(false);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Invite New Teammate"
      description="Add an email to team_members. Upon first sign in with this email, the user is linked automatically."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {errorMsg && (
          <div className="p-2.5 bg-red-950/40 border border-red-800/60 rounded text-xs text-red-200">
            {errorMsg}
          </div>
        )}
        {successMsg && (
          <div className="p-2.5 bg-brand-teal-surface border border-brand-teal/40 rounded text-xs text-brand-teal-text">
            {successMsg}
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">
            Teammate Email Address *
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="colleague@agency.com"
            className="w-full bg-surface-elevated border border-border rounded px-3 py-2 text-xs text-foreground focus:outline-none focus:border-brand-teal"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">
            Workspace Role
          </label>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as UserRole)}
            className="w-full bg-surface-elevated border border-border rounded px-3 py-2 text-xs text-foreground focus:outline-none focus:border-brand-teal capitalize"
          >
            <option value="member">Member (Can create, edit tasks, goals & resources)</option>
            <option value="admin">Admin (Full workspace control, manage roles & remove members)</option>
            <option value="client_viewer">Client Viewer (Read-only access to shared projects)</option>
          </select>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded text-xs text-muted-foreground hover:bg-surface-elevated"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-4 py-1.5 rounded text-xs bg-brand-teal hover:bg-brand-teal-muted text-black font-medium disabled:opacity-50"
          >
            {isSubmitting ? "Inviting..." : "Send Invitation"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
