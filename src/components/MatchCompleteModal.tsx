"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faTrophy,
  faPaperPlane,
  faGauge,
  faCircleCheck,
  faSpinner,
  faEnvelope,
} from "@fortawesome/free-solid-svg-icons";
import { toast } from "sonner";

interface MatchCompleteModalProps {
  open: boolean;
  onClose: () => void;
  winnerName: string;
  team1Sets: number;
  team2Sets: number;
  sets: Array<{
    setNumber: number;
    team1Games: number;
    team2Games: number;
  }>;
  matchId: string;
}

export function MatchCompleteModal({
  open,
  winnerName,
  team1Sets,
  team2Sets,
  sets,
  matchId,
  onClose,
}: MatchCompleteModalProps) {
  const router = useRouter();
  const [opponentEmail, setOpponentEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSendEmail() {
    if (!opponentEmail || !opponentEmail.includes("@")) {
      toast.error("Please enter a valid email address");
      return;
    }

    setSending(true);
    try {
      const res = await fetch(`/api/matches/${matchId}/send-score`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ opponentEmail }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Failed to send email");
      }

      setSent(true);
      toast.success("Score sent to opponent!");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to send email"
      );
    } finally {
      setSending(false);
    }
  }

  function handleGoToDashboard() {
    router.push("/dashboard");
  }

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => { if (!nextOpen) onClose(); }}>
      <DialogContent className="w-full max-w-md border-[3px] border-[#05060f] shadow-[0.25rem_0.25rem_#05060f] p-0 gap-0 sm:max-w-md">
        <div className="bg-[#00ffa0] px-6 py-5 border-b-[3px] border-[#05060f]">
          <DialogHeader className="p-0">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg border-[3px] border-[#05060f] bg-white">
                <FontAwesomeIcon icon={faTrophy} className="h-5 w-5 text-[#05060f]" />
              </div>
              <div>
                <DialogTitle className="text-lg font-black uppercase tracking-tight text-[#05060f]">
                  Match Complete
                </DialogTitle>
                <DialogDescription className="text-xs font-bold text-[#05060f]/60">
                  Final result
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
        </div>

        <div className="px-6 py-5 space-y-5">
          <div className="text-center">
            <p className="text-xs font-black uppercase tracking-widest text-[#05060f]/50 mb-1">
              Winner
            </p>
            <p className="text-2xl font-black text-[#05060f]">
              {winnerName}
            </p>
            <p className="text-sm font-bold text-[#05060f]/60 mt-1">
              {team1Sets} - {team2Sets} in sets
            </p>
          </div>

          <div className="border-t-[3px] border-[#05060f]/10 pt-4">
            <p className="text-[10px] font-black uppercase tracking-widest text-[#05060f]/50 mb-2">
              Set Scores
            </p>
            <div className="space-y-1.5">
              {sets.map((set) => {
                const t1Won = set.team1Games > set.team2Games;
                return (
                  <div
                    key={set.setNumber}
                    className="flex items-center justify-between rounded-lg border-[2px] border-[#05060f]/10 bg-white px-4 py-2"
                  >
                    <span className="text-xs font-bold text-[#05060f]/50 w-12">
                      Set {set.setNumber}
                    </span>
                    <div className="flex items-center gap-3">
                      <span
                        className={`text-base font-black ${
                          t1Won ? "text-[#00ffa0]" : "text-[#05060f]"
                        }`}
                      >
                        {set.team1Games}
                      </span>
                      <span className="text-xs font-bold text-[#05060f]/30">
                        —
                      </span>
                      <span
                        className={`text-base font-black ${
                          !t1Won ? "text-[#00ffa0]" : "text-[#05060f]"
                        }`}
                      >
                        {set.team2Games}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="border-t-[3px] border-[#05060f]/10 pt-4">
            <p className="text-[10px] font-black uppercase tracking-widest text-[#05060f]/50 mb-2 flex items-center gap-1.5">
              <FontAwesomeIcon icon={faEnvelope} className="h-3 w-3" />
              Send score to opponent
            </p>
            {sent ? (
              <div className="flex items-center gap-2 rounded-lg border-[2px] border-[#00ffa0] bg-[#00ffa0]/10 px-4 py-3">
                <FontAwesomeIcon icon={faCircleCheck} className="h-5 w-5 text-[#00ffa0]" />
                <span className="text-sm font-bold text-[#05060f]">
                  Score sent successfully!
                </span>
              </div>
            ) : (
              <div className="flex gap-2">
                <Input
                  type="email"
                  placeholder="opponent@example.com"
                  value={opponentEmail}
                  onChange={(e) => setOpponentEmail(e.target.value)}
                  className="flex-1 border-[2px] border-[#05060f]/20 text-sm font-bold placeholder:text-[#05060f]/30"
                />
                <Button
                  size="sm"
                  disabled={sending}
                  onClick={handleSendEmail}
                  className="border-[2px] border-[#05060f] bg-[#00ffa0] text-[#05060f] font-black text-xs hover:bg-[#00e090] active:translate-x-[0.1rem] active:translate-y-[0.1rem] active:shadow-none"
                >
                  {sending ? (
                    <FontAwesomeIcon icon={faSpinner} className="h-4 w-4 animate-spin" />
                  ) : (
                    <FontAwesomeIcon icon={faPaperPlane} className="h-4 w-4" />
                  )}
                  Send
                </Button>
              </div>
            )}
          </div>
        </div>

        <DialogFooter className="border-t-[3px] border-[#05060f]/10 bg-white p-4 rounded-b-xl m-0">
          <div className="flex w-full gap-2">
            <Button
              variant="outline"
              onClick={onClose}
              className="flex-1 border-[2px] border-[#05060f] font-bold text-xs text-[#05060f]"
            >
              Close
            </Button>
            <Button
              onClick={handleGoToDashboard}
              className="flex-1 gap-1.5 border-[2px] border-[#05060f] bg-[#05060f] text-white font-black text-xs hover:bg-[#05060f]/90"
            >
              <FontAwesomeIcon icon={faGauge} className="h-4 w-4" />
              Dashboard
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
