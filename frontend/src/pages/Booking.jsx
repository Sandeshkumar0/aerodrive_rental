import { useRef, useState } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { apiUrl } from '../api';
import { authHeaders, getStoredAuth } from '../auth';
import { FleetState, TripDates, VehiclePhoto } from '../components/RentalUI';
import { dateLabel, price, rentalDays, slugFor, today, tripPath, useFleet, validDate, vehicleName } from '../rental';

export default function Booking() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const location = useLocation();
  const fleet = useFleet();
  const car = fleet.cars.find(item => String(item.id) === id);
  const user = getStoredAuth().user;
  const initialStart = params.get('pickup') || '';
  const initialEnd = params.get('return') || '';
  const [start, setStart] = useState(validDate(initialStart) && initialStart >= today() ? initialStart : '');
  const [end, setEnd] = useState(validDate(initialEnd) && initialEnd >= initialStart && initialEnd >= today() ? initialEnd : '');
  const [distance, setDistance] = useState(() => /^\d+$/.test(params.get('distance') || '') ? params.get('distance') : '100');
  const [stage, setStage] = useState('dates');
  const [error, setError] = useState('');
  const [expired, setExpired] = useState(false);
  const [busy, setBusy] = useState(false);
  const [booking, setBooking] = useState(null);
  const locked = useRef(false);
  const days = rentalDays(start, end);
  const loginReturn = new URLSearchParams({ redirect: location.pathname + '?' + new URLSearchParams({ pickup: start, return: end, distance, cars: params.get('cars') || '' }) });

  async function confirm() {
    if (locked.current || !user || !car?.availability) return;
    locked.current = true;
    setBusy(true);
    setError('');
    try {
      const response = await fetch(apiUrl('/api/book-car/'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({ car_id: car.id, start_date: start, end_date: end, distance: Number(distance) }),
      });
      if (response.status === 401) {
        setExpired(true);
        setError('Your session expired. Log in to confirm your reservation.');
        return;
      }
      const data = await response.json();
      if (!response.ok || !data.booking_id) throw new Error(data.error || 'Reservation could not be confirmed.');
      setBooking(data);
      setStage('saved');
    } catch (failure) {
      setError(failure.message === 'Failed to fetch' ? 'Connection lost. Check My Reservations before retrying.' : failure.message);
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }

  return <div className="drive-paper"><div className="drive-wrap drive-page">
    <Link className="drive-back" to={tripPath(car ? '/fleet/' + slugFor(car) : '/fleet', new URLSearchParams({ pickup: start, return: end, cars: params.get('cars') || '' }))}>← Back to vehicle</Link>
    <header className="drive-page-heading"><h1>{stage === 'saved' ? 'Reservation saved.' : 'Reserve your car.'}</h1>{car && <p>{vehicleName(car)}</p>}</header>
    <FleetState {...fleet}>{car ? <div className="drive-detail">
      <section className="drive-booking" aria-label="Reservation form">
        {stage === 'saved' ? <>
          <h2>Your reservation</h2><p>Reference {booking.booking_id}</p>
          <p>Estimated total <strong>{price(booking.total_cost)}</strong></p>
          <p>{booking.otp_sent_to ? 'Open your reservation to enter the pickup code.' : 'Request a pickup code from your reservation.'}</p>
          <Link className="drive-button drive-primary" to="/reservations">View reservations</Link>
        </> : !car.availability ? <p role="alert">This car is currently unavailable. <Link to="/fleet">Browse other vehicles</Link>.</p>
        : stage === 'dates' ? <form onSubmit={event => { event.preventDefault(); setStage('review'); }}>
          <h2>Trip details</h2>
          <TripDates start={start} end={end} onStart={value => { setStart(value); if (end < value) setEnd(''); }} onEnd={setEnd} />
          <label>Estimated distance (miles)<input type="number" min="0" max="999999999" step="1" required value={distance} onChange={event => setDistance(event.target.value)} /></label>
          <button className="drive-button drive-primary">Review reservation</button>
        </form> : <>
          <h2>Review reservation</h2>
          <p>Pickup {dateLabel(start)} · Return {dateLabel(end)}</p>
          <dl className="drive-data">
            <div><dt>{days} {days === 1 ? 'day' : 'days'} × {price(car.price_per_day)}</dt><dd>{price(days * car.price_per_day)}</dd></div>
            <div><dt>{distance} mi × {price(10)}</dt><dd>{price(Number(distance) * 10)}</dd></div>
            <div><dt>Estimated total</dt><dd><strong>{price(days * car.price_per_day + Number(distance) * 10)}</strong></dd></div>
          </dl>
          {user && <p>Reserving as {user.name} · {user.email}</p>}
          <p>Pickup requires a verification code and simulated driver checks.</p>
          {error && <p className="drive-error" role="alert">{error}</p>}
          <div className="drive-actions">
            <button className="drive-button" disabled={busy} onClick={() => { setError(''); setStage('dates'); }}>Edit trip</button>
            {user && !expired ? <button className="drive-button drive-primary" disabled={busy} onClick={confirm}>{busy ? 'Saving…' : 'Confirm reservation'}</button>
              : <Link className="drive-button drive-primary" to={`/login?${loginReturn}`}>Log in to reserve</Link>}
          </div>
        </>}
      </section>
      <VehiclePhoto car={car} />
    </div> : <p>Vehicle not found. <Link to="/fleet">Return to the fleet</Link>.</p>}</FleetState>
  </div></div>;
}
