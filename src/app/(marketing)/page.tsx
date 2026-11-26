// src/app/(marketing)/page.tsx
// Streamlined Marketing Landing Page — Clean Product Narrative

import Nav             from './components/Nav';
import Hero            from './components/Hero';
import StatsBar        from './components/StatsBar';
import HowItWorks      from './components/HowItWorks';
import AIShowcase      from './components/AIShowcase';
import ToolShowcase    from './components/ToolShowcase';
import CvssShowcaseSection from './components/CvssShowcaseSection';
import Features        from './components/Features';
import { TeamTrust }     from './components/TeamTrust';
import ComparisonTable from './components/ComparisonTable';
import {
  Personas,
  FinalCTA,
  Footer,
} from './components/Sections';
import ContactSection from './components/ContactSection';

export default function LandingPage() {
  return (
    <>
      {/* 1 — Sticky Navigation */}
      <Nav />

      {/* 2 — Hero: Interactive Dual-Panel Terminal & Clear Value Proposition */}
      <Hero />

      {/* 3 — Single Unified Proof Strip (No Repeated Numbers) */}
      <StatsBar />

      {/* 4 — The Core Workflow: Target to Actionable Report in 4 Steps */}
      <HowItWorks />

      {/* 5 — AI Engine: 3 Focused Capabilities (Understand, Prioritize, Remediate) */}
      <AIShowcase />

      {/* 6 — Tool Ecosystem: 20+ Engines in 4 Security Disciplines */}
      <ToolShowcase />

      {/* 7 — Free Security Utility: Interactive CVSS v3.1 Calculator */}
      <CvssShowcaseSection />

      {/* 8 — Platform Superpowers: Threat Graph, Report Studio & Celery Engine */}
      <Features />

      {/* 8 — Enterprise Pedigree & Social Proof: Rivedix Leadership & Credentials */}
      <TeamTrust />

      {/* 9 — Workflow Differentiation Table */}
      <ComparisonTable />

      {/* 10 — Who It's For: 3 Clear Practitioner Personas */}
      <Personas />

      {/* 11 — Forward-Looking Action CTA */}
      <FinalCTA />

      {/* 12 — Contact Form & Pune Office Headquarters Map */}
      <ContactSection />

      {/* 13 — Footer */}
      <Footer />
    </>
  );
}