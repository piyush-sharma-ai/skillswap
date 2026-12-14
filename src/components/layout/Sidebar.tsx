import {
  CalendarCheck,
  Compass,
  GraduationCap,
  LayoutDashboard,
  Settings,
  Wallet,
} from 'lucide-react';
import { motion } from 'motion/react';
import { NavLink } from 'react-router-dom';
import { APP_NAME, APP_TAGLINE } from '../../config/appConfig';
import { useApp } from '../../hooks/useApp';
import { MemberAvatar } from '../common/MemberAvatar';

export const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { to: '/marketplace', label: 'Explore Skills', icon: Compass },
  { to: '/sessions', label: 'My Sessions', icon: CalendarCheck },
  { to: '/wallet', label: 'Credit Wallet', icon: Wallet },
  { to: '/mentor', label: 'Mentor Desk', icon: GraduationCap },
  { to: '/settings', label: 'Settings & Demo', icon: Settings },
];

export function Sidebar() {
  const { state, currentMember, walletSummary, switchMember } = useApp();

  const activeLearnerSessions = state.bookings.filter(
    (b) => b.learnerId === currentMember.id && b.status === 'Booked'
  ).length;

  const incomingMentorBookings = state.bookings.filter(
    (b) => b.mentorId === currentMember.id && b.status === 'Booked'
  ).length;

  return (
    <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-[264px] lg:shrink-0 lg:flex-col border-r border-[#E8EAF1] bg-white dark:border-[#24283B] dark:bg-[#121420]">
      {/* Brand Lockup — full non-truncated tagline */}
      <div className="flex items-start gap-3 px-5 pt-5 pb-4 border-b border-[#E8EAF1] dark:border-[#24283B]">
        <img src="/logo.svg" alt="SkillSwap logo" className="mt-0.5 h-9 w-9 shrink-0" />
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-[15px] font-extrabold tracking-tight text-[#171827] dark:text-[#F4F5FA]">
              {APP_NAME}
            </span>
            <span className="rounded-md bg-[#EEECFD] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#5546E8] dark:bg-[#231F4E] dark:text-[#B9B3FA]">
              Beta
            </span>
          </div>
          <p className="mt-0.5 text-[11px] font-medium leading-snug text-[#74778A] dark:text-[#9498B0]">
            {APP_TAGLINE}
          </p>
        </div>
      </div>

      {/* Primary Nav */}
      <nav
        className="flex-1 overflow-y-auto space-y-1 px-3 py-4"
        aria-label="Primary navigation"
      >
        <p className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-widest text-[#9498B0]">
          Workspace
        </p>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const badge =
            item.to === '/sessions' && activeLearnerSessions > 0
              ? activeLearnerSessions
              : item.to === '/mentor' && incomingMentorBookings > 0
                ? incomingMentorBookings
                : null;

          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.exact}
              className={({ isActive }) =>
                `relative flex items-center justify-between rounded-xl px-3 py-2.5 text-[13px] font-semibold transition-colors ${
                  isActive
                    ? 'text-[#5546E8] dark:text-[#FFFFFF]'
                    : 'text-[#575B70] hover:bg-[#F7F8FC] hover:text-[#171827] dark:text-[#9498B0] dark:hover:bg-[#191C2B] dark:hover:text-[#F4F5FA]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.span
                      layoutId="sidebar-active-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-xl bg-[#EEECFD]/85 ring-1 ring-[#5546E8]/15 dark:bg-[#231F4E] dark:ring-[#5546E8]/40"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-2.5">
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        isActive
                          ? 'text-[#5546E8] dark:text-[#A59FF8]'
                          : 'text-[#74778A] dark:text-[#7E839C]'
                      }`}
                    />
                    <span>{item.label}</span>
                  </span>
                  {badge !== null && (
                    <span
                      className={`relative z-10 inline-flex h-5 min-w-5 items-center justify-center rounded-md px-1.5 font-mono text-[11px] font-bold tabular-nums ${
                        isActive
                          ? 'bg-[#5546E8] text-white'
                          : 'bg-[#F1F3F9] text-[#171827] dark:bg-[#191C2B] dark:text-[#F4F5FA]'
                      }`}
                    >
                      {badge}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Active Member Profile Dock */}
      <div className="border-t border-[#E8EAF1] p-3.5 dark:border-[#24283B]">
        <div className="rounded-xl border border-[#E8EAF1] bg-[#F7F8FC] p-3 dark:border-[#24283B] dark:bg-[#0F111A]">
          <div className="flex items-center gap-2.5">
            <MemberAvatar
              initials={currentMember.avatar}
              memberId={currentMember.id}
              size="md"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-1.5">
                <p className="truncate text-[13px] font-bold text-[#171827] dark:text-[#F4F5FA]">
                  {currentMember.name}
                </p>
                <span className="shrink-0 rounded-md bg-[#E8F7F2] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#10A37F] tabular-nums dark:bg-[#103028] dark:text-[#34D399]">
                  {walletSummary.balance}c
                </span>
              </div>
              <p className="truncate text-[11px] text-[#74778A] dark:text-[#9498B0]">
                {currentMember.role}
              </p>
            </div>
          </div>

          <label
            htmlFor="sidebar-member-switcher"
            className="mt-2.5 block text-[10px] font-bold uppercase tracking-wider text-[#9498B0]"
          >
            Switch Demo Member
          </label>
          <select
            id="sidebar-member-switcher"
            value={currentMember.id}
            onChange={(e) => switchMember(e.target.value)}
            className="mt-1 w-full rounded-lg border border-[#E8EAF1] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#171827] transition-colors focus:border-[#5546E8] focus:outline-none dark:border-[#24283B] dark:bg-[#121420] dark:text-[#F4F5FA] cursor-pointer"
          >
            {state.members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} — {m.role.split('·')[0].trim()}
              </option>
            ))}
          </select>
        </div>
      </div>
    </aside>
  );
}
