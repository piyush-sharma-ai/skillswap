import { MotionConfig } from 'motion/react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { MY_NAME, ROLL_NUMBER } from './config/appConfig';
import { AppProvider } from './context/AppContext';
import { Dashboard } from './pages/Dashboard';
import { Marketplace } from './pages/Marketplace';
import { MentorDesk } from './pages/MentorDesk';
import { MySessions } from './pages/MySessions';
import { Settings } from './pages/Settings';
import { Wallet } from './pages/Wallet';

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-screen w-full flex-col bg-[#F7F8FC] text-[#171827] dark:bg-[#0B0C14] dark:text-[#F4F5FA]">
        {/* Global Top Candidate & Enrollment ID Strip */}
        <div className="w-full shrink-0 border-b border-[#24283B] bg-[#171827] px-3.5 py-1.5 text-[11px] text-[#CBD5E1] sm:px-6 lg:px-8 dark:bg-[#121420]">
          <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <span className="font-semibold text-white">{MY_NAME}</span>
            <span className="font-mono font-semibold text-[#6EE7C7] tabular-nums">
              PW Enrollment ID (Roll No): {ROLL_NUMBER}
            </span>
          </div>
        </div>

        <div className="flex min-h-0 flex-1 flex-col">
          <AppProvider>
            <BrowserRouter>
              <AppLayout>
                <Routes>
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/marketplace" element={<Marketplace />} />
                  <Route path="/sessions" element={<MySessions />} />
                  <Route path="/wallet" element={<Wallet />} />
                  <Route path="/mentor" element={<MentorDesk />} />
                  <Route path="/settings" element={<Settings />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </AppLayout>
            </BrowserRouter>
          </AppProvider>
        </div>
      </div>
    </MotionConfig>
  );
}

export default App;
