import React from 'react';
import {Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Cursor, getClickState} from './Cursor';
import {Burst} from './Emphasis';
import {Icon, objectColor} from './Icon';
import {Shot} from './Shot';
import {Sfx, Taps} from './Sfx';

// Story beats extracted from the first English video. Frames are local to the
// enclosing Sequence. Each takes `palette` and `font`; `sound` adds the matching
// effects from generate_story_audio.py sfx (leave false until those files exist).
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'};
const useSpring = (at, config = {damping: 14, stiffness: 160}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return frame < at ? 0 : spring({frame: frame - at, fps, config});
};
const card = (extra = {}) => ({background: '#fff', borderRadius: 28, boxShadow: '0 14px 34px rgba(23,25,35,.10)', ...extra});

/** Pill that says what is new, e.g. "NEW in ChatGPT". Position with style. */
export const NewTag = ({at, children, palette, font, style = {}}) => {
  const p = useSpring(at, {damping: 9, stiffness: 200});
  if (!p) return null;
  return <div style={{display: 'inline-flex', alignItems: 'center', gap: 12, padding: '12px 24px', borderRadius: 999, background: palette.cool, color: '#fff', fontFamily: font, fontSize: 32, fontWeight: 900, opacity: Math.min(1, p * 2), transform: `scale(${p})`, transformOrigin: '0 50%', ...style}}>
    <span style={{background: '#fff', color: palette.cool, borderRadius: 10, padding: '2px 10px', fontSize: 26, letterSpacing: 1}}>NEW</span>{children}
  </div>;
};

/** Rubber stamp for the moment a new capability's result appears. Position with style. */
export const NewStamp = ({at, label, palette, font, sound = false, style = {}, color = null, until = null}) => {
  const frame = useCurrentFrame();
  const p = useSpring(at, {damping: 8, stiffness: 240});
  if (until !== null && frame >= until + 6) return null;
  const gone = until !== null ? interpolate(frame, [until, until + 6], [1, 0], clamp) : 1;
  const c = color || palette.cool;
  return <>
    {p ? <div style={{position: 'absolute', zIndex: 5, transform: `rotate(-10deg) scale(${2 - p})`, opacity: Math.min(1, p * 1.5) * gone, ...style}}>
      <div style={{border: `7px solid ${c}`, color: c, background: 'rgba(255,255,255,.94)', borderRadius: 18, padding: '10px 24px', fontFamily: font, fontSize: 44, fontWeight: 900}}>{label}</div>
    </div> : null}
    {sound ? <Sfx at={at} name="stamp" volume={0.7} /> : null}
  </>;
};

/** Names the new tool right after the pain: date, name, capability, and up to
 * three objects it produces. feature: {date, name, accent, capability, items: [{icon, label}]}.
 * logo: the feature's own icon beside the name; hide_title: drop the name row (the entry shows it);
 * entry: {src, source_width, source_height, width, ring: {x, y, w, h}} the real place to open it, ringed. */
export const FeatureIntro = ({at, feature, palette, font, sound = false, highlightAt = null}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = useSpring(at, {damping: 15, stiffness: 150});
  if (!p) return null;
  const items = feature.items || [];
  return <div style={{position: 'relative', opacity: Math.min(1, p * 1.4), transform: `translateY(${(1 - p) * 200}px) scale(${0.9 + p * 0.1})`}}>
    <div style={card({border: `6px solid ${palette.cool}`, borderRadius: 40, padding: '38px 42px 42px', fontFamily: font, boxShadow: '0 30px 80px rgba(104,87,245,.25)'})}>
      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
        <span style={{background: palette.cool, color: '#fff', borderRadius: 14, padding: '8px 18px', fontSize: 34, fontWeight: 900, letterSpacing: 2}}>NEW</span>
        {feature.date ? <span style={{fontSize: 30, fontWeight: 500, color: palette.muted}}>{feature.date}</span> : null}
      </div>
      {feature.hide_title ? null : <div style={{display: 'flex', alignItems: 'center', gap: 22, fontSize: 80, fontWeight: 800, color: palette.ink, letterSpacing: -2, marginTop: 22, lineHeight: 1, textWrap: 'balance'}}>{feature.logo ? <Img src={staticFile(feature.logo)} style={{width: 104, height: 104, borderRadius: 26, background: '#F1F2F6'}} /> : null}<span>{feature.name}{feature.accent ? <span style={{color: palette.cool}}> {feature.accent}</span> : null}</span></div>}
      {feature.capability ? <div style={{fontSize: 38, fontWeight: 500, color: palette.muted, marginTop: 16, textWrap: 'balance'}}>{feature.capability}</div> : null}
      {feature.entry ? (() => {
        // The real place to open it: a product screenshot with a ring on the entry row.
        const e = feature.entry, s = e.width / e.source_width;
        const t = frame < at + 14 ? 0 : spring({frame: frame - at - 14, fps, config: {damping: 14, stiffness: 160}});
        const r = frame < at + 26 ? 0 : spring({frame: frame - at - 26, fps, config: {damping: 9, stiffness: 180}});
        return <div style={{marginTop: 28, height: e.source_height * s * Math.min(1, t * 1.3), overflow: 'visible', opacity: Math.min(1, t * 2)}}>
          <div style={{position: 'relative', width: e.width, height: e.source_height * s, borderRadius: 24, overflow: 'hidden', border: '2px solid #E6E7EC', transform: `translateY(${(1 - t) * 30}px)`}}>
            <Img src={staticFile(e.src)} style={{width: e.width, height: e.source_height * s}} />
            <div style={{position: 'absolute', left: e.ring.x * s - 6, top: e.ring.y * s - 6, width: e.ring.w * s + 12, height: e.ring.h * s + 12, borderRadius: 26, border: `6px solid ${palette.cool}`, transform: `scale(${1.25 - 0.25 * r})`, opacity: r}} />
          </div>
        </div>;
      })() : null}
      {items.length ? <div style={{display: 'flex', gap: 22, marginTop: 32}}>{items.slice(0, 3).map((item, i) => {
        const t = frame < at + 12 + i * 6 ? 0 : spring({frame: frame - at - 12 - i * 6, fps, config: {damping: 9, stiffness: 200}});
        const color = objectColor(item.icon, palette, item.color);
        const lit = highlightAt !== null && i === (feature.highlight_index ?? items.length - 1) ? (frame < highlightAt ? 0 : spring({frame: frame - highlightAt, fps, config: {damping: 10, stiffness: 180}})) : 0;
        const dim = highlightAt !== null && frame >= highlightAt && !lit ? 0.45 : 1;
        return <div key={item.label} style={{flex: 1, height: 170, borderRadius: 28, background: `${color}1A`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10, transform: `scale(${t * (1 + 0.1 * lit)})`, opacity: Math.min(1, t * 2) * dim, boxShadow: lit ? `0 0 0 ${6 * lit}px ${palette.cool}` : 'none'}}>
          {item.img ? <Img src={staticFile(item.img)} style={{width: '88%', height: 104, objectFit: 'cover', objectPosition: 'top', borderRadius: 14, border: '2px solid #E6E7EC'}} /> : <Icon name={item.icon} size={76} color={color} />}<span style={{fontSize: 32, fontWeight: 650, color: palette.ink}}>{item.label}</span>
        </div>;
      })}</div> : null}
    </div>
    <Burst x={468} y={300} at={at} size={760} color={palette.cool} />
    {sound ? <><Sfx at={at} name="swish" volume={0.45} /><Sfx at={at + 4} name="pop" volume={0.4} />{items.slice(0, 3).map((_, i) => <Sfx key={i} at={at + 12 + i * 6} name="pop" volume={0.4} />)}</> : null}
  </div>;
};

/** Who did what: the person's one action, then the AI's outputs ticking off.
 * you: {icon, label}; ai: {name, outputs: [{icon, label}]}. */
export const RoleStrip = ({at, you, ai, palette, font, sound = false, youLabel = 'YOU'}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = useSpring(at, {damping: 16, stiffness: 140});
  if (!p) return null;
  const tickAt = (i) => at + 18 + i * 18;
  return <div style={{display: 'flex', gap: 20, alignItems: 'stretch', fontFamily: font, opacity: p, transform: `translateY(${(1 - p) * 40}px)`}}>
    <div style={card({flex: '0 0 300px', padding: '24px 28px'})}>
      <div style={{fontSize: 24, fontWeight: 700, letterSpacing: 3, color: palette.muted}}>{youLabel}</div>
      <div style={{display: 'flex', alignItems: 'center', gap: 14, marginTop: 10}}><Icon name={you.icon} size={56} color={objectColor(you.icon, palette, you.color)} /><span style={{fontSize: 38, fontWeight: 700, color: palette.ink, whiteSpace: 'nowrap'}}>{you.label}</span></div>
    </div>
    <div style={{display: 'flex', alignItems: 'center', fontSize: 50, color: palette.cool, fontWeight: 900}}>→</div>
    <div style={card({flex: 1, padding: '24px 28px', border: `4px solid ${palette.cool}`})}>
      <div style={{fontSize: 24, fontWeight: 700, letterSpacing: 3, textTransform: 'uppercase', color: palette.cool}}>{ai.name}</div>
      <div style={{display: 'flex', flexWrap: 'wrap', gap: 22, marginTop: 10}}>{(ai.outputs || []).map((out, i) => {
        const t = frame < tickAt(i) ? 0 : spring({frame: frame - tickAt(i), fps, config: {damping: 9, stiffness: 200}});
        return <div key={out.label} style={{display: 'flex', alignItems: 'center', gap: 10, opacity: 0.35 + 0.65 * Math.min(1, t)}}>
          <Icon name={out.icon} size={52} color={objectColor(out.icon, palette, out.color)} /><span style={{fontSize: 36, fontWeight: 700, color: palette.ink}}>{out.label}</span>
          <span style={{display: 'inline-flex', width: 40, height: 40, borderRadius: '50%', background: objectColor(out.icon, palette, out.color), color: '#fff', fontSize: 26, alignItems: 'center', justifyContent: 'center', transform: `scale(${t})`}}>✓</span>
        </div>;
      })}</div>
    </div>
    {sound ? (ai.outputs || []).map((_, i) => <Sfx key={i} at={tickAt(i)} name="pop" volume={0.45} />) : null}
  </div>;
};

/** The concrete things the person still verifies, each checked in turn.
 * checks: [{icon, label}], up to three. */
export const CheckCards = ({at, checks, palette, font, sound = false}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return <div style={{display: 'flex', gap: 20}}>{checks.slice(0, 3).map((check, i) => {
    const start = at + i * 14;
    const t = frame < start ? 0 : spring({frame: frame - start, fps, config: {damping: 10, stiffness: 180}});
    return <div key={check.label} style={card({flex: 1, position: 'relative', padding: '30px 26px', fontFamily: font, opacity: Math.min(1, t * 1.5), transform: `translateY(${(1 - t) * 40}px)`})}>
      <Icon name={check.icon} size={76} color={objectColor(check.icon, palette, check.color)} />
      <div style={{fontSize: 36, fontWeight: 700, color: palette.ink, marginTop: 14, lineHeight: 1.15, textWrap: 'balance'}}>{check.label}</div>
      <div style={{position: 'absolute', right: 22, top: 22, width: 54, height: 54, borderRadius: '50%', background: palette.warm, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 34, fontWeight: 900, transform: `scale(${t})`}}>✓</div>
      {sound ? <Sfx at={start + 6} name="pop" volume={0.5} /> : null}
    </div>;
  })}</div>;
};

/** Current access from the official source: plans light up one by one.
 * plans: [{name, on}]; label: e.g. "ROLLING OUT ON" or "BETA, US ONLY". */
export const AccessChips = ({at, label, plans, palette, font, sound = false}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = useSpring(at);
  return <div style={{fontFamily: font, opacity: p}}>
    <div style={{fontSize: 24, fontWeight: 700, letterSpacing: 3, color: palette.muted, marginBottom: 14}}>{label}</div>
    <div style={{display: 'flex', gap: 12}}>{plans.map((plan, i) => {
      const start = at + 4 + i * 5;
      const t = plan.on && frame >= start ? spring({frame: frame - start, fps, config: {damping: 10, stiffness: 200}}) : 0;
      const lit = t > 0.5;
      return <div key={plan.name} style={{flex: 1, height: 84, borderRadius: 20, background: lit ? '#2E8B57' : '#fff', color: lit ? '#fff' : palette.muted, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 30, fontWeight: plan.on ? 700 : 500, textDecoration: plan.on ? 'none' : 'line-through', transform: `scale(${0.9 + Math.min(1, t) * 0.1})`, boxShadow: '0 8px 20px rgba(23,25,35,.08)'}}>
        {plan.name}{lit ? ' ✓' : ''}{sound && plan.on ? <Sfx at={start} name="pop" volume={0.35} /> : null}
      </div>;
    })}</div>
  </div>;
};

/** A real screenshot region with an optional cursor click, a top-down reveal of
 * the result, a NEW stamp, and a pointed callout. Coordinates are source pixels.
 * shot: {src, source_width, crop: {x, y, w, h}}; click: {at, x, y};
 * reveal: {at, frames}; stamp: {at, label}; callout: {at, x, y, title, note}. */
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (x) => x * x * (3 - 2 * x);

/** Dims a shot except one horizontal band (source y, h), so the viewer reads one row at a time.
 * focus: [{at, y, h}] in order; each band holds until the next one starts. */
const FocusBands = ({focus, crop, k, palette, boxHeight}) => {
  const frame = useCurrentFrame();
  const active = [...focus].reverse().find((band) => frame >= band.at);
  if (!active) return null;
  const fade = interpolate(frame, [active.at, active.at + 8], [0, 1], clamp);
  const top = (active.y - crop.y) * k;
  const height = active.h * k;
  const shade = {position: 'absolute', left: 0, right: 0, background: palette.paper, opacity: 0.78 * fade, pointerEvents: 'none'};
  return <>
    <div style={{...shade, top: 0, height: Math.max(0, top)}} />
    <div style={{...shade, top: top + height, bottom: 0}} />
    {/* the frame stays inside the card so all four sides are visible, even on the first or last row */}
    <div style={{position: 'absolute', left: 6, right: 6, top: Math.max(4, top - 4), height: Math.min(boxHeight - 4, top + height + 4) - Math.max(4, top - 4), border: `5px solid ${palette.accent || palette.cool}`, borderRadius: 16, opacity: fade, pointerEvents: 'none'}} />
  </>;
};

/** Magnifier: lifts the key words out of the real screenshot and floats them, enlarged, over the shot.
 * loupe: {at_sec, until_sec, label, bg, color, pieces: [{x, y, w, h}] (source px, stacked as lines)}.
 * The rest of the shot only fades a little, so viewers still see where the words came from. */
