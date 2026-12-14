import {
  BarChart3,
  Briefcase,
  Camera,
  Code2,
  Globe,
  Languages,
  type LucideIcon,
  Mic,
  Music,
  Palette,
  Sigma,
} from 'lucide-react';
import type { SkillCategory } from '../types';

export interface CategoryVisual {
  icon: LucideIcon;
  accentBar: string;
  pill: string;
  iconColor: string;
}

export const CATEGORY_VISUALS: Record<SkillCategory, CategoryVisual> = {
  Programming: {
    icon: Code2,
    accentBar: 'bg-[#5546E8]',
    pill: 'bg-[#EEECFD] text-[#4335D6] border-[#DCD7FA] dark:bg-[#231F4E] dark:text-[#B9B3FA] dark:border-[#37307A]',
    iconColor: 'text-[#5546E8] dark:text-[#9D95F9]',
  },
  'Web Development': {
    icon: Globe,
    accentBar: 'bg-[#0EA5E9]',
    pill: 'bg-[#E9F6FE] text-[#0369A1] border-[#CBE9FB] dark:bg-[#112A3E] dark:text-[#7DD3FC] dark:border-[#1E4668]',
    iconColor: 'text-[#0284C7] dark:text-[#38BDF8]',
  },
  Design: {
    icon: Palette,
    accentBar: 'bg-[#EC4899]',
    pill: 'bg-[#FCEEF6] text-[#BE185D] border-[#F8D0E6] dark:bg-[#3A172A] dark:text-[#F9A8D4] dark:border-[#622444]',
    iconColor: 'text-[#DB2777] dark:text-[#F472B6]',
  },
  Mathematics: {
    icon: Sigma,
    accentBar: 'bg-[#8B5CF6]',
    pill: 'bg-[#F3EEFE] text-[#6D28D9] border-[#E2D4FC] dark:bg-[#2A1C4A] dark:text-[#C4B5FD] dark:border-[#472F7D]',
    iconColor: 'text-[#7C3AED] dark:text-[#A78BFA]',
  },
  Languages: {
    icon: Languages,
    accentBar: 'bg-[#10A37F]',
    pill: 'bg-[#E8F7F2] text-[#0B7D61] border-[#C5EBDF] dark:bg-[#103028] dark:text-[#6EE7C7] dark:border-[#1B5244]',
    iconColor: 'text-[#10A37F] dark:text-[#34D399]',
  },
  Music: {
    icon: Music,
    accentBar: 'bg-[#F59E0B]',
    pill: 'bg-[#FEF6E6] text-[#B45309] border-[#FDE5B8] dark:bg-[#36260E] dark:text-[#FCD34D] dark:border-[#5D4116]',
    iconColor: 'text-[#D97706] dark:text-[#FBBF24]',
  },
  Business: {
    icon: Briefcase,
    accentBar: 'bg-[#475569]',
    pill: 'bg-[#F1F3F9] text-[#334155] border-[#DFE3EE] dark:bg-[#1F2433] dark:text-[#CBD5E1] dark:border-[#343C54]',
    iconColor: 'text-[#475569] dark:text-[#94A3B8]',
  },
  Communication: {
    icon: Mic,
    accentBar: 'bg-[#F97316]',
    pill: 'bg-[#FFF1E8] text-[#C2410C] border-[#FED8BE] dark:bg-[#391E11] dark:text-[#FDBA74] dark:border-[#62321B]',
    iconColor: 'text-[#EA580C] dark:text-[#FB923C]',
  },
  Photography: {
    icon: Camera,
    accentBar: 'bg-[#14B8A6]',
    pill: 'bg-[#E8FBF8] text-[#0F766E] border-[#C2F0EA] dark:bg-[#10302E] dark:text-[#5EEAD4] dark:border-[#1B524E]',
    iconColor: 'text-[#0D9488] dark:text-[#2DD4BF]',
  },
  'Data Science': {
    icon: BarChart3,
    accentBar: 'bg-[#6366F1]',
    pill: 'bg-[#EEF0FE] text-[#4338CA] border-[#D8DCFC] dark:bg-[#1E214A] dark:text-[#A5B4FC] dark:border-[#33387D]',
    iconColor: 'text-[#4F46E5] dark:text-[#818CF8]',
  },
};
