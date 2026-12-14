import { useMemo, useState } from 'react';
import { CalendarCheck, Compass, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../components/common/Button';
import { EmptyState } from '../components/common/EmptyState';
import { SessionCard } from '../components/sessions/SessionCard';
import { type SessionFilterTab, SessionTabs } from '../components/sessions/SessionTabs';
import { MAX_ACTIVE_BOOKINGS } from '../config/appConfig';
import { useApp } from '../hooks/useApp';

export function MySessions() {
  const { state, currentMember, cancelBooking, rateSession } = useApp();
  const [activeTab, setActiveTab] = useState<SessionFilterTab>('All');

  const learnerBookings = useMemo(() => {
    return state.bookings
      .filter((b) => b.learnerId === currentMember.id)
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  }, [state.bookings, currentMember.id]);

  const counts = useMemo<Record<SessionFilterTab, number>>(() => {
    return {
      All: learnerBookings.length,
      Booked: learnerBookings.filter((b) => b.status === 'Booked').length,
      Completed: learnerBookings.filter((b) => b.status === 'Completed').length,
      Cancelled: learnerBookings.filter((b) => b.status === 'Cancelled').length,
    };
  }, [learnerBookings]);

  const visibleBookings = useMemo(() => {
    if (activeTab === 'All') return learnerBookings;
    return learnerBookings.filter((b) => b.status === activeTab);
  }, [learnerBookings, activeTab]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3.5 sm:flex-row sm:items-center">
        <SessionTabs
          activeTab={activeTab}
          onChange={setActiveTab}
          counts={counts}
        />

        <div className="surface-card inline-flex items-center gap-3 rounded-xl px-3.5 py-2 text-xs font-medium text-[#74778A] dark:text-[#9498B0]">
          <span>
            Active Bookings:{' '}
            <strong className="font-mono font-bold text-[#171827] tabular-nums dark:text-[#F4F5FA]">
              {counts.Booked} / {MAX_ACTIVE_BOOKINGS}
            </strong>
          </span>
          <span className="flex items-center gap-1" aria-hidden="true">
            {Array.from({ length: MAX_ACTIVE_BOOKINGS }).map((_, idx) => (
              <span
                key={idx}
                className={`h-2 w-2 rounded-full ${
                  idx < counts.Booked
                    ? 'bg-[#5546E8]'
                    : 'bg-[#E8EAF1] dark:bg-[#24283B]'
                }`}
              />
            ))}
          </span>
        </div>
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-[#DCD7FA] bg-[#EEECFD]/60 px-4 py-3 text-xs text-[#372DB5] dark:border-[#37307A] dark:bg-[#231F4E]/50 dark:text-[#C5BFFB]">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#5546E8] dark:text-[#9D95F9]" />
        <p className="leading-relaxed">
          <strong>Cancellation &amp; Rating Policy:</strong> Cancel at least{' '}
          <strong>2 hours</strong> before session start for a{' '}
          <strong>100% credit refund</strong>, or within 2 hours for a{' '}
          <strong>50% refund (rounded down)</strong>. After a mentor marks a session
          Completed, you can submit one 1–5 star rating.
        </p>
      </div>

      {visibleBookings.length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title={
            activeTab === 'All'
              ? 'No booked sessions yet'
              : `No ${activeTab.toLowerCase()} sessions`
          }
          description="Explore peer skill offers in the marketplace and reserve a time slot using your credits."
          action={
            <Link to="/marketplace">
              <Button variant="primary">
                <Compass className="h-4 w-4" />
                Explore Skills
              </Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-3.5">
          {visibleBookings.map((booking) => {
            const offer = state.offers.find((o) => o.id === booking.offerId);
            const mentor = state.members.find((m) => m.id === booking.mentorId);
            return (
              <SessionCard
                key={booking.id}
                booking={booking}
                offer={offer}
                mentor={mentor}
                onCancel={cancelBooking}
                onRate={rateSession}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
