"use client";

import { useSession, signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faSpinner, faUser, faLock, faTriangleExclamation } from "@fortawesome/free-solid-svg-icons";
import { toast } from "sonner";

export default function SettingsPage() {
  const { data: session, status, update } = useSession();
  const router = useRouter();

  const [profileName, setProfileName] = useState("");
  const [profileSurname, setProfileSurname] = useState("");
  const [profileLoading, setProfileLoading] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordLoading, setPasswordLoading] = useState(false);

  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState("");
  const [deleteLoading, setDeleteLoading] = useState(false);

  useEffect(() => {
    if (status === "unauthenticated") router.push("/auth/login");
  }, [status, router]);

  useEffect(() => {
    if (session?.user?.name) {
      const parts = session.user.name.split(" ");
      setProfileName(parts[0] ?? "");
      setProfileSurname(parts.slice(1).join(" ") ?? "");
    }
  }, [session]);

  if (status === "loading") {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <FontAwesomeIcon icon={faSpinner} className="h-8 w-8 animate-spin text-tennis-600" />
      </div>
    );
  }

  if (!session) return null;

  async function handleProfileSave(e: React.FormEvent) {
    e.preventDefault();
    if (!profileName.trim() || !profileSurname.trim()) {
      toast.error("Name and surname are required");
      return;
    }
    setProfileLoading(true);
    try {
      const res = await fetch("/api/user", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: profileName.trim(), surname: profileSurname.trim() }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || "Failed to update profile");
      }
      await update({ name: `${profileName.trim()} ${profileSurname.trim()}` });
      toast.success("Profile updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setProfileLoading(false);
    }
  }

  async function handlePasswordChange(e: React.FormEvent) {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error("Passwords don't match");
      return;
    }
    if (newPassword.length < 6) {
      toast.error("New password must be at least 6 characters");
      return;
    }
    setPasswordLoading(true);
    try {
      const res = await fetch("/api/user/password", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || "Failed to change password");
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast.success("Password changed successfully");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setPasswordLoading(false);
    }
  }

  async function handleDeleteAccount() {
    setDeleteLoading(true);
    try {
      const res = await fetch("/api/user", { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete account");
      await signOut({ callbackUrl: "/" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
      setDeleteLoading(false);
    }
  }

  return (
    <div className="min-h-[calc(100vh-60px)] bg-gray-50 px-4 py-8 dark:bg-[#050f0a] sm:px-6">
      <div className="mx-auto max-w-2xl space-y-8">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-gray-900 dark:text-white">Settings</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Manage your account preferences</p>
        </div>

        {/* Profile section */}
        <section className="rounded-2xl border border-gray-100 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center gap-3 border-b border-gray-100 px-6 py-4 dark:border-gray-800">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-tennis-50 text-tennis-600 dark:bg-tennis-950 dark:text-tennis-400">
              <FontAwesomeIcon icon={faUser} className="h-4 w-4" />
            </div>
            <h2 className="text-sm font-bold text-gray-900 dark:text-white">Profile</h2>
          </div>
          <form onSubmit={handleProfileSave} className="space-y-4 p-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="profileName" className="text-sm font-medium text-gray-700 dark:text-gray-300">First name</Label>
                <Input
                  id="profileName"
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  autoComplete="given-name"
                  className="h-10 border-gray-200 dark:border-gray-700"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="profileSurname" className="text-sm font-medium text-gray-700 dark:text-gray-300">Last name</Label>
                <Input
                  id="profileSurname"
                  value={profileSurname}
                  onChange={(e) => setProfileSurname(e.target.value)}
                  autoComplete="family-name"
                  className="h-10 border-gray-200 dark:border-gray-700"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-sm font-medium text-gray-700 dark:text-gray-300">Email</Label>
              <Input value={session.user?.email ?? ""} disabled className="h-10 bg-gray-50 dark:bg-gray-800" />
              <p className="text-xs text-gray-400">Email cannot be changed</p>
            </div>
            <div className="flex justify-end">
              <Button
                type="submit"
                disabled={profileLoading}
                className="gap-2 rounded-lg bg-tennis-600 font-semibold hover:bg-tennis-700"
              >
                {profileLoading && <FontAwesomeIcon icon={faSpinner} className="h-4 w-4 animate-spin" />}
                Save Changes
              </Button>
            </div>
          </form>
        </section>

        {/* Security section */}
        <section className="rounded-2xl border border-gray-100 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center gap-3 border-b border-gray-100 px-6 py-4 dark:border-gray-800">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-400">
              <FontAwesomeIcon icon={faLock} className="h-4 w-4" />
            </div>
            <h2 className="text-sm font-bold text-gray-900 dark:text-white">Security</h2>
          </div>
          <form onSubmit={handlePasswordChange} className="space-y-4 p-6">
            <div className="space-y-1.5">
              <Label htmlFor="currentPassword" className="text-sm font-medium text-gray-700 dark:text-gray-300">Current password</Label>
              <Input
                id="currentPassword"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                autoComplete="current-password"
                className="h-10 border-gray-200 dark:border-gray-700"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="newPassword" className="text-sm font-medium text-gray-700 dark:text-gray-300">New password</Label>
              <Input
                id="newPassword"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                autoComplete="new-password"
                placeholder="Min. 6 characters"
                className="h-10 border-gray-200 dark:border-gray-700"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="confirmPassword" className="text-sm font-medium text-gray-700 dark:text-gray-300">Confirm new password</Label>
              <Input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                className="h-10 border-gray-200 dark:border-gray-700"
              />
            </div>
            <div className="flex justify-end">
              <Button
                type="submit"
                disabled={passwordLoading || !currentPassword || !newPassword || !confirmPassword}
                variant="outline"
                className="gap-2 rounded-lg font-semibold"
              >
                {passwordLoading && <FontAwesomeIcon icon={faSpinner} className="h-4 w-4 animate-spin" />}
                Change Password
              </Button>
            </div>
          </form>
        </section>

        {/* Danger zone */}
        <section className="rounded-2xl border border-red-100 bg-white shadow-sm dark:border-red-900/30 dark:bg-gray-900">
          <div className="flex items-center gap-3 border-b border-red-100 px-6 py-4 dark:border-red-900/30">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-50 text-red-500 dark:bg-red-950/50">
              <FontAwesomeIcon icon={faTriangleExclamation} className="h-4 w-4" />
            </div>
            <h2 className="text-sm font-bold text-gray-900 dark:text-white">Danger Zone</h2>
          </div>
          <div className="flex items-center justify-between p-6">
            <div>
              <p className="text-sm font-semibold text-gray-900 dark:text-white">Delete account</p>
              <p className="text-xs text-gray-400">Permanently deletes your account and player data. Match history is preserved.</p>
            </div>
            <Button
              variant="outline"
              onClick={() => setShowDeleteDialog(true)}
              className="shrink-0 border-red-200 text-red-500 hover:bg-red-50 hover:text-red-600 dark:border-red-800 dark:hover:bg-red-950/50"
            >
              Delete Account
            </Button>
          </div>
        </section>
      </div>

      {/* Delete confirmation dialog */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete account?</DialogTitle>
            <DialogDescription>
              This action cannot be undone. Your account and player records will be permanently deleted. Match history will remain but will no longer be linked to you.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-2 space-y-3">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Type <strong className="text-gray-900 dark:text-white">DELETE</strong> to confirm:
            </p>
            <Input
              value={deleteConfirm}
              onChange={(e) => setDeleteConfirm(e.target.value)}
              placeholder="DELETE"
              className="border-gray-200 dark:border-gray-700"
            />
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => { setShowDeleteDialog(false); setDeleteConfirm(""); }}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                disabled={deleteConfirm !== "DELETE" || deleteLoading}
                onClick={handleDeleteAccount}
                className="flex-1 gap-2 bg-red-500 text-white hover:bg-red-600"
              >
                {deleteLoading && <FontAwesomeIcon icon={faSpinner} className="h-4 w-4 animate-spin" />}
                Delete Account
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
