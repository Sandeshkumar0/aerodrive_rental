import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { FleetState, TripSearch, VehicleCard } from '../components/RentalUI';
import { PriceEstimate } from '../components/TripEstimate';
import { fleetMedia, lucid } from '../fleetMedia';
import { slugFor, tripPath, useFleet } from '../rental';

export default function Landing() {
  const fleet = useFleet();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const featured = fleet.cars.find(car => car.availability && fleetMedia(car));
  const [storage, setStorage] = useState(false);
  const details = featured && tripPath('/fleet/' + slugFor(featured), params);

  return <div className="drive-home">
    <section className="delivery-hero">
      <div className="drive-wrap">
        <div className="delivery-grid">
          <div className="delivery-copy">
            <h1>More road.<br /><em>Less routine.</em></h1>
            <p>Choose your dates to estimate the cost of an electric rental.</p>
          </div>
          <figure className="delivery-car">
            <div className="delivery-bay">
              <div className="delivery-car-shadow" aria-hidden="true" />
              <img src={lucid.front} alt="White Lucid Air Dream Edition viewed from the front and side" width="1160" height="793" fetchPriority="high" />
            </div>
            <figcaption><span>{lucid.name}</span><Link to={tripPath('/studio', params)}>Explore the studio demo <ArrowUpRight size={16} aria-hidden="true" /></Link></figcaption>
          </figure>
        </div>
        <TripSearch key={params.toString()} className="delivery-search" params={params} onSubmit={dates => navigate(tripPath('/fleet', dates, { available: '1' }))}>
          <Link to={tripPath('/fleet', params)}>Browse all cars</Link>
        </TripSearch>
      </div>
    </section>
    <div className="drive-paper">
      <section className="drive-wrap delivery-storage" id="cargo">
        <div className="delivery-storage-copy">
          <h2>Will it fit?</h2>
          <p>See where your luggage can go in the Lucid Air Dream Edition.</p>
          {storage && <div id="cargo-capacity">
            <dl className="drive-data">
              <div><dt>Rear trunk</dt><dd>456 L (16.1 cu ft)</dd></div>
              <div><dt>Front trunk</dt><dd>283 L (10 cu ft)</dd></div>
            </dl>
            <p>Published volumes describe storage capacity. The opening dimensions are unavailable. <a href={lucid.cargoSource}>Cargo specifications</a></p>
          </div>}
          <div className="drive-actions">
            <button className="drive-button" aria-expanded={storage} onClick={() => setStorage(value => !value)}>{storage ? 'Back to car' : 'Check boot space'}</button>
            {details && <Link className="drive-button" to={details}>View rental details</Link>}
          </div>
          {featured && <PriceEstimate car={featured} params={params} />}
        </div>
        <figure>
          <img src={storage ? lucid.frunk : lucid.rear} alt={storage ? 'Open front trunk on a Lucid Air Dream Edition' : 'Rear three-quarter view of a Lucid Air Dream Edition'} loading="lazy" />
          <figcaption>{storage ? 'Front trunk open' : 'Rear exterior'}</figcaption>
        </figure>
      </section>
      <section className="drive-wrap drive-section">
        <div className="drive-section-head"><h2>From the fleet</h2><Link className="drive-button" to={tripPath('/fleet', params)}>View all vehicles</Link></div>
        <FleetState {...fleet}>{featured && <div className="drive-grid"><VehicleCard car={featured} search={tripPath('', params)} /></div>}</FleetState>
      </section>
    </div>
  </div>;
}
