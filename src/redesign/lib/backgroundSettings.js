// Bounded, per-effect controls shared by storage, editor and renderer.
const slider = (key, label, value, min, max, step = 0.05) => ({ key, label, value, min, max, step });
const toggle = (key, label, value = true) => ({ key, label, value, type: 'toggle' });
const choice = (key, label, value, options) => ({ key, label, value, options, type: 'choice' });
export const BACKGROUND_CONTROLS = {
  spotlight: [choice('raysOrigin', 'Light source', 'top-center', ['top-center','top-left','top-right','left','right','bottom-center']), slider('lightSpread','Beam spread',0.5,0.1,1.5), slider('rayLength','Ray length',3,0.5,5), slider('haze','Haze',0.25,0,1), toggle('followMouse','Follow cursor'), toggle('clickPulse','Click pulses')],
  stars: [slider('density','Star density',1.6,0.2,3), slider('glowIntensity','Star glow',0.5,0,1), slider('twinkleIntensity','Twinkle',0.4,0,1), slider('rotationSpeed','Rotation',0.1,-0.5,0.5), toggle('mouseInteraction','Cursor interaction'), toggle('clickWarp','Click to warp')],
  rain: [slider('streakCount','Streak layers',2,1,8,1), slider('streakWidth','Streak width',0.8,0.2,2), slider('streakLength','Trail length',1,0.2,3), slider('bloom','Bloom',0.35,0,1), toggle('mouseInteraction','Cursor lens'), toggle('holdToWarp','Hold to warp')],
  snow: [choice('variant','Flake shape','snowflake',['snowflake','square','round']), slider('density','Snow density',0.5,0.05,1), slider('wind','Wind',0.25,-2,2), slider('flakeSize','Flake size',1,0,2), slider('glow','Glow',0.8,0,2), toggle('mouseInteraction','Cursor interaction'), toggle('accumulate','Snow accumulation',false)],
  topography: [choice('ditherMode','Pattern','bayer',['bayer','bayer4','bayer2','halftone','lines','crosshatch','noise','none']), slider('pixelSize','Pixel size',2,1,8,1), slider('colorNum','Shades',4,2,8,1), slider('waveAmplitude','Wave detail',0.3,0.05,0.8), choice('mouseEffect','Cursor effect','erase',['erase','reveal','ripple']), slider('mouseRadius','Cursor radius',0.3,0.1,1), toggle('enableMouseInteraction','Cursor interaction'), toggle('clickRipple','Click ripples')],
  matrix: [slider('fontSize','Letter size',14,8,32,1), slider('density','Letter density',0.9,0.1,1), slider('glitchAmount','Glitch amount',0.5,0,1), slider('flow','Light flow',0.5,0,1), choice('clickEffect','Click effect','tear',['tear','burst','none']), toggle('interactive','Cursor interaction')],
};
export function backgroundSettings(kind, source = {}) {
  return Object.fromEntries((BACKGROUND_CONTROLS[kind] || []).map(c => {
    const v = source?.[c.key];
    return [c.key, c.type === 'toggle' ? (typeof v === 'boolean' ? v : c.value) : c.options ? (c.options.includes(v) ? v : c.value) : (v !== null && v !== undefined && Number.isFinite(Number(v)) ? Math.min(c.max, Math.max(c.min, Number(v))) : c.value)];
  }));
}
export const sanitizeBackgroundSettings = source => Object.fromEntries(Object.keys(BACKGROUND_CONTROLS).map(kind => [kind, backgroundSettings(kind, source?.[kind])]));
