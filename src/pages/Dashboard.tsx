import { useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Coins,
  GraduationCap,
  SlidersHorizontal,
  Star,
  Wallet as WalletIcon,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../components/common/Button';
import { MemberAvatar } from '../components/common/MemberAvatar';
import { CategoryDistributionChart } from '../components/dashboard/CategoryDistributionChart';
import { BookingModal } from '../components/marketplace/BookingModal';
import { SkillCard } from '../components/marketplace/SkillCard';
import { MAX_ACTIVE_BOOKINGS, MY_NAME, ROLL_NUMBER } from '../config/appConfig';
import { useApp } from '../hooks/useApp';
import { getAvailableSlots } from '../services/offerService';
import {
  getMentorLeaderboard,
  getRecommendedOffers,
} from '../services/recommendationService';
import { getTransactionHistory } from '../services/walletService';
import type { Offer } from '../types';
import { formatDateOnly, formatDateTime, formatTimeRange } from '../utils/dateUtils';

export function Dashboard() {
  const { state, currentMember, walletSummary } = useApp();
  const [bookingOffer, setBookingOffer] = useState<Offer | null>(null);

  const activeLearnerBookings = state.bookings.filter(
    (b) => b.learnerId === currentMember.id && b.status === 'Booked'
  );
  const completedLearnerSessions = state.bookings.filter(
    (b) => b.learnerId === currentMember.id && b.status === 'Completed'
  );
  const completedMentorSessions = state.bookings.filter(
    (b) => b.mentorId === currentMember.id && b.status === 'Completed'
  );
  const skillsOfferedCount = state.offers.filter(
    (o) => o.mentorId === currentMember.id
  ).length;

  const upcomingSessions = state.bookings
    .filter(
      (b) =>
        (b.learnerId === currentMember.id || b.mentorId === currentMember.id) &&
        b.status === 'Booked'
    )
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
    .slice(0, 4);

  const recentTransactions = getTransactionHistory(state, currentMember.id).slice(0, 4);
  const recommendedOffers = getRecommendedOffers(state, currentMember.id, 3);
  const leaderboard = getMentorLeaderboard(state).slice(0, 4);

  return (
    <div className="space-y-6">
      {/* Editorial Welcome & Live Studio Bar */}
      <section className="surface-card relative overflow-hidden rounded-2xl p-5 sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(85,70,232,0.11)_0%,rgba(16,163,127,0.06)_45%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(85,70,232,0.22)_0%,transparent_70%)]"
        />

        <div className="relative grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-3.5">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#E8EAF1] bg-[#F7F8FC] px-3 py-1 text-[11px] font-semibold text-[#575B70] dark:border-[#24283B] dark:bg-[#191C2B] dark:text-[#9498B0]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#10A37F]" />
              <span>Peer Time-Credit Marketplace</span>
              <span className="text-[#D4D8E6] dark:text-[#2E334D]">·</span>
              <span className="text-[#171827] dark:text-[#F4F5FA]">
                Signed in as {currentMember.name}
              </span>
            </div>

            <h2 className="text-2xl font-extrabold tracking-tight text-[#171827] sm:text-3xl lg:text-[34px] lg:leading-[1.15] dark:text-[#F4F5FA]">
              Your Skills Are Worth Something.
            </h2>

            <p className="max-w-xl text-sm leading-relaxed text-[#74778A] dark:text-[#9498B0]">
              Teach what you know. Learn what you don&apos;t. Exchange knowledge
              without exchanging money.
            </p>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <Link to="/marketplace">
                <Button variant="primary" size="lg">
                  Explore Skills
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/mentor">
                <Button variant="outline" size="lg">
                  <GraduationCap className="h-4 w-4 text-[#5546E8] dark:text-[#9D95F9]" />
                  Become a Mentor
                </Button>
              </Link>
              <Link
                to="/wallet"
                className="inline-flex h-11 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-[#575B70] transition-colors hover:bg-[#F1F3F9] hover:text-[#171827] dark:text-[#9498B0] dark:hover:bg-[#191C2B] dark:hover:text-[#F4F5FA]"
              >
                <WalletIcon className="h-3.5 w-3.5 text-[#10A37F]" />
                View Ledger
              </Link>
            </div>
          </div>

          {/* Live Account Snapshot + Shortcuts */}
          <div className="lg:col-span-5">
            <div className="rounded-xl border border-[#E8EAF1] bg-[#F7F8FC] p-4 dark:border-[#24283B] dark:bg-[#0F111A]">
              <div className="flex items-center justify-between border-b border-[#E8EAF1] pb-2.5 dark:border-[#24283B]">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#74778A] dark:text-[#9498B0]">
                  Member Snapshot
                </span>
                <span className="inline-flex items-center gap-1 rounded-md bg-[#E8F7F2] px-2 py-0.5 text-[10px] font-bold text-[#0B7D61] dark:bg-[#103028] dark:text-[#6EE7C7]">
                  <CheckCircle2 className="h-3 w-3" />
                  Ledger Reconciled
                </span>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2.5">
                <Link
                  to="/wallet"
                  className="rounded-xl border border-[#E8EAF1] bg-white p-3 transition-colors hover:border-[#5546E8]/40 dark:border-[#24283B] dark:bg-[#121420]"
                >
                  <p className="text-[11px] font-medium text-[#74778A] dark:text-[#9498B0]">
                    Wallet Balance
                  </p>
                  <p className="mt-1 font-mono text-xl font-extrabold text-[#171827] tabular-nums dark:text-[#F4F5FA]">
                    {walletSummary.balance}{' '}
                    <span className="font-sans text-xs font-semibold text-[#10A37F]">
                      credits
                    </span>
                  </p>
                </Link>

                <Link
                  to="/sessions"
                  className="rounded-xl border border-[#E8EAF1] bg-white p-3 transition-colors hover:border-[#5546E8]/40 dark:border-[#24283B] dark:bg-[#121420]"
                >
                  <p className="text-[11px] font-medium text-[#74778A] dark:text-[#9498B0]">
                    Booking Quota
                  </p>
                  <p className="mt-1 font-mono text-xl font-extrabold text-[#171827] tabular-nums dark:text-[#F4F5FA]">
                    {activeLearnerBookings.length}
                    <span className="text-xs font-semibold text-[#74778A]">
                      /{MAX_ACTIVE_BOOKINGS} active
                    </span>
                  </p>
                </Link>
              </div>

              {/* Quick Shortcuts */}
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <Link
                  to="/sessions"
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E8EAF1] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#171827] transition-colors hover:border-[#5546E8]/40 hover:text-[#5546E8] dark:border-[#24283B] dark:bg-[#121420] dark:text-[#F4F5FA]"
                >
                  My Sessions
                  <ArrowUpRight className="h-3 w-3 text-[#74778A]" />
                </Link>
                <Link
                  to="/mentor"
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E8EAF1] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#171827] transition-colors hover:border-[#5546E8]/40 hover:text-[#5546E8] dark:border-[#24283B] dark:bg-[#121420] dark:text-[#F4F5FA]"
                >
                  Publish Offer
                  <ArrowUpRight className="h-3 w-3 text-[#74778A]" />
                </Link>
                <Link
                  to="/settings"
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E8EAF1] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#171827] transition-colors hover:border-[#5546E8]/40 hover:text-[#5546E8] dark:border-[#24283B] dark:bg-[#121420] dark:text-[#F4F5FA]"
                >
                  <SlidersHorizontal className="h-3 w-3 text-[#74778A]" />
                  Switch Member
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Live Overview KPI Strip */}
      <section aria-label="Member statistics" className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <Link
          to="/wallet"
          className="surface-card-interactive rounded-2xl p-4 sm:p-5"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#74778A] dark:text-[#9498B0]">
              Available Credits
            </span>
            <span className="flex h-7.5 w-7.5 items-center justify-center rounded-lg bg-[#E8F7F2] text-[#10A37F] dark:bg-[#103028] dark:text-[#34D399]">
              <Coins className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2.5 font-mono text-2xl font-extrabold text-[#171827] tabular-nums sm:text-[28px] dark:text-[#F4F5FA]">
            {walletSummary.balance}
          </p>
          <p className="mt-1 text-[11px] font-medium text-[#74778A] tabular-nums dark:text-[#9498B0]">
            +{walletSummary.totalEarned} earned · -{walletSummary.totalSpent} spent
          </p>
        </Link>

        <Link
          to="/sessions"
          className="surface-card-interactive rounded-2xl p-4 sm:p-5"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#74778A] dark:text-[#9498B0]">
              Active Bookings
            </span>
            <span className="flex h-7.5 w-7.5 items-center justify-center rounded-lg bg-[#EEECFD] text-[#5546E8] dark:bg-[#231F4E] dark:text-[#A59FF8]">
              <Calendar className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2.5 font-mono text-2xl font-extrabold text-[#171827] tabular-nums sm:text-[28px] dark:text-[#F4F5FA]">
            {activeLearnerBookings.length}
            <span className="text-sm font-semibold text-[#74778A]">/{MAX_ACTIVE_BOOKINGS}</span>
          </p>
          <p className="mt-1 text-[11px] font-medium text-[#74778A] dark:text-[#9498B0]">
            Upcoming learner slots
          </p>
        </Link>

        <Link
          to="/sessions"
          className="surface-card-interactive rounded-2xl p-4 sm:p-5"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#74778A] dark:text-[#9498B0]">
              Completed Sessions
            </span>
            <span className="flex h-7.5 w-7.5 items-center justify-center rounded-lg bg-[#E9F6FE] text-[#0284C7] dark:bg-[#112A3E] dark:text-[#38BDF8]">
              <CheckCircle2 className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2.5 font-mono text-2xl font-extrabold text-[#171827] tabular-nums sm:text-[28px] dark:text-[#F4F5FA]">
            {completedLearnerSessions.length + completedMentorSessions.length}
          </p>
          <p className="mt-1 text-[11px] font-medium text-[#74778A] tabular-nums dark:text-[#9498B0]">
            {completedLearnerSessions.length} learned · {completedMentorSessions.length} taught
          </p>
        </Link>

        <Link
          to="/mentor"
          className="surface-card-interactive rounded-2xl p-4 sm:p-5"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#74778A] dark:text-[#9498B0]">
              Skills Offered
            </span>
            <span className="flex h-7.5 w-7.5 items-center justify-center rounded-lg bg-[#FEF6E6] text-[#D97706] dark:bg-[#36260E] dark:text-[#FBBF24]">
              <BookOpen className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2.5 font-mono text-2xl font-extrabold text-[#171827] tabular-nums sm:text-[28px] dark:text-[#F4F5FA]">
            {skillsOfferedCount}
          </p>
          <p className="mt-1 text-[11px] font-medium text-[#74778A] dark:text-[#9498B0]">
            Published on Mentor Desk
          </p>
        </Link>
      </section>

      {/* Recommended Skills */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[#171827] dark:text-[#F4F5FA]">
              Recommended for {currentMember.name}
            </h2>
            <p className="text-xs text-[#74778A] dark:text-[#9498B0]">
              Peer skill offers matched to your learning history and top ratings.
            </p>
          </div>
          <Link
            to="/marketplace"
            className="inline-flex items-center gap-1 rounded-lg border border-[#E8EAF1] bg-white px-3 py-1.5 text-xs font-semibold text-[#5546E8] transition-colors hover:bg-[#EEECFD] dark:border-[#24283B] dark:bg-[#121420] dark:text-[#A59FF8]"
          >
            View all {state.offers.length} skills
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {recommendedOffers.map(({ offer, reason }) => {
            const mentor = state.members.find((m) => m.id === offer.mentorId)!;
            const openCount = getAvailableSlots(state, offer.id).length;
            return (
              <SkillCard
                key={offer.id}
                offer={offer}
                mentor={mentor}
                availableSlotsCount={openCount}
                isOwnOffer={offer.mentorId === currentMember.id}
                onBookClick={setBookingOffer}
                recommendationReason={reason}
              />
            );
          })}
        </div>
      </section>

      {/* Workspace Activity & Analytics Grid */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-7 space-y-6">
          <CategoryDistributionChart state={state} />

          {/* Top Peer Mentors */}
          <div className="surface-card rounded-2xl p-5">
            <div className="flex items-center justify-between border-b border-[#E8EAF1] pb-3.5 dark:border-[#24283B]">
              <h3 className="flex items-center gap-2 text-sm sm:text-[15px] font-bold text-[#171827] dark:text-[#F4F5FA]">
                <Award className="h-4 w-4 text-[#F59E0B]" />
                Top Peer Mentors
              </h3>
              <span className="text-[11px] font-semibold text-[#74778A] dark:text-[#9498B0]">
                Live rankings
              </span>
            </div>

            <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {leaderboard.map((entry, idx) => (
                <div
                  key={entry.member.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#E8EAF1] bg-[#F7F8FC]/70 p-3 dark:border-[#24283B] dark:bg-[#191C2B]/60"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-white font-mono text-[11px] font-bold text-[#74778A] ring-1 ring-[#E8EAF1] dark:bg-[#121420] dark:ring-[#24283B]">
                      {idx + 1}
                    </span>
                    <MemberAvatar
                      initials={entry.member.avatar}
                      memberId={entry.member.id}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-[#171827] dark:text-[#F4F5FA]">
                        {entry.member.name}
                      </p>
                      <p className="text-[11px] text-[#74778A] tabular-nums dark:text-[#9498B0]">
                        {entry.completedSessions} taught · {entry.activeOffers} offers
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white px-2 py-1 text-xs font-bold text-[#B45309] ring-1 ring-[#E8EAF1] tabular-nums dark:bg-[#121420] dark:text-[#FCD34D] dark:ring-[#24283B]">
                    <Star className="h-3 w-3 fill-[#F59E0B] text-[#F59E0B]" />
                    {entry.averageRating || '—'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Rail: Upcoming Schedule & Recent Activity */}
        <div className="xl:col-span-5 space-y-6">
          {/* Upcoming Sessions */}
          <div className="surface-card rounded-2xl p-5">
            <div className="flex items-center justify-between border-b border-[#E8EAF1] pb-3.5 dark:border-[#24283B]">
              <h3 className="text-sm sm:text-[15px] font-bold text-[#171827] dark:text-[#F4F5FA]">
                Upcoming Schedule
              </h3>
              <Link
                to="/sessions"
                className="text-xs font-semibold text-[#5546E8] hover:underline dark:text-[#A59FF8]"
              >
                Manage
              </Link>
            </div>

            {upcomingSessions.length === 0 ? (
              <div className="py-8 text-center">
                <p className="text-xs text-[#74778A] dark:text-[#9498B0]">
                  No upcoming sessions scheduled yet.
                </p>
                <Link
                  to="/marketplace"
                  className="mt-2 inline-block text-xs font-semibold text-[#5546E8] dark:text-[#A59FF8]"
                >
                  Browse open slots →
                </Link>
              </div>
            ) : (
              <div className="mt-3.5 space-y-2.5">
                {upcomingSessions.map((b) => {
                  const offer = state.offers.find((o) => o.id === b.offerId);
                  const isTeaching = b.mentorId === currentMember.id;
                  return (
                    <div
                      key={b.id}
                      className="rounded-xl border border-[#E8EAF1] bg-[#F7F8FC]/70 p-3 dark:border-[#24283B] dark:bg-[#191C2B]/60"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                            isTeaching
                              ? 'bg-[#E8F7F2] text-[#0B7D61] dark:bg-[#103028] dark:text-[#6EE7C7]'
                              : 'bg-[#EEECFD] text-[#4335D6] dark:bg-[#231F4E] dark:text-[#C5BFFB]'
                          }`}
                        >
                          {isTeaching ? 'Teaching' : 'Learning'}
                        </span>
                        <span className="font-mono text-[11px] text-[#74778A]">
                          {b.bookingCode ?? b.id}
                        </span>
                      </div>
                      <p className="mt-1.5 truncate text-xs font-bold text-[#171827] dark:text-[#F4F5FA]">
                        {offer?.title ?? 'Session'}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#74778A] dark:text-[#9498B0]">
                        {formatDateOnly(b.startTime)} · {formatTimeRange(b.startTime, b.endTime)}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Recent Credit Activity */}
          <div className="surface-card rounded-2xl p-5">
            <div className="flex items-center justify-between border-b border-[#E8EAF1] pb-3.5 dark:border-[#24283B]">
              <h3 className="text-sm sm:text-[15px] font-bold text-[#171827] dark:text-[#F4F5FA]">
                Recent Credit Activity
              </h3>
              <Link
                to="/wallet"
                className="text-xs font-semibold text-[#5546E8] hover:underline dark:text-[#A59FF8]"
              >
                Full Ledger
              </Link>
            </div>

            {recentTransactions.length === 0 ? (
              <div className="py-8 text-center">
                <p className="text-xs text-[#74778A] dark:text-[#9498B0]">
                  No ledger activity yet. You have {walletSummary.balance} starting credits ready to use.
                </p>
              </div>
            ) : (
              <div className="mt-3.5 space-y-2.5">
                {recentTransactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#E8EAF1] bg-[#F7F8FC]/70 p-3 dark:border-[#24283B] dark:bg-[#191C2B]/60"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#171827] dark:text-[#F4F5FA]">
                        {tx.description}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#74778A] dark:text-[#9498B0]">
                        {tx.type} · {formatDateTime(tx.createdAt)}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 font-mono text-xs font-bold tabular-nums ${
                        tx.amount > 0
                          ? 'text-[#10A37F] dark:text-[#34D399]'
                          : tx.amount < 0
                            ? 'text-[#E11D48] dark:text-[#FDA4AF]'
                            : 'text-[#74778A]'
                      }`}
                    >
                      {tx.amount > 0 ? `+${tx.amount}` : tx.amount}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {completedLearnerSessions.length > 0 && (
              <div className="mt-4 border-t border-[#E8EAF1] pt-3 dark:border-[#24283B]">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#9498B0]">
                  Recently Completed Learning
                </p>
                {completedLearnerSessions.slice(0, 2).map((b) => {
                  const offer = state.offers.find((o) => o.id === b.offerId);
                  return (
                    <div
                      key={b.id}
                      className="mt-2 flex items-center justify-between gap-2 text-xs text-[#171827] dark:text-[#F4F5FA]"
                    >
                      <span className="truncate font-medium">{offer?.title}</span>
                      <span className="shrink-0 text-[11px] font-semibold text-[#10A37F] dark:text-[#34D399]">
                        {b.rating ? `Rated ${b.rating}★` : 'Ready to rate'}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Landing Page Roll Number & Attribution Footer */}
      <footer className="surface-card rounded-2xl px-5 py-4">
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#74778A] dark:text-[#9498B0]">
          <div className="flex items-center gap-2.5">
            <img src="/logo.svg" alt="SkillSwap" className="h-5 w-5" />
            <span className="font-bold text-[#171827] dark:text-[#F4F5FA]">
              SkillSwap
            </span>
            <span>· Share What You Know. Learn What You Love.</span>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="rounded-lg border border-[#E8EAF1] bg-[#F7F8FC] px-2.5 py-1 font-medium text-[#575B70] dark:border-[#24283B] dark:bg-[#191C2B] dark:text-[#9498B0]">
              Student: <strong className="text-[#171827] dark:text-[#F4F5FA]">{MY_NAME}</strong>
            </span>
            <span className="rounded-lg border border-[#DCD7FA] bg-[#EEECFD] px-2.5 py-1 font-mono font-bold text-[#4335D6] dark:border-[#37307A] dark:bg-[#231F4E] dark:text-[#C5BFFB]">
              Roll No: {ROLL_NUMBER}
            </span>
          </div>
        </div>
      </footer>

      <BookingModal offer={bookingOffer} onClose={() => setBookingOffer(null)} />
    </div>
  );
}
