import { useMemo, useState } from 'react';
import { Compass, Sparkles } from 'lucide-react';
import { Button } from '../components/common/Button';
import { EmptyState } from '../components/common/EmptyState';
import { BookingModal } from '../components/marketplace/BookingModal';
import { SkillCard } from '../components/marketplace/SkillCard';
import { SkillFilters } from '../components/marketplace/SkillFilters';
import { SkillSearch } from '../components/marketplace/SkillSearch';
import { CATEGORIES } from '../config/appConfig';
import { CATEGORY_VISUALS } from '../config/categoryMeta';
import { useApp } from '../hooks/useApp';
import { getAvailableSlots } from '../services/offerService';
import { calculateAverageRating } from '../services/ratingService';
import type { Offer, SortOption } from '../types';

export function Marketplace() {
  const { state, currentMember } = useApp();
  const [searchQuery, setSearchQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [level, setLevel] = useState('All');
  const [sortBy, setSortBy] = useState<SortOption>('rating_desc');
  const [selectedOffer, setSelectedOffer] = useState<Offer | null>(null);

  const memberMap = useMemo(
    () => new Map(state.members.map((m) => [m.id, m])),
    [state.members]
  );

  const filteredOffers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return state.offers
      .filter((offer) => {
        if (category !== 'All' && offer.category !== category) return false;
        if (level !== 'All' && offer.level !== level) return false;
        if (q) {
          const mentor = memberMap.get(offer.mentorId);
          const matchesTitle = offer.title.toLowerCase().includes(q);
          const matchesMentor = mentor?.name.toLowerCase().includes(q) ?? false;
          if (!matchesTitle && !matchesMentor) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const ratingA = calculateAverageRating(a).average;
        const ratingB = calculateAverageRating(b).average;

        switch (sortBy) {
          case 'cost_asc':
            return a.creditCost - b.creditCost || ratingB - ratingA;
          case 'cost_desc':
            return b.creditCost - a.creditCost || ratingB - ratingA;
          case 'rating_asc':
            return ratingA - ratingB || a.creditCost - b.creditCost;
          case 'rating_desc':
          default:
            return ratingB - ratingA || a.creditCost - b.creditCost;
        }
      });
  }, [state.offers, memberMap, searchQuery, category, level, sortBy]);

  const hasActiveFilters =
    searchQuery.trim() !== '' || category !== 'All' || level !== 'All';

  const resetFilters = () => {
    setSearchQuery('');
    setCategory('All');
    setLevel('All');
    setSortBy('rating_desc');
  };

  return (
    <div className="space-y-6">
      {/* Search, Filters & Quick Category Ribbon */}
      <section className="surface-card rounded-2xl p-4 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <SkillSearch value={searchQuery} onChange={setSearchQuery} />
          <SkillFilters
            category={category}
            onCategoryChange={setCategory}
            level={level}
            onLevelChange={setLevel}
            sortBy={sortBy}
            onSortChange={setSortBy}
            onResetFilters={resetFilters}
            hasActiveFilters={hasActiveFilters}
          />
        </div>

        {/* Interactive Category Chips */}
        <div className="mt-3.5 flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setCategory('All')}
            className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
              category === 'All'
                ? 'bg-[#171827] text-white dark:bg-[#5546E8]'
                : 'bg-[#F7F8FC] text-[#575B70] hover:bg-[#EEECFD] hover:text-[#5546E8] dark:bg-[#191C2B] dark:text-[#9498B0]'
            }`}
          >
            All ({state.offers.length})
          </button>
          {CATEGORIES.map((cat) => {
            const visual = CATEGORY_VISUALS[cat];
            const Icon = visual.icon;
            const isSelected = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(isSelected ? 'All' : cat)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-[#5546E8] bg-[#EEECFD] text-[#4335D6] dark:border-[#5546E8] dark:bg-[#231F4E] dark:text-[#C5BFFB]'
                    : 'border-transparent bg-[#F7F8FC] text-[#575B70] hover:border-[#E8EAF1] hover:bg-white dark:bg-[#191C2B] dark:text-[#9498B0]'
                }`}
              >
                <Icon className={`h-3 w-3 ${visual.iconColor}`} />
                {cat}
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E8EAF1] pt-3 text-xs text-[#74778A] dark:border-[#24283B] dark:text-[#9498B0]">
          <span>
            Showing <strong className="font-bold text-[#171827] tabular-nums dark:text-[#F4F5FA]">{filteredOffers.length}</strong> of{' '}
            {state.offers.length} peer skill offers
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium">
            <Sparkles className="h-3.5 w-3.5 text-[#10A37F]" />
            1–5 time credits per session · Instant ledger booking
          </span>
        </div>
      </section>

      {filteredOffers.length === 0 ? (
        <EmptyState
          icon={Compass}
          title="No matching skills found"
          description="Try clearing your search query or adjusting the category and skill level filters."
          action={
            <Button variant="primary" onClick={resetFilters}>
              Clear All Filters
            </Button>
          }
        />
      ) : (
        <section className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredOffers.map((offer) => {
            const mentor = memberMap.get(offer.mentorId);
            if (!mentor) return null;
            const openSlotsCount = getAvailableSlots(state, offer.id).length;

            return (
              <SkillCard
                key={offer.id}
                offer={offer}
                mentor={mentor}
                availableSlotsCount={openSlotsCount}
                isOwnOffer={offer.mentorId === currentMember.id}
                onBookClick={setSelectedOffer}
              />
            );
          })}
        </section>
      )}

      <BookingModal offer={selectedOffer} onClose={() => setSelectedOffer(null)} />
    </div>
  );
}