const Loupe = ({loupe, src, sourceWidth, toFrame, width, boxHeight, palette, font}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const a = Math.round(loupe.at_sec * 30);
  const u = loupe.until_sec === undefined ? Infinity : Math.round(loupe.until_sec * 30);
  if (frame < a || frame >= u + 6) return null;
  const p = spring({frame: frame - a, fps, config: {damping: 13, stiffness: 170}});
  const out = Number.isFinite(u) ? interpolate(frame, [u, u + 6], [1, 0], clamp) : 1;
  const lines = [];
  for (const pc of loupe.pieces) { if (pc.same_line && lines.length) lines[lines.length - 1].push(pc); else lines.push([pc]); }
  const wordGap = 14;
  const lineW = (ln) => ln.reduce((t, pc) => t + pc.w, 0) + wordGap * (ln.length - 1);
  const maxW = Math.max(...lines.map(lineW));
  const s = Math.min(1.75, (width - 150) / maxW);
  const pad = 26, gap = 6;
  const h = lines.reduce((t, ln) => t + Math.max(...ln.map((pc) => pc.h)) * s, 0) + gap * (lines.length - 1) + pad * 2;
  const w = maxW * s + pad * 2;
  const origin = toFrame(loupe.pieces[0].x, loupe.pieces[0].y);
  if (loupe.window) {
    // A mini app window built only from real screenshot pixels: real header, the reply as plain text, real composer.
    const wdw = loupe.window, inner = width - 120;
    const part = (r, scale) => <div style={{width: r.w * scale, height: r.h * scale, overflow: 'hidden', position: 'relative', flex: '0 0 auto'}}>
      <Img src={staticFile(r.src || src)} style={{position: 'absolute', left: -r.x * scale, top: -r.y * scale, width: (r.source_width || sourceWidth) * scale, maxWidth: 'none'}} />
    </div>;
    const wtop = Math.max(30, Math.min(boxHeight - 520, origin.y - 260));
    return <div style={{position: 'absolute', left: 60, width: inner, top: wtop, zIndex: 7, opacity: Math.min(1, p * 2) * out, transform: `translateY(${(1 - p) * 40}px) scale(${0.85 + 0.15 * p})`,
      background: '#FCFCFC', borderRadius: 30, boxShadow: '0 30px 70px rgba(23,25,35,.28)', border: '2px solid #E6E7EC', overflow: 'hidden'}}>
      {wdw.header ? <div style={{padding: '18px 26px', borderBottom: '2px solid #EFEFF2', background: '#FAFAFA'}}>{part(wdw.header, wdw.header_scale || 0.9)}</div> : null}
      <div style={{padding: '34px 34px 30px', display: 'flex', flexDirection: 'column', gap}}>
        {loupe.pieces.map((pc, i) => <React.Fragment key={i}>{part(pc, Math.min(1.5, (inner - 72) / maxW))}</React.Fragment>)}
      </div>
      {wdw.footer ? <div style={{padding: '0 22px 22px'}}>{part(wdw.footer, (inner - 44) / wdw.footer.w)}</div> : null}
    </div>;
  }
  if (loupe.chat) {
    // Messenger look: incoming = avatar + name + grey bubble after a short "typing" moment; outgoing = blue bubble on the right.
    const c = loupe.chat, incoming = c.side !== 'right';
    const typing = incoming ? 12 : 0;
    const q = frame < a + typing ? 0 : spring({frame: frame - a - typing, fps, config: {damping: 12, stiffness: 190}});
    const ctop = Math.max(40, Math.min(boxHeight - h - 90, origin.y - h / 2));
    const bubble = {background: loupe.bg || '#fff', borderRadius: 34, padding: `${pad}px ${pad + 6}px`, display: 'flex', flexDirection: 'column', gap, boxShadow: '0 22px 50px rgba(23,25,35,.22)', position: 'relative'};
    const tail = incoming ? {left: -10, borderRadius: '0 0 0 18px', transform: 'skewX(20deg)'} : {right: -10, borderRadius: '0 0 18px 0', transform: 'skewX(-20deg)'};
    return <div style={{position: 'absolute', left: 0, width, top: ctop, zIndex: 7, opacity: out, display: 'flex', flexDirection: 'column', alignItems: incoming ? 'flex-start' : 'flex-end', padding: '0 34px', boxSizing: 'border-box', fontFamily: font}}>
      {incoming ? <div style={{display: 'flex', alignItems: 'center', gap: 14, marginBottom: 12, marginLeft: 4, opacity: Math.min(1, p * 2), transform: `translateY(${(1 - p) * 16}px)`}}>
        {c.avatar ? <Img src={staticFile(c.avatar)} style={{width: 66, height: 66, borderRadius: '50%', background: '#fff', boxShadow: '0 6px 16px rgba(23,25,35,.18)'}} /> : <div style={{width: 66, height: 66, borderRadius: '50%', background: palette.ink, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 6px 16px rgba(23,25,35,.18)'}}><Icon name={c.icon || 'chat'} size={38} color="#fff" /></div>}
        <span style={{fontSize: 32, fontWeight: 700, color: palette.ink, background: 'rgba(255,255,255,.9)', padding: '6px 16px', borderRadius: 999}}>{c.name}</span>
      </div> : <div style={{fontSize: 28, fontWeight: 600, color: palette.muted, marginBottom: 10, marginRight: 8, opacity: Math.min(1, p * 2)}}>{c.name || 'Me'}</div>}
      {incoming && q === 0 ? <div style={{...bubble, flexDirection: 'row', gap: 10, padding: '24px 30px', opacity: Math.min(1, p * 2)}}>
        {[0, 1, 2].map((i) => <div key={i} style={{width: 16, height: 16, borderRadius: '50%', background: '#8A8F9A', transform: `translateY(${Math.sin((frame - a) / 2.5 - i) * 5}px)`}} />)}
      </div> : <div style={{...bubble, transformOrigin: incoming ? '0 100%' : '100% 100%', transform: `scale(${0.6 + 0.4 * (incoming ? q : p)})`, opacity: Math.min(1, (incoming ? q : p) * 2)}}>
        <div style={{position: 'absolute', bottom: 0, width: 34, height: 30, background: loupe.bg || '#fff', ...tail}} />
        {lines.map((ln, li) => <div key={li} style={{display: 'flex', gap: wordGap * s, position: 'relative', zIndex: 1}}>{ln.map((pc, i) => <div key={i} style={{width: pc.w * s, height: pc.h * s, overflow: 'hidden', position: 'relative'}}>
          <Img src={staticFile(src)} style={{position: 'absolute', left: -pc.x * s, top: -pc.y * s, width: sourceWidth * s, maxWidth: 'none'}} />
        </div>)}</div>)}
      </div>}
    </div>;
  }
  const top = Math.max(70, Math.min(boxHeight - h - 30, origin.y - h / 2));
  const left = (width - w) / 2;
  return <div style={{position: 'absolute', left, top, width: w, zIndex: 7, opacity: Math.min(1, p * 2) * out,
    transform: `translate(${(origin.x - left - w / 2) * (1 - p)}px, ${(origin.y - top - h / 2) * (1 - p)}px) scale(${0.55 + 0.45 * p}) rotate(${-1.2 * p}deg)`}}>
    {loupe.label ? <div style={{position: 'absolute', left: 18, top: -30, zIndex: 2, padding: '8px 18px', borderRadius: 999, background: loupe.color || palette.ink, color: '#fff', fontFamily: font, fontSize: 30, fontWeight: 700, boxShadow: '0 8px 18px rgba(23,25,35,.22)'}}>{loupe.label}</div> : null}
    <div style={{background: loupe.bg || '#fff', borderRadius: 30, padding: pad, display: 'flex', flexDirection: 'column', gap, boxShadow: '0 26px 60px rgba(23,25,35,.30), 0 0 0 4px rgba(255,255,255,.9)'}}>
      {loupe.pieces.map((pc, i) => <div key={i} style={{width: pc.w * s, height: pc.h * s, overflow: 'hidden', position: 'relative'}}>
        <Img src={staticFile(src)} style={{position: 'absolute', left: -pc.x * s, top: -pc.y * s, width: sourceWidth * s, maxWidth: 'none'}} />
      </div>)}
    </div>
  </div>;
};


/** A real screenshot region with real-feeling operation on top. Coordinates are source pixels.
 * shot: {src, source_width, crop}; zoom: {at, frames, from: crop} starts wide on the full result and
 * pushes in to `crop` (keep the same aspect ratio); drag: {at, frames, from: {x, y}, to: {x, y}, file,
 * region, mask} carries a file card in with the pointer and reveals `region` on drop; type: {at, frames,
 * region, lines, mask} reveals the real text left to right, line by line, with a caret; click: {at, x, y}
 * hovers (hand pointer, glow), presses, and ripples; wait: {at, frames} shows neutral progress dots;
 * reveal, stamp, focus, callout, and summary ({at, text, until}) as before. */
/** Marks drawn on a shot in source coordinates: 'x' = red cross badge on a wrong pin,
 * 'ring' = dashed circle with a label (where the right place is), 'pulse' = looping rings on a control.
 * m: {kind, x, y, r (source px), at, until, label, color}. */
const ShotMark = ({m, pt, r, font}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (frame < m.at || (m.until !== undefined && frame >= m.until + 6)) return null;
  const p = spring({frame: frame - m.at, fps, config: {damping: 9, stiffness: 200}});
  const gone = m.until !== undefined ? interpolate(frame, [m.until, m.until + 6], [1, 0], clamp) : 1;
  const color = m.color || (m.kind === 'x' ? '#E03A22' : m.kind === 'ring' ? '#1F9D63' : '#6857F5');
  if (m.kind === 'x') {
    const burst = interpolate(frame - m.at, [0, 14], [0, 1], clamp);
    return <div style={{position: 'absolute', left: pt.x, top: pt.y, zIndex: 9, opacity: gone}}>
      <div style={{position: 'absolute', left: -70, top: -70, width: 140, height: 140, borderRadius: '50%', border: `6px solid ${color}`, opacity: 1 - burst, transform: `scale(${0.6 + burst * 0.9})`}} />
      <div style={{position: 'absolute', left: -44, top: -44, width: 88, height: 88, borderRadius: '50%', background: color, border: '5px solid #fff', boxShadow: '0 8px 22px rgba(0,0,0,.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${p})`}}>
        <svg width="46" height="46" viewBox="0 0 40 40" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round"><path d="M10 10 L30 30 M30 10 L10 30" /></svg>
      </div>
    </div>;
  }
  if (m.kind === 'ring') {
    const R = Math.max(56, r);
    return <div style={{position: 'absolute', left: pt.x, top: pt.y, zIndex: 9, opacity: Math.min(1, p * 1.6) * gone}}>
      <div style={{position: 'absolute', left: -R, top: -R, width: R * 2, height: R * 2, borderRadius: '50%', border: `6px dashed ${color}`, background: `${color}22`, transform: `scale(${0.7 + 0.3 * p}) rotate(${(frame - m.at) * 1.2}deg)`}} />
      {m.label ? <div style={{position: 'absolute', left: 0, top: -R - 62, transform: `translateX(-50%) scale(${p})`, transformOrigin: '50% 100%', whiteSpace: 'nowrap', padding: '8px 18px', borderRadius: 14, background: color, color: '#fff', fontFamily: font, fontSize: 32, fontWeight: 850, boxShadow: '0 8px 20px rgba(0,0,0,.22)'}}>{m.label}</div> : null}
    </div>;
  }
  const t = (frame - m.at) / fps;
  return <div style={{position: 'absolute', left: pt.x, top: pt.y, zIndex: 9, opacity: gone}}>
    {[0, 0.5].map((d) => { const q = ((t - d) % 1 + 1) % 1; return t > d ? <div key={d} style={{position: 'absolute', left: -r, top: -r, width: r * 2, height: r * 2, borderRadius: '50%', border: `6px solid ${color}`, opacity: 1 - q, transform: `scale(${0.6 + q * 0.8})`}} /> : null; })}
  </div>;
};

/** Tally card that slides up over the shot: a question, then one row per tool whose marks pop in
 * one by one. board: {at, title, note, rows: [{name, sub, marks: 'xxxx' | 'vvv-', mark_at: [frames], tally, tally_note, tally_at}]}. */
const Mark = ({kind, p}) => {
  const bg = kind === 'x' ? '#E8553A' : kind === 'v' ? '#1F9D63' : '#B8BCC6';
  return <div style={{width: 96, height: 96, borderRadius: '50%', background: p ? bg : '#ECEDF1', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${p ? 0.6 + 0.4 * p : 1})`}}>
    {p ? <svg width="52" height="52" viewBox="0 0 40 40" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round">{kind === 'x' ? <path d="M10 10 L30 30 M30 10 L10 30" /> : kind === 'v' ? <path d="M8 21 L17 29 L32 11" /> : <path d="M10 20 L30 20" />}</svg> : null}
  </div>;
};
const ScoreBoard = ({board, height, palette, font}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const sp = (at, cfg = {damping: 11, stiffness: 190}) => (frame < at ? 0 : spring({frame: frame - at, fps, config: cfg}));
  const enter = sp(board.at, {damping: 18, stiffness: 150});
  if (!enter) return null;
  return <div style={{position: 'absolute', left: 0, top: 0, width: '100%', height, zIndex: 12, transform: `translateY(${(1 - enter) * 105}%)`, ...card({borderRadius: 28}), padding: '44px 72px', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', justifyContent: 'space-around', fontFamily: font}}>
    <div>
      <div style={{fontSize: 56, fontWeight: 850, color: palette.ink, lineHeight: 1.12, textWrap: 'balance'}}>{board.title}</div>
      {board.note ? <div style={{fontSize: 36, fontWeight: 500, color: palette.muted, marginTop: 8}}>{board.note}</div> : null}
    </div>
    {board.rows.map((row, r) => {
      const rowIn = sp(row.mark_at[0] - 6, {damping: 16, stiffness: 160});
      const tallyIn = sp(row.tally_at, {damping: 9, stiffness: 200});
      const color = row.marks.includes('x') ? '#D2452B' : '#1A8A56';
      return <div key={r} style={{opacity: rowIn, transform: `translateX(${(1 - rowIn) * 40}px)`, borderTop: '2px solid #EEEFF3', paddingTop: 22}}>
        <div style={{display: 'flex', alignItems: 'baseline', gap: 14}}>
          <span style={{fontSize: 54, fontWeight: 850, color: palette.ink}}>{row.name}</span>
          {row.sub ? <span style={{fontSize: 36, fontWeight: 600, color: palette.muted}}>{row.sub}</span> : null}
        </div>
        <div style={{display: 'flex', alignItems: 'center', gap: 16, marginTop: 16}}>
          {row.marks.split('').map((m, i) => <Mark key={i} kind={m === '-' ? '-' : m} p={sp(row.mark_at[i])} />)}
          <div style={{marginLeft: 18, opacity: Math.min(1, tallyIn * 2), transform: `scale(${0.7 + 0.3 * tallyIn})`, transformOrigin: '0 50%'}}>
            <div style={{fontSize: 60, fontWeight: 900, color}}>{row.tally}</div>
            {row.tally_note ? <div style={{fontSize: 32, fontWeight: 600, color: palette.muted}}>{row.tally_note}</div> : null}
          </div>
        </div>
      </div>;
    })}
  </div>;
};

/** "What you type → where the pin lands" rows, then a short note and a stamp.
 * compare: {img, img_width, rows: [{input, at, crop: {x, y, w}, pin: {x, y}, ok, result}], note: {at, text}, stamp: {at, label}} */
export const PinCompare = ({compare, palette, font, sound = false}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const sp = (at, cfg = {damping: 14, stiffness: 170}) => (frame < at ? 0 : spring({frame: frame - at, fps, config: cfg}));
  const M = compare.size || 340;
  const noteIn = compare.note ? sp(compare.note.at) : 0;
  const tight = Boolean(compare.size);
  return <div style={{position: 'relative', display: 'flex', flexDirection: 'column', gap: tight ? 14 : 22, fontFamily: font}}>
    {compare.rows.map((row, i) => {
      const p = sp(row.at);
      const res = sp(row.at + 18, {damping: 9, stiffness: 200});
      const color = row.ok ? '#1F9D63' : '#E8553A';
      const k = M / row.crop.w;
      const ring = (frame - row.at - 10) / fps;
      return <div key={i} style={{...card({borderRadius: 30}), display: 'flex', alignItems: 'center', gap: 22, padding: tight ? 14 : 22, opacity: Math.min(1, p * 1.5), transform: `translateY(${(1 - p) * 50}px)`}}>
        <div style={{flex: 1, display: 'flex', flexDirection: 'column', gap: tight ? 12 : 18, alignItems: 'flex-start'}}>
          <div style={{display: 'flex', alignItems: 'center', gap: 14, padding: tight ? '12px 22px' : '18px 24px', borderRadius: 18, background: '#F1F2F6', border: '2px solid #E1E3EA'}}>
            <Icon name="keyboard" size={40} color={palette.muted} />
            <span style={{fontSize: 46, fontWeight: 800, color: palette.ink, whiteSpace: 'nowrap'}}>“{row.input}”</span>
          </div>
          <div style={{display: 'inline-flex', alignItems: 'center', gap: 12, padding: '12px 22px', borderRadius: 999, background: color, color: '#fff', fontSize: 40, fontWeight: 850, opacity: Math.min(1, res * 2), transform: `scale(${0.6 + 0.4 * res})`, transformOrigin: '0 50%'}}>{row.ok ? '✓' : '✗'} {row.result}</div>
        </div>
        <div style={{fontSize: 56, fontWeight: 900, color: palette.muted}}>→</div>
        <div style={{position: 'relative', width: M, height: M, borderRadius: 22, overflow: 'hidden', flexShrink: 0, border: `5px solid ${res ? color : '#E1E3EA'}`}}>
          <Img src={staticFile(row.img || compare.img)} style={{position: 'absolute', left: -row.crop.x * k, top: -row.crop.y * k, width: (row.img_width || compare.img_width) * k, maxWidth: 'none'}} />
          {ring > 0 ? [0, 0.6].map((d) => { const r = ((ring - d) % 1.2 + 1.2) % 1.2; return ring > d ? <div key={d} style={{position: 'absolute', left: (row.pin.x - row.crop.x) * k - 40, top: (row.pin.y - row.crop.y) * k - 40, width: 80, height: 80, borderRadius: '50%', border: `6px solid ${color}`, opacity: 1 - r / 1.2, transform: `scale(${0.5 + r})`}} /> : null; }) : null}
        </div>
      </div>;
    })}
    {compare.note ? <div style={{alignSelf: 'center', display: 'flex', alignItems: 'center', gap: 14, padding: '18px 30px', borderRadius: 22, background: '#FFF4D6', border: '3px solid #F2B705', color: '#5C4300', fontSize: 40, fontWeight: 800, opacity: Math.min(1, noteIn * 2), transform: `translateY(${(1 - noteIn) * 30}px)`}}><span style={{fontSize: 44}}>⚠</span>{compare.note.text}</div> : null}
    {compare.stamp ? <NewStamp at={compare.stamp.at} label={compare.stamp.label} palette={palette} font={font} sound={sound} style={compare.stamp.style || {right: 30, bottom: 110}} /> : null}
  </div>;
};

export const ProductShot = ({shot, width = 936, board, marks = [], stamps = [], click, reveal, stamp, callout, focus, zoom, drag, type, wait, summary, evidence, palette, font, sound = false}) => {
  const frame = useCurrentFrame();
  const final = shot.crop;
  const zt = zoom ? smooth(interpolate(frame, [zoom.at, zoom.at + (zoom.frames || 24)], [0, 1], clamp)) : 1;
  let crop = zoom ? {x: lerp(zoom.from.x, final.x, zt), y: lerp(zoom.from.y, final.y, zt), w: lerp(zoom.from.w, final.w, zt), h: lerp(zoom.from.h, final.h, zt)} : final;
  // pans: [{at_sec, frames, crop}] push or pan the camera step by step; keep every crop at the same aspect.
  for (const pan of shot.pans || []) {
    const s0 = Math.round(pan.at_sec * 30);
    const pt = smooth(interpolate(frame, [s0, s0 + (pan.frames || 24)], [0, 1], clamp));
    if (pt <= 0) break;
    crop = {x: lerp(crop.x, pan.crop.x, pt), y: lerp(crop.y, pan.crop.y, pt), w: lerp(crop.w, pan.crop.w, pt), h: lerp(crop.h, pan.crop.h, pt)};
  }
  const k = width / crop.w;
  const boxHeight = final.h * (width / final.w);
  const toFrame = (x, y) => ({x: (x - crop.x) * k, y: (y - crop.y) * k});
  const box = (r) => ({left: (r.x - crop.x) * k, top: (r.y - crop.y) * k, width: r.w * k, height: r.h * k});
  const shown = reveal ? interpolate(frame, [reveal.at, reveal.at + (reveal.frames || 30)], [0, 100], clamp) : 100;
  const press = click ? getClickState(frame, click.at) : null;
  const target = click ? toFrame(click.x, click.y) : null;
  const point = callout ? toFrame(callout.x, callout.y) : null;
  const calloutIn = useSpring(callout ? callout.at : 0, {damping: 9, stiffness: 180});
  const calloutGone = callout && Number.isFinite(callout.until) ? interpolate(frame, [callout.until, callout.until + 6], [1, 0], clamp) : 1;
  const summaryIn = useSpring(summary ? summary.at : 0, {damping: 12, stiffness: 180});
  const summaryGone = summary && Number.isFinite(summary.until) ? interpolate(frame, [summary.until, summary.until + 8], [1, 0], clamp) : 1;

  // One pointer path through the drag, then the click.
  const path = [];
  if (drag) {
    const a = toFrame(drag.from.x, drag.from.y), b = toFrame(drag.to.x, drag.to.y), f = drag.frames || 36;
    path.push({frame: drag.at, x: a.x, y: a.y}, {frame: drag.at + f * 0.55, x: lerp(a.x, b.x, 0.6), y: Math.min(a.y, b.y) - 70}, {frame: drag.at + f, x: b.x, y: b.y}, {frame: drag.at + f + 10, x: b.x + 30, y: b.y + 40});
  }
  if (click) {
    const last = path[path.length - 1];
    const startFrame = last ? Math.max(last.frame + 4, click.at - 34) : Math.max(0, click.at - 34);
    const from = last && last.frame < startFrame ? last : {x: target.x - 260, y: target.y + 240};
    if (!last || last.frame < startFrame) path.push({frame: startFrame, x: from.x, y: from.y});
    path.push({frame: lerp(startFrame, click.at - 6, 0.5), x: lerp(from.x, target.x, 0.55), y: Math.min(from.y, target.y) - 50}, {frame: click.at - 6, x: target.x, y: target.y}, {frame: click.at + 12, x: target.x, y: target.y}, {frame: click.at + 36, x: target.x + 120, y: target.y + 160});
  }
  const hover = click ? Math.min(1, Math.max(0, (frame - (click.at - 12)) / 6)) * (frame < click.at + 14 ? 1 : 0) : 0;

  // Drag: file card follows the pointer; the region stays hidden until the drop, then pops in.
  const dragEnd = drag ? drag.at + (drag.frames || 36) : 0;
  const pointerAt = (f) => {
    const next = path.findIndex((pt) => pt.frame > f);
    const p0 = next <= 0 ? path[Math.max(0, next === 0 ? 0 : path.length - 1)] : path[next - 1];
    const p1 = next <= 0 ? p0 : path[next];
    const t = p0 === p1 ? 0 : smooth(Math.min(1, (f - p0.frame) / (p1.frame - p0.frame)));
    return {x: lerp(p0.x, p1.x, t), y: lerp(p0.y, p1.y, t)};
  };
  const dropPop = drag ? interpolate(frame, [dragEnd, dragEnd + 8], [0, 1], clamp) : 1;
  // Typing: each line of the region is uncovered left to right in turn.
  const typeT = type ? interpolate(frame, [type.at, type.at + (type.frames || 45)], [0, 1], clamp) : 1;
  const lines = type ? type.lines || 1 : 1;

  return <div style={{position: 'relative', width}}>
    {evidence ? (() => { const [tool, note] = String(evidence).split('|'); return <div style={{display: 'flex', alignItems: 'center', gap: 16, marginBottom: 16, paddingLeft: width >= 1080 ? 72 : 0, fontFamily: font}}>
      <div style={{display: 'inline-flex', alignItems: 'center', gap: 12, padding: '10px 22px', borderRadius: 999, background: shot.tag_color || '#fff', border: `3px solid ${shot.tag_color || palette.accent || palette.cool}`, fontSize: shot.tag_color ? 38 : 34, fontWeight: 850, color: shot.tag_color ? '#fff' : palette.ink, boxShadow: '0 6px 18px rgba(23,25,35,.08)'}}>{shot.tag_icon ? <Img src={staticFile(shot.tag_icon)} style={{width: 44, height: 44, borderRadius: 12, margin: '-6px 0'}} /> : <span style={{width: 14, height: 14, borderRadius: '50%', background: shot.tag_color ? '#fff' : palette.accent || palette.cool}} />}{tool}</div>
      {note ? <div style={{fontSize: 26, fontWeight: 600, color: palette.muted}}>{note}</div> : null}
    </div>; })() : null}
    {/* Overlays share the screenshot's box so source coordinates line up exactly. */}
    <div style={{position: 'relative'}}>
    <div style={card({position: 'relative', height: boxHeight, overflow: 'hidden', ...(width >= 1080 ? {borderRadius: 0} : {}), clipPath: `inset(0 0 ${100 - shown}% 0)`})}>
      <Shot src={shot.src} sourceWidth={shot.source_width} crop={crop} width={width} fromSec={shot.from_sec || 0} rate={shot.rate || 1} masks={shot.masks || []} freezeAtSec={shot.freeze_at_sec ?? null} holdStartSec={shot.hold_start_sec || 0} alt={shot.alt || null} />
      {drag && drag.region ? <div style={{position: 'absolute', ...box(drag.region), background: drag.mask || '#fff', opacity: 1 - dropPop}} /> : null}
      {type ? Array.from({length: lines}, (_, i) => {
        const r = type.region, lineH = r.h / lines;
        const t = Math.max(0, Math.min(1, typeT * lines - i));
        const b = box({x: r.x, y: r.y + i * lineH, w: r.w, h: lineH});
        return <div key={i} style={{position: 'absolute', left: b.left + b.width * t, top: b.top, width: b.width * (1 - t) + 4, height: b.height, background: type.mask || '#fff'}}>
          {t > 0 && t < 1 || (i === lines - 1 && typeT >= 1 && Math.floor(frame / 15) % 2 === 0 && frame < type.at + (type.frames || 45) + 20) ? <div style={{position: 'absolute', left: 0, top: b.height * 0.15, width: 3, height: b.height * 0.7, background: palette.ink}} /> : null}
        </div>;
      }) : null}
      {focus?.length ? <FocusBands focus={focus} crop={crop} k={k} palette={palette} boxHeight={boxHeight} /> : null}
      {click && hover > 0 ? <div style={{position: 'absolute', left: target.x - 46, top: target.y - 46, width: 92, height: 92, borderRadius: '50%', boxShadow: `0 0 0 ${6 * hover}px ${palette.cool}55`, background: press && press.phase === 'press' ? 'rgba(0,0,0,.18)' : 'transparent', transform: `scale(${press ? press.targetScale : 1})`}} /> : null}
      {wait && frame >= wait.at && frame < wait.at + (wait.frames || 30) ? <div style={{position: 'absolute', inset: 0, background: 'rgba(255,255,255,.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16}}>
        {[0, 1, 2].map((i) => <div key={i} style={{width: 22, height: 22, borderRadius: '50%', background: palette.cool, transform: `translateY(${Math.sin((frame - wait.at) / 3 - i) * 10}px)`, opacity: 0.85}} />)}
      </div> : null}
    </div>
    {drag && frame >= drag.at && frame < dragEnd + 4 ? (() => {
      const pt = pointerAt(frame);
      const shrink = interpolate(frame, [dragEnd - 6, dragEnd + 4], [1, 0.4], clamp);
      return <div style={{position: 'absolute', left: pt.x + 18, top: pt.y + 18, zIndex: 19, transform: `scale(${shrink}) rotate(${-4 * shrink}deg)`, transformOrigin: '0 0', opacity: shrink}}>
        <RecordingChip file={drag.file} length={drag.length} palette={palette} font={font} />
      </div>;
    })() : null}
    {marks.map((m, i) => <ShotMark key={i} m={m} pt={toFrame(m.x, m.y)} r={(m.r || 60) * k} font={font} />)}
    {board ? <ScoreBoard board={board} height={boxHeight} palette={palette} font={font} /> : null}
    {stamps.map((st, i) => <NewStamp key={i} at={st.at} until={st.until ?? null} label={st.label} color={st.color} palette={palette} font={font} sound={sound} style={st.style || {right: width >= 1080 ? 40 : -10, top: -40}} />)}
    {path.length ? <div style={{position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 20, opacity: click && click.fade ? interpolate(frame, [click.at + 16, click.at + 26], [1, 0], clamp) : 1}}><Cursor path={path} clicks={click ? [click.at] : []} hand={click ? [[click.at - 12, click.at + 14]] : []} rippleColor={palette.cool} /></div> : null}
    {summary && summaryIn && summaryGone > 0 ? <div style={{position: 'absolute', left: '50%', top: boxHeight - 104, transformOrigin: '50% 0', transform: `translateX(-50%) scale(${summaryIn})`, opacity: Math.min(1, summaryIn * 2) * summaryGone, zIndex: 7, padding: '20px 30px', borderRadius: 22, background: palette.ink, color: '#fff', fontFamily: font, fontSize: 38, fontWeight: 700, whiteSpace: 'nowrap', boxShadow: '0 20px 50px rgba(23,25,35,.35)'}}>{summary.text}</div> : null}
    {stamp && !(board && frame >= board.at) ? <NewStamp at={stamp.at} label={stamp.label} palette={palette} font={font} sound={sound} style={{right: width >= 1080 ? 40 : -10, top: -40}} /> : null}
    {shot.loupes?.length ? <div style={{position: 'absolute', left: 0, top: 0, width, height: boxHeight, background: palette.paper, opacity: 0.58 * Math.max(0, ...shot.loupes.map((l) => Math.min(interpolate(frame, [l.at_sec * 30, l.at_sec * 30 + 8], [0, 1], clamp), l.until_sec === undefined ? 1 : interpolate(frame, [l.until_sec * 30, l.until_sec * 30 + 6], [1, 0], clamp)))), zIndex: 6, pointerEvents: 'none'}} /> : null}
    {(shot.loupes || []).map((l, i) => <Loupe key={i} loupe={l} src={shot.src} sourceWidth={shot.source_width} toFrame={toFrame} width={width} boxHeight={boxHeight} palette={palette} font={font} />)}
    {callout && calloutIn && calloutGone > 0 ? <div style={{position: 'absolute', left: point.x - (callout.wide ? 210 : 150), top: callout.below ? point.y + 24 : point.y - 130, width: callout.wide ? 420 : 300, zIndex: 6, opacity: Math.min(1, calloutIn * 2) * calloutGone, transform: `scale(${calloutIn})`, transformOrigin: callout.below ? '50% 0' : '50% 100%', display: 'flex', flexDirection: callout.below ? 'column-reverse' : 'column'}}>
      <div style={{background: callout.color || palette.warm, color: '#fff', borderRadius: 20, padding: '14px 18px', fontFamily: font, textAlign: 'center', boxShadow: '0 12px 30px rgba(23,25,35,.25)'}}>
        <div style={{fontSize: 34, fontWeight: 800, textWrap: 'balance'}}>{callout.title}</div>{callout.note ? <div style={{fontSize: 26, fontWeight: 500, opacity: 0.92}}>{callout.note}</div> : null}
      </div>
      <div style={{width: 0, height: 0, margin: '0 auto', borderLeft: '16px solid transparent', borderRight: '16px solid transparent', [callout.below ? 'borderBottom' : 'borderTop']: `18px solid ${callout.color || palette.warm}`}} />
    </div> : null}
    </div>
    {sound && drag ? <><Sfx at={drag.at} name="swish" volume={0.35} /><Sfx at={dragEnd} name="pop" volume={0.55} /></> : null}
    {sound && type ? <Taps from={type.at} count={Math.round((type.frames || 45) / 3)} every={3} volume={0.25} /> : null}
    {sound && focus ? focus.map((band) => <Sfx key={band.at} at={band.at} name="tick" volume={0.35} />) : null}
    {sound && click ? <Sfx at={click.at} name="return" kind="click" volume={0.6} /> : null}
    {sound && reveal ? <Sfx at={reveal.at} name="swish" volume={0.3} /> : null}
    {sound && zoom ? <Sfx at={zoom.at} name="swish" volume={0.25} /> : null}
    {sound && wait ? <Sfx at={wait.at + (wait.frames || 30)} name="pop" volume={0.4} /> : null}
    {sound && callout ? <Sfx at={callout.at} name="pop" volume={0.5} /> : null}
  </div>;
};

/** Icon tiles that appear one by one with arrows between them: the default way to show
 * steps or a handoff without text cards. items: [{icon, label, at}] (2-4); `label` is 1-2 words. */
export const Flow = ({items, palette, font, sound = false, accent, vertical = false}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (items.some((it) => it.sticky)) {
    // Sticky notes slapped on one by one: chores that are still yours.
    const tints = ['#FFE58A', '#FFC9DA', '#C8F0D6', '#CFE3FF'];
    return <div style={vertical ? {display: 'flex', flexDirection: 'column', gap: 10, width: 330} : {display: 'flex', justifyContent: 'center', gap: 26, height: 300}}>
      {items.map((item, i) => {
        const t = frame < item.at ? 0 : spring({frame: frame - item.at, fps, config: {damping: 10, stiffness: 210}});
        const tilt = [-5, 3, -2, 4][i % 4];
        return <div key={i} style={{width: vertical ? 310 : 280, height: vertical ? 220 : 270, marginTop: vertical ? 0 : (i % 2 ? 26 : 0), marginLeft: vertical ? (i % 2 ? 24 : 0) : 0, position: 'relative', opacity: Math.min(1, t * 3), transform: `translateY(${(1 - t) * -120}px) rotate(${tilt * t + (1 - t) * 14}deg) scale(${1.25 - 0.25 * t})`}}>
          <div style={{position: 'absolute', left: 95, top: -16, width: 90, height: 32, background: 'rgba(255,255,255,.75)', transform: `rotate(${-tilt}deg)`, boxShadow: '0 2px 6px rgba(0,0,0,.08)', zIndex: 2}} />
          <div style={{position: 'absolute', inset: 0, background: item.tint || tints[i % 4], borderRadius: '6px 6px 6px 28px', boxShadow: '0 18px 30px rgba(23,25,35,.16)', padding: '46px 24px 20px', display: 'flex', flexDirection: 'column', gap: 16, fontFamily: font}}>
            <div style={{display: 'flex', alignItems: 'center', gap: 12}}><div style={{width: 34, height: 34, borderRadius: 8, border: `4px solid ${palette.ink}`, opacity: 0.75}} /><Icon name={item.icon} size={44} color={palette.ink} /></div>
            <div style={{fontSize: 40, fontWeight: 700, color: palette.ink, lineHeight: 1.1, textWrap: 'balance'}}>{item.label}</div>
          </div>
          {sound ? <Sfx at={item.at} name="pop" volume={0.4} /> : null}
        </div>;
      })}
    </div>;
  }
  const color = accent || palette.cool;
  const size = items.length > 3 ? 190 : 250;
  return <div style={{display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14}}>
    {items.map((item, i) => {
      const t = frame < item.at ? 0 : spring({frame: frame - item.at, fps, config: {damping: 11, stiffness: 190}});
      const tint = objectColor(item.icon, palette, item.color);
      const grow = Math.min(1, t * 1.4); // a tile takes space as it appears, so the row stays centred
      return <React.Fragment key={`${item.label}-${i}`}>
        {i ? <div style={{width: 54 * grow, overflow: 'hidden', fontSize: 54, fontWeight: 900, color, opacity: Math.min(1, t * 2), textAlign: 'center'}}>→</div> : null}
        <div style={{width: size * grow, height: size, display: 'flex', justifyContent: 'center'}}><div style={card({width: size, height: size, flex: '0 0 auto', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14, fontFamily: font, opacity: Math.min(1, t * 2), transform: `scale(${0.6 + t * 0.4})`, background: `linear-gradient(180deg, ${tint}1F, #fff 70%)`, border: `5px solid ${tint}`})}>
          <Icon name={item.icon} size={size * 0.42} color={tint} />
          <span style={{fontSize: 34, fontWeight: 700, color: palette.ink, textAlign: 'center', lineHeight: 1.1, textWrap: 'balance'}}>{item.label}</span>
        </div></div>
        {sound ? <Sfx at={item.at} name="pop" volume={0.4} /> : null}
      </React.Fragment>;
    })}
  </div>;
};

/** A wrong value gets struck through and the right one pops in: shows a correction without a paragraph.
 * fix: {at, label, wrong, right}; the strike starts 12 frames after `at`, the right value 10 later. */
export const Correction = ({fix, palette, font, sound = false}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const enter = fix.at > frame ? 0 : spring({frame: frame - fix.at, fps, config: {damping: 14, stiffness: 160}});
  const strike = interpolate(frame, [fix.at + 12, fix.at + 22], [0, 1], clamp);
  const right = frame < fix.at + 24 ? 0 : spring({frame: frame - fix.at - 24, fps, config: {damping: 9, stiffness: 200}});
  return <div style={card({padding: '30px 36px', fontFamily: font, opacity: enter, transform: `translateY(${(1 - enter) * 40}px)`, boxShadow: '0 20px 50px rgba(23,25,35,.12)'})}>
    {fix.label ? <div style={{fontSize: 34, fontWeight: 500, color: palette.muted}}>{fix.label}</div> : null}
    <div style={{display: 'flex', alignItems: 'center', gap: 26, marginTop: 14, flexWrap: 'wrap'}}>
      <span style={{position: 'relative', fontSize: 54, fontWeight: 600, color: palette.muted}}>
        {fix.wrong}
        <span style={{position: 'absolute', left: -6, top: '52%', height: 8, width: `calc(${strike * 100}% + 12px)`, background: palette.warm, borderRadius: 4}} />
      </span>
      <span style={{fontSize: 54, fontWeight: 900, color: palette.warm, opacity: Math.min(1, right * 2)}}>→</span>
      <span style={{fontSize: 62, fontWeight: 800, color: '#2E8B57', transform: `scale(${right})`, display: 'inline-block'}}>{fix.right}</span>
    </div>
    {sound ? <><Sfx at={fix.at + 12} name="swish" volume={0.35} /><Sfx at={fix.at + 24} name="stamp" volume={0.6} /></> : null}
  </div>;
};

/** An audio player whose playhead jumps back and forth: shows "replay, pause, hunt" without text.
 * scrub: {at, length: "30:12", ask, ask_at}; `ask` pops above the bar at `ask_at` (e.g. "Who said Thursday?"). */

/** The one look for "the recording" everywhere it appears (call end, scrubbing, upload, replay):
 * a white chip with the teal mic, the file name and its length. */
export const RecordingChip = ({file, length, palette, font, style = {}}) => (
  <div style={card({display: 'inline-flex', alignItems: 'center', gap: 16, padding: '18px 26px', borderRadius: 24, fontFamily: font, boxShadow: '0 20px 50px rgba(23,25,35,.18)', whiteSpace: 'nowrap', ...style})}>
    <Icon name="mic" size={44} color={objectColor('mic', palette)} />
    <span style={{fontSize: 30, fontWeight: 700, color: palette.ink}}>{file}</span>
    {length ? <span style={{fontSize: 28, fontWeight: 500, color: palette.muted}}>{length}</span> : null}
  </div>
);

/** The recording's waveform: the same bars every time it is shown; played part in teal. */
const WAVE = Array.from({length: 46}, (_, i) => 0.25 + 0.75 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.53)));
const Waveform = ({head, width, palette, playing = false, frame = 0, height = 70}) => {
  const teal = objectColor('mic', palette);
  return <div style={{position: 'relative', width, height, display: 'flex', alignItems: 'center', gap: 5}}>
    {WAVE.map((h, i) => {
      const x = (i + 0.5) / WAVE.length;
      const near = playing && Math.abs(x - head) < 0.03 ? 1 + 0.25 * Math.sin(frame / 2 + i) : 1;
      return <div key={i} style={{flex: 1, height: (height - 10) * h * near, borderRadius: 4, background: x <= head ? teal : `${palette.ink}22`}} />;
    })}
    <div style={{position: 'absolute', left: width * head - 3, top: -6, width: 6, height: height + 12, borderRadius: 3, background: palette.ink}} />
  </div>;
};

export const Scrub = ({scrub, palette, font, sound = false}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const enter = frame < scrub.at ? 0 : spring({frame: frame - scrub.at, fps, config: {damping: 15, stiffness: 160}});
  const stops = [0.08, 0.62, 0.3, 0.74, 0.45, 0.55, 0.38];
  const t = Math.max(0, frame - scrub.at - 8) / 22;
  const i = Math.min(stops.length - 2, Math.floor(t));
  const local = Math.min(1, t - i);
  const eased = local < 0.5 ? 2 * local * local : 1 - (-2 * local + 2) ** 2 / 2;
  const head = stops[i] + (stops[i + 1] - stops[i]) * eased;
  const paused = Math.floor(t) % 2 === 1;
  const ask = scrub.ask_at === undefined || frame < scrub.ask_at ? 0 : spring({frame: frame - scrub.ask_at, fps, config: {damping: 9, stiffness: 190}});
  const total = scrub.length || '30:00';
  const [mm, ss] = total.split(':').map(Number);
  const secs = Math.round(head * (mm * 60 + ss));
  const stamp = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
  const teal = objectColor('mic', palette);
  return <div style={{position: 'relative', paddingTop: 150, fontFamily: font, opacity: enter}}>
    {ask ? <div style={{position: 'absolute', top: 0, left: `${Math.min(70, head * 100)}%`, transform: `translateX(-40%) scale(${ask})`, transformOrigin: '30% 100%', background: palette.warm, color: '#fff', borderRadius: 22, padding: '16px 24px', fontSize: 38, fontWeight: 800, whiteSpace: 'nowrap', boxShadow: '0 12px 30px rgba(240,100,73,.35)'}}>{scrub.ask}</div> : null}
    <div style={card({padding: '30px 34px', display: 'flex', alignItems: 'center', gap: 26})}>
      <div style={{width: 92, height: 92, borderRadius: '50%', background: teal, display: 'flex', alignItems: 'center', justifyContent: 'center', flex: '0 0 auto'}}>
        <Icon name={paused ? 'pause' : 'play'} size={50} color="#fff" />
      </div>
      <div style={{flex: 1}}>
        <Waveform head={head} width={700} palette={palette} playing={!paused} frame={frame} />
        <div style={{display: 'flex', justifyContent: 'space-between', marginTop: 12, fontSize: 30, fontWeight: 600, color: palette.muted, fontVariantNumeric: 'tabular-nums'}}><span>{stamp}</span><span>{total}</span></div>
      </div>
    </div>
    {scrub.file ? <div style={{display: 'flex', justifyContent: 'center', marginTop: -20}}><RecordingChip file={scrub.file} length={total} palette={palette} font={font} /></div> : null}
    {sound ? [0, 1, 2, 3, 4, 5].map((n) => <Sfx key={n} at={scrub.at + 8 + n * 22} name="tick" volume={0.3} />) : null}
  </div>;
};

/** A phone lock screen where a real-looking push notification arrives (the "price alert" old way). */
export const PhonePing = ({toast, palette, font, sound = false}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const enter = spring({frame, fps, config: {damping: 16, stiffness: 150}});
  const n = frame < toast.at ? 0 : spring({frame: frame - toast.at, fps, config: {damping: 13, stiffness: 190}});
  const buzz = frame >= toast.at && frame < toast.at + 12 ? Math.sin((frame - toast.at) * 2.4) * 5 * (1 - (frame - toast.at) / 12) : 0;
  const color = objectColor(toast.icon, palette, toast.color);
  return <div style={{width: 400, height: 820, borderRadius: 66, background: '#17181E', padding: 12, boxShadow: '0 40px 80px rgba(23,25,35,.28)', transform: `translateY(${(1 - enter) * 80}px) rotate(${-3 + buzz * 0.4}deg) translateX(${buzz}px)`, opacity: Math.min(1, enter * 2), flex: '0 0 auto'}}>
    <div style={{width: '100%', height: '100%', borderRadius: 55, overflow: 'hidden', position: 'relative', background: 'linear-gradient(165deg, #FFB8A3 0%, #C9B6FF 55%, #8C7CF0 100%)', fontFamily: font}}>
      <div style={{position: 'absolute', top: 18, left: '50%', marginLeft: -55, width: 110, height: 32, borderRadius: 20, background: '#17181E'}} />
      <div style={{position: 'absolute', top: 110, width: '100%', textAlign: 'center', color: '#fff', fontSize: 118, fontWeight: 300, letterSpacing: -4, textShadow: '0 4px 20px rgba(0,0,0,.12)'}}>9:41</div>
      <div style={{position: 'absolute', left: 18, right: 18, top: 330, borderRadius: 30, background: 'rgba(255,255,255,.86)', padding: '18px 20px', boxShadow: '0 16px 30px rgba(23,25,35,.18)', opacity: Math.min(1, n * 2), transform: `translateY(${(1 - n) * -120}px) scale(${0.92 + 0.08 * n})`}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 12}}>
          <div style={{width: 46, height: 46, borderRadius: 12, background: color, display: 'flex', alignItems: 'center', justifyContent: 'center'}}><Icon name={toast.icon} size={30} color="#fff" /></div>
          <span style={{fontSize: 22, fontWeight: 600, color: palette.muted, letterSpacing: 1, flex: 1}}>{toast.app || 'PRICE ALERT'}</span>
          <span style={{fontSize: 22, color: palette.muted}}>now</span>
        </div>
        <div style={{fontSize: 32, fontWeight: 750, color: palette.ink, marginTop: 12}}>{toast.title}</div>
        {toast.note ? <div style={{fontSize: 30, fontWeight: 500, color: palette.ink, opacity: 0.8}}>{toast.note}</div> : null}
      </div>
      <div style={{position: 'absolute', bottom: 16, left: '50%', marginLeft: -70, width: 140, height: 8, borderRadius: 6, background: 'rgba(255,255,255,.85)'}} />
    </div>
    {sound ? <Sfx at={toast.at} name="pop" volume={0.5} /> : null}
  </div>;
};


/** A yellow price tag hanging on a product: shows `from`, then at `drop` swings, strikes `from` and reveals `to` + a saving chip. */
export const HangTag = ({tag, palette, font, displayFont}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const inP = frame < tag.at ? 0 : spring({frame: frame - tag.at, fps, config: {damping: 9, stiffness: 150}});
  const d = frame < tag.drop ? 0 : spring({frame: frame - tag.drop, fps, config: {damping: 12, stiffness: 180}});
  const sinceIn = frame - tag.at, sinceDrop = frame - tag.drop;
  const swing = (sinceIn >= 0 ? Math.sin(sinceIn / 4) * 12 * Math.exp(-sinceIn / 18) : 0) + (sinceDrop >= 0 ? Math.sin(sinceDrop / 3.5) * 14 * Math.exp(-sinceDrop / 14) : 0);
  const strike = interpolate(frame, [tag.drop, tag.drop + 8], [0, 100], clamp);
  return <div style={{position: 'absolute', ...tag.style, width: 300, height: 420, transformOrigin: '50% 0', transform: `rotate(${swing - 6}deg) scale(${inP})`, zIndex: 3}}>
    <div style={{position: 'absolute', left: 148, top: 0, width: 4, height: 90, background: palette.ink, opacity: 0.55, borderRadius: 2}} />
    <div style={{position: 'absolute', left: 25, top: 84, width: 250, height: 300, background: '#FFD84D', borderRadius: '30px 30px 38px 38px', clipPath: 'polygon(50% 0, 100% 20%, 100% 100%, 0 100%, 0 20%)', boxShadow: '0 24px 40px rgba(23,25,35,.22)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', paddingTop: 50, fontFamily: displayFont || font, color: '#1A1C24'}}>
      <div style={{position: 'absolute', left: 111, top: 26, width: 28, height: 28, borderRadius: '50%', background: '#fff'}} />
      {tag.label ? <div style={{fontFamily: font, fontSize: 24, fontWeight: 700, letterSpacing: 2, opacity: 0.6, textTransform: 'uppercase'}}>{tag.label}</div> : null}
      <div style={{position: 'relative', fontSize: d > 0 ? 40 : 76, fontWeight: 900, letterSpacing: -2, opacity: d > 0 ? 0.5 : 1, lineHeight: 1.05}}>{tag.from}
        <div style={{position: 'absolute', left: -4, top: '52%', height: 5, width: `${strike}%`, background: '#E0533D', borderRadius: 3}} /></div>
      {d > 0 ? <div style={{fontSize: 80, fontWeight: 900, letterSpacing: -3, lineHeight: 1, transform: `scale(${d})`}}>{tag.to}</div> : null}
    </div>
    {tag.save && d > 0 ? <div style={{position: 'absolute', left: 30, top: 360, padding: '10px 20px', borderRadius: 999, background: '#1F9D63', color: '#fff', fontFamily: font, fontSize: 34, fontWeight: 800, transform: `scale(${d}) rotate(8deg)`, boxShadow: '0 10px 20px rgba(23,25,35,.2)'}}>{tag.save}</div> : null}
  </div>;
};

/** A system-style notification that slides down, e.g. "Call ended · Recording saved". Use it as an
 * opening hook so the first frame already shows the situation. toast: {at, icon, title, note, until}. */
export const Toast = ({toast, palette, font, sound = false}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const enter = frame < toast.at ? 0 : spring({frame: frame - toast.at, fps, config: {damping: 14, stiffness: 170}});
  const leave = Number.isFinite(toast.until) ? interpolate(frame, [toast.until, toast.until + 8], [0, 1], clamp) : 0;
  const color = objectColor(toast.icon, palette, toast.color);
  return <div style={{opacity: enter * (1 - leave), transform: `translateY(${(1 - enter) * -60 - leave * 30}px)`}}>
    <div style={card({display: 'flex', alignItems: 'center', gap: 22, padding: '22px 26px', borderRadius: 30, fontFamily: font, boxShadow: '0 20px 50px rgba(23,25,35,.14)'})}>
      <div style={{width: 76, height: 76, borderRadius: 20, background: `${color}1F`, display: 'flex', alignItems: 'center', justifyContent: 'center', flex: '0 0 auto'}}><Icon name={toast.icon} size={48} color={color} /></div>
      <div style={{flex: 1}}>
        <div style={{fontSize: 34, fontWeight: 700, color: palette.ink}}>{toast.title}</div>
        {toast.note ? <div style={{fontSize: 28, fontWeight: 500, color: palette.muted, marginTop: 4}}>{toast.note}</div> : null}
      </div>
      <div style={{fontSize: 24, fontWeight: 500, color: palette.muted, alignSelf: 'flex-start'}}>now</div>
    </div>
    {sound ? <Sfx at={toast.at} name="pop" volume={0.5} /> : null}
  </div>;
};

/** A generic video call that ends: two participants, a running timer, a hang-up click, then the
 * saved recording slides out. Not any real product's UI. call: {at, people: [name, name],
 * timer: "30:12", end_at, file}; the hang-up click happens at end_at. */
export const CallEnd = ({call, palette, font, sound = false}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  // Already on screen at its first frame (it is often the cover), so the spring starts early.
  const enter = spring({frame: frame - call.at + 10, fps, config: {damping: 16, stiffness: 220}});
  const tilesOut = interpolate(frame, [call.end_at + 4, call.end_at + 10], [0, 1], clamp);
  const ended = interpolate(frame, [call.end_at + 10, call.end_at + 16], [0, 1], clamp);
  const fileIn = frame < call.end_at + 16 ? 0 : spring({frame: frame - call.end_at - 16, fps, config: {damping: 12, stiffness: 170}});
  const [mm, ss] = String(call.timer || '30:12').split(':').map(Number);
  const total = mm * 60 + ss;
  const elapsed = Math.min(total, total - 3 + Math.floor(Math.max(0, frame - call.at) / fps));
  const clock = `${Math.floor(elapsed / 60)}:${String(elapsed % 60).padStart(2, '0')}`;
  const tones = [palette.cool, '#0E9F8E'];
  const W = 936, H = 420;
  const hang = {x: W / 2 + 94, y: H - 62}; // centre of the red button, third in the control row
  const press = getClickState(frame, call.end_at);
  return <div style={{position: 'relative', opacity: enter, transform: `scale(${0.94 + 0.06 * enter})`}}>
    <div style={{position: 'relative', width: W, height: H, borderRadius: 36, background: '#1E2230', overflow: 'hidden', boxShadow: '0 30px 70px rgba(23,25,35,.28)', fontFamily: font}}>
      <div style={{position: 'absolute', left: 28, top: 22, display: 'flex', alignItems: 'center', gap: 12, color: '#fff', fontSize: 26, fontWeight: 600}}>
        <span style={{width: 14, height: 14, borderRadius: '50%', background: ended ? '#8A90A2' : '#FF4D4D', opacity: ended ? 1 : 0.6 + 0.4 * Math.abs(Math.sin(frame / 8))}} />
        <span style={{fontVariantNumeric: 'tabular-nums'}}>{ended > 0.5 ? clock : `REC  ${clock}`}</span>
      </div>
      <div style={{position: 'absolute', left: 28, right: 28, top: 70, height: 230, display: 'flex', gap: 20, opacity: 1 - tilesOut, transform: `scale(${1 - tilesOut * 0.06})`}}>
        {(call.people || ['A', 'B']).map((name, i) => {
          const talking = i === 1 && !ended;
          const ring = talking ? 6 + 5 * Math.abs(Math.sin(frame / 5)) : 0;
          return <div key={name} style={{flex: 1, borderRadius: 26, background: '#2B3042', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14}}>
            <div style={{width: 112, height: 112, borderRadius: '50%', background: tones[i % 2], color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 52, fontWeight: 700, boxShadow: `0 0 0 ${ring}px ${tones[i % 2]}55`}}>{name[0]}</div>
            <div style={{color: '#C9CDDA', fontSize: 26, fontWeight: 500}}>{name}</div>
          </div>;
        })}
      </div>
      {ended > 0 ? <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: ended}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 18, color: '#fff', fontSize: 44, fontWeight: 700}}><Icon name="phone" size={56} color="#FF5A5A" />Call ended</div>
      </div> : null}
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 26, display: 'flex', justifyContent: 'center', gap: 22, opacity: 1 - ended * 0.6}}>
        {['mic', 'play'].map((name) => <div key={name} style={{width: 72, height: 72, borderRadius: '50%', background: '#3A4055', display: 'flex', alignItems: 'center', justifyContent: 'center'}}><Icon name={name} size={40} color="#C9CDDA" /></div>)}
        <div style={{width: 96, height: 72, borderRadius: 36, background: '#FF4D4D', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${press.targetScale})`, boxShadow: frame > call.end_at - 12 && frame < call.end_at + 10 ? '0 0 0 8px rgba(255,77,77,.35)' : 'none'}}><Icon name="phone" size={46} color="#fff" /></div>
      </div>
      <Cursor path={[{frame: Math.max(0, call.end_at - 30), x: W * 0.78, y: H * 0.55}, {frame: call.end_at - 6, x: hang.x + 6, y: hang.y}, {frame: call.end_at + 12, x: hang.x + 6, y: hang.y}, {frame: call.end_at + 34, x: W + 80, y: H + 60}]} clicks={[call.end_at]} hand={[[call.end_at - 12, call.end_at + 12]]} color="#ffffff" rippleColor="#FF8A8A" />
    </div>
    <div style={{display: 'flex', justifyContent: 'center', marginTop: -24, opacity: Math.min(1, fileIn * 2), transform: `translateY(${(1 - fileIn) * -40}px)`}}>
      <RecordingChip file={call.file} length={call.timer} palette={palette} font={font} />
    </div>
    {sound ? <><Sfx at={call.end_at} name="key-2" kind="click" volume={0.5} /><Sfx at={call.end_at + 3} name="callend" volume={0.45} /><Sfx at={call.end_at + 16} name="pop" volume={0.5} /></> : null}
  </div>;
};

/** A recording player that jumps to the moment someone said something, shows the quote, and rewinds
 * to it again at `replay`. at/jump/replay are frames; marker is 0–1 along the recording. */
export const ReplayPlayer = ({at, jump, replay, file, length, who, quote, marker = 0.62, palette, font, sound = false}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const enter = frame < at ? 0 : spring({frame: frame - at, fps, config: {damping: 14, stiffness: 170}});
  const blue = objectColor('user', palette);
  const teal = objectColor('mic', palette);
  // playhead: idles near the start, jumps to the marker, plays on slowly, rewinds to the marker at replay
  let head = 0.12;
  if (frame >= jump) head = lerp(0.12, marker, smooth(Math.min(1, (frame - jump) / 10)));
  if (frame >= jump + 10) head = marker + Math.min(0.09, (frame - jump - 10) * 0.0016);
  if (replay !== undefined && frame >= replay) {
    const from = marker + Math.min(0.09, (replay - jump - 10) * 0.0016);
    head = frame < replay + 8 ? lerp(from, marker, smooth((frame - replay) / 8)) : marker + Math.min(0.09, (frame - replay - 8) * 0.0016);
  }
  const playing = frame >= jump + 10;
  const quoteIn = frame < jump + 8 ? 0 : spring({frame: frame - jump - 8, fps, config: {damping: 10, stiffness: 200}});
  const rePulse = replay !== undefined && frame >= replay ? 1 + 0.08 * Math.sin(Math.min(1, (frame - replay) / 14) * Math.PI) : 1;
  const W = 936, trackW = 700;
  return <div style={{position: 'relative', width: W, opacity: Math.min(1, enter * 1.5), transform: `translateY(${(1 - enter) * 40}px)`, fontFamily: font}}>
    {quoteIn > 0 ? <div style={{position: 'absolute', left: 150 + trackW * marker - 190, top: -112, width: 380, zIndex: 3, transform: `scale(${quoteIn * rePulse})`, transformOrigin: '50% 100%'}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 14, padding: '16px 22px', borderRadius: 24, background: blue, color: '#fff', boxShadow: `0 14px 30px ${blue}55`}}>
        <Icon name="user" size={40} color="#fff" />
        <span style={{fontSize: 32, fontWeight: 700, whiteSpace: 'nowrap'}}>{quote}</span>
      </div>
      <div style={{width: 0, height: 0, margin: '0 auto', borderLeft: '14px solid transparent', borderRight: '14px solid transparent', borderTop: `16px solid ${blue}`}} />
    </div> : null}
    <div style={card({display: 'flex', alignItems: 'center', gap: 26, padding: '26px 30px'})}>
      <div style={{width: 92, height: 92, flex: '0 0 auto', borderRadius: '50%', background: teal, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
        <Icon name={playing ? 'pause' : 'play'} size={50} color="#fff" />
      </div>
      <div style={{width: trackW, position: 'relative'}}>
        <Waveform head={head} width={trackW} palette={palette} playing={playing} frame={frame} />
        <div style={{position: 'absolute', left: trackW * marker - 22, top: 80, width: 44, height: 44, borderRadius: '50%', background: blue, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 6px 14px rgba(23,25,35,.2)'}}><Icon name="user" size={28} color="#fff" /></div>
        <div style={{height: 56, display: 'flex', alignItems: 'flex-end', fontSize: 26, fontWeight: 700, color: blue, paddingLeft: trackW * marker + 30}}>{who}</div>
      </div>
    </div>
    <div style={{display: 'flex', justifyContent: 'center', marginTop: -20}}><RecordingChip file={file} length={length} palette={palette} font={font} /></div>
    {sound ? <><Sfx at={jump} name="swish" volume={0.3} /><Sfx at={jump + 8} name="pop" volume={0.45} />{replay !== undefined ? <Sfx at={replay} name="swish" volume={0.3} /> : null}</> : null}
  </div>;
};

/** A Send button the pointer reaches and clicks at frame `at`. */
export const SendClick = ({at, label = 'Send', palette, font, sound = false}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const enter = frame < at - 30 ? 0 : spring({frame: frame - (at - 30), fps, config: {damping: 14, stiffness: 170}});
  if (enter <= 0) return <div style={{height: 110}} />;
  const press = getClickState(frame, at);
  const btn = {x: 936 - 150, y: 55};
  const path = [{frame: at - 26, x: btn.x - 320, y: btn.y + 170}, {frame: at - 12, x: btn.x - 60, y: btn.y + 40}, {frame: at - 4, x: btn.x, y: btn.y}, {frame: at + 14, x: btn.x, y: btn.y}, {frame: at + 34, x: btn.x + 90, y: btn.y + 120}];
  const blue = palette.accent || palette.cool;
  return <div style={{position: 'relative', width: 936, height: 110, opacity: Math.min(1, enter * 1.5)}}>
    <div style={{position: 'absolute', right: 0, top: 0, height: 110, padding: '0 46px', borderRadius: 55, background: blue, color: '#fff', display: 'flex', alignItems: 'center', gap: 16, fontFamily: font, fontSize: 40, fontWeight: 800, transform: `scale(${press.targetScale})`, boxShadow: `0 16px 34px ${blue}55`}}>
      <Icon name="mail" size={48} color="#fff" />{label}
    </div>
    <Cursor path={path} clicks={[at]} hand={[[at - 10, at + 14]]} rippleColor={blue} />
    {sound ? <Sfx at={at} name="return" kind="click" volume={0.6} /> : null}
  </div>;
};

/** Which plans include a feature: one row per plan; included rows get a check that pops in turn. */
export const PlanCheck = ({at, title, feature, icon = 'mic', plans, palette, font, sound = false}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const enter = frame < at ? 0 : spring({frame: frame - at, fps, config: {damping: 14, stiffness: 170}});
  if (enter <= 0) return null;
  const green = '#1F9D63';
  return <div style={card({width: 936, padding: '28px 34px', fontFamily: font, opacity: Math.min(1, enter * 1.5), transform: `translateY(${(1 - enter) * 40}px)`})}>
    {/* reads like a pricing table: whose plans on the left, the feature as the column heading */}
    <div style={{display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 12}}>
      <span style={{fontSize: 40, fontWeight: 800, color: palette.ink}}>{title}</span>
      <span style={{display: 'flex', alignItems: 'center', gap: 10, fontSize: 28, fontWeight: 700, color: objectColor(icon, palette)}}><Icon name={icon} size={36} color={objectColor(icon, palette)} />{feature}</span>
    </div>
    {plans.map((plan, i) => {
      const start = at + 6 + i * 5;
      const t = frame < start ? 0 : spring({frame: frame - start, fps, config: {damping: 10, stiffness: 210}});
      return <div key={plan.name} style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 16px', margin: '0 -12px', borderRadius: 14, borderTop: `2px solid ${palette.ink}12`, background: plan.on ? `rgba(31,157,99,${0.1 * Math.min(1, t)})` : 'transparent', opacity: Math.min(1, t * 2)}}>
        <span style={{fontSize: 36, fontWeight: plan.on ? 700 : 500, color: plan.on ? palette.ink : palette.muted}}>{plan.name}</span>
        <div style={{width: 58, height: 58, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 34, fontWeight: 900, color: '#fff', background: plan.on ? green : '#B8BEC9', transform: `scale(${t})`}}>{plan.on ? '✓' : '✕'}</div>
        {sound && plan.on ? <Sfx at={start} name="tick" volume={0.4} /> : null}
      </div>;
    })}
  </div>;
};

/** Two animated moments in one stage, reusing the opening's call window and the recording chip:
 * consent {at, people, ask, yes}: a smaller call window; one person asks, the other agrees, recording starts.
 * old {at, file, length}: the window slides away and an earlier recording is dragged into a ChatGPT box. */
export const TryItStage = ({consent, old, palette, font, sound = false}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const sp = (d, cfg = {damping: 11, stiffness: 200}) => (frame < d ? 0 : spring({frame: frame - d, fps, config: cfg}));
  const W = 936, H = 470;
  const tones = [palette.cool, '#0E9F8E'];
  // phase A: call window
  const aIn = sp(consent.at, {damping: 15, stiffness: 180});
  const aOut = interpolate(frame, [old.at - 6, old.at + 2], [0, 1], clamp);
  const ask = sp(consent.at + 4), yes = sp(consent.at + 14);
  const recAt = consent.at + 22;
  const recOn = frame >= recAt;
  const secs = recOn ? Math.floor((frame - recAt) / fps) : 0;
  const bubble = (text, color, side, t) => <div style={{position: 'absolute', top: 6, [side]: 40, transform: `scale(${t})`, transformOrigin: side === 'left' ? '20% 100%' : '80% 100%', zIndex: 3}}>
    <div style={{padding: '18px 28px', borderRadius: 28, background: color, color: color === '#fff' ? palette.ink : '#fff', fontSize: 40, fontWeight: 800, whiteSpace: 'nowrap', boxShadow: '0 14px 30px rgba(23,25,35,.25)'}}>{text}</div>
    <div style={{width: 0, height: 0, marginLeft: side === 'left' ? 48 : 'auto', marginRight: side === 'right' ? 48 : 0, borderLeft: '14px solid transparent', borderRight: '14px solid transparent', borderTop: `16px solid ${color}`}} />
  </div>;
  // phase B: drag an older recording into a ChatGPT box
  const bIn = sp(old.at + 2, {damping: 15, stiffness: 180});
  const dragStart = old.at + 4, dragEnd = old.at + 26;
  const dt = smooth(Math.min(1, Math.max(0, (frame - dragStart) / (dragEnd - dragStart))));
  const dropped = frame >= dragEnd;
  const grow = sp(dragEnd, {damping: 14, stiffness: 200});
  const box = {x: 30, y: 250, w: W - 60};
  const chipFrom = {x: 40, y: 40}, chipTo = {x: box.x + 30, y: box.y + 26};
  const chip = {x: lerp(chipFrom.x, chipTo.x, dt), y: lerp(chipFrom.y, chipTo.y, dt) - Math.sin(dt * Math.PI) * 60};
  return <div style={{position: 'relative', width: W, height: H, fontFamily: font}}>
    {frame >= consent.at && aOut < 1 ? <div style={{position: 'absolute', left: 0, top: 0, width: W, height: H, opacity: Math.min(1, aIn * 1.5) * (1 - aOut), transform: `translateX(${-aOut * 120}px) scale(${0.92 + 0.08 * aIn})`}}>
      {bubble(consent.ask, '#fff', 'left', ask)}
      {bubble(consent.yes, '#1F9D63', 'right', yes)}
      <div style={{position: 'absolute', left: 0, right: 0, top: 110, height: 340, borderRadius: 36, background: '#1E2230', overflow: 'hidden', boxShadow: '0 30px 70px rgba(23,25,35,.28)'}}>
        <div style={{position: 'absolute', left: 28, top: 22, display: 'flex', alignItems: 'center', gap: 12, color: recOn ? '#fff' : '#8A90A2', fontSize: 28, fontWeight: 700}}>
          <span style={{width: 18, height: 18, borderRadius: '50%', background: recOn ? '#FF4D4D' : '#5A6075', opacity: recOn ? 0.6 + 0.4 * Math.abs(Math.sin(frame / 6)) : 1, boxShadow: recOn ? '0 0 14px #FF4D4D' : 'none'}} />
          <span style={{fontVariantNumeric: 'tabular-nums'}}>{`0:0${secs}`}</span>
        </div>
        <div style={{position: 'absolute', left: 28, right: 28, top: 72, bottom: 28, display: 'flex', gap: 20}}>
          {consent.people.map((name, i) => {
            const talking = (i === 0 && ask > 0 && yes < 0.5) || (i === 1 && yes > 0 && !recOn);
            const ring = talking ? 6 + 5 * Math.abs(Math.sin(frame / 4)) : 0;
            return <div key={name} style={{flex: 1, borderRadius: 26, background: '#2B3042', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
              <div style={{width: 120, height: 120, borderRadius: '50%', background: tones[i % 2], color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 56, fontWeight: 700, boxShadow: `0 0 0 ${ring}px ${tones[i % 2]}55`}}>{name[0]}</div>
            </div>;
          })}
        </div>
      </div>
    </div> : null}
    {frame >= old.at + 2 ? <div style={{position: 'absolute', inset: 0, opacity: Math.min(1, bIn * 1.5)}}>
      <div style={{position: 'absolute', left: box.x, top: box.y, width: box.w, height: 120 + 110 * grow, borderRadius: 40, background: '#fff', boxShadow: '0 20px 50px rgba(23,25,35,.14)', border: `3px solid ${dt > 0.6 && !dropped ? palette.cool : '#E4E6EB'}`, transform: `translateY(${(1 - bIn) * 40}px)`}}>
        <div style={{position: 'absolute', left: 34, right: 34, bottom: 30, display: 'flex', alignItems: 'center', gap: 22, fontSize: 34, color: palette.muted}}>
          <span style={{fontSize: 52, fontWeight: 300, color: palette.ink}}>+</span>
          <span style={{flex: 1}}>Ask ChatGPT</span>
          <div style={{width: 64, height: 64, borderRadius: '50%', background: '#3B82F6', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 36, fontWeight: 900}}>↑</div>
        </div>
      </div>
      <div style={{position: 'absolute', left: chip.x, top: chip.y, zIndex: 4, transform: `scale(${dropped ? 0.92 : 1}) rotate(${dropped ? 0 : -3 * (1 - dt)}deg)`, transformOrigin: '0 0'}}>
        <RecordingChip file={old.file} length={old.length} palette={palette} font={font} />
      </div>
      {frame < dragEnd + 16 ? <Cursor path={[{frame: dragStart - 2, x: chipFrom.x + 60, y: chipFrom.y + 60}, {frame: dragStart + (dragEnd - dragStart) * 0.5, x: lerp(chipFrom.x, chipTo.x, 0.5) + 60, y: lerp(chipFrom.y, chipTo.y, 0.5) - 60 + 60}, {frame: dragEnd, x: chipTo.x + 60, y: chipTo.y + 60}, {frame: dragEnd + 14, x: chipTo.x + 160, y: chipTo.y + 150}]} /> : null}
    </div> : null}
    {sound ? <><Sfx at={consent.at + 4} name="pop" volume={0.45} /><Sfx at={consent.at + 14} name="pop" volume={0.45} /><Sfx at={recAt} name="tick" volume={0.45} /><Sfx at={dragStart} name="swish" volume={0.35} /><Sfx at={dragEnd} name="pop" volume={0.5} /></> : null}
  </div>;
};

// How long each state lasts in one loop, e.g. a GIF that shows OPEN for 1.3 s and CLOSED for
// 0.8 s. strips: [{at, label, live, segments: [{label, sec, tone}]}]; tone is warm, cool, ink or
// muted. `live` draws a playhead on the same clock as a looping `shot.frames` above it.
export const TimeStrips = ({strips, palette, font}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const tones = {warm: palette.warm, cool: palette.cool, ink: palette.ink, muted: '#B8BEC9'};
  return <div style={{fontFamily: font}}>
    {strips.map((strip, index) => {
      const p = frame < strip.at ? 0 : spring({frame: frame - strip.at, fps, config: {damping: 16, stiffness: 160}});
      const total = strip.segments.reduce((sum, s) => sum + s.sec, 0) || 1;
      const head = strip.live && frame >= strip.at ? ((frame / fps) % total) / total : null;
      return <div key={index} style={{opacity: p, transform: `translateY(${(1 - p) * 24}px)`, marginTop: index ? 22 : 0}}>
        {strip.label ? <div style={{fontSize: 26, fontWeight: 700, letterSpacing: 2, color: palette.muted, marginBottom: 8}}>{strip.label}</div> : null}
        <div style={{display: 'flex', height: 64, borderRadius: 16, overflow: 'hidden', boxShadow: '0 8px 22px rgba(23,25,35,.12)'}}>
          {strip.segments.map((s, i) => <div key={i} style={{flex: s.sec, background: tones[s.tone] || tones.muted, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, fontWeight: 700, borderLeft: i ? '3px solid #fff' : 'none', whiteSpace: 'nowrap'}}>
            {s.label ? `${s.label} ${s.sec.toFixed(1)} s` : ''}
          </div>)}
        </div>
        <div style={{position: 'relative', height: head === null ? 0 : 22}}>
          {head === null ? null : <div style={{position: 'absolute', top: 4, left: `calc(${head * 100}% - 13px)`, width: 0, height: 0, borderLeft: '13px solid transparent', borderRight: '13px solid transparent', borderBottom: `18px solid ${palette.ink}`}} />}
        </div>
      </div>;
    })}
  </div>;
};

/** A to-do or stop list that builds itself: optional avatar and badge pop in, rows slide in on
 * their words, an optional extra row (e.g. "+ lunch?") pops at the end, then the rows hop with a
 * "?" for a question such as "Best order?". list: {title, subtitle, avatar, badge, avatar_at,
 * rows: [{label, color, icon, at}], extra: {label, icon, at}, shuffle_at} (times are frames from
 * the scene start; icon names come from Icon.jsx, default 'home'). */
export const StopList = ({list, palette, font, sound = false}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const pop = (at, cfg = {damping: 12, stiffness: 170}) => (at === undefined || frame < at ? 0 : spring({frame: frame - at, fps, config: cfg}));
  const head = pop(0, {damping: 18, stiffness: 140});
  const av = pop(list.avatar_at ?? 6, {damping: 9, stiffness: 160});
  const rowH = 84;
  const q = pop(list.shuffle_at === undefined ? undefined : list.shuffle_at + 4, {damping: 8, stiffness: 200});
  const rowCount = list.rows.length + (list.extra ? 1 : 0);
  return <div style={{position: 'relative', background: '#fff', borderRadius: 34, boxShadow: '0 24px 60px rgba(23,25,35,.12)', padding: '40px 46px 44px', fontFamily: font, opacity: Math.min(1, head * 1.5), transform: `translateY(${(1 - head) * 40}px)`}}>
    <div style={{fontSize: 60, fontWeight: 800, color: palette.ink, letterSpacing: -1}}>{list.title}</div>
    {list.subtitle ? <div style={{fontSize: 34, color: palette.muted, marginTop: 8}}>{list.subtitle}</div> : null}
    <div style={{display: 'flex', gap: 36, marginTop: 30}}>
      {list.avatar ? <div style={{flex: '0 0 260px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18, transform: `scale(${0.6 + 0.4 * av})`, opacity: Math.min(1, av * 2)}}>
        <Img src={staticFile(list.avatar)} style={{width: 250, height: 250, borderRadius: '50%'}} />
        {list.badge ? <span style={{background: '#E3EEFC', color: '#1F5FB8', fontWeight: 700, fontSize: 34, padding: '8px 26px', borderRadius: 40}}>{list.badge}</span> : null}
      </div> : null}
      <div style={{position: 'relative', flex: 1, height: rowH * rowCount}}>
        {list.rows.map((row, i) => {
          const t = pop(row.at);
          const hop = list.shuffle_at === undefined || frame < list.shuffle_at + i * 3 ? 0 : Math.sin(Math.min(Math.PI, (frame - list.shuffle_at - i * 3) / 5)) * 14;
          const color = row.color || objectColor(row.icon || 'home', palette);
          return <div key={row.label} style={{position: 'absolute', left: 0, top: i * rowH - hop, display: 'flex', alignItems: 'center', gap: 22, opacity: Math.min(1, t * 2), transform: `translateX(${(1 - t) * 80}px)`}}>
            <Icon name={row.icon || 'home'} size={52} color={color} /><span style={{fontSize: 50, color: palette.ink, fontWeight: 500}}>{row.label}</span>
          </div>;
        })}
        {list.extra ? (() => { const t = pop(list.extra.at); return <div style={{position: 'absolute', left: 0, top: list.rows.length * rowH, display: 'flex', alignItems: 'center', gap: 22, opacity: Math.min(1, t * 2), transform: `scale(${0.7 + 0.3 * t})`, transformOrigin: 'left center'}}>
          <Icon name={list.extra.icon || 'fork'} size={52} color={palette.warm} />
          <span style={{fontSize: 50, color: palette.warm, fontWeight: 800}}>{list.extra.label}</span></div>; })() : null}
        {q ? <div style={{position: 'absolute', right: 0, top: rowH * 1.4, width: 120, height: 120, borderRadius: '50%', background: palette.warm, color: '#fff', fontSize: 84, fontWeight: 900, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${q}) rotate(${(1 - q) * -30}deg)`, boxShadow: '0 16px 40px rgba(240,100,73,.35)'}}>?</div> : null}
      </div>
    </div>
    {sound ? <>{list.rows.map((r, i) => <Sfx key={i} at={r.at} name="pop" volume={0.3} />)}{list.shuffle_at !== undefined ? <Sfx at={list.shuffle_at} name="swish" volume={0.4} /> : null}</> : null}
  </div>;
};

