import ScrollStack, { ScrollStackItem } from '../components/ScrollStack';
import RevealHeading from '../components/RevealHeading';
import LiveProfilePreview from '../components/LiveProfilePreview';
import LiveMusicPreview from '../components/LiveMusicPreview';
import { BackgroundFx } from '../components/EffectRenderer';
import useSectionActivity from '../hooks/useSectionActivity';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowRight, ArrowUpRight, Check, Copy, Plus } from 'lucide-react';
import { useStore } from '../lib/store';
import FadeContent from '../components/FadeContent';
import SpotlightCard from '../components/SpotlightCard';
import TiltedCard from '../components/TiltedCard';
import ShapeGrid from '../components/ShapeGrid';
import styles from './Home.module.css';

const PEOPLE = [
  { username: 'lamp', image: '/homepage/lamp-profile.jpg', note: 'A little after dark.', tone: 'blue' },
  { username: 'meow', image: '/homepage/meow-profile.jpg', note: 'A world of their own.', tone: 'pink' },
];
const EFFECTS = [
  ['spotlight', 'Light Rays', 'A softer spotlight.'], ['stars', 'Galaxy', 'Your own patch of the universe.'],
  ['rain', 'Lightfall', 'Light with a little momentum.'], ['snow', 'Pixel Snow', 'A little digital winter.'],
  ['topography', 'Dither', 'Texture with a different rhythm.'], ['matrix', 'Letter Glitch', 'Perfectly imperfect.'],
];
const FAQ = [
  ['Who is user.pet for?', 'Anyone who wants a place of their own online. Put your work, your favourite places, your music, or simply yourself on your page.'],
  ['Can I make a page right now?', 'Page creation is currently limited to invited accounts. You can explore public profiles now, and join our Discord for updates about access.'],
  ['How much can I customise?', 'Change your layout, colours, backgrounds, typography, links, music, and entry screen. Save different looks and choose which one is live.'],
  ['Does it work on phones?', 'Yes. Pages adapt to smaller screens, and motion respects reduced-motion preferences. Some effects and desktop lyric placements use a simpler mobile presentation.'],
];

export const HeroPreview = () => {
  const [selected, setSelected] = useState('lamp');
  return <div className={styles.profileTheatre} data-testid="hero-preview" data-person={selected}>
    <div className={styles.theatreTop}><span><i /> REAL PAGES. LIVE ATMOSPHERES.</span><div className={styles.previewSelector} role="group" aria-label="Preview a real profile">{PEOPLE.map(person => <button key={person.username} type="button" aria-pressed={selected === person.username} onClick={() => setSelected(person.username)}>@{person.username}</button>)}</div></div>
    <div className={styles.profileStage}>
      <span className={styles.stageWord} aria-hidden="true">your world.</span>
      <div key={selected} className={`${styles.profileSlide} ${styles.profileSlideActive}`}>
        <TiltedCard containerWidth="100%" containerHeight="100%" imageWidth="100%" imageHeight="100%" rotateAmplitude={2} scaleOnHover={1} glare={0.04} shadow={0.12} radius={14} parallax={0} showTooltip={false} gyroscope={false} intro={false}>
          <div className={styles.profileImageLink} data-testid={`featured-profile-${selected}`}><LiveProfilePreview key={selected} username={selected} /></div>
        </TiltedCard>
      </div>
      <div className={styles.stageAnnotation}><span>01 / YOUR SPACE</span><p>Different people.<br />Different corners of the internet.</p></div>
    </div>
    <div className={styles.theatreBottom}><span>Made by <Link to={`/${selected}`}>@{selected}</Link></span><Link to={`/${selected}`}>Open the real page <ArrowUpRight size={15} /></Link></div>
  </div>;
};

function EffectPlayground() {
  const [selected, setSelected] = useState('spotlight');
  const host = useRef(null);
  const active = useSectionActivity(host);
  const current = EFFECTS.find(([id]) => id === selected);
  return <div ref={host} className={styles.effectPlayground} data-testid="home-effect-playground">
    <div className={styles.effectScreen}>
      <picture key={selected}><img src={`/effect-previews/${selected}.jpg`} alt={`${current[1]} background effect preview`} width="280" height="160" loading="lazy" decoding="async" /></picture>
      {active && <BackgroundFx key={selected} kind={selected} amount={80} preview />}
      <div className={styles.effectScreenLabel}><span>IN YOUR ATMOSPHERE</span><strong>{current[1]}</strong><p>{current[2]}</p></div>
      <span className={styles.livePill}><i /> EFFECT PREVIEW</span>
    </div>
    <div className={styles.effectChoices} role="group" aria-label="Try a background effect">{EFFECTS.map(([id, name]) => <button key={id} aria-pressed={selected === id} type="button" onClick={() => setSelected(id)}><img src={`/effect-previews/${id}.jpg`} width="280" height="160" alt="" loading="lazy" /><span>{name}</span></button>)}</div>
    <p className={styles.imageNote}>Live effects. Try one. Make it yours.</p>
  </div>;
}

