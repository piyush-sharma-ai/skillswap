import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#D8DCE9] bg-white px-6 py-12 text-center dark:border-[#24283B] dark:bg-[#121420]/70">
      <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#E8EAF1] bg-[#F7F8FC] text-[#5546E8] dark:border-[#24283B] dark:bg-[#191C2B] dark:text-[#9D95F9]">
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="mt-4 text-sm font-bold text-[#171827] dark:text-[#F4F5FA]">
        {title}
      </h3>
      <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-[#74778A] dark:text-[#9498B0]">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
