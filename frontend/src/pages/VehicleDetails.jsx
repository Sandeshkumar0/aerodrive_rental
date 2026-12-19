import { Link, useParams, useSearchParams } from 'react-router-dom';
import { FleetState } from '../components/RentalUI';
import { compareIds, comparePath, price, slugFor, specs, useFleet, vehicleName } from '../rental';

export default function VehicleDetails() {
  const { slug } = useParams();
  const [params] = useSearchParams();
  const fleet = useFleet();
  const car = fleet.cars.find(item => slugFor(item) === slug);
  const selected = compareIds(params);
  const comparison = car ? [...new Set([String(car.id), ...selected])].slice(0, 3) : [];
  const dates = new URLSearchParams([...params].filter(([key]) => ['pickup', 'return'].includes(key)));

  return <div className="drive-paper"><div className="drive-wrap drive-page">
    <Link className="drive-back" to={`/fleet${params.size ? '?' + params : ''}`}>← Back to the fleet</Link>
    <FleetState {...fleet}>{car ? <>
      <header className="drive-page-heading"><h1>{vehicleName(car)}</h1><p>{car.type}</p></header>
      <div className="drive-detail">
        <div>
          <img className="drive-detail-photo" src={car.image_url} alt={vehicleName(car)} />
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
          <p>Estimated distance is charged at {price(10)} per mile. Review your total before confirming.</p>
          {car.availability && <Link className="drive-button drive-primary" to={`/booking/${car.id}${dates.size ? '?' + dates : ''}`}>Reserve this car</Link>}
          <Link className="drive-button" to={comparePath(comparison)}>Compare vehicles</Link>
        </aside>
      </div>
    </> : <h1>Vehicle not found</h1>}</FleetState>
  </div></div>;
}
