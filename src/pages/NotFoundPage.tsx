import React from 'react';
import { Compass, ArrowLeft } from 'lucide-react';
import { usePageMeta } from '../lib/usePageMeta';
import { Link } from '../lib/router';
import { SiteLayout } from '../components/site/SiteLayout';
import { Container } from '../components/ui/Layout';
import { Button } from '../components/ui/Button';

export const NotFoundPage: React.FC = () => {
  usePageMeta({
    title: 'Page not found — RoomLedger',
    description: 'The page you are looking for does not exist.',
    indexable: false,
  });

  return (
    <SiteLayout>
      <Container className="py-32 sm:py-40 text-center">
        <div className="mx-auto max-w-md">
          <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EEF2FF] text-[#4338CA]">
            <Compass className="w-7 h-7" />
          </span>
          <p className="mt-6 text-[11px] font-bold uppercase tracking-[0.18em] text-[#94A3B8]">Error 404</p>
          <h1 className="mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0F172A]">
            This page does not exist
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-[#64748B]">
            The link may be outdated, or the page may have moved. Your room data is unaffected.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row justify-center gap-3">
            <Button to="/home" size="lg" fullWidth className="sm:w-auto">
              <ArrowLeft className="w-4 h-4" />
              Back to home
            </Button>
            <Button to="/contact" variant="secondary" size="lg" fullWidth className="sm:w-auto">
              Contact support
            </Button>
          </div>
          <p className="mt-8 text-[12px] text-[#94A3B8]">
            Looking for your register?{' '}
            <Link to="/login" className="font-semibold text-[#4338CA] hover:text-[#3730A3]">
              Sign in
            </Link>
          </p>
        </div>
      </Container>
    </SiteLayout>
  );
};
