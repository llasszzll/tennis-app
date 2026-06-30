"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faSpinner, faCircleCheck, faUserPlus } from "@fortawesome/free-solid-svg-icons";
import { toast } from "sonner";

interface InviteModalProps {
  open: boolean;
  onClose: () => void;
}

export function InviteModal({ open, onClose }: InviteModalProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  function handleClose() {
    setName("");
    setEmail("");
    setSent(false);
    onClose();
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      toast.error("Name and email are required");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/players/invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ opponentName: name.trim(), opponentEmail: email.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok && res.status !== 409) {
        throw new Error(data.error || "Failed to send invite");
      }
      if (res.status === 409) {
        toast.info(data.error);
        return;
      }
      setSent(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) handleClose(); }}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-tennis-50 text-tennis-600 dark:bg-tennis-950 dark:text-tennis-400">
            <FontAwesomeIcon icon={faUserPlus} className="h-5 w-5" />
          </div>
          <DialogTitle>Invite a Player</DialogTitle>
          <DialogDescription>
            Send your opponent an invite link so they can join TennisScore and track their stats.
          </DialogDescription>
        </DialogHeader>

        {sent ? (
          <div className="mt-2 flex flex-col items-center gap-3 py-4 text-center">
            <FontAwesomeIcon icon={faCircleCheck} className="h-10 w-10 text-tennis-500" />
            <p className="text-sm font-semibold text-gray-900 dark:text-white">Invite sent!</p>
            <p className="text-xs text-gray-500">
              An invitation has been sent to <span className="font-semibold">{email}</span>.
            </p>
            <Button onClick={handleClose} className="mt-2 rounded-lg bg-tennis-600 hover:bg-tennis-700">
              Done
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-2 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="inviteName" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Opponent&apos;s name
              </Label>
              <Input
                id="inviteName"
                placeholder="John Doe"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="off"
                className="h-10 border-gray-200 dark:border-gray-700"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="inviteEmail" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Opponent&apos;s email
              </Label>
              <Input
                id="inviteEmail"
                type="email"
                placeholder="opponent@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="off"
                className="h-10 border-gray-200 dark:border-gray-700"
              />
            </div>
            <div className="flex gap-2 pt-1">
              <Button type="button" variant="outline" onClick={handleClose} className="flex-1">
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={loading || !name.trim() || !email.trim()}
                className="flex-1 gap-2 rounded-lg bg-tennis-600 font-semibold hover:bg-tennis-700"
              >
                {loading && <FontAwesomeIcon icon={faSpinner} className="h-4 w-4 animate-spin" />}
                Send Invite
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
