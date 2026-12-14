import { useState } from 'react';
import { Calendar, Clock, Coins, Star, XCircle } from 'lucide-react';
import { calculateRefund } from '../../services/sessionService';
import type { ActionResult, Booking, BookingStatus, Member, Offer, OfferRating } from '../../types';
import type { MaybePromise } from '../../utils/asyncAction';
import { formatDateOnly, formatTimeRange, hasStartPassed } from '../../utils/dateUtils';
import { Button } from '../common/Button';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { MemberAvatar } from '../common/MemberAvatar';
import { RatingModal } from './RatingModal';

interface SessionCardProps {
  booking: Booking;
  offer: Offer | undefined;
  mentor: Member | undefined;
  onCancel: (
    bookingId: string
  ) => MaybePromise<ActionResult<{ booking: Booking; refundAmount: number }> | void>;
  onRate: (
    bookingId: string,
    score: number,
    comment?: string
  ) => MaybePromise<ActionResult<OfferRating> | void>;
}

const STATUS_STYLES: Record<BookingStatus, { badge: string; stripe: string }> = {
  Booked: {
    badge: 'bg-[#EEECFD] text-[#4335D6] border-[#DCD7FA] dark:bg-[#231F4E] dark:text-[#C5BFFB] dark:border-[#37307A]',
    stripe: 'bg-[#5546E8]',
  },
  Completed: {
    badge: 'bg-[#E8F7F2] text-[#0B7D61] border-[#C5EBDF] dark:bg-[#103028] dark:text-[#6EE7C7] dark:border-[#1B5244]',
    stripe: 'bg-[#10A37F]',
  },
  Cancelled: {
    badge: 'bg-[#F1F3F9] text-[#74778A] border-[#E8EAF1] dark:bg-[#191C2B] dark:text-[#9498B0] dark:border-[#24283B]',
    stripe: 'bg-[#9498B0]',
  },
};

