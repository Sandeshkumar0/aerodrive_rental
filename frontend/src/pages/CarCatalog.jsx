import { Link, useSearchParams } from 'react-router-dom';
import { FleetState, TripSearch, VehicleCard } from '../components/RentalUI';
import { fleetMedia } from '../fleetMedia';
import { compareIds, comparePath, dateLabel, specs, tripDates, useFleet } from '../rental';

export default function CarCatalog() {
  const fleet = useFleet();
  const [params, setParams] = useSearchParams();
  const selected = compareIds(params);
  const type = params.get('category') || '';
  const maxPrice = params.get('price') || '';
  const available = params.get('available') === '1';
  const fuel = params.get('fuel') || '';
  const fuelFor = specs.find(([key]) => key === 'Fuel type')[1];
  const fuels = [...new Set(fleet.cars.map(fuelFor).filter(Boolean))].sort();
  const optionalFilters = [['transmission', 'Transmission'], ['seats', 'Seats']].map(([key, label]) => ({
    key, label, options: [...new Set(fleet.cars.map(car => car[key]).filter(Boolean).map(String))].sort(),
  })).filter(filter => filter.options.length);
  const cars = fleet.cars.filter(car => (!type || car.type === type)
    && (!maxPrice || car.price_per_day <= Number(maxPrice)) && (!available || car.availability)
    && (!fuel || fuelFor(car) === fuel)
    && optionalFilters.every(({ key }) => !params.get(key) || String(car[key]) === params.get(key)))
    .sort((first, second) => Number(Boolean(fleetMedia(second))) - Number(Boolean(fleetMedia(first)));
  const categories = [...new Set(fleet.cars.map(car => car.type))].sort();
  const trip = tripDates(params);
  const dates = new URLSearchParams([...params].filter(([key]) => ['pickup', 'return', 'cars'].includes(key)));
  function update(key, value) {
    setParams(current => {
      const next = new URLSearchParams(current);
      if (value) next.set(key, value);
      else next.delete(key);
      return next;
    }, { replace: true });
  }
  function toggle(id) {
    const ids = selected.includes(id) ? selected.filter(item => item !== id) : [...selected, id].slice(0, 3);
    update('cars', ids.join(','));
  }

  return <div className="drive-paper"><div className="drive-wrap drive-page">
    <header className="drive-page-heading"><h1>The fleet.</h1><p>Compare daily rates and choose a car for your trip.</p></header>
    <TripSearch id="fleet-dates" key={dates.get('pickup') + ':' + dates.get('return')} params={params} onSubmit={next => { next.set('available', '1'); setParams(next); }} />
    {trip && <p className="drive-trip-note">{dateLabel(trip.start)} – {dateLabel(trip.end)}. Availability is current inventory status.</p>}
    <div className="drive-toolbar">
      <label>Category<select value={type} onChange={event => update('category', event.target.value)}><option value="">All categories</option>{categories.map(item => <option key={item}>{item}</option>)}</select></label>
      <label>Fuel type<select value={fuel} onChange={event => update('fuel', event.target.value)}><option value="">All fuel types</option>{fuels.map(item => <option key={item}>{item}</option>)}</select></label>
      <label>Max rate per day<input type="number" min="0" value={maxPrice} placeholder="Any price" onChange={event => update('price', event.target.value)} /></label>
      <label className="drive-check"><input type="checkbox" checked={available} onChange={event => update('available', event.target.checked ? '1' : '')} /> Available only</label>
      {optionalFilters.map(({ key, label, options }) => <label key={key}>{label}<select value={params.get(key) || ''} onChange={event => update(key, event.target.value)}><option value="">Any</option>{options.map(value => <option key={value}>{value}</option>)}</select></label>)}
    </div>
    <FleetState {...fleet}>
      <div className="drive-results">
        <p role="status">{cars.length} {cars.length === 1 ? 'vehicle' : 'vehicles'}</p>
        <Link className="drive-button" to={comparePath(selected, params)}>Compare vehicles ({selected.length}/3)</Link>
      </div>
      {cars.length ? <div className="drive-grid">{cars.map(car => {
        const id = String(car.id);
        const active = selected.includes(id);
        return <VehicleCard key={id} car={car} search={dates.size ? '?' + dates : ''} compare={
          <button className="drive-text-button" aria-label={`Compare ${car.make} ${car.model}`} aria-pressed={active}
            disabled={!active && selected.length >= 3} onClick={() => toggle(id)}>{active ? 'Selected' : 'Compare'}</button>
        } />;
      })}</div> : <div><p>No vehicles match these filters.</p><button className="drive-button" onClick={() => document.querySelector('#fleet-dates input')?.focus()}>Change dates</button><button className="drive-button" onClick={() => setParams(dates)}>Clear filters</button></div>}
    </FleetState>
  </div></div>;
}
