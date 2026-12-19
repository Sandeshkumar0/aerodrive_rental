import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useReducedMotion, useScroll } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { FleetState, TripDates, VehicleCard } from '../components/RentalUI';
import { useFleet } from '../rental';

const CarScene = lazy(() => import('../components/CarScene'));

export default function Landing() {
  const fleet = useFleet();
  const hero = useRef(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: hero, offset: ['start start', 'end start'] });
  const navigate = useNavigate();
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [showScene, setShowScene] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const featured = fleet.cars.filter(car => car.availability).slice(0, 3);

  useEffect(() => {
    if (reduced) return;
    const timer = window.setTimeout(() => setShowScene(true), 250);
    return () => window.clearTimeout(timer);
  }, [reduced]);

  return <div className="drive-home">
    <section className="drive-hero" ref={hero}>
      <div className={sceneReady && !reduced ? "drive-hero-art" : "drive-hero-art drive-hero-poster"} aria-hidden="true">
        {showScene && !reduced && <Suspense><CarScene progress={scrollYProgress} reduced={reduced} studio onReady={setSceneReady} /></Suspense>}
      </div>
      <div className="drive-wrap drive-hero-layout">
        <div className="drive-hero-copy">
          <h1>More road.<br /><em>Less routine.</em></h1>
          <p>Find an electric rental for your next trip. Compare daily rates, choose your dates and reserve online.</p>
          <div className="drive-actions">
            <Link className="drive-button drive-primary" to="/fleet">Explore the fleet <ArrowUpRight size={18} aria-hidden="true" /></Link>
            <Link className="drive-button drive-inverse" to="/studio">Experience in 3D</Link>
          </div>
        </div>
        <small className="drive-hero-credit">Ferrari 458 Italia · Studio showcase</small>
      </div>
    </section>
    <div className="drive-paper">
      <div className="drive-wrap">
        <form className="drive-search" onSubmit={event => {
          event.preventDefault();
          navigate(`/fleet?${new URLSearchParams({ pickup: start, return: end, available: '1' })}`);
        }}>
          <h2>Plan your rental.</h2>
          <TripDates start={start} end={end} onStart={value => { setStart(value); if (end < value) setEnd(''); }} onEnd={setEnd} />
          <button className="drive-button drive-primary">Search vehicles <ArrowUpRight size={16} aria-hidden="true" /></button>
        </form>
        <section className="drive-section">
          <div className="drive-section-head"><h2>From the fleet.</h2><Link className="drive-button" to="/fleet">View all vehicles</Link></div>
          <FleetState {...fleet}>{featured.length ? <div className="drive-grid">{featured.map(car => <VehicleCard key={car.id} car={car} />)}</div> : <p>No cars are currently available.</p>}</FleetState>
        </section>
      </div>
    </div>
    <section className="drive-feature"><div className="drive-wrap">
      <div className="drive-feature-content"><h2>Discover what’s underneath.</h2><p>Inspect the Ferrari 458 Italia’s wheel assemblies and cockpit in real time.</p><Link className="drive-button drive-primary" to="/studio">Enter the 3D studio <ArrowUpRight size={18} aria-hidden="true" /></Link></div>
      <img src="/models/road-poster.webp" alt="" loading="lazy" decoding="async" />
    </div></section>
    <section className="drive-paper"><div className="drive-wrap drive-section drive-facts">
      <div><h2>Clear pricing.</h2><p>See the daily rate, estimated mileage charge and total before you confirm.</p></div>
      <div><h2>Pickup verification.</h2><p>Find your reservation, request your pickup code and review the driver checks from your account.</p></div>
    </div></section>
  </div>;
}
