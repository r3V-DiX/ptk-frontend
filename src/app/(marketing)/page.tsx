// src/app/(marketing)/page.tsx
// Landing page — AI-updated

import Nav             from './components/Nav';
import Hero            from './components/Hero';
import StatsBar        from './components/StatsBar';
import HowItWorks      from './components/HowItWorks';
import AIShowcase      from './components/AIShowcase';
import ToolShowcase    from './components/ToolShowcase';
import Features        from './components/Features';
import { SubfinderFlow } from './components/SubfinderFlow';
import ComparisonTable from './components/ComparisonTable';
import {
  Personas,
  SelfHosted,
  FinalCTA,
  Footer,
} from './components/Sections';

export default function LandingPage() {
  return (
    <>
      {/* 1 — Sticky nav */}
      <Nav />

      {/* 2 — Hero: AI dual-panel terminal */}
      <Hero />

      {/* 3 — Stats: 20+ tools, 4 AI layers, every scan, free */}
      <StatsBar />

      {/* 4 — How it works: 4 steps including AI step */}
      <HowItWorks />

      {/* 5 — AI Showcase: 4 AI layer cards — main differentiator */}
      <AIShowcase />

      {/* 6 — Tool showcase: 20+ tools, 7 categories */}
      <ToolShowcase />

      {/* 7 — Feature deep dives: AI in reports first */}
      <Features />

      {/* 8 — Subfinder flow diagram */}
      <SubfinderFlow />

      {/* 9 — Comparison table: with AI rows */}
      <ComparisonTable />

      {/* 10 — Who it's for: AI angle per persona */}
      <Personas />

      {/* 11 — Get started steps */}
      <SelfHosted />

      {/* 12 — Final CTA */}
      <FinalCTA />

      {/* 13 — Footer */}
      <Footer />
    </>
  );
}