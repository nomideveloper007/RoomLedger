import React from 'react';
import { Link } from '../../lib/router';
import { Container } from '../ui/Layout';
import { BrandMark } from './SiteHeader';
import { SITE_HOME } from './content';

const PRODUCT_LINKS = [
  { label: 'Features', to: '/features' },
  { label: 'How It Works', to: '/how-it-works' },
  { label: 'Pricing', to: '/pricing' },
  { label: 'FAQ', to: '/faq' },
];

const COMPANY_LINKS = [
  { label: 'About', to: '/about' },
  { label: 'Contact', to: '/contact' },
];

const LEGAL_LINKS = [
  { label: 'Privacy Policy', to: '/privacy' },
  { label: 'Terms of Service', to: '/terms' },
];

const FooterColumn: React.FC<{ title: string; links: { label: string; to: string }[] }> = ({ title, links }) => (
  <div>
    <h3 className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#94A3B8] mb-4">{title}</h3>
    <ul className="space-y-2.5">
      {links.map((link) => (
        <li key={link.to}>
          <Link to={link.to} className="text-sm text-[#475569] hover:text-[#4338CA] transition-colors">
            {link.label}
          </Link>
        </li>
      ))}
    </ul>
  </div>
);

export const SiteFooter: React.FC = () => {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-white border-t border-[#E2E8F0]">
      <Container className="py-14 sm:py-16">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
          <div className="max-w-sm">
            <Link to={SITE_HOME} className="flex items-center gap-2.5" aria-label="RoomLedger website home">
              <BrandMark className="w-9 h-9" />
              <span className="text-[17px] font-extrabold tracking-tight text-[#0F172A]">RoomLedger</span>
            </Link>
            <p className="mt-4 text-sm leading-relaxed text-[#64748B]">
              A shared expense and household money register for roommates and small groups. Track contributions,
              split costs fairly and keep every month's accounts clear.
            </p>
            <p className="mt-4 text-[12px] leading-relaxed text-[#94A3B8]">
              RoomLedger records shared expenses. It is not a bank, wallet provider or payment processor.
            </p>
          </div>

          <FooterColumn title="Product" links={PRODUCT_LINKS} />
          <FooterColumn title="Company" links={COMPANY_LINKS} />
          <FooterColumn title="Legal" links={LEGAL_LINKS} />
        </div>

        <div className="mt-12 pt-6 border-t border-[#E2E8F0] flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-[#94A3B8]">© {year} RoomLedger. All rights reserved.</p>
          <div className="flex items-center gap-4 text-xs text-[#94A3B8]">
            <Link to="/privacy" className="hover:text-[#4338CA] transition-colors">
              Privacy
            </Link>
            <Link to="/terms" className="hover:text-[#4338CA] transition-colors">
              Terms
            </Link>
            <Link to="/contact" className="hover:text-[#4338CA] transition-colors">
              Support
            </Link>
          </div>
        </div>
      </Container>
    </footer>
  );
};