export default function Home() {
  const { user, theme } = useStore();
  const [gridVisible, setGridVisible] = useState(false);
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef(null);
  useEffect(() => {
    const intro = document.getElementById('home-intro');
    if (!intro) { setGridVisible(true); return; }
    const observer = new IntersectionObserver(([entry]) => setGridVisible(entry.intersectionRatio <= .01), { threshold: [0, .01] });
    observer.observe(intro);
    return () => observer.disconnect();
  }, []);
  useEffect(() => () => clearTimeout(copyTimer.current), []);
  const copyPage = async () => {
    if (!user?.username) return;
    try { await navigator.clipboard.writeText(`${window.location.origin}/${user.username}`); setCopied(true); clearTimeout(copyTimer.current); copyTimer.current = setTimeout(() => setCopied(false), 2200); }
    catch { setCopied(false); }
  };
  return <div className={styles.home}>
    <section className={styles.hero} aria-labelledby="home-title">
      <div className={styles.heroEyebrow}><span><i /> A LITTLE MORE YOU.</span><span>YOUR SPACE ON THE INTERNET</span></div>
      <h1 id="home-title" data-testid="hero-title">Make yourself<br /><span>at home.</span></h1>
      <div className={styles.heroFoot}><p>Your links. Your music. Your whole thing.<br />A page that feels like someone, not everyone.</p><div className={styles.heroActions}><Link to={user ? '/dashboard' : '/explore'} className={styles.primaryButton} data-testid="hero-cta">{user ? 'Open your workspace' : 'Find your people'}<ArrowUpRight size={20} /></Link><Link to={user ? `/${user.username}` : '/login'} className={styles.quietLink} data-testid="hero-explore">{user ? 'View your page' : 'Already here? Sign in'} <ArrowRight size={15} /></Link></div></div>
      <p className={styles.inviteNote}>{user ? `Your address: user.pet/${user.username}` : <>Creating a page is currently invite-only. <a href="https://discord.gg/upet" target="_blank" rel="noreferrer">Join the community <ArrowUpRight size={12} /></a></>}</p>
      <div className={styles.heroRule}><span>EXPRESS YOURSELF. LEAVE A LINK.</span><a href="#real-pages" aria-label="Discover real user.pet pages"><ArrowDown size={20} /></a></div>
    </section>

    <section id="real-pages" className={styles.showcase} aria-label="Real pages made on user.pet"><HeroPreview /></section>

    <FadeContent as="section" className={styles.manifesto} duration={.6} once>
      <p className={styles.eyebrow}>THERE'S A PERSON BEHIND THE LINK.</p>
      <RevealHeading className={styles.manifestoReveal}>The internet is full of places. This one is yours.</RevealHeading>
      <p>You don't need to fit a template. Bring the things you love,<br className={styles.desktopBreak} /> give them a home, and make it feel like you.</p>
    </FadeContent>

    <ScrollStack className={styles.storyStack} useWindowScroll smoothScroll={false} snap={false} itemDistance={110} itemStackDistance={18} stackPosition="105px" itemScale={.035} baseScale={.93} dimAmount={.12} holdDistance={90}>
      <ScrollStackItem itemClassName={styles.storyCard}>
    <section className={styles.chapter} id="make-it-yours" aria-labelledby="style-title">
      <FadeContent className={styles.chapterCopy} duration={.55} once><span className={styles.chapterNumber}>01 — MAKE IT YOURS</span><h2 id="style-title">Set your<br /><span>own mood.</span></h2><p>Quiet and minimal. A little chaotic. Somewhere in between. Change your background, colours, type, and layout until it clicks.</p><Link to={user ? '/dashboard/editor?tab=effects' : '/explore'} className={styles.textLink}>{user ? 'Find your atmosphere' : 'See what people are making'}<ArrowUpRight size={17} /></Link></FadeContent>
      <FadeContent className={styles.chapterVisual} duration={.55} once><EffectPlayground /></FadeContent>
    </section>
      </ScrollStackItem>
      <ScrollStackItem itemClassName={styles.storyCard}>


    <section className={`${styles.chapter} ${styles.musicChapter}`} aria-labelledby="music-title">
      <FadeContent className={styles.musicVisual} duration={.55} once><LiveMusicPreview /><p className={styles.imageNote}>@meow’s actual player · her track, her synced lyrics</p></FadeContent>
      <FadeContent className={styles.chapterCopy} duration={.55} once><span className={styles.chapterNumber}>02 — PRESS PLAY</span><h2 id="music-title">Feels like you.<br /><span>Sounds like you.</span></h2><p>That song you've had on repeat. The words you know by heart. Bring music and synced lyrics into your page.</p><Link to="/meow" className={styles.textLink}>Step into meow's world <ArrowUpRight size={17} /></Link></FadeContent>
    </section>
      </ScrollStackItem>
      <ScrollStackItem itemClassName={styles.storyCard}>


    <section className={styles.everything} aria-labelledby="everything-title">
      <div className={styles.everythingHeading}><span className={styles.chapterNumber}>03 — KEEP IT TOGETHER</span><h2 id="everything-title">All your sides.<br /><span>One address.</span></h2><p>Give people somewhere to find the rest of you.</p></div>
      <div className={styles.detailRows}>
        {[['01','The places you show up.','Your socials, your work, your favourite links.','/dashboard/editor?tab=links'],['02','A different day. A different look.','Save your looks. Choose which one goes live.','/dashboard/profiles'],['03','See what connects.','Follow your page views and link activity.','/dashboard/overview']].map(([number,title,description,route],index) => <SpotlightCard key={number} className={styles.detailRow} theme={theme} spotlightColor="#6cc4ff" intensity={.06} borderGlow={.15} proximity={0} ambient={false} flare={false} style={{'--spotlight-card-surface':'transparent','--spotlight-card-border':'transparent','--spotlight-card-shadow':'none'}} data-testid={`feature-${index}`}><span className={styles.detailNumber}>{number}</span><div><h3>{title}</h3><p>{description}</p></div><Link to={user ? route : '/explore'} aria-label={title}><ArrowUpRight size={22} /></Link></SpotlightCard>)}
      </div>
    </section>
      </ScrollStackItem>
    </ScrollStack>


    <section className={styles.community} aria-labelledby="community-title"><div className={styles.communityGrid} aria-hidden="true"><ShapeGrid paused={!gridVisible} shape="square" lineColor="#213344" hoverColor="#6cc4ff" fillOpacity={.05} cellSize={64} speed={.12} fade={.8} clickCascade={false} intro={false} dpr={2} /></div><FadeContent duration={.55} once><p className={styles.eyebrow}>NO NEED TO BE ANYONE ELSE.</p><h2 id="community-title">For you.<br />And your kind of people<span>.</span></h2><Link to="/explore" className={styles.primaryButton}>Explore the neighbourhood <ArrowUpRight size={20} /></Link></FadeContent></section>

    <section className={styles.faq} aria-labelledby="faq-title"><div><p className={styles.eyebrow}>BEFORE YOU MOVE IN</p><h2 id="faq-title">A few things<br />to know.</h2></div><div className={styles.faqList}>{FAQ.map(([question,answer]) => <details key={question}><summary>{question}<Plus size={18} /></summary><p>{answer}</p></details>)}</div></section>

    <section className={styles.finalSection} data-testid="the-end-section"><span className={styles.chapterNumber}>YOUR CORNER IS WAITING.</span><h2>See you on<br />the internet<span>.</span></h2><div className={styles.finalActions}><Link to={user ? '/dashboard' : '/explore'} data-testid="end-cta" className={styles.primaryButton}>{user ? 'Make yourself at home' : 'Take a look around'}<ArrowUpRight size={20} /></Link>{user ? <button type="button" onClick={copyPage} className={styles.quietLink}>{copied ? <Check size={15} /> : <Copy size={15} />}{copied ? 'Copied' : 'Copy your link'}</button> : <a href="https://discord.gg/upet" className={styles.quietLink} target="_blank" rel="noreferrer">Find us on Discord <ArrowUpRight size={15} /></a>}</div><div className={styles.signoff}><span>user<span>.</span>pet</span><span>A SMALL PLACE FOR YOUR WHOLE WORLD.</span><a href="#home-intro">BACK TO TOP ↑</a></div></section>
  </div>;
}
