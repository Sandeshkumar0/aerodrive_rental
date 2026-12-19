import { lazy, Suspense, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { motion, useReducedMotion, useScroll, useSpring } from 'framer-motion';
import { tripPath } from '../rental';
import './CoastalDrive.css';

const CarScene = lazy(() => import('../components/CarScene'));

const chapters = [
  {
    id: 'arrival', marker: 'AeroDrive / Electric rentals',
    title: 'More road. Less routine.',
    copy: 'Electric cars for short escapes, longer journeys, and everything between.',
  },
  {
    id: 'fleet-guide', marker: 'The fleet',
    title: 'Find your kind of drive.',
    copy: 'Compare range, seating, and cargo space before choosing your car.',
    link: ['/fleet', 'Explore the fleet'],
  },
  {
    id: 'pickup-guide', marker: 'Pickup',
    title: 'Know what to bring.',
    copy: 'At pickup, open your reservation for the verification code and follow the driver check. AeroDrive simulates these checks for the demo.',
    link: ['/about', 'About AeroDrive'],
  },
  {
    id: 'next-stop', marker: 'Your next trip',
    title: 'Where to next?',
    copy: 'Choose your car, set your dates, and review the trip total on the reservation page.',
    link: ['/booking', 'Start a reservation'],
  },
];

export default function Landing() {
  const route = useRef(null);
  const reduced = useReducedMotion();
  const [sceneReady, setSceneReady] = useState(false);
  const [params] = useSearchParams();
  const { scrollYProgress } = useScroll({ target: route, offset: ['start 68px', 'end end'] });
  const drive = useSpring(scrollYProgress, { stiffness: 115, damping: 30, restDelta: .0001 });

  return <div className="coastal-drive" ref={route}>
    <div className="coastal-stage" aria-hidden="true">
      {!reduced && <Suspense fallback={null}>
        <CarScene progress={drive} coastal onReady={setSceneReady} />
      </Suspense>}
      {(!sceneReady || reduced) && <picture className="coastal-poster">
        <source media="(max-width: 759px)" srcSet="/models/coastal-mobile.webp" />
        <img src="/models/coastal-desktop.webp" alt="" fetchPriority="high" />
      </picture>}
      <div className="coastal-veil" />
    </div>
    {chapters.map(({ id, marker, title, copy, link }, index) => {
      const Heading = index ? 'h2' : 'h1';
      return <section className="coastal-chapter" id={id} key={id} aria-labelledby={id + '-heading'}>
        <div className="coastal-inner">
          <div className="coastal-copy">
            <p className="coastal-marker"><span />{marker}</p>
            <Heading id={id + '-heading'}>{title}</Heading>
            <p className="coastal-summary">{copy}</p>
            {link
              ? <Link className="coastal-link" to={tripPath(link[0], params)}>{link[1]} <ArrowUpRight size={17} aria-hidden="true" /></Link>
              : <a className="coastal-link" href="#fleet-guide">Scroll to drive <ArrowDown size={17} aria-hidden="true" /></a>}
          </div>
        </div>
      </section>;
    })}
    <div className="coastal-instrument">
      <div className="coastal-track" aria-hidden="true"><motion.span style={{ scaleX: scrollYProgress }} /></div>
      <span>Ferrari 458 Italia · 3D showcase</span>
    </div>
  </div>;
}
