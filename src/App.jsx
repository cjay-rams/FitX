import React, { useState } from 'react';

const features = [
  { icon: '⌁', title: 'Biometric attendance', description: 'Register gym visits with fingerprint check-in and check-out through a connected device.' },
  { icon: '↗', title: 'Fitness progress', description: 'Review workout activity, milestones, and personal fitness goals in one place.' },
  { icon: '▦', title: 'Member management', description: 'Organize membership records, attendance history, and gym operations from one dashboard.' },
];

const bars = [45, 70, 53, 94, 76, 62, 36];
function DashboardPreview() {
  return <div className="preview" aria-label="Illustrative dashboard preview with sample attendance records">
    <div className="windowbar"><span className="dots"><i/><i/><i/></span><span>FitX / Overview</span><span className="demo-tag">Sample data</span></div>
    <div className="dashboard">
      <aside className="dash-side"><div className="mini-brand">F<span>X</span></div>{['Overview', 'Members', 'Attendance', 'Activity'].map((label, i) => <div key={label} className={i === 0 ? 'dash-link selected' : 'dash-link'}><span>{['▦','♙','⌁','↗'][i]}</span>{label}</div>)}</aside>
      <div className="dash-content">
        <div className="dash-heading"><div><small>FITX FITNESS GYM</small><h3>Gym overview</h3></div><span className="sample-status"><i/> Demo</span></div>
        <div className="metrics">
          <div><small>Members</small><strong>128</strong><span>Registered</span></div>
          <div><small>Check-ins today</small><strong>36</strong><span>Sample visits</span></div>
        </div>
        <div className="chart"><div className="chart-title"><strong>Weekly attendance</strong><small>Visits</small></div>
          <div className="bars">{bars.map((height, i) => <div className="bar-col" key={i}><div className="bar-track"><div className={i===3?'bar highlight':'bar'} style={{height:height+'%'}} /></div><small>{['M','T','W','T','F','S','S'][i]}</small></div>)}</div>
        </div>
        <div className="event"><span className="event-icon">⌁</span><div><strong>Fingerprint check-in</strong><small>Sample attendance event</small></div><span className="check-status">IN</span></div>
      </div>
    </div>
  </div>;
}

export default function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);
  return <>
    <a className="skip" href="#main">Skip to content</a>
    <header className="header" id="top">
      <div className="container nav">
        <a className="brand" href="#top" aria-label="FitX home"><img src="/fitx.svg" alt="" width="34" height="34"/> Fit<span>X</span><span className="brand-dot">.</span></a>
        <button className="menu-toggle" type="button" aria-controls="main-nav" aria-expanded={menuOpen} onClick={()=>setMenuOpen(!menuOpen)}>{menuOpen ? 'Close' : 'Menu'}</button>
        <nav id="main-nav" className={menuOpen?'nav-links open':'nav-links'} aria-label="Main navigation">
          <a href="#features" onClick={closeMenu}>Features</a><a href="#how-it-works" onClick={closeMenu}>How it works</a><a className="nav-button" href="#preview" onClick={closeMenu}>View demo <span>↗</span></a>
        </nav>
      </div>
    </header>
    <main id="main">
      <section className="hero container">
        <div className="hero-copy">
          <div className="eyebrow"><span className="live-dot"/> FITX FITNESS GYM</div>
          <h1>Your gym.<br/>One connected<br/><em>experience.</em></h1>
          <p>Bring attendance, membership, and fitness activity together with one platform built for a smarter gym experience.</p>
          <div className="hero-actions"><a className="button primary" href="#features">Explore features <span>↗</span></a><a className="button secondary" href="#preview">See dashboard <span>↓</span></a></div>
          <div className="platforms"><span>Web platform</span><i/> <span>Android app</span><i/> <span>IoT fingerprint</span></div>
        </div>
        <div className="hero-visual" id="preview"><DashboardPreview/></div>
      </section>
      <section className="feature-section" id="features">
        <div className="container">
          <div className="section-heading"><div><div className="eyebrow">BUILT FOR EVERY VISIT</div><h2>Everything your gym needs.</h2></div><p>One place to manage gym operations and support members throughout their fitness journey.</p></div>
          <div className="feature-grid">{features.map(feature=><article className="feature" key={feature.title}><div className="feature-icon" aria-hidden="true">{feature.icon}</div><h3>{feature.title}</h3><p>{feature.description}</p></article>)}</div>
        </div>
      </section>
      <section className="container workflow" id="how-it-works">
        <div><div className="eyebrow">HOW IT WORKS</div><h2>From the gym door<br/>to your dashboard.</h2><p>FitX is designed around a shared system, with website, mobile app, and fingerprint attendance working together.</p></div>
        <ol className="steps"><li><span>01</span><div><h3>Scan at the gym</h3><p>A registered member uses the fingerprint device for check-in or check-out.</p></div></li><li><span>02</span><div><h3>Record attendance</h3><p>The planned backend securely validates and stores the attendance event.</p></div></li><li><span>03</span><div><h3>Access your records</h3><p>Gym staff and members can review their authorized information on web or mobile.</p></div></li></ol>
      </section>
      <section className="container"><div className="bottom-banner"><div><h2>Better connected, together.</h2><p>Discover the FitX platform.</p></div><a className="button primary" href="#preview">View demo ↗</a></div></section>
    </main>
    <footer className="container footer"><a className="brand" href="#top">Fit<span>X</span><span className="brand-dot">.</span></a><span>FitX Fitness Gym · Landing page prototype</span><a href="#top">Back to top ↑</a></footer>
  </>;
}
