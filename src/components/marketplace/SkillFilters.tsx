import { RotateCcw } from 'lucide-react';
import { CATEGORIES, SKILL_LEVELS } from '../../config/appConfig';
import type { SortOption } from '../../types';

interface SkillFiltersProps {
  category: string;
  onCategoryChange: (value: string) => void;
  level: string;
  onLevelChange: (value: string) => void;
  sortBy: SortOption;
  onSortChange: (value: SortOption) => void;
  onResetFilters: () => void;
  hasActiveFilters: boolean;
}

export function SkillFilters({
  category,
  onCategoryChange,
  level,
  onLevelChange,
  sortBy,
  onSortChange,
  onResetFilters,
  hasActiveFilters,
}: SkillFiltersProps) {
  const selectClass =
    'w-full rounded-xl border border-[#E8EAF1] bg-white px-3 py-2.5 text-xs sm:text-[13px] font-semibold leading-tight text-[#171827] transition-colors focus:border-[#5546E8] focus:outline-none dark:border-[#24283B] dark:bg-[#191C2B] dark:text-[#F4F5FA] cursor-pointer';

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <div className="min-w-[148px] flex-1 sm:flex-none">
        <label htmlFor="filter-category" className="sr-only">
          Filter by category
        </label>
        <select
          id="filter-category"
          value={category}
          onChange={(e) => onCategoryChange(e.target.value)}
          className={selectClass}
        >
          <option value="All">All Categories</option>
          {CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      <div className="min-w-[132px] flex-1 sm:flex-none">
        <label htmlFor="filter-level" className="sr-only">
          Filter by skill level
        </label>
        <select
          id="filter-level"
          value={level}
          onChange={(e) => onLevelChange(e.target.value)}
          className={selectClass}
        >
          <option value="All">All Levels</option>
          {SKILL_LEVELS.map((lvl) => (
            <option key={lvl} value={lvl}>
              {lvl}
            </option>
          ))}
        </select>
      </div>

      <div className="min-w-[165px] flex-1 sm:flex-none">
        <label htmlFor="sort-offers" className="sr-only">
          Sort offers
        </label>
        <select
          id="sort-offers"
          value={sortBy}
          onChange={(e) => onSortChange(e.target.value as SortOption)}
          className={selectClass}
        >
          <option value="rating_desc">Highest Rating</option>
          <option value="rating_asc">Lowest Rating</option>
          <option value="cost_asc">Lowest Credit Cost</option>
          <option value="cost_desc">Highest Credit Cost</option>
        </select>
      </div>

      {hasActiveFilters && (
        <button
          type="button"
          onClick={onResetFilters}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8EAF1] bg-[#F7F8FC] px-3.5 py-2.5 text-xs font-semibold text-[#575B70] transition-colors hover:bg-[#EEECFD] hover:text-[#5546E8] dark:border-[#24283B] dark:bg-[#191C2B] dark:text-[#9498B0] dark:hover:text-[#F4F5FA] cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </button>
      )}
    </div>
  );
}
