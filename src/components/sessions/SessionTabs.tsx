import { Tabs, TabsList, TabsTrigger } from '../ui/tabs';
import type { BookingStatus } from '../../types';

export type SessionFilterTab = 'All' | BookingStatus;

interface SessionTabsProps {
  activeTab: SessionFilterTab;
  onChange: (tab: SessionFilterTab) => void;
  counts: Record<SessionFilterTab, number>;
}

const TABS: { key: SessionFilterTab; label: string }[] = [
  { key: 'All', label: 'All Sessions' },
  { key: 'Booked', label: 'Upcoming' },
  { key: 'Completed', label: 'Completed' },
  { key: 'Cancelled', label: 'Cancelled' },
];

export function SessionTabs({ activeTab, onChange, counts }: SessionTabsProps) {
  return (
    <Tabs
      value={activeTab}
      onValueChange={(val) => onChange(val as SessionFilterTab)}
    >
      <TabsList aria-label="Session status filters">
        {TABS.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <TabsTrigger key={tab.key} value={tab.key}>
              <span>{tab.label}</span>
              <span
                className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                  isActive
                    ? 'bg-white/20 text-white'
                    : 'bg-[#F1F3F9] text-[#575B70] dark:bg-[#191C2B] dark:text-[#9498B0]'
                }`}
              >
                {counts[tab.key]}
              </span>
            </TabsTrigger>
          );
        })}
      </TabsList>
    </Tabs>
  );
}
