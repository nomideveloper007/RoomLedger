import React from 'react';
import { SiteHeader } from './SiteHeader';
import { SiteFooter } from './SiteFooter';

/** Chrome shared by every public marketing page. */
export const SiteLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="min-h-screen flex flex-col bg-white">
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[#4338CA] focus:text-white focus:text-sm focus:font-semibold"
    >
      Skip to content
    </a>
    <SiteHeader />
    <main id="main-content" className="flex-1">
      {children}
    </main>
    <SiteFooter />
  </div>
);
