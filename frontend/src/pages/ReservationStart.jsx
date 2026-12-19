import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { FleetState } from '../components/RentalUI';
import { price, tripPath, useFleet, vehicleName } from '../rental';

export default function ReservationStart() {
  const fleet = useFleet();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [selected, setSelected] = useState('');
  const available = fleet.cars.filter(car => car.availability);
  const car = available.find(item => String(item.id) === selected);

  return <div className="drive-paper"><div className="drive-wrap drive-page">
    <header className="drive-page-heading"><h1>Start a reservation.</h1><p>Choose an available car to enter your dates and review the cost.</p></header>
    <FleetState {...fleet}>
      {available.length ? <section className="drive-booking" aria-label="Vehicle selection">
        <form onSubmit={event => {
          event.preventDefault();
          if (car) navigate(tripPath('/booking/' + car.id, params, { distance: params.get('distance') }));
        }}>
          <label>Rental car<select value={selected} onChange={event => setSelected(event.target.value)} required>
            <option value="">Select a car</option>
            {available.map(item => <option key={item.id} value={item.id}>{vehicleName(item)} · {price(item.price_per_day)} / day</option>)}
          </select></label>
          <button className="drive-button drive-primary">Continue to trip details</button>
        </form>
      </section> : <p role="status">No cars are currently available to reserve.</p>}
    </FleetState>
    <div className="drive-actions"><Link className="drive-button" to="/fleet">Browse the fleet</Link><Link className="drive-button" to="/reservations">My reservations</Link></div>
  </div></div>;
}
