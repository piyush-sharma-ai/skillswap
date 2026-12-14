import { useState } from 'react';
import { CheckCircle2, Moon, RotateCcw, ShieldCheck, Sun, Users } from 'lucide-react';
import { Button } from '../components/common/Button';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { MemberAvatar } from '../components/common/MemberAvatar';
import {
  CANCELLATION_FULL_REFUND_HOURS,
  MAX_ACTIVE_BOOKINGS,
  MY_NAME,
  ROLL_NUMBER,
  STARTING_CREDITS,
} from '../config/appConfig';
import { useApp } from '../hooks/useApp';
import { getBalance } from '../services/walletService';

export function Settings() {
  const { state, currentMember, switchMember, toggleDarkMode, resetDemoData } =
    useApp();
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  return (
    <div className="space-y-6">
      {/* Demo Member Switcher */}
      <section className="surface-card rounded-2xl p-5 sm:p-6">
        <div className="flex items-center gap-2.5 border-b border-[#E8EAF1] pb-4 dark:border-[#24283B]">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEECFD] text-[#5546E8] dark:bg-[#231F4E] dark:text-[#A59FF8]">
            <Users className="h-4.5 w-4.5" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-bold text-[#171827] dark:text-[#F4F5FA]">
              Demo Members (Shared Platform State)
            </h2>
            <p className="text-xs text-[#74778A] dark:text-[#9498B0]">
              Switch profiles anytime to test both learner booking and mentor completion workflows.
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {state.members.map((member) => {
            const isSelected = member.id === currentMember.id;
            const balance = getBalance(state, member.id);
            return (
              <button
                key={member.id}
                type="button"
                onClick={() => switchMember(member.id)}
                className={`flex items-start gap-3 rounded-xl border p-4 text-left transition-all cursor-pointer ${
                  isSelected
                    ? 'border-[#5546E8] bg-[#EEECFD]/60 ring-2 ring-[#5546E8]/15 dark:border-[#5546E8] dark:bg-[#231F4E]/60'
                    : 'border-[#E8EAF1] bg-[#F7F8FC]/60 hover:border-[#D4D8E6] hover:bg-white dark:border-[#24283B] dark:bg-[#0F111A] dark:hover:bg-[#191C2B]'
                }`}
              >
                <MemberAvatar
                  initials={member.avatar}
                  memberId={member.id}
                  size="md"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-bold text-[#171827] dark:text-[#F4F5FA]">
                      {member.name}
                    </p>
                    {isSelected && (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#5546E8] dark:text-[#A59FF8]" />
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-[#74778A] dark:text-[#9498B0]">
                    {member.role}
                  </p>
                  <p className="mt-2 inline-flex rounded-md bg-[#E8F7F2] px-2 py-0.5 font-mono text-[11px] font-bold text-[#0B7D61] tabular-nums dark:bg-[#103028] dark:text-[#6EE7C7]">
                    Balance: {balance} credits
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Appearance & Reset Demo */}
      <section className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="surface-card rounded-2xl p-5 sm:p-6">
          <h2 className="text-sm sm:text-base font-bold text-[#171827] dark:text-[#F4F5FA]">
            Appearance
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[#74778A] dark:text-[#9498B0]">
            Toggle between crisp daylight mode and low-glare dark mode. Preference is saved to LocalStorage.
          </p>
          <div className="mt-4">
            <Button variant="outline" onClick={toggleDarkMode}>
              {state.darkMode ? (
                <>
                  <Sun className="h-4 w-4 text-[#F59E0B]" />
                  Switch to Light Mode
                </>
              ) : (
                <>
                  <Moon className="h-4 w-4 text-[#5546E8]" />
                  Switch to Dark Mode
                </>
              )}
            </Button>
          </div>
        </div>

        <div className="surface-card rounded-2xl border-[#FECDD3] p-5 sm:p-6 dark:border-[#5E1D2F]">
          <h2 className="text-sm sm:text-base font-bold text-[#171827] dark:text-[#F4F5FA]">
            Reset Demo Data
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[#74778A] dark:text-[#9498B0]">
            Restore the initial 5 demo members, 14 skill offers, fresh future time slots, wallets, and bookings.
          </p>
          <div className="mt-4">
            <Button variant="danger" onClick={() => setShowResetConfirm(true)}>
              <RotateCcw className="h-4 w-4" />
              Reset Demo Data
            </Button>
          </div>
        </div>
      </section>

      {/* Platform Rules & Candidate Metadata */}
      <section className="surface-card rounded-2xl p-5 sm:p-6">
        <div className="flex items-center gap-2 border-b border-[#E8EAF1] pb-3.5 dark:border-[#24283B]">
          <ShieldCheck className="h-5 w-5 text-[#10A37F]" />
          <h2 className="text-sm sm:text-base font-bold text-[#171827] dark:text-[#F4F5FA]">
            Enforced Integrity Rules
          </h2>
        </div>

        <ul className="mt-4 grid grid-cols-1 gap-3 text-xs text-[#575B70] sm:grid-cols-2 dark:text-[#9498B0]">
          <li className="rounded-xl border border-[#E8EAF1] bg-[#F7F8FC] p-3.5 dark:border-[#24283B] dark:bg-[#0F111A]">
            <strong className="text-[#171827] dark:text-[#F4F5FA]">Starting Balance:</strong>{' '}
            Every member starts with {STARTING_CREDITS} credits. Balance always equals Starting Credits + Sum of Ledger.
          </li>
          <li className="rounded-xl border border-[#E8EAF1] bg-[#F7F8FC] p-3.5 dark:border-[#24283B] dark:bg-[#0F111A]">
            <strong className="text-[#171827] dark:text-[#F4F5FA]">Active Limit &amp; Overlap:</strong>{' '}
            Maximum {MAX_ACTIVE_BOOKINGS} active bookings per learner, and overlapping times are blocked.
          </li>
          <li className="rounded-xl border border-[#E8EAF1] bg-[#F7F8FC] p-3.5 dark:border-[#24283B] dark:bg-[#0F111A]">
            <strong className="text-[#171827] dark:text-[#F4F5FA]">2-Hour Refund Rule:</strong>{' '}
            Cancel ≥{CANCELLATION_FULL_REFUND_HOURS}h before start for 100% refund; &lt;{CANCELLATION_FULL_REFUND_HOURS}h for 50% rounded down.
          </li>
          <li className="rounded-xl border border-[#E8EAF1] bg-[#F7F8FC] p-3.5 dark:border-[#24283B] dark:bg-[#0F111A]">
            <strong className="text-[#171827] dark:text-[#F4F5FA]">Mentor Payouts:</strong>{' '}
            Credits transfer to mentors only after session start time passes and they mark it Completed.
          </li>
        </ul>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E8EAF1] pt-4 text-xs text-[#74778A] dark:border-[#24283B] dark:text-[#9498B0]">
          <span>
            Submitted by: <strong className="text-[#171827] dark:text-[#F4F5FA]">{MY_NAME}</strong>
          </span>
          <span className="rounded-md bg-[#EEECFD] px-2.5 py-1 font-mono font-bold text-[#4335D6] dark:bg-[#231F4E] dark:text-[#C5BFFB]">
            Roll Number: {ROLL_NUMBER}
          </span>
        </div>
      </section>

      <ConfirmDialog
        isOpen={showResetConfirm}
        onClose={() => setShowResetConfirm(false)}
        onConfirm={resetDemoData}
        title="Reset All Demo Data?"
        confirmLabel="Yes, Reset Everything"
        cancelLabel="Keep Current State"
        description="This will erase all custom offers, bookings, ratings, and ledger transactions in your private workspace and restore the initial SkillSwap demo state."
      />
    </div>
  );
}
