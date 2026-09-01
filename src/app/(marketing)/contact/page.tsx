// src/app/(marketing)/contact/page.tsx
import type { Metadata } from 'next';
import Nav from '../components/Nav';
import ContactSection from '../components/ContactSection';
import Footer from '../components/Footer';

export const metadata: Metadata = {
  title: 'Contact Us & Office Location — Pentoolkit | Rivedix Technology Solutions',
  description:
    'Connect with the Rivedix Technology Solutions security engineering team. Book a 30-minute discovery call, discuss enterprise attack surface requirements, or visit our office in Pune, Maharashtra, India.',
  keywords: [
    'Pentoolkit contact',
    'Rivedix Technology Solutions contact',
    'cybersecurity discovery call',
    'security testing Pune',
    'offensive security contact',
  ],
};

export default function ContactPage() {
  return (
    <>
      <Nav />
      <main style={{ paddingTop: 88, minHeight: '80vh' }}>
        <ContactSection />
      </main>
      <Footer />
    </>
  );
}
