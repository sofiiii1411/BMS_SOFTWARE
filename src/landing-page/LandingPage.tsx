import React, { useEffect, useState } from 'react';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { AboutSection } from './components/AboutSection';
import { FeaturesSection } from './components/FeaturesSection';
import { BuildingStructureSection } from './components/BuildingStructureSection';
import { HowItWorksSection } from './components/HowItWorksSection';
import { FinalCtaSection } from './components/FinalCtaSection';
import { VisitorCounterSection } from './components/VisitorCounterSection';
import { FooterSection } from './components/FooterSection';
import { FrontPageVoiceAssistant } from './components/FrontPageVoiceAssistant';
import { OpeningSlide } from './components/OpeningSlide';
import './landing.css';

export const LandingPage: React.FC = () => {
  const [scrollPct, setScrollPct] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      setScrollPct(h > 0 ? Math.min(100, Math.round((window.scrollY / h) * 100)) : 0);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const targets = Array.from(document.querySelectorAll('.vm-reveal'));
    if (typeof IntersectionObserver === 'undefined') {
      targets.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
          } else {
            entry.target.classList.remove('is-visible');
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );

    targets.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.94) {
        el.classList.add('is-visible');
      } else {
        observer.observe(el);
      }
    });

    return () => observer.disconnect();
  }, []);

  return (
    <div className="vm-root">
      <OpeningSlide />
      <div
        aria-hidden="true"
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: `${scrollPct}%`,
          height: 3,
          zIndex: 200,
          background: 'linear-gradient(90deg, #2563eb 0%, #6d28d9 60%, #0891b2 100%)',
          transition: 'width 80ms linear',
          pointerEvents: 'none',
        }}
      />
      <Navbar />
      <main>
        <HeroSection />
        <AboutSection />
        <FeaturesSection />
        <BuildingStructureSection />
        <HowItWorksSection />
        <FinalCtaSection />
      </main>
      <VisitorCounterSection />
      <FooterSection />
      <FrontPageVoiceAssistant />
    </div>
  );
};

export default LandingPage;
