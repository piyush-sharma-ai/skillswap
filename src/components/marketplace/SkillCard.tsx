import { Calendar, Clock, Coins, Lock, Sparkles, Star } from 'lucide-react';
import { motion } from 'motion/react';
import { CATEGORY_VISUALS } from '../../config/categoryMeta';
import { calculateAverageRating } from '../../services/ratingService';
import type { Member, Offer } from '../../types';
import { Button } from '../common/Button';
import { MemberAvatar } from '../common/MemberAvatar';

interface SkillCardProps {
  offer: Offer;
  mentor: Member;
  availableSlotsCount: number;
  isOwnOffer: boolean;
  onBookClick: (offer: Offer) => void;
  recommendationReason?: string;
}

const LEVEL_DOTS: Record<Offer['level'], { dot: string; text: string }> = {
  Beginner: {
    dot: 'bg-[#10A37F]',
    text: 'text-[#0B7D61] dark:text-[#6EE7C7]',
  },
  Intermediate: {
    dot: 'bg-[#F59E0B]',
    text: 'text-[#B45309] dark:text-[#FCD34D]',
  },
  Advanced: {
    dot: 'bg-[#5546E8]',
    text: 'text-[#4335D6] dark:text-[#B9B3FA]',
  },
};

export function SkillCard({
  offer,
  mentor,
  availableSlotsCount,
  isOwnOffer,
  onBookClick,
  recommendationReason,
}: SkillCardProps) {
  const { average, count } = calculateAverageRating(offer);
  const isFullyBooked = availableSlotsCount === 0;
  const isUnavailable = isOwnOffer || isFullyBooked;
  const visual = CATEGORY_VISUALS[offer.category];
  const CategoryIcon = visual.icon;
  const levelStyle = LEVEL_DOTS[offer.level];

  return (
    <motion.article
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
      whileHover={{ y: -3 }}
      className="surface-card-interactive group relative flex flex-col justify-between overflow-hidden rounded-2xl"
    >
      {/* Top Category Color Hairline */}
      <div className={`h-1 w-full ${visual.accentBar}`} />

      <div className="flex flex-1 flex-col p-5">
        {recommendationReason && (
          <div className="mb-3 inline-flex w-fit items-center gap-1.5 rounded-full border border-[#DCD7FA] bg-[#EEECFD] px-2.5 py-0.5 text-[11px] font-semibold text-[#4335D6] dark:border-[#37307A] dark:bg-[#231F4E] dark:text-[#C5BFFB]">
            <Sparkles className="h-3 w-3" />
            <span>{recommendationReason}</span>
          </div>
        )}

        {/* Top Meta Row: Category + Credit Cost */}
        <div className="flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${visual.pill}`}
          >
            <CategoryIcon className={`h-3.5 w-3.5 ${visual.iconColor}`} />
            {offer.category}
          </span>

          <div className="inline-flex items-center gap-1 rounded-lg border border-[#E8EAF1] bg-[#F7F8FC] px-2.5 py-1 text-xs font-bold text-[#171827] tabular-nums dark:border-[#24283B] dark:bg-[#191C2B] dark:text-[#F4F5FA]">
            <Coins className="h-3.5 w-3.5 text-[#5546E8] dark:text-[#9D95F9]" />
            <span>
              {offer.creditCost} {offer.creditCost === 1 ? 'credit' : 'credits'}
            </span>
          </div>
        </div>

        {/* Title & Description */}
        <h3 className="mt-3.5 text-[16px] font-bold leading-snug text-[#171827] transition-colors group-hover:text-[#5546E8] dark:text-[#F4F5FA] dark:group-hover:text-[#A59FF8]">
          {offer.title}
        </h3>

        <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-[#74778A] dark:text-[#9498B0]">
          {offer.description}
        </p>

        {/* Micro Specs Strip: Level · Duration · Rating */}
        <div className="mt-4 flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-xs font-medium text-[#575B70] dark:text-[#9498B0]">
          <span className={`inline-flex items-center gap-1.5 font-semibold ${levelStyle.text}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${levelStyle.dot}`} />
            {offer.level}
          </span>
          <span className="text-[#D4D8E6] dark:text-[#2E334D]">·</span>
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Clock className="h-3.5 w-3.5 text-[#9498B0]" />
            {offer.duration}m
          </span>
          <span className="text-[#D4D8E6] dark:text-[#2E334D]">·</span>
          <span className="inline-flex items-center gap-1 font-semibold text-[#171827] tabular-nums dark:text-[#F4F5FA]">
            <Star className="h-3.5 w-3.5 fill-[#F59E0B] text-[#F59E0B]" />
            {count > 0 ? `${average} (${count})` : 'New'}
          </span>
        </div>

        {/* Mentor Row */}
        <div className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-[#E8EAF1] bg-[#F7F8FC]/80 px-3 py-2.5 dark:border-[#24283B] dark:bg-[#191C2B]/70">
          <div className="flex min-w-0 items-center gap-2.5">
            <MemberAvatar initials={mentor.avatar} memberId={mentor.id} size="sm" />
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-[#171827] dark:text-[#F4F5FA]">
                {mentor.name}
                {isOwnOffer && (
                  <span className="ml-1.5 rounded bg-[#EEECFD] px-1.5 py-0.5 text-[10px] font-bold text-[#5546E8] dark:bg-[#231F4E] dark:text-[#B9B3FA]">
                    You
                  </span>
                )}
              </p>
              <p className="truncate text-[11px] text-[#74778A] dark:text-[#9498B0]">
                {mentor.role}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Footer Availability & CTA */}
      <div className="border-t border-[#E8EAF1] bg-[#FAFBFD] px-5 py-3.5 dark:border-[#24283B] dark:bg-[#0F111A]">
        <div className="mb-2.5 flex items-center justify-between text-xs">
          <span className="text-[#74778A] dark:text-[#9498B0]">Availability</span>
          {isFullyBooked ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF1F2] px-2.5 py-0.5 text-[11px] font-semibold text-[#BE123C] dark:bg-[#3A1420] dark:text-[#FDA4AF]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#E11D48]" />
              Fully Booked
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#0B7D61] tabular-nums dark:text-[#6EE7C7]">
              <Calendar className="h-3.5 w-3.5 text-[#10A37F]" />
              {availableSlotsCount} open {availableSlotsCount === 1 ? 'slot' : 'slots'}
            </span>
          )}
        </div>

        <Button
          variant={isUnavailable ? 'outline' : 'primary'}
          fullWidth
          disabled={isUnavailable}
          onClick={() => onBookClick(offer)}
        >
          {isOwnOffer ? (
            <>
              <Lock className="h-3.5 w-3.5" />
              Your Offer
            </>
          ) : isFullyBooked ? (
            'Fully Booked'
          ) : (
            'Book Session'
          )}
        </Button>

        {isOwnOffer && (
          <p className="mt-1.5 text-center text-[11px] text-[#74778A] dark:text-[#9498B0]">
            Self-booking disabled for your own offer.
          </p>
        )}
        {!isOwnOffer && isFullyBooked && (
          <p className="mt-1.5 text-center text-[11px] text-[#74778A] dark:text-[#9498B0]">
            All upcoming slots are currently reserved.
          </p>
        )}
      </div>
    </motion.article>
  );
}