/** Head-to-head: two tool tiles slide in from the sides, a VS badge pops between them. Use a real
 * thumbnail of each tool's own screen (its entry or answer), not just a map, so both read as AI tools.
 * versus: {at, sides: [{name, sub, img, color}, {...}]} */
export const Versus = ({versus, palette, font}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const at = versus.at;
  if (frame < at) return null;
  const side = (i) => spring({frame: frame - at - i * 5, fps, config: {damping: 14, stiffness: 150}});
  const vs = frame < at + 12 ? 0 : spring({frame: frame - at - 12, fps, config: {damping: 8, stiffness: 220}});
  return <div style={{position: 'relative', display: 'flex', gap: 40, fontFamily: font}}>
    {versus.sides.map((s, i) => {
      const p = side(i);
      return <div key={s.name} style={card({flex: 1, padding: 22, border: `6px solid ${s.color}`, borderRadius: 36, opacity: Math.min(1, p * 1.5), transform: `translateX(${(1 - p) * (i ? 260 : -260)}px)`, boxShadow: `0 26px 60px ${s.color}33`})}>
        <Img src={staticFile(s.img)} style={{width: '100%', height: 330, objectFit: 'cover', borderRadius: 22, display: 'block'}} />
        <div style={{fontSize: 56, fontWeight: 850, color: palette.ink, marginTop: 22, letterSpacing: -1, lineHeight: 1.05}}>{s.name}</div>
        <div style={{fontSize: 32, fontWeight: 650, color: s.color, marginTop: 8}}>{s.sub}</div>
      </div>;
    })}
    <div style={{position: 'absolute', left: '50%', top: 165, width: 120, height: 120, marginLeft: -60, borderRadius: '50%', background: palette.ink, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 50, fontWeight: 900, transform: `scale(${vs})`, boxShadow: '0 12px 30px rgba(23,25,35,.3)'}}>VS</div>
  </div>;
};

