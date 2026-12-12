import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useScroll, useReducedMotion, useMotionValueEvent } from 'framer-motion';
import { ArrowUpRight, ArrowDown, ScanFace, KeyRound, Gauge } from 'lucide-react';
import { apiUrl } from '../api';
import './Journey.css';
const CarScene = lazy(() => import('../components/CarScene'));
const chapters = ['The arrival', 'Room to move', 'A familiar face', 'Your digital key', 'The road ahead'];
export default function Home() {
  const target = useRef(null);
  const reduced = useReducedMotion();
  const {scrollYProgress} = useScroll({target,offset:['start start','end end']});
  const [chapter,setChapter] = useState(0);
  const [fleet,setFleet] = useState([]);
  const [failed,setFailed] = useState(false);
  const [selected,setSelected] = useState(0);
  useMotionValueEvent(scrollYProgress,'change',p=>setChapter(Math.min(4,Math.floor(p*5))));
  useEffect(()=>{ const controller = new AbortController(); fetch(apiUrl('/api/cars/'),{signal:controller.signal}).then(r=>{if(!r.ok)throw Error();return r.json();}).then(setFleet).catch(e=>{if(e.name!=='AbortError')setFailed(true);});return ()=>controller.abort();},[]);
  const car = fleet[selected];
  return <div className="journey" ref={target}>
    <div className="journey-stage" aria-hidden="true"><Suspense fallback={<div className="scene-fallback">Preparing the studio…</div>}><CarScene progress={scrollYProgress} reduced={reduced}/></Suspense><span className="studio-caption">FERRARI 458 ITALIA / DESIGN SHOWCASE</span></div>
    <nav className="chapter-nav" aria-label="Experience chapters">{chapters.map((name,i)=><a key={name} aria-label={name} href={`#chapter-${i}`} aria-current={chapter===i?'step':undefined}><span>0{i+1}</span><em>{name}</em></a>)}</nav>
    <section className="journey-chapter intro" id="chapter-0"><div className="chapter-copy"><p className="eyebrow">THE AERODRIVE EXPERIENCE — VOL. 01</p><motion.h1 initial={{opacity:0,y:reduced?0:25}} animate={{opacity:1,y:0}} transition={{duration:0.8}}>The journey.<br/><i>Reimagined.</i></motion.h1><p className="lede">A little more freedom.<br/>A different point of view.</p><Link className="journey-button" to="/fleet">Find your drive <ArrowUpRight size={18}/></Link><a className="scroll-cue" href="#chapter-1"><ArrowDown size={16}/> Scroll to discover</a></div><div className="edition">01 / 05 <span>DESIGNED TO MOVE YOU</span></div></section>
    <section className="journey-chapter" id="chapter-1"><div className="chapter-copy"><p className="eyebrow">01 — MAKE YOURSELF AT HOME</p><h2>Space for<br/><i>your people.</i></h2><p className="lede">A closer look. Your next story begins.</p><div className="vehicle-details"><label htmlFor="journey-car">EXPLORE THE SAMPLE FLEET</label><select id="journey-car" value={selected} onChange={e=>setSelected(Number(e.target.value))}>{fleet.map((c,i)=><option value={i} key={c.id}>{c.make} {c.model}</option>)}</select>{car?<><strong>{car.price_per_day}<small> / day · listed rate</small></strong><p>{car.horsepower} HP <span> / </span> {car.range_miles} mi range</p></>:<p>{failed?'Fleet unavailable. Please try the fleet page.':'Loading current rates…'}</p>}<p className="fine-print">The Ferrari is a visual showcase, not the selected rental vehicle. Confirm actual seating before booking.</p></div><Link to="/fleet" className="text-link">View vehicle details <ArrowUpRight size={16}/></Link></div></section>
    <section className="journey-chapter" id="chapter-2"><div className="chapter-copy"><p className="eyebrow">02 — THE HUMAN CONNECTION</p><h2>A familiar<br/><i>face.</i></h2><p className="lede">An introduction to a simpler arrival.</p><div className="face-demo"><ScanFace size={80} strokeWidth={0.8}/><motion.div className="scan-line" animate={reduced?{}:{top:['15%','85%','15%']}} transition={{duration:4,repeat:Infinity,ease:'linear'}}/><span>IDENTITY DEMONSTRATION</span></div><p className="fine-print">Simulated verification. No camera access or identity documents are required for this demonstration.</p></div></section>
    <section className="journey-chapter" id="chapter-3"><div className="chapter-copy"><p className="eyebrow">03 — ONE SMALL MOMENT</p><h2>Six digits.<br/><i>New possibilities.</i></h2><div className="otp-demo" aria-label="Example OTP 482196">{'482196'.split('').map((n,i)=><motion.span key={i} initial={{opacity:0.2}} whileInView={{opacity:1}} transition={{delay:reduced?0:i*0.15}}>{n}</motion.span>)}</div><p className="demo-status"><KeyRound size={16}/> Unlock sequence · demonstration</p><p className="fine-print">Illustrative code only. This prototype does not unlock a real vehicle. Booking OTPs use the existing reservation flow; email delivery requires configuration.</p><Link to="/reservations" className="text-link">Your reservations <ArrowUpRight size={16}/></Link></div></section>
    <section className="journey-chapter finale" id="chapter-4"><div className="chapter-copy"><p className="eyebrow">04 — THE ROAD AHEAD</p><h2>Stay present.<br/><i>Enjoy the drive.</i></h2><div className="driver-display"><Gauge size={28}/><span>DRIVER DEMO</span><div><b>ATTENTION</b><span>Simulated alert</span></div><div><b>DISTRACTION</b><span>Example warning</span></div></div><p className="fine-print">Monitoring and alerts are simulated. This is not a driving-safety system.</p><Link className="journey-button" to="/fleet">Explore the fleet <ArrowUpRight size={18}/></Link></div><div className="edition">05 / 05 <span>YOUR NEXT CHAPTER STARTS HERE</span></div></section>
  </div>;
}
