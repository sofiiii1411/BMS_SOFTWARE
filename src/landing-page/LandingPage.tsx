import React from 'react';

export const LandingPage: React.FC = () => {
  return (
    <div
      style={{
        width: '100vw',
        minHeight: '100vh',
        margin: 0,
        padding: 0,
        backgroundColor: '#0a1229',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}
    >
      <img
        src="/images/landing-exact.jpg"
        alt="BMS SENTINEL AI-X"
        style={{
          width: '100%',
          height: '100vh',
          objectFit: 'cover',
          display: 'block',
        }}
      />
    </div>
  );
};

export default LandingPage;
