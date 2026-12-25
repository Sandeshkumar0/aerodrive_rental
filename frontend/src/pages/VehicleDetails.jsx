import { Link, useParams, useSearchParams } from 'react-router-dom';
import { FleetState, VehiclePhoto } from '../components/RentalUI';
import { fleetMedia } from '../fleetMedia';
import { compareIds, comparePath, price, slugFor, specs, tripPath, useFleet, vehicleName } from '../rental';

export default function VehicleDetails() {
  const { slug } = useParams();
  const [params] = useSearchParams();
  const fleet = useFleet();
  const car = fleet.cars.find(item => slugFor(item) === slug);
  const selected = compareIds(params);
  const comparison = car ? [...new Set([String(car.id), ...selected])].slice(0, 3) : [];
  const bookingPath = car && tripPath('/booking/' + car.id, params);

  return <div className="drive-paper"><div className="drive-wrap drive-page">
    <Link className="drive-back" to={`/fleet${params.size ? '?' + params : ''}`}>← Back to the fleet</Link>
    <FleetState {...fleet}>{car ? <>
      <header className="drive-page-heading"><h1>{vehicleName(car)}</h1><p>{car.type}</p></header>
      <div className="drive-detail">
        <div>
          <VehiclePhoto car={car} />
          {fleetMedia(car) && <details className="vehicle-cargo">
            <summary>Check boot space</summary>
            <dl className="drive-data">
              <div><dt>Rear trunk</dt><dd>456 L (16.1 cu ft)</dd></div>
              <div><dt>Front trunk</dt><dd>283 L (10 cu ft)</dd></div>
            </dl>
            <img src={fleetMedia(car).frunk} alt="Open front trunk on a Lucid Air Dream Edition" loading="lazy" />
            <a href={fleetMedia(car).cargoSource}>Published cargo specifications</a>
          </details>}
          <h2>Vehicle specifications</h2>
          <dl className="drive-data">{specs.map(([label, read]) => {
            const value = read(car);
            return value == null || value === '' ? null : <div key={label}><dt>{label}</dt><dd>{value}</dd></div>;
          })}</dl>
          {typeof car.features === 'string' && car.features && <><h2>Features</h2><p>{car.features}</p></>}
        </div>
        <aside className="drive-summary">
          <h2>{price(car.price_per_day)} <small>/ day</small></h2>
          <p>{car.availability ? 'Available to reserve' : 'Currently unavailable'}</p>
          {car.availability && <Link className="drive-button drive-primary detail-reserve" to={bookingPath}>Reserve this car</Link>}
          <Link className="drive-button" to={comparePath(comparison, params)}>Compare vehicles</Link>
        </aside>
      </div>
    </> : <h1>Vehicle not found</h1>}</FleetState>
  </div>{car?.availability && <div className="detail-dock"><Link className="drive-button drive-primary" to={bookingPath}>Reserve this car</Link></div>}</div>;
}
