import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, CarFront } from 'lucide-react';
import { price, slugFor, today, vehicleName } from '../rental';

export function FleetState({ status, retry, children }) {
  if (status === 'loading') return <p role="status">Loading vehicles…</p>;
  if (status === 'error') return <div role="alert"><p>The fleet could not be loaded.</p><button className="drive-button" onClick={retry}>Try again</button></div>;
  return children;
}

const demoPhotos = new Set([
  'photo-1560958089-b8a1929cea89', 'photo-1503376760367-1b072464731c',
  'photo-1603584173870-7f23fdae1b7a', 'photo-1617531653332-bd46c24f2068',
  'photo-1555215695-3004980ad54e', 'photo-1619682817481-e994891cd1f5',
  'photo-1605810230434-7631ac76ec81', 'photo-1620392686861-55bb2436d932',
  'photo-1611016186353-9af58c69a533',
]);

export function VehiclePhoto({ car, lazy = false }) {
  const [failedSource, setFailedSource] = useState(null);
  const source = car.image_url;
  const illustrative = demoPhotos.has(source?.split('?')[0].split('/').pop());
  return <div className="drive-vehicle-photo">
    {!source || failedSource === source ? <div className="drive-photo-missing"><CarFront size={32} aria-hidden="true" /><span>Photo unavailable</span></div>
      : <><img src={source} alt={illustrative ? '' : vehicleName(car)} loading={lazy ? 'lazy' : undefined} decoding="async" onError={() => setFailedSource(source)} />{illustrative && <span className="drive-photo-credit">Illustrative photo</span>}</>}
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
        <Link to={path}>View vehicle <ArrowUpRight size={16} aria-hidden="true" /></Link>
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
