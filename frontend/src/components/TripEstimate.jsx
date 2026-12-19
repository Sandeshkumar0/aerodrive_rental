import { dateLabel, price, tripEstimate } from '../rental';

export function PriceEstimate({ car, params }) {
  const estimate = tripEstimate(car, params);
  if (!estimate) return null;
  const { days, distance, rental, mileage, total, start, end } = estimate;
  return <div className="trip-estimate">
    <p><strong>{price(total)}</strong> estimated trip total</p>
    <p>{dateLabel(start)} – {dateLabel(end)}</p>
    <details>
      <summary>Price breakdown</summary>
      <dl className="drive-data">
        <div><dt>{days} {days === 1 ? 'day' : 'days'} × {price(car.price_per_day)}</dt><dd>{price(rental)}</dd></div>
        <div><dt>{distance} mi × {price(10)}</dt><dd>{price(mileage)}</dd></div>
      </dl>
      <p>Adjust your estimated mileage when you reserve.</p>
    </details>
  </div>;
}
