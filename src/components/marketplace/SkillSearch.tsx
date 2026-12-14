import { Search, X } from 'lucide-react';

interface SkillSearchProps {
  value: string;
  onChange: (value: string) => void;
}

export function SkillSearch({ value, onChange }: SkillSearchProps) {
  return (
    <div className="relative flex-1">
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9498B0]" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Search by skill title or mentor name..."
        aria-label="Search skills or mentors"
        className="h-10.5 w-full rounded-xl border border-[#E8EAF1] bg-[#F7F8FC] pl-10 pr-9 text-sm text-[#171827] placeholder:text-[#9498B0] transition-colors focus:border-[#5546E8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#5546E8]/15 dark:border-[#24283B] dark:bg-[#191C2B] dark:text-[#F4F5FA] dark:focus:bg-[#121420]"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#74778A] hover:bg-[#E8EAF1] hover:text-[#171827] dark:hover:bg-[#24283B] cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}
