import { Coins, Compass, Moon, Settings, Sun } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../../hooks/useApp';
import { MemberAvatar } from '../common/MemberAvatar';

const ROUTE_TITLES: Record<string, { title: string; subtitle: string }> = {
  '/': {
    title: 'Overview',
    subtitle: 'Your peer-learning studio, upcoming schedule, and time-credit balance',
  },
  '/marketplace': {
    title: 'Skill Marketplace',
    subtitle: 'Discover verified peer mentors and reserve 1-on-1 sessions',
  },
  '/sessions': {
    title: 'My Sessions',
    subtitle: 'Track booked lessons, cancellation policies, and mentor reviews',
  },
  '/wallet': {
    title: 'Credit Wallet',
    subtitle: 'Reconciled time-credit ledger with transparent transaction history',
  },
  '/mentor': {
    title: 'Mentor Desk',
    subtitle: 'Publish skill offers, open time slots, and complete taught sessions',
  },
  '/settings': {
    title: 'Settings & Demo',
    subtitle: 'Switch demo members, theme preferences, or restore initial state',
  },
};

export function Header() {
  const location = useLocation();
  const navigate = useNavigate();
  const { state, currentMember, walletSummary, switchMember, toggleDarkMode } = useApp();

  const meta = ROUTE_TITLES[location.pathname] ?? ROUTE_TITLES['/'];

  return (
    <header className="sticky top-0 z-30 border-b border-[#E8EAF1] bg-white/90 backdrop-blur-md dark:border-[#24283B] dark:bg-[#121420]/90">
      <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-x-2 gap-y-2 px-3.5 py-2.5 sm:h-15 sm:flex-nowrap sm:gap-3 sm:px-6 sm:py-0 lg:px-8">
        <div className="flex items-center gap-2 lg:hidden">
          <Link to="/" className="flex items-center gap-2 shrink-0" aria-label="SkillSwap Home">
            <img src="/logo.svg" alt="SkillSwap" className="h-7.5 w-7.5" />
            <span className="sm:hidden text-sm font-extrabold tracking-tight text-[#171827] dark:text-[#F4F5FA]">
              SkillSwap
            </span>
          </Link>
        </div>

        <div className="order-3 w-full border-t border-[#E8EAF1]/80 pt-1.5 sm:order-none sm:w-auto sm:min-w-0 sm:flex-1 sm:border-0 sm:pt-0 dark:border-[#24283B]">
          <h1 className="truncate text-sm font-bold text-[#171827] sm:text-base dark:text-[#F4F5FA]">
            {meta.title}
          </h1>
          <p className="hidden truncate text-xs text-[#74778A] md:block dark:text-[#9498B0]">
            {meta.subtitle}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          {location.pathname !== '/marketplace' && (
            <button
              type="button"
              onClick={() => navigate('/marketplace')}
              className="hidden sm:inline-flex h-8.5 items-center gap-1.5 rounded-xl border border-[#E8EAF1] bg-[#F7F8FC] px-3 text-xs font-semibold text-[#575B70] transition-colors hover:border-[#D4D8E6] hover:bg-white hover:text-[#171827] dark:border-[#24283B] dark:bg-[#191C2B] dark:text-[#9498B0] dark:hover:border-[#343C54] dark:hover:bg-[#24283B] dark:hover:text-[#F4F5FA] cursor-pointer"
            >
              <Compass className="h-3.5 w-3.5 text-[#5546E8] dark:text-[#9D95F9]" />
              <span>Browse Skills</span>
            </button>
          )}

          <Link
            to="/wallet"
            className="inline-flex h-8 sm:h-8.5 items-center gap-1 rounded-xl border border-[#C5EBDF] bg-[#E8F7F2] px-2 sm:px-2.5 text-xs font-bold text-[#0B7D61] transition-colors hover:bg-[#D8F2E9] tabular-nums dark:border-[#1B5244] dark:bg-[#103028] dark:text-[#6EE7C7] dark:hover:bg-[#164237]"
            title="View Credit Wallet"
          >
            <Coins className="h-3.5 w-3.5 text-[#10A37F] dark:text-[#34D399]" />
            <span>{walletSummary.balance}</span>
            <span className="hidden sm:inline font-semibold">credits</span>
          </Link>

          <button
            type="button"
            onClick={toggleDarkMode}
            aria-label={state.darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex h-8 w-8 sm:h-8.5 sm:w-8.5 items-center justify-center rounded-xl border border-[#E8EAF1] bg-white text-[#575B70] transition-colors hover:bg-[#F7F8FC] hover:text-[#171827] dark:border-[#24283B] dark:bg-[#191C2B] dark:text-[#9498B0] dark:hover:bg-[#24283B] dark:hover:text-[#F4F5FA] cursor-pointer"
          >
            {state.darkMode ? <Sun className="h-4 w-4 text-[#FBBF24]" /> : <Moon className="h-4 w-4" />}
          </button>

          <Link
            to="/settings"
            aria-label="Settings and Demo Controls"
            className="lg:hidden inline-flex h-8 w-8 sm:h-8.5 sm:w-8.5 items-center justify-center rounded-xl border border-[#E8EAF1] bg-white text-[#575B70] transition-colors hover:bg-[#F7F8FC] hover:text-[#171827] dark:border-[#24283B] dark:bg-[#191C2B] dark:text-[#9498B0] dark:hover:bg-[#24283B] dark:hover:text-[#F4F5FA] cursor-pointer"
          >
            <Settings className="h-4 w-4" />
          </Link>

          <div className="flex h-8 sm:h-8.5 items-center gap-1.5 rounded-xl border border-[#E8EAF1] bg-white px-2 sm:pl-1.5 sm:pr-2.5 transition-colors hover:border-[#D4D8E6] dark:border-[#24283B] dark:bg-[#191C2B] dark:hover:border-[#343C54]">
            <span className="hidden sm:inline-flex">
              <MemberAvatar
                initials={currentMember.avatar}
                memberId={currentMember.id}
                size="xs"
              />
            </span>
            <select
              aria-label="Active demo member"
              value={currentMember.id}
              onChange={(e) => switchMember(e.target.value)}
              className="max-w-[104px] sm:max-w-[148px] bg-transparent pr-1 text-xs font-semibold text-[#171827] focus:outline-none dark:text-[#F4F5FA] cursor-pointer"
            >
              {state.members.map((member) => (
                <option
                  key={member.id}
                  value={member.id}
                  className="bg-white text-[#171827] dark:bg-[#121420] dark:text-[#F4F5FA]"
                >
                  {member.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </header>
  );
}
