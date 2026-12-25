import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, CarFront } from 'lucide-react';
import { fleetMedia } from '../fleetMedia';
import { price, slugFor, today, vehicleName } from '../rental';

export function FleetState({ status, retry, children }) {
  if (status === 'loading') return <p role="status">Loading vehicles…</p>;
  if (status === 'error') return <div role="alert"><p>The fleet could not be loaded.</p><button className="drive-button" onClick={retry}>Try again</button></div>;
  return children;
}

export function VehiclePhoto({ car, lazy = false }) {
  const [failedSource, setFailedSource] = useState(null);
  const source = fleetMedia(car)?.front;
  return <div className="drive-vehicle-photo">
    {!source || failedSource === source
      ? <div className="drive-photo-missing"><CarFront size={32} aria-hidden="true" /><span>Image unavailable</span></div>
      : <img src={source} alt={vehicleName(car)} loading={lazy ? 'lazy' : undefined} decoding="async" onError={() => setFailedSource(source)} />}
  </div>;
}

export function VehicleCard({ car, compare, search = '' }) {
  const path = '/fleet/' + slugFor(car) + search;
  const facts = [car.transmission, car.seats ? car.seats + ' seats' : null, car.range_miles ? car.range_miles + ' mi range' : null].filter(Boolean);
  return <article className="drive-card">
    <Link className="drive-card-image" to={path} aria-label={`View ${vehicleName(car)}`}>
      <VehiclePhoto car={car} lazy />
    </Link>
    <div className="drive-card-body">
      <div className="drive-card-meta"><span>{car.type}</span><span>{car.availability ? 'Available' : 'Unavailable'}</span></div>
      <h3><Link to={path}>{vehicleName(car)}</Link></h3>
      <p className="drive-spec-line">{price(car.price_per_day)} / day <span>{facts.join(' · ')}</span></p>
      <div className="drive-card-actions">
        <Link to={path}>View details <ArrowUpRight size={16} aria-hidden="true" /></Link>
        {compare}
      </div>
    </div>
  </article>;
}

export function TripDates({ start, end, onStart, onEnd }) {
  return <>
    <label>Pickup date<input name="pickup" type="date" min={today()} value={start} onChange={event => onStart(event.target.value)} required /></label>
    <label>Return date<input name="return" type="date" min={start || today()} value={end} onChange={event => onEnd(event.target.value)} required /></label>
  </>;
}
