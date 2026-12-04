import React, {createContext, useContext, useLayoutEffect, useRef, useState} from 'react';
import {AbsoluteFill, Audio, Freeze, Img, Sequence, continueRender, delayRender, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {CAPTION_BOTTOM, TimedCaptions} from './TimedCaptions';
import {ProgressBar} from './components/ProgressBar';
import {Icon, objectColor} from './components/Icon';
import {SfxFilter} from './components/Sfx';
import {ReplayPlayer, SendClick, PlanCheck, TryItStage, TimeStrips} from './components/Beats';
import {Collage, Verdict, WinColumns, WatchCalendar, NewStamp, Versus, StopList, PinCompare, AccessChips, CheckCards, Correction, FeatureIntro, Flow, NewTag, ProductShot, RoleStrip, Scrub, Toast, PhonePing, HangTag, CallEnd} from './components/Beats';

export const FONTS = {
  // System font first: it has every weight, so the type levels stay distinct (Inter is often not installed and the fallback looks uniformly heavy)
  en: {body: "system-ui, -apple-system, 'SF Pro Display', Inter, Arial, sans-serif", display: "system-ui, -apple-system, 'SF Pro Display', Inter, Arial, sans-serif"},
};
const LABELS = {
  en: {handoff: 'AI takes this step', humanCheck: 'You still own the final check', nextAction: 'Try this today', before: 'Before', after: 'After', you: 'YOU'},
};
// Each phase of the story has its own look so viewers always know where they are:
// the problem (coral), what AI changes (violet), the person's job (blue, like the person icon), and the try-it (green).
const PHASES = {
  problem: {types: ['pain-hook', 'before-workflow'], paper: '#FBEDE7', accent: '#E8553A'},
  ai: {types: ['ai-handoff', 'after-workflow', 'before-after'], paper: '#EFECFF', accent: '#6857F5'},
  human: {types: ['human-check'], paper: '#EAF2FE', accent: '#2F6FE0'},
  next: {types: ['next-action'], paper: '#E6F6EE', accent: '#1F9D63'},
};
export const phaseOf = (type, palette = {}) => {
  const [name, phase] = Object.entries(PHASES).find(([, item]) => item.types.includes(type)) || ['ai', PHASES.ai];
  return {name, ...phase, ...(palette.phases?.[name] || {})};
};
// Videos are English-only; `story.labels` can still override any built-in label.
export const localeOf = () => 'en';
const FontContext = createContext(FONTS.en.body);
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'};
const FPS = 30;
// The platforms' top tabs and search cover about the first 200 px, so the progress bar and
// the scene label start below them.
const PROGRESS_TOP = 190;
const CONTENT_TOP = 214;
// Beat times in story.json are seconds from the scene start.
const at = (sec) => Math.round((Number(sec) || 0) * FPS);
const withFrames = (item) => (item ? {...item, at: at(item.at_sec)} : item);

const Card = ({children, index = 0, delay = null, accent = '#6857F5'}) => {
  const font = useContext(FontContext);
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const start = delay === null ? index * 6 : delay;
  const p = frame < start ? 0 : spring({frame: frame - start, fps, config: {damping: 18, stiffness: 150}});
  return <div style={{padding: '26px 28px', marginBottom: 20, borderRadius: 28, background: '#fff', borderLeft: `10px solid ${accent}`, boxShadow: '0 16px 45px rgba(31,35,48,.10)', textWrap: 'balance', fontFamily: font, fontSize: 42, fontWeight: 600, color: '#161820', opacity: p, transform: `translateY(${(1-p)*55}px) scale(${.96 + p*.04})`}}>{children}</div>;
};

// Type levels: eyebrow (small, spaced caps) > headline (800, one accent word) > labels (600-700) > notes (500, muted).
const Badge = ({children, color}) => <div style={{display: 'inline-flex', alignItems: 'center', gap: 12, color, fontFamily: useContext(FontContext), fontSize: 26, fontWeight: 700, letterSpacing: 3, textTransform: 'uppercase'}}><span style={{width: 12, height: 12, borderRadius: '50%', background: color}} />{children}</div>;
// "*word*" in a headline is drawn in the scene's accent color.
export const Headline = ({text, accent}) => String(text || '').split(/(\*[^*]+\*)/).map((part, i) => part.startsWith('*') && part.endsWith('*') ? <span key={i} style={{color: accent}}>{part.slice(1, -1)}</span> : part);

// Full-frame chapter card. Optional `from` / `to` icon lists turn it into an object handoff:
// the previous phase's objects slide in, converge, and become the next phase's objects.
// `kicker` is a short tag above the label (e.g. "NOW", "YOUR TURN").
// Mix toward white (amount > 0) or toward a deep, saturated version of the color (amount < 0).
const shade = (hex, amount) => {
  const n = parseInt(hex.slice(1), 16);
  const rgb = [n >> 16, (n >> 8) & 255, n & 255];
  const max = Math.max(...rgb);
  const mix = (v) => (amount > 0 ? v + (255 - v) * amount : v * (1 + amount) + (v === max ? 0 : -v * 0.15 * -amount));
  const [r, g, b] = rgb.map((v) => Math.max(0, Math.min(255, Math.round(mix(v)))));
  return `rgb(${r}, ${g}, ${b})`;
};
export const FullFrameTransition = ({transition, displayFont, palette = {}, durationInFrames = 42}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const color = transition.color || '#6857F5';
  const enter = spring({frame, fps, config: {damping: 18, stiffness: 170}});
  const leave = interpolate(frame, [durationInFrames - 8, durationInFrames], [0, 1], clamp);
  const from = transition.from || [];
  const to = transition.to || [];
  const handoff = from.length && to.length;
  const merge = interpolate(frame, [8, 20], [0, 1], {...clamp, easing: (x) => x * x * (3 - 2 * x)});
  const words = String(transition.label || '').split(' ');
  const tile = (name, i, total, t, side) => {
    const spread = (i - (total - 1) / 2) * 150;
    const x = side === 'from' ? -230 + spread * (1 - merge) + merge * 140 : 230 + spread;
    const p = side === 'from' ? Math.min(1, enter * 1.4) * (1 - merge) : t;
    return <div key={`${side}-${name}-${i}`} style={{position: 'absolute', left: '50%', top: '50%', width: 130, height: 130, marginLeft: -65 + x, marginTop: -65, borderRadius: 32, background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 18px 40px rgba(0,0,0,.22)', opacity: p, transform: `scale(${0.6 + 0.4 * p}) rotate(${(1 - p) * (side === 'from' ? -8 : 8)}deg)`}}><Icon name={name} size={78} color={objectColor(name, palette)} /></div>;
  };
  return <AbsoluteFill style={{clipPath: `circle(${(1 - leave) * 120}% at 50% 50%)`, background: `linear-gradient(160deg, ${shade(color, 0.18)} 0%, ${color} 45%, ${shade(color, -0.22)} 100%)`, overflow: 'hidden'}}>
    <AbsoluteFill style={{backgroundImage: 'radial-gradient(rgba(255,255,255,.16) 2.5px, transparent 2.5px)', backgroundSize: '38px 38px', opacity: 0.8}} />
    <div style={{position: 'absolute', width: 820, height: 820, borderRadius: '50%', left: -260 + frame * 3, top: 180, background: 'rgba(255,255,255,.10)', filter: 'blur(30px)'}} />
    <div style={{position: 'absolute', width: 620, height: 620, borderRadius: '50%', right: -200 + frame * 2, bottom: 260, background: 'rgba(0,0,0,.12)', filter: 'blur(40px)'}} />
    <div style={{position: 'absolute', left: 0, right: 0, top: 620, height: 260}}>
      {transition.art === 'dot-tag' ? (() => {
        // art 'dot-tag': the new tool's icon (art_logo) and a price tag that swings in on a dashed line.
        // art_from is struck through above art_to (e.g. "$449" -> "$399"); leave both out for a plain tag.
        const pop = spring({frame, fps, config: {damping: 11, stiffness: 180}});
        const pop2 = frame < 7 ? 0 : spring({frame: frame - 7, fps, config: {damping: 9, stiffness: 160}});
        const swing = Math.sin(frame / 5) * 9 * (1 - Math.min(1, frame / 60));
        const look = Math.min(1, Math.max(0, (frame - 10) / 8));
        return <>
          <div style={{position: 'absolute', left: '50%', top: '50%', width: 190, height: 190, marginLeft: -330, marginTop: -95, borderRadius: 54, background: '#fff', boxShadow: '0 22px 50px rgba(0,0,0,.25)', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${pop}) rotate(${4 * look}deg)`}}>
            {transition.art_logo ? <Img src={staticFile(transition.art_logo)} style={{width: 150, height: 150, borderRadius: 40}} /> : <Icon name="chat" size={110} color={color} />}
          </div>
          <div style={{position: 'absolute', left: '50%', top: '50%', marginLeft: -110, marginTop: -4, width: 160 * look, borderTop: '6px dashed rgba(255,255,255,.75)'}} />
          <div style={{position: 'absolute', left: '50%', top: '50%', marginLeft: 70, marginTop: -150, width: 250, height: 300, transformOrigin: '50% 0', transform: `scale(${pop2}) rotate(${swing - 8}deg)`}}>
            <div style={{position: 'absolute', left: 123, top: 0, width: 4, height: 60, background: 'rgba(255,255,255,.85)'}} />
            <div style={{position: 'absolute', left: 20, top: 56, width: 210, height: 210, background: '#FFD84D', borderRadius: '28px 28px 34px 34px', clipPath: 'polygon(50% 0, 100% 22%, 100% 100%, 0 100%, 0 22%)', boxShadow: '0 20px 40px rgba(0,0,0,.25)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', paddingTop: 34, fontFamily: displayFont, color: '#1A1C24'}}>
              <div style={{position: 'absolute', left: 92, top: 22, width: 26, height: 26, borderRadius: '50%', background: color}} />
              {transition.art_from ? <div style={{fontSize: 30, fontWeight: 700, textDecoration: 'line-through', opacity: 0.55}}>{transition.art_from}</div> : null}
              {transition.art_to ? <div style={{fontSize: 64, fontWeight: 900, letterSpacing: -2}}>{transition.art_to}</div> : null}
            </div>
          </div>
        </>;
      })() : handoff ? <>
        {from.map((name, i) => tile(name, i, from.length, 0, 'from'))}
        <div style={{position: 'absolute', left: '50%', top: '50%', marginLeft: -40, marginTop: -40, width: 80, height: 80, borderRadius: '50%', background: 'rgba(255,255,255,.22)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 48, fontWeight: 900, transform: `scale(${0.5 + merge})`}}>{transition.symbol || '→'}</div>
        {to.map((name, i) => tile(name, i, to.length, frame < 18 + i * 4 ? 0 : spring({frame: frame - 18 - i * 4, fps, config: {damping: 10, stiffness: 200}}), 'to'))}
      </> : <div style={{position: 'absolute', left: '50%', top: '50%', marginLeft: -75, marginTop: -75, width: 150, height: 150, borderRadius: 40, background: 'rgba(255,255,255,.22)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 84, fontWeight: 950, transform: `scale(${0.6 + enter * 0.4})`}}>{transition.symbol || '→'}</div>}
    </div>
    <div style={{position: 'absolute', left: 80, right: 80, top: 960, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 22, color: '#fff', textAlign: 'center'}}>
      {transition.kicker ? <div style={{padding: '10px 22px', borderRadius: 999, background: 'rgba(255,255,255,.2)', fontFamily: displayFont, fontSize: 28, fontWeight: 700, letterSpacing: 4, opacity: enter}}>{transition.kicker}</div> : null}
      <div style={{textWrap: 'balance', fontFamily: displayFont, fontSize: 66, fontWeight: 800, lineHeight: 1.1, letterSpacing: -1, maxWidth: 900}}>
        {words.map((word, i) => {
          const w = frame < 4 + i * 3 ? 0 : spring({frame: frame - 4 - i * 3, fps, config: {damping: 13, stiffness: 190}});
          return <span key={i} style={{display: 'inline-block', marginRight: '0.28em', opacity: w, transform: `translateY(${(1 - w) * 30}px)`}}>{word}</span>;
        })}
      </div>
    </div>
  </AbsoluteFill>;
};

export const BrandEnding = ({brand, palette, displayFont}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const glow = spring({frame, fps, config: {damping: 20, stiffness: 90}});
  const letters = brand.name.split('');
  const slogan = spring({frame: frame - letters.length * 2 - 6, fps, config: {damping: 16, stiffness: 140}});
  return <AbsoluteFill style={{background: palette.ink, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden'}}>
    <div style={{position: 'absolute', width: 820, height: 820, borderRadius: '50%', background: `radial-gradient(circle, ${palette.cool}55 0%, ${palette.cool}00 70%)`, opacity: glow, transform: `scale(${.8 + glow * .25})`}} />
    <div style={{position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 34, color: '#fff', textAlign: 'center', padding: '0 72px'}}>
      <div style={{display: 'flex', fontFamily: 'Inter, Avenir Next, Arial, sans-serif', fontSize: 116, fontWeight: 950, letterSpacing: 4}}>
        {letters.map((letter, i) => {
          const p = spring({frame: frame - i * 2, fps, config: {damping: 9, stiffness: 180}});
          return <span key={i} style={{display: 'inline-block', whiteSpace: 'pre', opacity: p, transform: `translateY(${(1 - p) * 60}px) scale(${.7 + p * .3})`}}>{letter}</span>;
        })}
      </div>
      <div style={{fontFamily: 'Inter, Avenir Next, Arial, sans-serif', fontSize: 50, fontWeight: 800, opacity: slogan, transform: `translateY(${(1 - slogan) * 30}px)`}}>{brand.slogan}</div>
      {brand.line ? <div style={{fontFamily: displayFont, fontSize: 40, fontWeight: 700, opacity: slogan * .75}}>{brand.line}</div> : null}
    </div>
  </AbsoluteFill>;
};

// Fit the scene body above the captions. Hidden copies of the scene, frozen at moments spread
// across it, measure how tall the body gets; if its tallest moment does not fit, the whole
// scene's body is scaled down by one factor (no size changes mid-scene). `npm run layout`
// reads the factor of every scene and fails when one is too small (the scene is too dense).
const FIT_SAMPLE_FRAMES = 15;
const bodyExtent = (node) => {
  if (!node) return 0;
  let top = Infinity, bottom = -Infinity;
  for (const child of node.children) {
    if (getComputedStyle(child).position === 'absolute') continue;
    top = Math.min(top, child.offsetTop);
    bottom = Math.max(bottom, child.offsetTop + child.offsetHeight);
  }
  return bottom > top ? bottom - top + 40 : 0; // + the body's bottom padding
};

const Scene = ({scene, palette: base, labels, sound, measure}) => {
  const area = useRef(null);
  const content = useRef(null);
  const samples = useRef({});
  const [fit, setFit] = useState(1);
  const waiting = useRef(null);
  const measured = useRef(null);
  const [, setPass] = useState(0);
  const sceneFrames = Math.max(1, Math.round((scene.end_sec - scene.start_sec) * FPS));
  useLayoutEffect(() => {
    if (measure) {
      measure.current[measure.key] = bodyExtent(content.current);
      return;
    }
    // The hidden copies report their height after this scene's first layout pass, so every
    // frame takes one extra pass before the scale is decided. The frame is held meanwhile.
    if (measured.current !== frame) {
      measured.current = frame;
      if (waiting.current === null) waiting.current = delayRender('fit scene body');
      setPass((n) => n + 1);
      return;
    }
    const tallest = Math.max(0, ...Object.values(samples.current));
    const room = area.current ? area.current.clientHeight : 0;
    const next = tallest > room && room > 0 ? room / tallest : 1;
    if (Math.abs(next - fit) > 0.001) {
      // Hold the frame until the new scale is on screen, or the render captures the old one.
      if (waiting.current === null) waiting.current = delayRender('fit scene body');
      setFit(next);
      return;
    }
    if (waiting.current !== null) { continueRender(waiting.current); waiting.current = null; }
    if (frame === 0) console.log(`[layout] ${JSON.stringify({scene: scene.id, fit: Number(next.toFixed(3))})}`);
  });
  const font = useContext(FontContext);
  const phase = {...phaseOf(scene.type, base), ...(scene.paper ? {paper: scene.paper} : {}), ...(scene.accent ? {accent: scene.accent} : {})};
  // Beats keep the story palette for warm/cool meaning; the scene paper follows the phase.
  const palette = {...base, paper: phase.paper, accent: phase.accent};
  const frame = useCurrentFrame();
  const local = frame;
  const pulse = interpolate(local, [0, 18, 45], [.96, 1.03, 1], clamp);
  const before = scene.before || [];
  const after = scene.after || [];
  const steps = scene.type === 'after-workflow' ? after : before;
  const beat = {palette, font, sound};
  const markFrames = (list) => (list || []).map((m) => ({...m, at: at(m.at_sec), until: m.until_sec === undefined ? undefined : at(m.until_sec)}));
  const until = (item) => (item ? {...withFrames(item), until: item.until_sec === undefined ? undefined : at(item.until_sec)} : undefined);
  const shotFrames = scene.shot && scene.shot.frames && scene.shot.frames.length ? scene.shot.frames : null;
  const shotSrc = shotFrames ? shotFrames[Math.floor(local / FPS / (scene.shot.frame_sec || 0.2)) % shotFrames.length] : null;
  const shot = scene.shot ? {shot: shotFrames ? {...scene.shot, src: shotSrc} : scene.shot, evidence: scene.shot.evidence, marks: markFrames(scene.shot.marks), stamps: markFrames(scene.shot.stamps), board: scene.shot.board ? {...scene.shot.board, at: at(scene.shot.board.at_sec), rows: scene.shot.board.rows.map((r) => ({...r, mark_at: r.mark_at_sec.map(at), tally_at: at(r.tally_at_sec)}))} : undefined, click: withFrames(scene.shot.click), reveal: withFrames(scene.shot.reveal), stamp: withFrames(scene.shot.stamp), callout: until(scene.shot.callouts ? (scene.shot.callouts.filter((c) => at(c.at_sec) <= local).slice(-1)[0] || scene.shot.callouts[0]) : scene.shot.callout), summary: until(scene.shot.summary), focus: (scene.shot.focus || []).map(withFrames), zoom: withFrames(scene.shot.zoom), drag: withFrames(scene.shot.drag), type: withFrames(scene.shot.type), wait: withFrames(scene.shot.wait)} : null;
  const flow = scene.flow ? scene.flow.map(withFrames) : null;
  const stepAt = (i) => (scene.steps_at_sec ? at(scene.steps_at_sec[i]) : null);
  const showBox = Boolean(scene.visual);
  // An animated beat replaces the default text cards for this scene.
  const custom = Boolean(scene.duo || scene.collage || scene.verdict || scene.columns || scene.stoplist || scene.compare || shot || flow || scene.scrub || scene.fix || scene.call_end || scene.toast || scene.replay || scene.plans || scene.tryit || scene.asset || scene.strips || scene.watch || scene.hero);
  // A watch with overlay: true enters over the scene like a new_feature card: the shot behind it fades and blurs.
  const introAt = scene.new_feature ? at(scene.new_feature.at_sec) : (scene.watch && scene.watch.overlay ? at(scene.watch.at_sec) : null);
  const versusAt = scene.versus ? at(scene.versus.at_sec) : null;
  const stackOpacity = introAt === null ? 1 : interpolate(local, [introAt - 6, introAt], [1, 0], clamp);
  return (
    <AbsoluteFill style={{padding: `${CONTENT_TOP}px 72px ${CAPTION_BOTTOM + (scene.shot || scene.compare ? 100 : 230)}px`, background: phase.paper, color: palette.ink, overflow: 'hidden'}}>
      <div style={{position: 'absolute', width: 650, height: 650, right: -350, top: -260, borderRadius: '50%', background: `${phase.accent}1F`, transform: `scale(${pulse})`}} />
      <div style={{position: 'relative', zIndex: 2, height: '100%', display: 'flex', flexDirection: 'column'}}>
        <div><Badge color={phase.accent}>{scene.label}</Badge></div>
        {scene.new_tag ? <div style={{marginTop: 22}}><NewTag at={0} {...beat}>{scene.new_tag}</NewTag></div> : null}
        <h1 style={{textWrap: 'balance', fontWeight: 800, fontFamily: font, fontSize: scene.type === 'pain-hook' ? 92 : 72, lineHeight: 1.08, margin: '38px 0 20px', letterSpacing: -2}}><Headline text={scene.headline} accent={phase.accent} /></h1>
        {/* The body sits centered between the headline and the caption zone, scaled to fit it. */}
        <div ref={area} style={{flex: 1, minHeight: 0, position: 'relative'}}>
        <div ref={content} style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center', paddingBottom: 40, transform: fit < 1 ? `scale(${fit})` : undefined, transformOrigin: '50% 50%'}}>
        {scene.call_end ? <div style={{marginBottom: 30, opacity: scene.new_feature ? stackOpacity : 1}}><CallEnd call={{...withFrames(scene.call_end), end_at: at(scene.call_end.end_at_sec)}} {...beat} /></div> : null}
        {/* toast.phone: the notification lands on a phone lock screen; a flow beside it becomes a column of sticky notes. */}
        {scene.toast && scene.toast.phone ? <div style={{display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 50, marginTop: 20, ...(scene.new_feature ? {opacity: 0.12 + 0.88 * stackOpacity, filter: `blur(${(1 - stackOpacity) * 4}px)`} : {})}}><PhonePing toast={until(scene.toast)} {...beat} />{flow ? (() => { const g = interpolate(local, [flow[0].at - 2, flow[0].at + 10], [0, 1], {...clamp, easing: (x) => x * x * (3 - 2 * x)}); return <div style={{width: 330 * g, marginLeft: -50 * (1 - g), overflow: 'visible'}}><Flow items={flow} vertical accent={palette.warm} {...beat} /></div>; })() : null}</div> : null}
        {scene.toast && !scene.toast.phone ? <div style={{marginBottom: 30, opacity: scene.new_feature ? stackOpacity : 1}}><Toast toast={until(scene.toast)} {...beat} /></div> : null}
        {scene.replay ? <div style={{marginTop: 120, marginBottom: 40}}><ReplayPlayer {...scene.replay} at={at(scene.replay.at_sec)} jump={at(scene.replay.jump_sec)} replay={scene.replay.replay_sec === undefined ? undefined : at(scene.replay.replay_sec)} {...beat} /></div> : null}
        {scene.plans ? <div style={{marginBottom: 34}}><PlanCheck {...scene.plans} at={at(scene.plans.at_sec)} {...beat} /></div> : null}
        {scene.access && scene.access.top ? <div style={{marginTop: 10, marginBottom: 34}}><AccessChips at={at(scene.access.at_sec)} label={scene.access.label} plans={scene.access.plans} {...beat} /></div> : null}
        {scene.tryit ? <div style={{marginTop: 10}}><TryItStage consent={withFrames(scene.tryit.consent)} old={withFrames(scene.tryit.old)} {...beat} /></div> : null}
        {scene.watch ? <div style={scene.watch.overlay ? {position: 'absolute', left: 0, right: 0, top: '50%', transform: 'translateY(-50%)', zIndex: 5} : {marginTop: scene.plans ? 10 : 60, marginBottom: 20}}><WatchCalendar watch={{...scene.watch, at: at(scene.watch.at_sec), today_at: scene.watch.today_at_sec === undefined ? undefined : at(scene.watch.today_at_sec), checks_at: scene.watch.checks_at_sec === undefined ? undefined : at(scene.watch.checks_at_sec), flags: (scene.watch.flags || []).map((f) => ({...f, at: at(f.at_sec)})), ask: scene.watch.ask ? {...scene.watch.ask, at: at(scene.watch.ask.at_sec)} : undefined, phase2: scene.watch.phase2 ? {...scene.watch.phase2, at: at(scene.watch.phase2.at_sec)} : undefined}} {...beat} /></div> : null}
        {scene.stoplist ? <div style={{marginBottom: 30, opacity: scene.new_feature ? 0.12 + 0.88 * stackOpacity : 1, filter: scene.new_feature ? `blur(${(1 - stackOpacity) * 4}px)` : undefined}}><StopList list={{...scene.stoplist, avatar_at: at(scene.stoplist.avatar_at_sec ?? 0.2), extra: scene.stoplist.extra ? {...scene.stoplist.extra, at: at(scene.stoplist.extra.at_sec)} : undefined, shuffle_at: scene.stoplist.shuffle_at_sec === undefined ? undefined : at(scene.stoplist.shuffle_at_sec), rows: scene.stoplist.rows.map((r) => ({...r, at: at(r.at_sec)}))}} {...beat} /></div> : null}
        {/* duo: two real recordings stacked full width, one per tool, VS badge on the divider.
            scene.duo = {top, bottom, vs_at_sec, vs_top}; top/bottom are shot objects plus tag_color, band, enter_at_sec, marks. */}
        {scene.duo ? <div style={{position: 'relative', marginLeft: -72, width: 1080}}>
          {['top', 'bottom'].map((key, i) => {
            const d = scene.duo[key];
            const e = at(d.enter_at_sec ?? 0);
            const p = local < e ? 0 : spring({frame: local - e, fps: FPS, config: {damping: 15, stiffness: 150}});
            return <div key={key} style={{opacity: Math.min(1, p * 1.5), transform: `translateX(${(1 - p) * (i ? 320 : -320)}px)`, background: d.band || `${d.tag_color}26`, borderTop: `8px solid ${d.tag_color}`, padding: '18px 0 0', marginBottom: i ? 0 : 40}}><ProductShot shot={d} evidence={d.evidence} marks={markFrames(d.marks)} width={1080} {...beat} palette={{...palette, accent: d.tag_color}} /></div>;
          })}
          {(() => { const v = at(scene.duo.vs_at_sec ?? 0); const q = local < v ? 0 : spring({frame: local - v, fps: FPS, config: {damping: 8, stiffness: 220}}); return <div style={{position: 'absolute', left: 480, top: scene.duo.vs_top ?? 430, border: '6px solid #fff', width: 120, height: 120, borderRadius: '50%', background: palette.ink, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: font, fontSize: 50, fontWeight: 900, transform: `scale(${q}) rotate(${(1 - q) * -40}deg)`, boxShadow: '0 12px 30px rgba(23,25,35,.3)', zIndex: 10}}>VS</div>; })()}
        </div> : null}
        {scene.collage ? <div style={{position: scene.shot ? 'absolute' : 'relative', left: 0, right: 0, top: scene.shot ? 0 : undefined, zIndex: 3}}>
          {scene.collage.evidence ? (() => { const [tool, note] = scene.collage.evidence.split('|'); return <div style={{display: 'flex', alignItems: 'center', gap: 16, marginBottom: 46, fontFamily: font, opacity: scene.collage.until_sec !== undefined ? interpolate(local, [at(scene.collage.until_sec), at(scene.collage.until_sec) + 8], [1, 0], clamp) : 1}}><div style={{display: 'inline-flex', alignItems: 'center', gap: 12, padding: '10px 22px', borderRadius: 999, background: '#fff', border: `3px solid ${phase.accent}`, fontSize: 34, fontWeight: 800, color: palette.ink, boxShadow: '0 6px 18px rgba(23,25,35,.08)'}}><span style={{width: 14, height: 14, borderRadius: '50%', background: phase.accent}} />{tool}</div>{note ? <div style={{fontSize: 26, fontWeight: 600, color: palette.muted}}>{note}</div> : null}</div>; })() : null}
          <Collage collage={{...scene.collage, until: scene.collage.until_sec === undefined ? undefined : at(scene.collage.until_sec), items: scene.collage.items.map((it) => ({...it, at: at(it.at_sec)}))}} {...beat} />
        </div> : null}
        {scene.columns ? <WinColumns columns={scene.columns.map((c) => ({...c, at: at(c.at_sec), items: c.items.map((it) => ({...it, at: at(it.at_sec)}))}))} note={scene.columns_note ? {...scene.columns_note, at: at(scene.columns_note.at_sec)} : null} {...beat} /> : null}
        {scene.verdict ? <Verdict verdict={{...scene.verdict, at: at(scene.verdict.at_sec), chips: (scene.verdict.chips || []).map((c) => ({...c, at: at(c.at_sec)})), jobs: (scene.verdict.jobs || []).map((j) => ({...j, at: at(j.at_sec)})), follow: scene.verdict.follow ? {...scene.verdict.follow, at: at(scene.verdict.follow.at_sec)} : null}} {...beat} /> : null}
        {shot ? <div style={{marginBottom: 20, marginLeft: -((scene.shot.width || 936) - 936) / 2, ...(scene.shot.enter_at_sec !== undefined ? {opacity: interpolate(local, [at(scene.shot.enter_at_sec), at(scene.shot.enter_at_sec) + 10], [0, 1], clamp), transform: `translateY(${interpolate(local, [at(scene.shot.enter_at_sec), at(scene.shot.enter_at_sec) + 12], [140, 0], {...clamp, easing: (x) => 1 - (1 - x) ** 3})}px)`} : {}), ...(scene.new_feature || (scene.watch && scene.watch.overlay) ? {opacity: 0.12 + 0.88 * stackOpacity, filter: `blur(${(1 - stackOpacity) * 4}px)`} : {})}}><ProductShot {...shot} width={scene.shot.width || 936} {...beat} /></div> : null}
        {/* hero: a product cut-out (transparent PNG) with an optional HangTag price tag that swings and drops. */}
        {scene.hero ? <div style={{display: 'flex', justifyContent: 'center', marginBottom: 34, opacity: scene.new_feature ? 0.12 + 0.88 * stackOpacity : 1, filter: scene.new_feature ? `blur(${(1 - stackOpacity) * 4}px)` : undefined}}><div style={{position: 'relative'}}>{scene.hero.tag ? <HangTag tag={{...scene.hero.tag, at: at(scene.hero.tag.at_sec), drop: at(scene.hero.tag.drop_sec)}} displayFont={FONTS[localeOf()].display} {...beat} /> : null}<Img src={staticFile(scene.hero.src)} style={{height: scene.hero.height || 640, width: 'auto', filter: 'drop-shadow(0 26px 40px rgba(23,25,35,.22))', transform: `translateY(${interpolate(local, [0, 14], [40, 0], clamp)}px) rotate(${interpolate(local, [0, 14], [-2, 0], clamp)}deg)`}} /></div></div> : null}
        {scene.asset ? <Img src={staticFile(scene.asset)} style={{width: '100%', height: 600, objectFit: 'cover', borderRadius: 34, boxShadow: '0 24px 70px rgba(31,35,48,.14)', marginBottom: 38, ...(scene.new_feature ? {opacity: 0.18 + 0.82 * stackOpacity, filter: `blur(${(1 - stackOpacity) * 4}px)`} : {})}} /> : null}
        {scene.compare ? <div style={{marginLeft: -60, marginRight: -60}}><PinCompare compare={{...scene.compare, rows: scene.compare.rows.map((r) => ({...r, at: at(r.at_sec)})), note: scene.compare.note ? {...scene.compare.note, at: at(scene.compare.note.at_sec)} : null, stamp: withFrames(scene.compare.stamp)}} {...beat} /></div> : null}
        {scene.strips ? <div style={{marginBottom: 30}}><TimeStrips strips={scene.strips.map(withFrames)} {...beat} /></div> : null}
        {scene.new_feature ? <div style={{position: 'absolute', left: 0, right: 0, top: '50%', transform: 'translateY(-55%)', opacity: versusAt === null ? 1 : interpolate(local, [versusAt, versusAt + 8], [1, 0], clamp)}}><FeatureIntro at={introAt} feature={scene.new_feature} highlightAt={scene.new_feature.highlight_at_sec === undefined ? null : at(scene.new_feature.highlight_at_sec)} {...beat} /></div> : null}
        {scene.versus ? <div style={{position: 'absolute', left: 0, right: 0, top: '50%', transform: 'translateY(-55%)'}}><Versus versus={{...scene.versus, at: versusAt}} {...beat} /></div> : null}
        {scene.fix ? <div style={{marginTop: 10, marginBottom: 10, ...(scene.new_feature ? {opacity: 0.12 + 0.88 * stackOpacity, filter: `blur(${(1 - stackOpacity) * 4}px)`} : {})}}><Correction fix={withFrames(scene.fix)} {...beat} /></div> : null}
        {scene.send ? <div style={{marginTop: 30}}><SendClick at={at(scene.send.at_sec)} label={scene.send.label} {...beat} /></div> : null}
        {flow && !(scene.toast && scene.toast.phone) ? <div style={{marginTop: 40, marginBottom: 30, opacity: scene.type === 'pain-hook' ? stackOpacity : 1}}><Flow items={flow} accent={['pain-hook', 'before-workflow'].includes(scene.type) ? palette.warm : palette.cool} {...beat} /></div> : null}
        {scene.type === 'pain-hook' && !custom ? <div style={{marginTop: 120, opacity: stackOpacity, transform: `rotate(${interpolate(local, [0, 45], [-3, 0], clamp)}deg)`}}>{before.map((step, i) => <div key={step} style={{padding: '28px 30px', marginBottom: 20, marginLeft: i * 34, borderRadius: 28, background: '#fff', borderLeft: `10px solid ${i === before.length - 1 ? palette.warm : palette.cool}`, boxShadow: '0 16px 45px rgba(31,35,48,.12)', fontFamily: font, fontSize: 44, fontWeight: 800}}>{step}</div>)}</div> : null}
        {['before-workflow', 'after-workflow'].includes(scene.type) && !custom ? steps.map((step, i) => <Card key={step} index={i} delay={stepAt(i)} accent={scene.type === 'after-workflow' ? palette.cool : palette.warm}>{step}</Card>) : null}
        {scene.type === 'ai-handoff' && !shot && showBox ? <div style={{marginTop: 120, textAlign: 'center', transform: `scale(${pulse})`}}><div style={{fontFamily: font, fontWeight: 900, fontSize: 56, padding: 42, background: palette.ink, color: '#fff', borderRadius: 36}}>{scene.visual}</div><div style={{height: 100, width: 10, background: palette.cool, margin: '0 auto'}} /><div style={{fontFamily: font, fontSize: 44, fontWeight: 850, color: palette.cool}}>{labels.handoff}</div></div> : null}
        {scene.type === 'before-after' && !custom ? <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24}}><div><Badge color={palette.warm}>{labels.before}</Badge>{before.map((x,i)=><Card key={x} index={i} accent={palette.warm}>{x}</Card>)}</div><div><Badge color={palette.cool}>{labels.after}</Badge>{after.map((x,i)=><Card key={x} index={i} accent={palette.cool}>{x}</Card>)}</div></div> : null}
        {scene.type === 'human-check' && showBox ? <div style={{padding: 46, border: `5px solid ${phase.accent}`, borderRadius: 36, background: '#fff'}}><div style={{fontFamily: font, fontSize: 34, fontWeight: 500, color: palette.muted}}>{labels.humanCheck}</div><div style={{textWrap: 'balance', fontFamily: font, fontSize: 56, lineHeight: 1.2, fontWeight: 700, marginTop: 18}}>{scene.visual}</div></div> : null}
        {scene.type === 'next-action' && showBox ? <div style={{padding: 48, background: phase.accent, color: '#fff', borderRadius: 40}}><div style={{fontFamily: font, fontSize: 30, fontWeight: 500, opacity: .85}}>{labels.nextAction}</div><div style={{textWrap: 'balance', fontFamily: font, fontSize: 58, lineHeight: 1.2, fontWeight: 700, marginTop: 18}}>{scene.visual}</div></div> : null}
        {scene.scrub ? <div style={{marginTop: 20}}><Scrub scrub={{...withFrames(scene.scrub), ask_at: scene.scrub.ask_at_sec === undefined ? undefined : at(scene.scrub.ask_at_sec)}} {...beat} /></div> : null}
        {scene.roles ? <div style={{marginTop: 30}}><RoleStrip at={at(scene.roles.at_sec)} you={scene.roles.you} ai={scene.roles.ai} youLabel={labels.you} {...beat} /></div> : null}
        {scene.checks ? <div style={{marginTop: 30}}><CheckCards at={at(scene.checks_at_sec)} checks={scene.checks} {...beat} /></div> : null}
        {scene.access && !scene.access.top ? <div style={{marginTop: 30}}><AccessChips at={at(scene.access.at_sec)} label={scene.access.label} plans={scene.access.plans} {...beat} /></div> : null}
        </div>
        {(scene.stamps || []).map((st, i) => scene.new_feature && stackOpacity < 0.02 ? null : <NewStamp key={i} at={at(st.at_sec)} label={st.label} color={st.color || null} palette={palette} font={font} sound={sound} style={st.style || {}} />)}
        </div>
      </div>
      {measure ? null : Array.from({length: Math.ceil(sceneFrames / FIT_SAMPLE_FRAMES) + 1}, (_, i) => Math.min(sceneFrames - 1, i * FIT_SAMPLE_FRAMES)).map((at) => (
        <Freeze key={at} frame={at}><AbsoluteFill style={{visibility: 'hidden', pointerEvents: 'none'}}><Scene scene={scene} palette={base} labels={labels} sound={false} measure={{current: samples.current, key: at}} /></AbsoluteFill></Freeze>
      ))}
    </AbsoluteFill>
  );
};

// Every scene change gets a short nonverbal transition: the next scene enters over the
// previous one (which stays underneath for ENTER_FRAMES). Readable chapter transitions
// from story.transitions still play as full-frame cards on top.
const ENTER_FRAMES = 16;
const ENTER_CYCLE = ['slide', 'wipe', 'rise'];
const SceneEnter = ({type, children}) => {
  const frame = useCurrentFrame();
  const t = interpolate(frame, [0, ENTER_FRAMES], [0, 1], {...clamp, easing: (x) => 1 - (1 - x) ** 3});
  // isolation keeps each scene's layers together, so the next scene fully covers this one.
  const base = {isolation: 'isolate'};
  if (type === 'none' || t >= 1) return <AbsoluteFill style={base}>{children}</AbsoluteFill>;
  if (type === 'wipe') return <AbsoluteFill style={{...base, clipPath: `circle(${t * 120}% at 50% 60%)`}}>{children}</AbsoluteFill>;
  if (type === 'rise') return <AbsoluteFill style={{...base, transform: `translateY(${(1 - t) * 100}%)`, boxShadow: '0 -30px 60px rgba(23,25,35,.18)'}}>{children}</AbsoluteFill>;
  return <AbsoluteFill style={{...base, transform: `translateX(${(1 - t) * 100}%)`, boxShadow: '-30px 0 60px rgba(23,25,35,.18)'}}>{children}</AbsoluteFill>;
};

// Small running score in the label row, top right: each tool shows "?" until its result is in.
// score: {start_sec, end_sec, sides: [{name, color, result, ok, at_sec}]} (absolute seconds).
const ScoreStrip = ({score, font}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const enter = spring({frame, fps, config: {damping: 16, stiffness: 160}});
  const leave = interpolate(frame, [Math.round((score.end_sec - score.start_sec) * fps) - 6, Math.round((score.end_sec - score.start_sec) * fps)], [1, 0], clamp);
  return <div style={{position: 'absolute', right: 64, top: PROGRESS_TOP + 18, display: 'flex', alignItems: 'center', background: '#fff', borderRadius: 999, padding: '6px 10px', border: '2px solid #E3E4EA', boxShadow: '0 6px 16px rgba(23,25,35,.08)', fontFamily: font, opacity: enter * leave, transform: `translateY(${(1 - enter) * -16}px)`}}>
    {score.sides.map((s, i) => {
      const f = Math.round((s.at_sec - score.start_sec) * fps);
      const q = frame < f ? 0 : spring({frame: frame - f, fps, config: {damping: 8, stiffness: 220}});
      return <React.Fragment key={i}>
        {i ? <span style={{fontSize: 22, fontWeight: 800, color: '#A3A8B3', padding: '0 8px'}}>vs</span> : null}
        <div style={{display: 'flex', alignItems: 'center', gap: 10, padding: '4px 10px', borderRadius: 999, background: q ? (s.ok ? '#E3F5EC' : '#FDE8E4') : 'transparent'}}>
          <span style={{width: 12, height: 12, borderRadius: '50%', background: s.color}} />
          <span style={{fontSize: 26, fontWeight: 750, color: '#171923'}}>{s.name}</span>
          <span style={{display: 'inline-block', minWidth: 30, fontSize: 26, fontWeight: 900, color: q ? (s.ok ? '#1A8A56' : '#D2452B') : '#A3A8B3', transform: `scale(${q ? 0.6 + 0.4 * q : 1})`}}>{q ? `${s.ok ? '✓' : '✗'} ${s.result}` : '?'}</span>
        </div>
      </React.Fragment>;
    })}
  </div>;
};

// `captions={false}` hides the caption bar (the cover uses this for its product inset).
export const VerticalImpact = ({story, captions = true}) => {
  const fps = 30;
  const locale = localeOf(story);
  const labels = {...LABELS[locale], ...(story.labels || {})};
  return (
    <FontContext.Provider value={FONTS[locale].body}>
    <SfxFilter.Provider value={Array.isArray(story.sfx) ? story.sfx : null}>
    <AbsoluteFill style={{background: story.palette.paper}}>
      {story.scenes.map((scene, index) => {
        const start = Math.round(scene.start_sec * fps);
        const last = index === story.scenes.length - 1;
        // Stay on screen a little past the end so the next scene can enter over it.
        const duration = Math.round((scene.end_sec - scene.start_sec) * fps) + (last ? 0 : ENTER_FRAMES);
        const enter = index === 0 ? 'none' : scene.enter || ENTER_CYCLE[(index - 1) % ENTER_CYCLE.length];
        return <Sequence key={scene.id} from={start} durationInFrames={duration}><SceneEnter type={enter}><Scene scene={{...scene, before: story.before_steps, after: story.after_steps}} palette={story.palette} labels={labels} sound={Boolean(story.sfx)} /></SceneEnter></Sequence>;
      })}
      {story.progress !== false && story.scenes.length ? (() => {
        // Thin chapter bar at the top: one segment per scene, hidden on the brand card.
        const first = Math.round(story.scenes[0].start_sec * fps);
        const last = Math.round(story.scenes[story.scenes.length - 1].end_sec * fps);
        const durations = story.scenes.map((scene) => Math.max(1, Math.round((scene.end_sec - scene.start_sec) * fps)));
        return <Sequence from={first} durationInFrames={Math.max(1, last - first)}><ProgressBar durationsInFrames={durations} colors={story.scenes.map((scene) => scene.accent || phaseOf(scene.type, story.palette).accent)} top={PROGRESS_TOP} height={8} color={story.palette.cool} trackColor={`${story.palette.ink}22`} /></Sequence>;
      })() : null}
      {story.score ? <Sequence from={Math.round(story.score.start_sec * fps)} durationInFrames={Math.round((story.score.end_sec - story.score.start_sec) * fps)}><ScoreStrip score={story.score} font={FONTS[locale].body} /></Sequence> : null}
      {story.audio ? <Audio src={staticFile(story.audio)} /> : null}
      {captions ? <TimedCaptions /> : null}
      {(story.transitions||[]).map((transition) => <Sequence key={`${transition.start_sec}-${transition.label}`} from={Math.round(transition.start_sec*fps)} durationInFrames={Math.round((transition.end_sec-transition.start_sec)*fps)}><FullFrameTransition transition={transition} palette={story.palette} displayFont={FONTS[locale].display} durationInFrames={Math.round((transition.end_sec-transition.start_sec)*fps)}/></Sequence>)}
      {story.brand ? <Sequence from={Math.round(story.brand.start_sec * fps)} durationInFrames={Math.round((story.brand.end_sec - story.brand.start_sec) * fps)}><BrandEnding brand={story.brand} palette={story.palette} displayFont={FONTS[locale].display} /></Sequence> : null}
    </AbsoluteFill>
    </SfxFilter.Provider>
    </FontContext.Provider>
  );
};