/** "What the answer contains": crops of the tool's real answer pop in like photos pinned to a board,
 * each with a label chip (Route / Times / Lunch). collage: {height, until, items: [{label, icon, color,
 * img, source_width, crop, width, x, y, rotate, at, masks}]}; times in frames. */
export const Collage = ({collage, palette, font}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const out = collage.until !== undefined ? interpolate(frame, [collage.until, collage.until + 10], [0, 1], {...clamp, easing: (x) => x * x}) : 0;
  return <div style={{position: 'relative', height: collage.height || 860, fontFamily: font, opacity: 1 - out, transform: `translateY(${-out * 120}px) scale(${1 - out * 0.06})`}}>
    {collage.items.map((it, i) => {
      if (frame < it.at) return null;
      const p = spring({frame: frame - it.at, fps, config: {damping: 13, stiffness: 170}});
      const chip = frame < it.at + 6 ? 0 : spring({frame: frame - it.at - 6, fps, config: {damping: 9, stiffness: 220}});
      const color = it.color || palette.accent || palette.cool;
      return <div key={i} style={{position: 'absolute', left: it.x, top: it.y, zIndex: i + 1, opacity: Math.min(1, p * 1.6), transform: `translateY(${(1 - p) * 70}px) rotate(${(it.rotate || 0) + (1 - p) * 5}deg) scale(${0.86 + 0.14 * p})`}}>
        <div style={{...card({borderRadius: 24}), padding: 10, border: `6px solid ${color}`, boxShadow: '0 22px 50px rgba(23,25,35,.20)'}}>
          <div style={{borderRadius: 14, overflow: 'hidden'}}><Shot src={it.img} sourceWidth={it.source_width} crop={it.crop} width={it.width} masks={it.masks || []} /></div>
        </div>
        <div style={{position: 'absolute', left: -14, top: -30, display: 'flex', alignItems: 'center', gap: 10, padding: '10px 20px 10px 14px', borderRadius: 999, background: color, color: '#fff', fontSize: 36, fontWeight: 850, boxShadow: '0 10px 24px rgba(23,25,35,.25)', transform: `scale(${chip})`, transformOrigin: '0 50%'}}>
          <span style={{width: 44, height: 44, borderRadius: '50%', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center'}}><Icon name={it.icon} size={30} color={color} /></span>{it.label}
        </div>
        {it.note ? <div style={{position: 'absolute', right: -10, bottom: -22, padding: '6px 16px', borderRadius: 999, background: '#fff', border: `3px solid ${color}`, color: palette.ink, fontSize: 26, fontWeight: 800, boxShadow: '0 8px 18px rgba(23,25,35,.15)', transform: `scale(${chip})`}}>{it.note}</div> : null}
      </div>;
    })}
  </div>;
};

/** Final verdict. Either both tools' results side by side (winner lifted, badge defaults to OUR PICK),
 * or, with sides: [], a small title pill and `jobs`: one picture row per task -> the tool to use
 * ("pick by the job" read better than "who wins"). Then takeaway chips and an optional follow pill.
 * verdict: {at, title, sides: [{name, sub, result, note, ok, color, winner, badge}],
 * jobs: [{at, job, tool, icon, color, img, source_width, crop, pin}], chips: [{at, kicker, text, icon, color}],
 * follow: {at, text}}. A note starting with '✓' is drawn green. Times in frames. */
export const Verdict = ({verdict, palette, font, sound = false}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const sp = (at, cfg = {damping: 13, stiffness: 170}) => (frame < at ? 0 : spring({frame: frame - at, fps, config: cfg}));
  const enter = sp(verdict.at);
  const sides = verdict.sides || [];
  return <div style={{display: 'flex', flexDirection: 'column', gap: 26, fontFamily: font}}>
    {!sides.length ? <div style={{alignSelf: 'flex-start', padding: '12px 24px', borderRadius: 999, background: '#fff', border: '3px solid #E3E4EA', fontSize: 28, fontWeight: 800, letterSpacing: 2, color: palette.muted, textTransform: 'uppercase', opacity: Math.min(1, enter * 1.5), transform: `translateY(${(1 - enter) * 30}px)`}}>{verdict.title}</div> : null}
    {sides.length ? <div style={{...card({borderRadius: 32}), padding: '26px 30px 30px', opacity: Math.min(1, enter * 1.5), transform: `translateY(${(1 - enter) * 50}px)`}}>
      <div style={{fontSize: 30, fontWeight: 700, letterSpacing: 3, color: palette.muted, textTransform: 'uppercase'}}>{verdict.title}</div>
      <div style={{display: 'flex', gap: 22, marginTop: 20}}>
        {sides.map((s, i) => {
          const q = sp(verdict.at + 6 + i * 6, {damping: 10, stiffness: 190});
          const lift = s.winner ? sp(verdict.at + 22, {damping: 9, stiffness: 160}) : 0;
          return <div key={i} style={{position: 'relative', flex: 1, borderRadius: 26, padding: '22px 24px', background: s.winner ? `${s.color}14` : '#F5F5F7', border: `5px solid ${s.winner ? s.color : '#E4E5EA'}`, transform: `scale(${0.9 + 0.1 * q}) translateY(${-lift * 10}px)`, opacity: q}}>
            {s.winner ? <div style={{position: 'absolute', right: 18, top: -26, padding: '6px 16px', borderRadius: 999, background: s.color, color: '#fff', fontSize: 26, fontWeight: 900, letterSpacing: 2, transform: `scale(${lift})`}}>{s.badge || 'OUR PICK'}</div> : null}
            <div style={{fontSize: 48, fontWeight: 850, color: palette.ink, letterSpacing: -1}}>{s.name}</div>
            <div style={{fontSize: 28, fontWeight: 600, color: palette.muted}}>{s.sub}</div>
            <div style={{display: 'flex', alignItems: 'center', gap: 14, marginTop: 16}}>
              <div style={{width: 64, height: 64, borderRadius: '50%', background: s.ok ? '#1F9D63' : '#E03A22', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0}}>
                <svg width="36" height="36" viewBox="0 0 40 40" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round">{s.ok ? <path d="M8 21 L17 29 L32 11" /> : <path d="M10 10 L30 30 M30 10 L10 30" />}</svg>
              </div>
              <div style={{fontSize: 58, fontWeight: 900, color: s.ok ? '#1A8A56' : '#D2452B'}}>{s.result}</div>
            </div>
            <div style={{fontSize: 28, fontWeight: String(s.note).startsWith('✓') ? 750 : 600, color: String(s.note).startsWith('✓') ? '#1A8A56' : palette.muted, marginTop: 6}}>{s.note}</div>
          </div>;
        })}
      </div>
    </div> : null}
    {(verdict.jobs || []).map((j, i) => {
      const q = sp(j.at, {damping: 12, stiffness: 180});
      const tool = sp(j.at + 8, {damping: 9, stiffness: 210});
      const W = 380, k = W / j.crop.w, ring = (frame - j.at - 12) / fps;
      return <div key={'j' + i} style={{display: 'flex', alignItems: 'center', gap: 20, padding: 16, borderRadius: 30, background: '#fff', border: `4px solid ${j.color}`, boxShadow: '0 14px 34px rgba(23,25,35,.10)', opacity: Math.min(1, q * 1.5), transform: `translateX(${(1 - q) * 80}px)`}}>
        <div style={{position: 'relative', borderRadius: 18, overflow: 'hidden', flexShrink: 0, border: '2px solid #E3E4EA'}}>
          <Shot src={j.img} sourceWidth={j.source_width} crop={j.crop} width={W} />
          {j.pin && ring > 0 ? [0, 0.6].map((d) => { const r = ((ring - d) % 1.2 + 1.2) % 1.2; return ring > d ? <div key={d} style={{position: 'absolute', left: (j.pin.x - j.crop.x) * k - 40, top: (j.pin.y - j.crop.y) * k - 40, width: 80, height: 80, borderRadius: '50%', border: `6px solid ${j.color}`, opacity: 1 - r / 1.2, transform: `scale(${0.5 + r})`}} /> : null; }) : null}
        </div>
        <div style={{flex: 1, display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'flex-start'}}>
          <div style={{fontSize: 30, fontWeight: 900, letterSpacing: 2, color: palette.muted}}>{j.job}</div>
          <div style={{display: 'flex', alignItems: 'center', gap: 12}}>
            <span style={{fontSize: 46, fontWeight: 900, color: j.color}}>→</span>
            <div style={{display: 'inline-flex', alignItems: 'center', gap: 10, padding: '12px 22px', borderRadius: 999, background: j.color, color: '#fff', fontSize: 40, fontWeight: 900, transform: `scale(${tool})`, transformOrigin: '0 50%', whiteSpace: 'nowrap'}}><span style={{width: 44, height: 44, borderRadius: '50%', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center'}}><Icon name={j.icon} size={30} color={j.color} /></span>{j.tool}</div>
          </div>
        </div>
      </div>;
    })}
    {(verdict.chips || []).map((c, i) => {
      const q = sp(c.at, {damping: 12, stiffness: 180});
      return <div key={i} style={{display: 'flex', alignItems: 'center', gap: 22, padding: '20px 26px', borderRadius: 28, background: '#fff', borderLeft: `12px solid ${c.color}`, boxShadow: '0 14px 34px rgba(23,25,35,.10)', opacity: Math.min(1, q * 1.5), transform: `translateX(${(1 - q) * 80}px)`}}>
        <div style={{width: 76, height: 76, borderRadius: 22, background: `${c.color}1F`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0}}><Icon name={c.icon} size={50} color={c.color} /></div>
        <div>
          <div style={{fontSize: 26, fontWeight: 800, letterSpacing: 3, color: c.color}}>{c.kicker}</div>
          <div style={{fontSize: 42, fontWeight: 800, color: palette.ink, lineHeight: 1.15, textWrap: 'balance'}}>{c.text}</div>
        </div>
        {sound ? <Sfx at={c.at} name="pop" volume={0.4} /> : null}
      </div>;
    })}
    {verdict.follow ? (() => { const q = sp(verdict.follow.at, {damping: 8, stiffness: 200}); return <div style={{alignSelf: 'center', marginTop: 6, display: 'flex', alignItems: 'center', gap: 14, padding: '16px 34px', borderRadius: 999, background: palette.ink, color: '#fff', fontSize: 38, fontWeight: 800, opacity: Math.min(1, q * 2), transform: `scale(${q})`}}><span style={{width: 44, height: 44, borderRadius: '50%', background: '#fff', color: palette.ink, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 38, fontWeight: 900, lineHeight: 1}}>+</span>{verdict.follow.text}</div>; })() : null}
  </div>;
};

// Two columns, one per tool: what it is good at and its catch, each card with a small real crop
// (text-only cards read as unclear in review: give every card a picture).
// columns: [{title, color, at, items: [{kicker, text, sub, warn, at, img, source_width, crop, masks, pin}]}];
// kicker defaults to '✓ GOOD AT' or, with warn, '⚠ THE CATCH'; pin {x, y} pulses a red ring on the crop.
export const WinColumns = ({columns, note, palette, font, sound = false}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const sp = (at, cfg = {damping: 13, stiffness: 180}) => (frame < at ? 0 : spring({frame: frame - at, fps, config: cfg}));
  const W = 410;
  return <div style={{display: 'flex', flexDirection: 'column', gap: 22, fontFamily: font}}>
    <div style={{display: 'flex', gap: 22, alignItems: 'stretch'}}>
      {columns.map((c, ci) => {
        const h = sp(c.at);
        return <div key={ci} style={{flex: 1, display: 'flex', flexDirection: 'column', gap: 16}}>
          <div style={{display: 'flex', alignItems: 'center', gap: 12, borderRadius: 999, padding: '14px 24px', background: c.color, color: '#fff', fontSize: 44, fontWeight: 900, letterSpacing: -1, opacity: Math.min(1, h * 1.5), transform: `translateY(${(1 - h) * -40}px)`}}><span style={{width: 18, height: 18, borderRadius: '50%', background: '#fff'}} />{c.title}</div>
          {c.items.map((it, i) => {
            const q = sp(it.at, {damping: 11, stiffness: 190});
            const tone = it.warn ? {bg: '#FFF4D6', border: '#F2B705', kick: '#9A6A00', text: '#4A3600', sub: '#8A6A1A'} : {bg: '#fff', border: '#1F9D63', kick: '#1A8A56', text: palette.ink, sub: palette.muted};
            return <div key={i} style={{flex: 1, display: 'flex', flexDirection: 'column', gap: 10, padding: 16, borderRadius: 24, background: tone.bg, border: `4px solid ${tone.border}`, boxShadow: '0 10px 26px rgba(23,25,35,.09)', opacity: Math.min(1, q * 1.6), transform: `translateY(${(1 - q) * 50}px) scale(${0.92 + 0.08 * q})`}}>
              <div style={{fontSize: 26, fontWeight: 900, letterSpacing: 2, color: tone.kick}}>{it.kicker || (it.warn ? '⚠ THE CATCH' : '✓ GOOD AT')}</div>
              {it.img ? <div style={{position: 'relative', borderRadius: 14, overflow: 'hidden', border: '2px solid #E3E4EA', alignSelf: 'center'}}><Shot src={it.img} sourceWidth={it.source_width} crop={it.crop} width={W} masks={it.masks || []} />{it.pin && frame >= it.at + 10 ? (() => { const k = W / it.crop.w, r = ((frame - it.at - 10) / fps % 1.2 + 1.2) % 1.2; return <div style={{position: 'absolute', left: (it.pin.x - it.crop.x) * k - 36, top: (it.pin.y - it.crop.y) * k - 36, width: 72, height: 72, borderRadius: '50%', border: '6px solid #E03A22', opacity: 1 - r / 1.2, transform: `scale(${0.6 + r})`}} />; })() : null}</div> : null}
              <div style={{fontSize: 36, fontWeight: 850, color: tone.text, lineHeight: 1.12, textWrap: 'balance'}}>{it.text}</div>
              {it.sub ? <div style={{fontSize: 28, fontWeight: 700, color: tone.sub}}>{it.sub}</div> : null}
              {sound ? <Sfx at={it.at} name="pop" volume={0.35} /> : null}
            </div>;
          })}
        </div>;
      })}
    </div>
    {note ? <div style={{alignSelf: 'center', fontSize: 28, fontWeight: 700, color: palette.muted, opacity: Math.min(1, sp(note.at) * 1.5)}}>{note.text}</div> : null}
  </div>;
};

/** The dot's watch as a calendar strip: one tile per day, the day it was set, today, flagged days
 * (sale ends, watch ends), planned daily checks as dashed rings, and an optional question bubble.
 * watch: {at, title, days: [{w, d}], set_index, today_index, today_at, checks_at,
 *         flags: [{index, label, tone: 'warm'|'cool'|'ink', at}], ask: {text, index, at}} */
export const WatchCalendar = ({watch, palette, font, sound = false}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const sp = (d, cfg = {damping: 13, stiffness: 190}) => (d === undefined || frame < d ? 0 : spring({frame: frame - d, fps, config: cfg}));
  const enter = sp(watch.at, {damping: 15, stiffness: 160});
  if (enter <= 0) return null;
  const days = watch.days || [];
  const W = 936, gap = 10, tile = (W - 2 * 30 - gap * (days.length - 1)) / days.length;
  const tones = {warm: palette.warm, cool: palette.cool, ink: palette.ink};
  const flagFor = (i) => (watch.flags || []).find((f) => f.index === i);
  const ask = watch.ask ? sp(watch.ask.at, {damping: 9, stiffness: 200}) : 0;
  const todayP = sp(watch.today_at);
  // phase2: {at, title, logo, checks_label} flips the same calendar to a second meaning (e.g. timer → dot).
  const p2 = watch.phase2 && frame >= watch.phase2.at;
  const flip = watch.phase2 ? Math.abs(Math.cos(Math.PI * Math.min(1, Math.max(0, (frame - watch.phase2.at + 5) / 10)))) : 1;
  const title = p2 ? watch.phase2.title : watch.title;
  const checksLabel = p2 && watch.phase2.checks_label ? watch.phase2.checks_label : watch.checks_label;
  return <div style={card({width: W, padding: '30px 30px 34px', fontFamily: font, opacity: Math.min(1, enter * 1.5), transform: `translateY(${(1 - enter) * 50}px)`, position: 'relative'})}>
    <div style={{display: 'flex', alignItems: 'center', gap: 14, marginBottom: 26}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 14, transform: `scaleY(${flip})`}}>
        {p2 && watch.phase2.logo ? <Img src={staticFile(watch.phase2.logo)} style={{width: 54, height: 54, borderRadius: 16}} /> : <Icon name="clock" size={46} color={p2 ? palette.cool : palette.muted} />}
        <span style={{fontSize: 38, fontWeight: 800, color: palette.ink}}>{title}</span>
      </div>
    </div>
    <div style={{display: 'flex', gap}}>
      {days.map((day, i) => {
        const t = sp(watch.at + 4 + i * 2, {damping: 12, stiffness: 220});
        const flag = flagFor(i);
        const fp = flag ? sp(flag.at, {damping: 9, stiffness: 200}) : 0;
        const tone = flag ? tones[flag.tone || 'warm'] : null;
        const isSet = i === watch.set_index;
        const check = watch.checks_at !== undefined && i >= (watch.set_index ?? 0) ? sp((p2 && watch.timer ? watch.phase2.at + 4 : watch.checks_at) + (i - (watch.set_index ?? 0)) * 3, {damping: 11, stiffness: 220}) : 0;
        const filled = fp > 0.05;
        return <div key={i} style={{width: tile, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: Math.min(1, t * 2), transform: `translateY(${(1 - t) * 20}px)`}}>
          <div style={{width: tile, height: 132, borderRadius: 20, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: filled ? tone : isSet ? `${palette.cool}1F` : '#F3F1EC', color: filled ? '#fff' : palette.ink, transform: `scale(${1 + 0.08 * fp})`, boxShadow: filled ? `0 12px 26px ${tone}55` : 'none', border: i === watch.today_index && todayP > 0 ? `4px solid ${palette.ink}` : '4px solid transparent'}}>
            <span style={{fontSize: 24, fontWeight: 600, opacity: filled ? 0.9 : 0.6, letterSpacing: 1}}>{day.w}</span>
            <span style={{fontSize: 46, fontWeight: 800, lineHeight: 1.05}}>{day.d}</span>
          </div>
          {watch.timer && !p2 ? <div style={{marginTop: 10, height: 42, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0, fontSize: 24, fontWeight: 800, color: palette.ink, lineHeight: 1, opacity: Math.min(1, check * 2), transform: `scale(${check})`}}><Icon name="clock" size={26} color={palette.muted} />{watch.timer}</div>
            : <div style={{marginTop: 14, width: 34, height: 34, borderRadius: '50%', border: `4px dashed ${palette.cool}`, opacity: Math.min(1, check * 2) * 0.9, transform: `scale(${check})`}} />}
        </div>;
      })}
    </div>
    {/* labels under the row: set, today, flags; each sits under its own day */}
    <div style={{position: 'relative', height: (watch.today_index !== undefined || (watch.flags || []).some((f) => f.row)) ? 96 : 46, marginTop: 10}}>
      {[...(watch.set_index !== undefined ? [{index: watch.set_index, label: watch.set_label || 'Set', tone: 'cool', at: watch.at + 8}] : []), ...(watch.today_index !== undefined && watch.today_at !== undefined ? [{index: watch.today_index, label: 'Today', tone: 'ink', at: watch.today_at, row: 1}] : []), ...(watch.flags || [])].map((f, k) => {
        const p = sp(f.at, {damping: 10, stiffness: 200});
        const cx = f.index * (tile + gap) + tile / 2;
        const right = cx > W - 60 - 140;
        return <div key={k} style={{position: 'absolute', top: (f.row || 0) * 48, left: right ? undefined : Math.max(0, cx - 70), right: right ? 0 : undefined, fontSize: 30, fontWeight: 750, color: tones[f.tone || 'warm'], whiteSpace: 'nowrap', opacity: Math.min(1, p * 2), transform: `translateY(${(1 - p) * 12}px)`}}>▲ {f.label}</div>;
      })}
    </div>
    {checksLabel && watch.checks_at !== undefined ? <div style={{display: 'flex', alignItems: 'center', gap: 12, fontSize: 28, fontWeight: 500, color: palette.muted, opacity: interpolate(frame, [watch.checks_at, watch.checks_at + 10], [0, 1], clamp)}}><span style={{width: 26, height: 26, borderRadius: '50%', border: `4px dashed ${palette.cool}`}} />{checksLabel}</div> : null}
    {watch.ask ? (watch.ask.logo ? <div style={{position: 'absolute', right: 26, bottom: -86, display: 'flex', alignItems: 'center', gap: 8, padding: '10px 18px 10px 10px', borderRadius: 999, background: '#fff', boxShadow: '0 16px 34px rgba(23,25,35,.22)', transform: `scale(${ask}) rotate(${(1 - Math.min(1, ask)) * -10}deg)`, transformOrigin: '80% 0%'}}>
      <Img src={staticFile(watch.ask.logo)} style={{width: 78, height: 78, borderRadius: '50%'}} />
      <span style={{fontSize: 72, fontWeight: 900, color: palette.cool, lineHeight: 1, transform: `rotate(${Math.sin(frame / 6) * 6}deg)`}}>{watch.ask.text}</span>
    </div> : <div style={{position: 'absolute', right: 30, bottom: -74, padding: '18px 28px', borderRadius: 26, background: palette.ink, color: '#fff', fontSize: 38, fontWeight: 750, transform: `scale(${ask})`, transformOrigin: '80% 0%', boxShadow: '0 16px 34px rgba(23,25,35,.25)'}}>{watch.ask.text}</div>) : null}
    {sound ? <><Sfx at={watch.at} name="swish" volume={0.35} />{(watch.flags || []).map((f, k) => <Sfx key={k} at={f.at} name="pop" volume={0.4} />)}{watch.ask ? <Sfx at={watch.ask.at} name="pop" volume={0.45} /> : null}</> : null}
  </div>;
};
