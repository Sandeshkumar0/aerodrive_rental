import { Link, useSearchParams } from 'react-router-dom';
import { FleetState, VehiclePhoto } from '../components/RentalUI';
import { compareIds, dateLabel, price, slugFor, specs, tripDates, tripEstimate, tripPath, useFleet, vehicleName } from '../rental';

export default function Compare() {
  const fleet = useFleet();
  const [params, setParams] = useSearchParams();
  const ids = compareIds(params);
  const cars = ids.map(id => fleet.cars.find(car => String(car.id) === id)).filter(Boolean);

  const trip = tripDates(params);
  const rows = trip ? [
    ['Estimated trip total (100 mi)', car => {
      const estimate = tripEstimate(car, params);
      return estimate ? price(estimate.total) : null;
    }], ...specs,
  ] : specs;

  return <div className="drive-paper"><div className="drive-wrap drive-page">
    <Link className="drive-back" to={`/fleet${params.size ? '?' + params : ''}`}>← Back to the fleet</Link>
    <header className="drive-page-heading"><h1>Compare vehicles.</h1><p>Choose up to three cars to see their rates and specifications side by side.</p></header>
    {trip && <p className="drive-trip-note">{dateLabel(trip.start)} – {dateLabel(trip.end)} · Estimates include 100 mi.</p>}
    <FleetState {...fleet}>
      <div className="drive-toolbar">
        {[0, 1, 2].map(index => <label key={index}>Vehicle {index + 1}
          <select value={ids[index] || ''} disabled={index > ids.length} onChange={event => {
            const next = [...ids];
            if (event.target.value) next[index] = event.target.value;
            else next.splice(index, 1);
            setParams(new URLSearchParams(tripPath('', params, { cars: next.join(',') })));
          }}>
            <option value="">Select a vehicle</option>
            {fleet.cars.filter(car => !ids.includes(String(car.id)) || ids[index] === String(car.id))
              .map(car => <option key={car.id} value={car.id}>{vehicleName(car)}</option>)}
          </select>
        </label>)}
      </div>
      {cars.length > 0 && <div className="drive-comparison" tabIndex={0} role="region" aria-label="Vehicle comparison">
        <table>
          <thead><tr><th scope="col">Specification</th>{cars.map(car => <th key={car.id} scope="col"><VehiclePhoto car={car} lazy /><Link to={`/fleet/${slugFor(car)}?${params}`}>{vehicleName(car)}</Link></th>)}</tr></thead>
          <tbody>{rows.map(([label, read]) => {
            const values = cars.map(car => read(car) ?? 'Not listed');
            return <tr className={new Set(values).size > 1 ? 'drive-different' : undefined} key={label}><th scope="row">{label}</th>{values.map((value, index) => <td key={cars[index].id}>{value}</td>)}</tr>;
          })}</tbody>
        </table>
      </div>}
    </FleetState>
  </div></div>;
}
