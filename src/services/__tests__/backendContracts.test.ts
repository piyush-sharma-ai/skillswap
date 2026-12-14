import { describe, expect, it } from 'vitest';
import { createSeedState } from '../../data/seedState';
import { getBalance, getWalletSummary, transactionsToCsv } from '../walletService';
import { parseRpcResponse } from '../workspaceService';

describe('Backend Contracts & Reconciliation Verification', () => {
  it('parses valid and malformed RPC envelopes safely', () => {
    expect(
      parseRpcResponse(
        { success: true, message: 'Session booked!', data: { id: 'b1' } },
        'Fallback'
      )
    ).toEqual({
      success: true,
      message: 'Session booked!',
      data: { id: 'b1' },
    });

    expect(parseRpcResponse(null, 'Fallback error')).toEqual({
      success: false,
      message: 'Fallback error',
    });

    expect(parseRpcResponse({ success: false }, 'Fallback error')).toEqual({
      success: false,
      message: 'Fallback error',
      data: undefined,
    });
  });

  it('reconciles authoritative database wallet balances against the transaction ledger', () => {
    const state = createSeedState();
    // Ledger for mem-arjun has -3 from BK-SEED01 -> expected balance 7
    const reconciledState = {
      ...state,
      walletBalances: { 'mem-arjun': 7 },
      reconciledByMember: { 'mem-arjun': true },
    };

    expect(getBalance(reconciledState, 'mem-arjun')).toBe(7);
    expect(getWalletSummary(reconciledState, 'mem-arjun').isReconciled).toBe(true);

    // Simulate a discrepancy between cached wallet balance and ledger sum
    const discrepantState = {
      ...state,
      walletBalances: { 'mem-arjun': 99 },
      reconciledByMember: { 'mem-arjun': false },
    };

    expect(getWalletSummary(discrepantState, 'mem-arjun').isReconciled).toBe(false);
  });

  it('exports human-readable transaction and booking codes to CSV when present', () => {
    const csv = transactionsToCsv([
      {
        id: '00000000-0000-0000-0000-000000000001',
        txCode: 'TX-SEED01',
        memberId: 'm1',
        bookingId: '00000000-0000-0000-0000-000000000002',
        bookingCode: 'BK-SEED01',
        type: 'Booking',
        amount: -3,
        description: 'Booked "Python"',
        createdAt: '2026-12-14T10:00:00.000Z',
      },
    ]);

    expect(csv).toContain('"TX-SEED01"');
    expect(csv).toContain('"BK-SEED01"');
    expect(csv).not.toContain('00000000-0000-0000-0000-000000000001');
  });
});
