import { BalanceCard } from '../components/wallet/BalanceCard';
import { TransactionTable } from '../components/wallet/TransactionTable';
import { WalletAnalyticsChart } from '../components/wallet/WalletAnalyticsChart';
import { useApp } from '../hooks/useApp';
import { getTransactionHistory } from '../services/walletService';

export function Wallet() {
  const { state, currentMember, walletSummary } = useApp();
  const transactions = getTransactionHistory(state, currentMember.id);

  return (
    <div className="space-y-6">
      <BalanceCard summary={walletSummary} memberName={currentMember.name} />
      <WalletAnalyticsChart transactions={transactions} summary={walletSummary} />
      <TransactionTable
        transactions={transactions}
        memberName={currentMember.name}
      />
    </div>
  );
}
