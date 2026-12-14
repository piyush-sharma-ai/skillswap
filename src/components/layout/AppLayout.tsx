import React from 'react';
import { motion } from 'motion/react';
import { useLocation } from 'react-router-dom';
import { ToastContainer } from '../common/Toast';
import { Header } from './Header';
import { MobileNavigation } from './MobileNavigation';
import { Sidebar } from './Sidebar';

export function AppLayout({ children }: { children: React.ReactNode }) {
  const location = useLocation();

  return (
    <div className="flex min-h-0 flex-1 w-full bg-[#F7F8FC] text-[#171827] dark:bg-[#0B0C14] dark:text-[#F4F5FA]">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header />
        <main className="mx-auto w-full max-w-[1320px] flex-1 px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:py-7 lg:pb-12">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
          >
            {children}
          </motion.div>
        </main>
      </div>
      <MobileNavigation />
      <ToastContainer />
    </div>
  );
}
