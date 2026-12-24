import React, { useEffect } from 'react';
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
import './landing.css';

export const LandingPage: React.FC = () => {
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
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.06, rootMargin: '0px 0px -32px 0px' }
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
