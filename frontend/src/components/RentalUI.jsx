import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, CarFront } from 'lucide-react';
import { fleetMedia } from '../fleetMedia';
import { price, slugFor, today, tripDates, vehicleName } from '../rental';
import { PriceEstimate } from './TripEstimate';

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
      <PriceEstimate car={car} params={new URLSearchParams(search)} />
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

export function TripSearch({ className = '', params, onSubmit, children, id }) {
  const [start, setStart] = useState(params.get('pickup') || '');
  const [end, setEnd] = useState(params.get('return') || '');
  const [error, setError] = useState('');
  return <form id={id} className={`trip-search ${className}`} noValidate onSubmit={event => {
    event.preventDefault();
    const next = new URLSearchParams(params);
    next.set('pickup', start);
    next.set('return', end);
    if (!tripDates(next)) {
      setError('Choose a pickup date today or later and a return date on or after pickup.');
      return;
    }
    setError('');
    onSubmit(next);
  }}>
    <TripDates start={start} end={end} onStart={value => { setStart(value); setError(''); }} onEnd={value => { setEnd(value); setError(''); }} />
    <button className="drive-button drive-primary">Find cars <ArrowUpRight size={16} aria-hidden="true" /></button>
    {children}
    {error && <p className="drive-error" role="alert">{error}</p>}
  </form>;
}
