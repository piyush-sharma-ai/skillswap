import { useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Download, Receipt, RotateCcw } from 'lucide-react';
import { transactionsToCsv } from '../../services/walletService';
import type { Transaction, TransactionType } from '../../types';
import { formatDateTime } from '../../utils/dateUtils';
import { Button } from '../common/Button';
import { EmptyState } from '../common/EmptyState';

interface TransactionTableProps {
  transactions: Transaction[];
  memberName: string;
}

const TYPE_BADGES: Record<
  TransactionType,
  { badge: string; icon: typeof ArrowDownLeft }
> = {
  Booking: {
    badge: 'border-[#FECDD3] bg-[#FFF1F2] text-[#BE123C] dark:border-[#5E1D2F] dark:bg-[#3A1420] dark:text-[#FDA4AF]',
    icon: ArrowUpRight,
  },
  Refund: {
    badge: 'border-[#CBE9FB] bg-[#E9F6FE] text-[#0369A1] dark:border-[#1E4668] dark:bg-[#112A3E] dark:text-[#7DD3FC]',
    icon: RotateCcw,
  },
  Earning: {
    badge: 'border-[#C5EBDF] bg-[#E8F7F2] text-[#0B7D61] dark:border-[#1B5244] dark:bg-[#103028] dark:text-[#6EE7C7]',
    icon: ArrowDownLeft,
  },
};

export function TransactionTable({ transactions, memberName }: TransactionTableProps) {
  const [filterType, setFilterType] = useState<'All' | TransactionType>('All');

  const filtered =
    filterType === 'All'
      ? transactions
      : transactions.filter((t) => t.type === filterType);

  const handleExportCsv = () => {
    const csv = transactionsToCsv(filtered);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `skillswap-ledger-${memberName.toLowerCase().replace(/\s+/g, '-')}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="surface-card rounded-2xl p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8EAF1] pb-4 dark:border-[#24283B]">
        <div>
          <h2 className="text-sm sm:text-base font-bold text-[#171827] dark:text-[#F4F5FA]">
            Transaction Ledger
          </h2>
          <p className="text-xs text-[#74778A] dark:text-[#9498B0]">
            Every booking, cancellation refund, and teaching earning is permanently logged.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl border border-[#E8EAF1] bg-[#F7F8FC] p-1 dark:border-[#24283B] dark:bg-[#191C2B]">
            {(['All', 'Booking', 'Refund', 'Earning'] as const).map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setFilterType(type)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                  filterType === type
                    ? 'bg-white text-[#171827] shadow-xs dark:bg-[#121420] dark:text-[#F4F5FA]'
                    : 'text-[#74778A] hover:text-[#171827] dark:text-[#9498B0] dark:hover:text-[#F4F5FA]'
                }`}
              >
                {type}
              </button>
            ))}
          </div>

          {filtered.length > 0 && (
            <Button variant="outline" size="sm" onClick={handleExportCsv}>
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </Button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="pt-5">
          <EmptyState
            icon={Receipt}
            title="No transactions yet"
            description="Book a learning session or complete a teaching session to see your credit ledger entries here."
          />
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="mt-4 hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E8EAF1] text-[11px] font-bold uppercase tracking-wider text-[#9498B0] dark:border-[#24283B]">
                  <th className="py-3 pr-4">Txn ID</th>
                  <th className="py-3 pr-4">Type</th>
                  <th className="py-3 pr-4">Description</th>
                  <th className="py-3 pr-4">Session ID</th>
                  <th className="py-3 pr-4">Date &amp; Time</th>
                  <th className="py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8EAF1] dark:divide-[#24283B]">
                {filtered.map((tx) => {
                  const style = TYPE_BADGES[tx.type];
                  const Icon = style.icon;
                  const isPositive = tx.amount > 0;
                  const isZero = tx.amount === 0;
                  return (
                    <tr
                      key={tx.id}
                      className="transition-colors hover:bg-[#F7F8FC] dark:hover:bg-[#191C2B]/60"
                    >
                      <td className="py-3.5 pr-4 font-mono text-xs text-[#74778A] dark:text-[#9498B0]">
                        {tx.txCode ?? tx.id}
                      </td>
                      <td className="py-3.5 pr-4">
                        <span
                          className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${style.badge}`}
                        >
                          <Icon className="h-3 w-3" />
                          {tx.type}
                        </span>
                      </td>
                      <td className="py-3.5 pr-4 text-xs font-semibold text-[#171827] dark:text-[#F4F5FA]">
                        {tx.description}
                      </td>
                      <td className="py-3.5 pr-4 font-mono text-xs text-[#74778A] dark:text-[#9498B0]">
                        {tx.bookingCode ?? tx.bookingId}
                      </td>
                      <td className="py-3.5 pr-4 whitespace-nowrap text-xs text-[#74778A] dark:text-[#9498B0]">
                        {formatDateTime(tx.createdAt)}
                      </td>
                      <td
                        className={`py-3.5 text-right font-mono text-sm font-bold whitespace-nowrap tabular-nums ${
                          isZero
                            ? 'text-[#74778A]'
                            : isPositive
                              ? 'text-[#10A37F] dark:text-[#34D399]'
                              : 'text-[#E11D48] dark:text-[#FDA4AF]'
                        }`}
                      >
                        {isPositive ? `+${tx.amount}` : tx.amount}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List */}
          <div className="mt-4 space-y-2.5 md:hidden">
            {filtered.map((tx) => {
              const style = TYPE_BADGES[tx.type];
              const Icon = style.icon;
              const isPositive = tx.amount > 0;
              return (
                <div
                  key={tx.id}
                  className="rounded-xl border border-[#E8EAF1] bg-[#F7F8FC] p-3.5 dark:border-[#24283B] dark:bg-[#0F111A]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${style.badge}`}
                    >
                      <Icon className="h-3 w-3" />
                      {tx.type}
                    </span>
                    <span
                      className={`font-mono text-sm font-bold tabular-nums ${
                        tx.amount === 0
                          ? 'text-[#74778A]'
                          : isPositive
                            ? 'text-[#10A37F] dark:text-[#34D399]'
                            : 'text-[#E11D48] dark:text-[#FDA4AF]'
                      }`}
                    >
                      {isPositive ? `+${tx.amount}` : tx.amount} credits
                    </span>
                  </div>
                  <p className="mt-2 text-xs font-semibold text-[#171827] dark:text-[#F4F5FA]">
                    {tx.description}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#74778A] dark:text-[#9498B0]">
                    <span className="font-mono">{tx.bookingCode ?? tx.bookingId}</span>
                    <span>{formatDateTime(tx.createdAt)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
