import { ArrowDownLeft, ArrowUpRight, CheckCircle2, Coins, Receipt, RotateCcw } from 'lucide-react';
import type { WalletSummary } from '../../services/walletService';

interface BalanceCardProps {
  summary: WalletSummary;
  memberName: string;
}

export function BalanceCard({ summary, memberName }: BalanceCardProps) {
  return (
    <div className="space-y-4">
      <div className="relative overflow-hidden rounded-2xl border border-[#24283B] bg-[#171827] p-6 text-white shadow-[0_12px_32px_-12px_rgba(23,24,39,0.35)] dark:bg-[#121420]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(85,70,232,0.28)_0%,rgba(16,163,127,0.12)_50%,transparent_72%)]"
        />

        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#9498B0]">
              {memberName}&apos;s Time Credit Wallet
            </p>
            <div className="mt-2 flex items-baseline gap-2.5">
              <span className="font-mono text-4xl font-extrabold tracking-tight tabular-nums sm:text-5xl">
                {summary.balance}
              </span>
              <span className="text-sm font-semibold text-[#9498B0]">
                available credits
              </span>
            </div>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#10A37F]/35 bg-[#10A37F]/15 px-3 py-1.5 font-mono text-[11px] font-semibold text-[#6EE7C7] tabular-nums">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#10A37F]" />
            <span>
              Ledger Reconciled ({summary.startingCredits}{' '}
              {summary.ledgerSum >= 0 ? '+' : '-'} {Math.abs(summary.ledgerSum)} ={' '}
              {summary.balance})
            </span>
          </div>
        </div>

        <div className="relative mt-6 grid grid-cols-2 gap-4 border-t border-white/10 pt-5 sm:grid-cols-4">
          <div>
            <p className="flex items-center gap-1.5 text-[11px] font-medium text-[#9498B0]">
              <Coins className="h-3.5 w-3.5 text-[#A59FF8]" /> Starting Balance
            </p>
            <p className="mt-1 font-mono text-lg font-bold tabular-nums">
              {summary.startingCredits}
            </p>
          </div>
          <div>
            <p className="flex items-center gap-1.5 text-[11px] font-medium text-[#6EE7C7]">
              <ArrowDownLeft className="h-3.5 w-3.5" /> Total Earned
            </p>
            <p className="mt-1 font-mono text-lg font-bold text-[#34D399] tabular-nums">
              +{summary.totalEarned}
            </p>
          </div>
          <div>
            <p className="flex items-center gap-1.5 text-[11px] font-medium text-[#FDA4AF]">
              <ArrowUpRight className="h-3.5 w-3.5" /> Total Spent
            </p>
            <p className="mt-1 font-mono text-lg font-bold text-[#FDA4AF] tabular-nums">
              -{summary.totalSpent}
            </p>
          </div>
          <div>
            <p className="flex items-center gap-1.5 text-[11px] font-medium text-[#7DD3FC]">
              <RotateCcw className="h-3.5 w-3.5" /> Refunds ({summary.refundCount}{' '}
              {summary.refundCount === 1 ? 'txn' : 'txns'})
            </p>
            <p className="mt-1 font-mono text-lg font-bold text-[#7DD3FC] tabular-nums">
              +{summary.totalRefunded}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="surface-card flex items-center gap-3.5 rounded-2xl p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F7F2] text-[#10A37F] dark:bg-[#103028] dark:text-[#34D399]">
            <ArrowDownLeft className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-[#74778A] dark:text-[#9498B0]">
              Credits Earned
            </p>
            <p className="font-mono text-lg font-extrabold text-[#171827] tabular-nums dark:text-[#F4F5FA]">
              {summary.totalEarned}
            </p>
          </div>
        </div>

        <div className="surface-card flex items-center gap-3.5 rounded-2xl p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF1F2] text-[#E11D48] dark:bg-[#3A1420] dark:text-[#FDA4AF]">
            <ArrowUpRight className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-[#74778A] dark:text-[#9498B0]">
              Credits Spent
            </p>
            <p className="font-mono text-lg font-extrabold text-[#171827] tabular-nums dark:text-[#F4F5FA]">
              {summary.totalSpent}
            </p>
          </div>
        </div>

        <div className="surface-card flex items-center gap-3.5 rounded-2xl p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEECFD] text-[#5546E8] dark:bg-[#231F4E] dark:text-[#A59FF8]">
            <Receipt className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-[#74778A] dark:text-[#9498B0]">
              Ledger Entries
            </p>
            <p className="font-mono text-lg font-extrabold text-[#171827] tabular-nums dark:text-[#F4F5FA]">
              {summary.transactionCount}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
