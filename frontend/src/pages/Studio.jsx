import { lazy, Suspense, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMotionValueEvent, useReducedMotion, useScroll } from 'framer-motion';

const StudioViewer = lazy(() => import('../components/StudioViewer'));
const chapters = [
  { title: 'Complete vehicle', copy: 'Explore the proportions of the Ferrari 458 Italia showroom model.', view: 'exterior', amount: 0 },
  { title: 'Front profile', copy: 'Move in toward the nose to see the front fascia and the shape of the bodywork.', view: 'front', amount: 0 },
  { title: 'Cockpit', copy: 'Look through the driver’s side at the separately modeled steering wheel.', view: 'cabin', amount: 0, part: 'steering' },
  { title: 'Wheels and brakes', copy: 'Pull the four wheel assemblies outward. The calipers stay at their mounted positions.', view: 'handling', amount: 1, part: 'brake' },
  { title: 'Rear profile', copy: 'Follow the rear haunches and the taper of the body from a higher camera angle.', view: 'rear', amount: 0.65 },
  { title: 'Reassembly', copy: 'Return the wheel assemblies to their original mounting points and browse the cars available to reserve.', view: 'exterior', amount: 0 },
];
const parts = {
  wheel: 'The tire, rim and hub move together on each side of the car.',
  brake: 'The calipers remain mounted as the wheel assemblies move outward.',
  steering: 'The steering wheel is a separately addressable part of the cockpit.',
};

export default function Studio() {
  const track = useRef(null);
  const viewport = useRef(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: track, offset: ['start start', 'end end'] });
  const [progress, setProgress] = useState(0);
  const [manual, setManual] = useState(null);
  const [enabled, setEnabled] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [zoom, setZoom] = useState(1);
  const [reset, setReset] = useState(0);
  const [fullscreenError, setFullscreenError] = useState('');
  useMotionValueEvent(scrollYProgress, 'change', value => {
    if (!reduced && window.matchMedia('(min-width: 901px) and (min-height: 741px)').matches) setProgress(value * (chapters.length - 1));
  });
  const position = manual ?? progress;
  const index = Math.min(chapters.length - 1, Math.round(position));
  const chapter = chapters[index];
  const lower = Math.floor(position);
  const upper = Math.min(lower + 1, chapters.length - 1);
  const amount = chapters[lower].amount + (chapters[upper].amount - chapters[lower].amount) * (position - lower);
  const [override, setOverride] = useState({});
  const active = { ...chapter, amount, ...override };
  const update = changes => setOverride(previous => ({ ...previous, ...changes }));

  function selectChapter(next) {
    setManual(next);
    setOverride({});
    setReset(value => value + 1);
  }

  async function fullscreen() {
    setFullscreenError('');
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await viewport.current.requestFullscreen();
    } catch {
      setFullscreenError('Fullscreen is unavailable in this browser.');
    }
  }

  return <div className="drive-studio">
    <header className="drive-wrap drive-page-heading studio-intro">
      <p className="drive-kicker">AeroDrive Studio</p><h1>Under the surface.</h1>
      <p>A closer look at the Ferrari 458 Italia. This licensed showroom model has independently modeled wheels, brakes and steering.</p>
      <div className="drive-actions"><Link className="drive-button drive-primary" to="/studio/road">Drive the Ferrari</Link><Link className="drive-button" to="/fleet">Skip to rental fleet</Link></div>
    </header>
    <div className={`drive-wrap studio-track${reduced ? ' studio-track-static' : ''}`} ref={track}>
      <div className="studio-sticky">
        <div className="studio-viewport" ref={viewport}>
          {enabled ? <Suspense fallback={<p className="studio-placeholder" role="status">Loading 3D studio…</p>}>
            <StudioViewer view={active.view} amount={active.amount} part={active.part} zoom={zoom} reset={reset} reduced={Boolean(reduced)} />
          </Suspense> : <div className="studio-placeholder"><button className="drive-button drive-primary" onClick={() => setEnabled(true)}>Load interactive model</button></div>}
          {enabled && <button className="drive-button studio-fullscreen" onClick={fullscreen}>Fullscreen</button>}
          {fullscreenError && <p className="studio-notice" role="status">{fullscreenError}</p>}
        </div>
        <div className="studio-chapters" aria-label="Studio chapters">{chapters.map((item, i) =>
          <button key={item.title} type="button" aria-pressed={index === i} onClick={() => selectChapter(i)}>{item.title}</button>
        )}</div>
        <section className="studio-current" aria-label="Current chapter">
          <h2>{chapter.title}</h2><p>{active.part ? parts[active.part] : chapter.copy}</p>
        </section>
        {enabled && <div className="studio-tools" aria-label="3D controls">
          <button type="button" onClick={() => update({ amount: active.amount > 0 ? 0 : 1, part: active.amount > 0 ? undefined : 'wheel' })}>{active.amount > 0 ? 'Assemble' : 'Explode'}</button>
          <label>Wheel separation<input type="range" min="0" max="100" value={Math.round(active.amount * 100)} onChange={e => update({ amount: Number(e.target.value) / 100 })} /></label>
          <label>Component<select value={active.part ?? ''} onChange={e => {
            const part = e.target.value || undefined;
            update(part === 'steering' ? { part, view: 'cabin' } : part ? { part, view: 'handling', amount: 1 } : { part });
          }}><option value="">Whole car</option><option value="wheel">Wheels</option><option value="brake">Brake calipers</option><option value="steering">Steering wheel</option></select></label>
          <div className="studio-buttons">
            <button type="button" onClick={() => update({ view: 'cabin', part: 'steering' })}>Cabin</button>
            <button type="button" onClick={() => update({ view: 'exterior', part: undefined })}>Exterior</button>
            <button type="button" aria-label="Zoom in" disabled={zoom >= 1.6} onClick={() => setZoom(value => Math.min(1.6, value + 0.2))}>+</button>
            <button type="button" aria-label="Zoom out" disabled={zoom <= 0.8} onClick={() => setZoom(value => Math.max(0.8, value - 0.2))}>−</button>
            <button type="button" onClick={() => { setZoom(1); setReset(value => value + 1); }}>Reset camera</button>
            {(manual !== null || Object.keys(override).length > 0) && <button type="button" className="studio-follow" onClick={() => { setManual(null); setOverride({}); }}>Follow scroll</button>}
          </div>
        </div>}
      </div>
      <div className="studio-reading">{chapters.map(item => <section key={item.title}><h2>{item.title}</h2><p>{item.copy}</p></section>)}</div>
    </div>
    <div className="drive-wrap studio-exit"><h2>Find your next drive.</h2><div className="drive-actions"><Link className="drive-button drive-primary" to="/fleet">Browse rental cars</Link><Link className="drive-button" to="/compare">Compare vehicles</Link></div></div>
  </div>;
}
