const AVATAR_PALETTES = [
  'bg-[#5546E8] text-white ring-1 ring-black/5',
  'bg-[#10A37F] text-white ring-1 ring-black/5',
  'bg-[#0EA5E9] text-white ring-1 ring-black/5',
  'bg-[#D97706] text-white ring-1 ring-black/5',
  'bg-[#171827] text-white ring-1 ring-black/10 dark:bg-[#2E334D]',
];

function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

interface MemberAvatarProps {
  initials: string;
  memberId: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES = {
  xs: 'h-6 w-6 text-[10px] rounded-lg',
  sm: 'h-7.5 w-7.5 text-[11px] rounded-lg',
  md: 'h-9.5 w-9.5 text-xs rounded-xl',
  lg: 'h-12 w-12 text-sm rounded-xl',
};

export function MemberAvatar({ initials, memberId, size = 'md' }: MemberAvatarProps) {
  const palette = AVATAR_PALETTES[hashString(memberId) % AVATAR_PALETTES.length];
  return (
    <div
      className={`inline-flex shrink-0 items-center justify-center font-bold tracking-tight ${palette} ${SIZE_CLASSES[size]}`}
      aria-hidden="true"
    >
      {initials}
    </div>
  );
}
