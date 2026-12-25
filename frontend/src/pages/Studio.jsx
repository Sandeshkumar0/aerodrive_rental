import { lazy, Suspense, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useReducedMotion } from 'framer-motion';
import { tripPath } from '../rental';

const StudioViewer = lazy(() => import('../components/StudioViewer'));
const exterior = { view: 'exterior', amount: 0 };
const views = [
  ['Exterior', exterior],
  ['Front profile', { view: 'front', amount: 0 }],
  ['Cabin', { view: 'cabin', amount: 0, part: 'steering' }],
  ['Rear profile', { view: 'rear', amount: 0 }],
];
const parts = {
  wheel: 'The tire, rim and hub move together on each side of the car.',
  brake: 'The calipers stay mounted as the wheel assemblies move outward.',
  steering: 'The steering wheel is modeled separately from the dashboard.',
};

export default function Studio() {
  const [params] = useSearchParams();
  const viewport = useRef(null);
  const reduced = useReducedMotion();
  const [active, setActive] = useState(exterior);
  const [enabled, setEnabled] = useState(false);
  const [technical, setTechnical] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [reset, setReset] = useState(0);
  const [fullscreenError, setFullscreenError] = useState('');
  const update = changes => setActive(previous => ({ ...previous, ...changes }));

  function selectView(view) {
    setActive(view);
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
      <p className="drive-kicker">3D studio demo</p>
      <h1>Ferrari 458 Italia</h1>
      <p>Inspect the burgundy Ferrari’s exterior, cockpit and wheel assemblies. This showcase car is separate from the rental fleet.</p>
    </header>
    <div className="drive-wrap studio-track studio-track-static">
      <div className="studio-viewport" ref={viewport}>
        {enabled ? <Suspense fallback={<div className="studio-placeholder studio-preview"><p role="status">Loading 3D model…</p></div>}>
          <StudioViewer view={active.view} amount={active.amount} part={active.part} zoom={zoom} reset={reset} reduced={Boolean(reduced)} />
        </Suspense> : <div className="studio-placeholder studio-preview">
          <button className="drive-button drive-primary" onClick={() => setEnabled(true)}>Load interactive model</button>
        </div>}
        {enabled && <button className="drive-button studio-fullscreen" onClick={fullscreen}>Fullscreen</button>}
        {fullscreenError && <p className="studio-notice" role="status">{fullscreenError}</p>}
      </div>
      {enabled && <>
        <p className="studio-interaction-note">Drag to orbit or use the view buttons. <button className="drive-text-button" onClick={() => setEnabled(false)}>Close interactive model</button></p>
        <div className="studio-chapters" aria-label="Camera views">{views.map(([label, view]) =>
          <button key={label} type="button" aria-pressed={active.view === view.view} onClick={() => selectView(view)}>{label}</button>
        )}
          <button type="button" aria-label="Zoom in" disabled={zoom >= 1.6} onClick={() => setZoom(value => Math.min(1.6, value + 0.2))}>+</button>
          <button type="button" aria-label="Zoom out" disabled={zoom <= 0.8} onClick={() => setZoom(value => Math.max(0.8, value - 0.2))}>−</button>
          <button type="button" onClick={() => { setZoom(1); selectView(exterior); }}>Reset view</button>
        </div>
        <div className="studio-chapters">
          <button type="button" aria-expanded={technical} onClick={() => {
            setTechnical(value => !value);
            selectView(technical ? exterior : { view: 'handling', amount: 1, part: 'brake' });
          }}>Technical view</button>
        </div>
        {technical && <div className="studio-tools" aria-label="Technical controls">
          <button type="button" onClick={() => update({ amount: active.amount > 0 ? 0 : 1 })}>{active.amount > 0 ? 'Assemble' : 'Explode'}</button>
          <label>Wheel separation<input type="range" min="0" max="100" value={Math.round(active.amount * 100)} onChange={event => update({ amount: Number(event.target.value) / 100 })} /></label>
          <label>Component<select value={active.part ?? ''} onChange={event => {
            const part = event.target.value || undefined;
            update(part === 'steering' ? { part, view: 'cabin' } : part ? { part, view: 'handling', amount: 1 } : { part });
          }}><option value="">Whole car</option><option value="wheel">Wheels</option><option value="brake">Brake calipers</option><option value="steering">Steering wheel</option></select></label>
          {active.part && <p>{parts[active.part]}</p>}
        </div>}
      </>}
    </div>
    <div className="drive-wrap studio-exit drive-actions">
      <Link className="drive-button" to={tripPath('/fleet', params)}>Browse rental cars</Link>
      <Link className="drive-text-button" to={tripPath('/studio/road', params)}>Open road demo</Link>
    </div>
  </div>;
}