export function SessionCard({
  booking,
  offer,
  mentor,
  onCancel,
  onRate,
}: SessionCardProps) {
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [showRateModal, setShowRateModal] = useState(false);

  const startPassed = hasStartPassed(booking.startTime);
  const refundPreview = calculateRefund(booking.creditCost, booking.startTime);
  const durationMins =
    offer?.duration ??
    Math.round(
      (new Date(booking.endTime).getTime() - new Date(booking.startTime).getTime()) /
        60000
    );
  const style = STATUS_STYLES[booking.status];

  return (
    <>
      <article className="surface-card relative flex flex-col justify-between gap-4 overflow-hidden rounded-2xl p-5 pl-6 sm:flex-row sm:items-center">
        <div className={`absolute bottom-0 left-0 top-0 w-1 ${style.stripe}`} />

        <div className="min-w-0 flex-1 space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-[#F7F8FC] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#74778A] ring-1 ring-[#E8EAF1] dark:bg-[#191C2B] dark:text-[#9498B0] dark:ring-[#24283B]">
              {booking.bookingCode ?? booking.id}
            </span>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${style.badge}`}
            >
              {booking.status === 'Booked'
                ? startPassed
                  ? 'Booked (Started)'
                  : 'Booked (Upcoming)'
                : booking.status}
            </span>
            <span className="inline-flex items-center gap-1 rounded-lg border border-[#E8EAF1] bg-[#F7F8FC] px-2 py-0.5 font-mono text-[11px] font-bold text-[#171827] tabular-nums dark:border-[#24283B] dark:bg-[#191C2B] dark:text-[#F4F5FA]">
              <Coins className="h-3 w-3 text-[#5546E8] dark:text-[#9D95F9]" />
              {booking.creditCost} {booking.creditCost === 1 ? 'credit' : 'credits'}
            </span>
          </div>

          <h3 className="text-[15px] sm:text-base font-bold text-[#171827] dark:text-[#F4F5FA]">
            {offer?.title ?? 'Skill Session'}
          </h3>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#74778A] dark:text-[#9498B0]">
            {mentor && (
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#171827] dark:text-[#F4F5FA]">
                <MemberAvatar initials={mentor.avatar} memberId={mentor.id} size="xs" />
                {mentor.name}
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5 text-[#9498B0]" />
              {formatDateOnly(booking.startTime)}
            </span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Clock className="h-3.5 w-3.5 text-[#9498B0]" />
              {formatTimeRange(booking.startTime, booking.endTime)} ({durationMins}m)
            </span>
          </div>

          {booking.status === 'Cancelled' && typeof booking.refundAmount === 'number' && (
            <p className="inline-flex items-center rounded-lg bg-[#E9F6FE] px-2.5 py-1 text-xs font-semibold text-[#0369A1] dark:bg-[#112A3E] dark:text-[#7DD3FC]">
              Refunded {booking.refundAmount} {booking.refundAmount === 1 ? 'credit' : 'credits'} to your wallet.
            </p>
          )}
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
          {booking.status === 'Booked' && !startPassed && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowCancelConfirm(true)}
              className="border-[#FECDD3] text-[#BE123C] hover:bg-[#FFF1F2] dark:border-[#5E1D2F] dark:text-[#FDA4AF] dark:hover:bg-[#3A1420]"
            >
              <XCircle className="h-3.5 w-3.5" />
              Cancel Session
            </Button>
          )}

          {booking.status === 'Booked' && startPassed && (
            <span className="rounded-xl border border-[#E8EAF1] bg-[#F7F8FC] px-3 py-1.5 text-xs font-semibold text-[#575B70] dark:border-[#24283B] dark:bg-[#191C2B] dark:text-[#9498B0]">
              Awaiting mentor completion
            </span>
          )}

          {booking.status === 'Completed' && booking.rating === null && (
            <Button
              variant="mint"
              size="sm"
              onClick={() => setShowRateModal(true)}
            >
              <Star className="h-3.5 w-3.5" />
              Rate Mentor
            </Button>
          )}

          {booking.status === 'Completed' && booking.rating !== null && (
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-[#FDE5B8] bg-[#FEF6E6] px-3 py-1.5 text-xs font-bold text-[#B45309] tabular-nums dark:border-[#5D4116] dark:bg-[#36260E] dark:text-[#FCD34D]">
              <Star className="h-3.5 w-3.5 fill-[#F59E0B] text-[#F59E0B]" />
              <span>Rated {booking.rating}/5</span>
            </div>
          )}
        </div>
      </article>

      <ConfirmDialog
        isOpen={showCancelConfirm}
        onClose={() => setShowCancelConfirm(false)}
        onConfirm={() => onCancel(booking.id)}
        title="Cancel Booked Session?"
        confirmLabel={`Cancel & Refund ${refundPreview.refundAmount} ${refundPreview.refundAmount === 1 ? 'Credit' : 'Credits'}`}
        description={
          <div className="space-y-2.5">
            <p>
              You are cancelling <strong className="text-[#171827] dark:text-[#F4F5FA]">{offer?.title}</strong> scheduled for{' '}
              <strong className="text-[#171827] dark:text-[#F4F5FA]">{formatDateOnly(booking.startTime)}</strong>.
            </p>
            <div className="rounded-xl border border-[#E8EAF1] bg-[#F7F8FC] p-3 text-xs dark:border-[#24283B] dark:bg-[#191C2B]">
              <p className="font-bold text-[#171827] dark:text-[#F4F5FA]">
                2-Hour Cancellation Rule Applied:
              </p>
              <p className="mt-1 text-[#575B70] dark:text-[#9498B0]">
                {refundPreview.isFullRefund
                  ? `More than 2 hours before start → 100% refund (${refundPreview.refundAmount} of ${booking.creditCost} credits).`
                  : `Less than 2 hours before start → 50% refund rounded down (${refundPreview.refundAmount} of ${booking.creditCost} credits).`}
              </p>
            </div>
            <p className="text-xs text-[#74778A]">
              This time slot will immediately reopen for other learners.
            </p>
          </div>
        }
      />

      <RatingModal
        isOpen={showRateModal}
        onClose={() => setShowRateModal(false)}
        skillTitle={offer?.title ?? 'Session'}
        mentorName={mentor?.name ?? 'Mentor'}
        onSubmit={(score, comment) => onRate(booking.id, score, comment)}
      />
    </>
  );
}
