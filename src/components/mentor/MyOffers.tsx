import { useState } from 'react';
import { Calendar, Coins, GraduationCap, Plus, Star } from 'lucide-react';
import { CATEGORY_VISUALS } from '../../config/categoryMeta';
import { useApp } from '../../hooks/useApp';
import { getAvailableSlots } from '../../services/offerService';
import { calculateAverageRating } from '../../services/ratingService';
import { isPromiseLike } from '../../utils/asyncAction';
import { toLocalDateTimeInputValue } from '../../utils/dateUtils';
import { Button } from '../common/Button';
import { EmptyState } from '../common/EmptyState';

export function MyOffers() {
  const { state, currentMember, addOfferSlot, pushToast } = useApp();
  const [addingSlotOfferId, setAddingSlotOfferId] = useState<string | null>(null);
  const [isSavingSlot, setIsSavingSlot] = useState(false);
  const [newSlotValue, setNewSlotValue] = useState<string>(() => {
    const d = new Date(Date.now() + 36 * 60 * 60 * 1000);
    d.setMinutes(0, 0, 0);
    return toLocalDateTimeInputValue(d);
  });

  const myOffers = state.offers.filter((o) => o.mentorId === currentMember.id);

  const handleAddSlotSubmit = (offerId: string) => {
    if (isSavingSlot) return;
    if (!newSlotValue) {
      pushToast('error', 'Slot Rejected', 'Please choose a valid future date and time.');
      return;
    }
    const parsed = new Date(newSlotValue);
    if (Number.isNaN(parsed.getTime())) {
      pushToast('error', 'Slot Rejected', 'Invalid date/time format.');
      return;
    }
    const iso = parsed.toISOString();
    const outcome = addOfferSlot(offerId, iso);
    if (isPromiseLike(outcome)) {
      setIsSavingSlot(true);
      void outcome
        .then((res) => {
          if (res.success) {
            setAddingSlotOfferId(null);
          }
        })
        .finally(() => setIsSavingSlot(false));
    } else if (outcome.success) {
      setAddingSlotOfferId(null);
    }
  };

  return (
    <section className="surface-card rounded-2xl p-5 sm:p-6">
      <div className="border-b border-[#E8EAF1] pb-4 dark:border-[#24283B]">
        <h2 className="text-sm sm:text-base font-bold text-[#171827] dark:text-[#F4F5FA]">
          My Skill Offers ({myOffers.length})
        </h2>
        <p className="mt-0.5 text-xs text-[#74778A] dark:text-[#9498B0]">
          Offers you teach on SkillSwap, along with bookings, open slots, and peer ratings.
        </p>
      </div>

      {myOffers.length === 0 ? (
        <div className="pt-5">
          <EmptyState
            icon={GraduationCap}
            title="You haven't published any offers yet"
            description="Create your first skill offer above so other students can discover and book your sessions."
          />
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          {myOffers.map((offer) => {
            const openSlots = getAvailableSlots(state, offer.id).length;
            const totalBookings = state.bookings.filter(
              (b) => b.offerId === offer.id && b.status !== 'Cancelled'
            ).length;
            const { average, count } = calculateAverageRating(offer);
            const visual = CATEGORY_VISUALS[offer.category];
            const CategoryIcon = visual.icon;

            return (
              <div
                key={offer.id}
                className="flex flex-col justify-between overflow-hidden rounded-xl border border-[#E8EAF1] bg-[#F7F8FC] dark:border-[#24283B] dark:bg-[#0F111A]"
              >
                <div className={`h-1 w-full ${visual.accentBar}`} />

                <div className="p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${visual.pill}`}
                    >
                      <CategoryIcon className={`h-3 w-3 ${visual.iconColor}`} />
                      {offer.category} · {offer.level}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-[#171827] tabular-nums dark:text-[#F4F5FA]">
                      <Coins className="h-3.5 w-3.5 text-[#5546E8] dark:text-[#9D95F9]" />
                      {offer.creditCost} credits
                    </span>
                  </div>

                  <h3 className="mt-2.5 text-sm font-bold text-[#171827] dark:text-[#F4F5FA]">
                    {offer.title}
                  </h3>

                  <div className="mt-4 space-y-3 border-t border-[#E8EAF1] pt-3 dark:border-[#24283B]">
                    <div className="grid grid-cols-3 gap-2 text-center text-xs">
                      <div className="rounded-xl border border-[#E8EAF1] bg-white p-2 dark:border-[#24283B] dark:bg-[#121420]">
                        <p className="text-[11px] text-[#74778A]">Bookings</p>
                        <p className="mt-0.5 font-mono font-bold text-[#171827] tabular-nums dark:text-[#F4F5FA]">
                          {totalBookings}
                        </p>
                      </div>
                      <div className="rounded-xl border border-[#E8EAF1] bg-white p-2 dark:border-[#24283B] dark:bg-[#121420]">
                        <p className="text-[11px] text-[#74778A]">Open Slots</p>
                        <p className="mt-0.5 font-mono font-bold text-[#10A37F] tabular-nums dark:text-[#34D399]">
                          {openSlots}
                        </p>
                      </div>
                      <div className="rounded-xl border border-[#E8EAF1] bg-white p-2 dark:border-[#24283B] dark:bg-[#121420]">
                        <p className="text-[11px] text-[#74778A]">Rating</p>
                        <p className="mt-0.5 inline-flex items-center justify-center gap-1 font-mono font-bold text-[#171827] tabular-nums dark:text-[#F4F5FA]">
                          <Star className="h-3 w-3 fill-[#F59E0B] text-[#F59E0B]" />
                          {count > 0 ? `${average} (${count})` : '—'}
                        </p>
                      </div>
                    </div>

                    {addingSlotOfferId === offer.id ? (
                      <div className="flex flex-col gap-2 sm:flex-row">
                        <input
                          type="datetime-local"
                          value={newSlotValue}
                          onChange={(e) => setNewSlotValue(e.target.value)}
                          className="h-9 flex-1 rounded-xl border border-[#E8EAF1] bg-white px-2.5 text-xs text-[#171827] dark:border-[#24283B] dark:bg-[#121420] dark:text-[#F4F5FA]"
                        />
                        <div className="flex gap-1.5">
                          <Button
                            size="sm"
                            variant="primary"
                            disabled={isSavingSlot}
                            onClick={() => handleAddSlotSubmit(offer.id)}
                          >
                            {isSavingSlot ? 'Saving...' : 'Save'}
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={isSavingSlot}
                            onClick={() => setAddingSlotOfferId(null)}
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setAddingSlotOfferId(offer.id)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5546E8] hover:underline dark:text-[#A59FF8] cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <Calendar className="h-3.5 w-3.5" />
                        Add Open Slot
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
