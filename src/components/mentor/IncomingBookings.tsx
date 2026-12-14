import { useState } from 'react';
import { Calendar, CheckCircle2, Clock, Coins, Users } from 'lucide-react';
import { useApp } from '../../hooks/useApp';
import type { BookingStatus } from '../../types';
import { isPromiseLike } from '../../utils/asyncAction';
import { formatDateOnly, formatTimeRange, hasStartPassed } from '../../utils/dateUtils';
import { Button } from '../common/Button';
import { EmptyState } from '../common/EmptyState';
import { MemberAvatar } from '../common/MemberAvatar';

const STATUS_BADGE: Record<BookingStatus, string> = {
  Booked: 'border-[#DCD7FA] bg-[#EEECFD] text-[#4335D6] dark:border-[#37307A] dark:bg-[#231F4E] dark:text-[#C5BFFB]',
  Completed: 'border-[#C5EBDF] bg-[#E8F7F2] text-[#0B7D61] dark:border-[#1B5244] dark:bg-[#103028] dark:text-[#6EE7C7]',
  Cancelled: 'border-[#E8EAF1] bg-[#F1F3F9] text-[#74778A] dark:border-[#24283B] dark:bg-[#191C2B] dark:text-[#9498B0]',
};

export function IncomingBookings() {
  const { state, currentMember, completeBooking } = useApp();
  const [completingId, setCompletingId] = useState<string | null>(null);

  const handleComplete = (bookingId: string) => {
    if (completingId) return;
    const outcome = completeBooking(bookingId);
    if (isPromiseLike(outcome)) {
      setCompletingId(bookingId);
      void outcome.finally(() => setCompletingId(null));
    }
  };

  const incoming = state.bookings
    .filter((b) => b.mentorId === currentMember.id)
    .sort(
      (a, b) =>
        new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
    );

  return (
    <section className="surface-card rounded-2xl p-5 sm:p-6">
      <div className="border-b border-[#E8EAF1] pb-4 dark:border-[#24283B]">
        <h2 className="text-sm sm:text-base font-bold text-[#171827] dark:text-[#F4F5FA]">
          Incoming Bookings ({incoming.length})
        </h2>
        <p className="mt-0.5 text-xs text-[#74778A] dark:text-[#9498B0]">
          Sorted chronologically. Credits transfer to your wallet only after you mark a started session as Completed.
        </p>
      </div>

      {incoming.length === 0 ? (
        <div className="pt-5">
          <EmptyState
            icon={Users}
            title="No incoming bookings yet"
            description="When learners book your skill offers, their sessions will appear here for you to teach and complete."
          />
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          {incoming.map((booking) => {
            const offer = state.offers.find((o) => o.id === booking.offerId);
            const learner = state.members.find((m) => m.id === booking.learnerId);
            const started = hasStartPassed(booking.startTime);

            return (
              <div
                key={booking.id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-[#E8EAF1] bg-[#F7F8FC] p-4 sm:flex-row sm:items-center dark:border-[#24283B] dark:bg-[#0F111A]"
              >
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-[#74778A] ring-1 ring-[#E8EAF1] dark:bg-[#121420] dark:ring-[#24283B]">
                      {booking.bookingCode ?? booking.id}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_BADGE[booking.status]}`}
                    >
                      {booking.status}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-0.5 font-mono text-[11px] font-bold text-[#171827] ring-1 ring-[#E8EAF1] tabular-nums dark:bg-[#121420] dark:text-[#F4F5FA] dark:ring-[#24283B]">
                      <Coins className="h-3 w-3 text-[#10A37F]" />
                      {booking.creditCost} credits
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-[#171827] dark:text-[#F4F5FA]">
                    {offer?.title ?? 'Skill Session'}
                  </h3>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#74778A] dark:text-[#9498B0]">
                    {learner && (
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#171827] dark:text-[#F4F5FA]">
                        <MemberAvatar
                          initials={learner.avatar}
                          memberId={learner.id}
                          size="xs"
                        />
                        Learner: {learner.name}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-[#9498B0]" />
                      {formatDateOnly(booking.startTime)}
                    </span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Clock className="h-3.5 w-3.5 text-[#9498B0]" />
                      {formatTimeRange(booking.startTime, booking.endTime)}
                    </span>
                  </div>
                </div>

                <div className="flex shrink-0 flex-col items-start gap-1.5 sm:items-end">
                  {booking.status === 'Booked' && (
                    <>
                      <Button
                        size="sm"
                        variant={started ? 'mint' : 'outline'}
                        disabled={completingId === booking.id}
                        onClick={() => handleComplete(booking.id)}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        {completingId === booking.id ? 'Completing...' : 'Mark Completed'}
                      </Button>
                      <span className="text-[11px] font-medium text-[#74778A] dark:text-[#9498B0]">
                        {started
                          ? `Ready to complete (+${booking.creditCost} credits)`
                          : 'Waiting for scheduled start time'}
                      </span>
                    </>
                  )}

                  {booking.status === 'Completed' && (
                    <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-[#10A37F] tabular-nums dark:text-[#34D399]">
                      <CheckCircle2 className="h-4 w-4" />
                      +{booking.creditCost} credits earned
                    </span>
                  )}

                  {booking.status === 'Cancelled' && (
                    <span className="text-xs font-medium text-[#74778A]">
                      Cancelled by learner
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
