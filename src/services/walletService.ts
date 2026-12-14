import { STARTING_CREDITS } from '../config/appConfig';
import { getSupabaseClient } from '../lib/supabase';
import type { AppState, Transaction, TransactionType } from '../types';
import { generateId } from '../utils/idGenerator';

export interface WalletSummary {
  balance: number;
  startingCredits: number;
  totalEarned: number;
  totalSpent: number;
  totalRefunded: number;
  refundCount: number;
  transactionCount: number;
  ledgerSum: number;
  isReconciled: boolean;
}

export function getTransactionHistory(state: AppState, memberId: string): Transaction[] {
  return state.transactions
    .filter((tx) => tx.memberId === memberId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function getBalance(state: AppState, memberId: string): number {
  if (state.walletBalances && typeof state.walletBalances[memberId] === 'number') {
    return state.walletBalances[memberId];
  }
  const member = state.members.find((m) => m.id === memberId);
  const startingCredits = member ? member.startingCredits : STARTING_CREDITS;
  const ledgerSum = state.transactions
    .filter((tx) => tx.memberId === memberId)
    .reduce((sum, tx) => sum + tx.amount, 0);

  return startingCredits + ledgerSum;
}

export function getWalletSummary(state: AppState, memberId: string): WalletSummary {
  const member = state.members.find((m) => m.id === memberId);
  const startingCredits = member ? member.startingCredits : STARTING_CREDITS;
  const memberTxs = state.transactions.filter((tx) => tx.memberId === memberId);

  let totalEarned = 0;
  let totalSpent = 0;
  let totalRefunded = 0;
  let refundCount = 0;
  let ledgerSum = 0;

  for (const tx of memberTxs) {
    ledgerSum += tx.amount;
    if (tx.type === 'Earning') {
      totalEarned += tx.amount;
    } else if (tx.type === 'Booking') {
      totalSpent += Math.abs(tx.amount);
    } else if (tx.type === 'Refund') {
      totalRefunded += tx.amount;
      refundCount += 1;
    }
  }

  const dbBalance =
    state.walletBalances && typeof state.walletBalances[memberId] === 'number'
      ? state.walletBalances[memberId]
      : undefined;
  const computedBalance = startingCredits + ledgerSum;
  const balance = dbBalance ?? computedBalance;
  const dbReconciled = state.reconciledByMember?.[memberId];

  return {
    balance,
    startingCredits,
    totalEarned,
    totalSpent,
    totalRefunded,
    refundCount,
    transactionCount: memberTxs.length,
    ledgerSum,
    isReconciled:
      typeof dbReconciled === 'boolean'
        ? dbReconciled && balance === computedBalance
        : balance === computedBalance,
  };
}

export function buildTransaction(params: {
  memberId: string;
  bookingId: string;
  type: TransactionType;
  amount: number;
  description: string;
  createdAt?: string;
}): Transaction {
  return {
    id: generateId('TX'),
    memberId: params.memberId,
    bookingId: params.bookingId,
    type: params.type,
    amount: params.amount,
    description: params.description,
    createdAt: params.createdAt ?? new Date().toISOString(),
  };
}

export function transactionsToCsv(transactions: Transaction[]): string {
  const headers = ['Transaction ID', 'Type', 'Amount', 'Booking ID', 'Description', 'Date'];
  const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;
  const rows = transactions.map((tx) => [
    escape(tx.txCode ?? tx.id),
    escape(tx.type),
    String(tx.amount),
    escape(tx.bookingCode ?? tx.bookingId),
    escape(tx.description),
    escape(tx.createdAt),
  ]);
  return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
}

export async function reconcileWorkspaceWalletsRpc() {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('reconcile_workspace_wallets');
  if (error) {
    throw new Error(error.message);
  }
  return data;
}
