import {
  CalendarCheck,
  Compass,
  GraduationCap,
  LayoutDashboard,
  Wallet,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useApp } from '../../hooks/useApp';

const MOBILE_NAV = [
  { to: '/', label: 'Home', icon: LayoutDashboard, exact: true },
  { to: '/marketplace', label: 'Explore', icon: Compass },
  { to: '/sessions', label: 'Sessions', icon: CalendarCheck },
  { to: '/wallet', label: 'Wallet', icon: Wallet },
  { to: '/mentor', label: 'Mentor', icon: GraduationCap },
];

export function MobileNavigation() {
  const { state, currentMember } = useApp();
  const activeCount = state.bookings.filter(
    (b) => b.learnerId === currentMember.id && b.status === 'Booked'
  ).length;

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#E8EAF1] bg-white/95 backdrop-blur-md lg:hidden dark:border-[#24283B] dark:bg-[#121420]/95"
      aria-label="Mobile navigation"
    >
      <div className="mx-auto grid max-w-md grid-cols-5 px-1">
        {MOBILE_NAV.map((item) => {
          const Icon = item.icon;
          const showDot = item.to === '/sessions' && activeCount > 0;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.exact}
              className={({ isActive }) =>
                `relative flex flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-semibold transition-colors ${
                  isActive
                    ? 'text-[#5546E8] dark:text-[#A59FF8]'
                    : 'text-[#74778A] hover:text-[#171827] dark:text-[#9498B0] dark:hover:text-[#F4F5FA]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`relative flex h-7 w-11 items-center justify-center rounded-full transition-colors ${
                      isActive ? 'bg-[#EEECFD] dark:bg-[#231F4E]' : ''
                    }`}
                  >
                    <Icon className="h-4.5 w-4.5" />
                    {showDot && (
                      <span className="absolute right-2.5 top-1 h-1.5 w-1.5 rounded-full bg-[#10A37F]" />
                    )}
                  </span>
                  <span>{item.label}</span>
                </>
              )}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
