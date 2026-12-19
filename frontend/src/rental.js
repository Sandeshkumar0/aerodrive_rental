import { useEffect, useState } from 'react';
import { apiUrl } from './api';
import { fleetMedia } from './fleetMedia';

export const price = new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', maximumFractionDigits: 2, minimumFractionDigits: 0,
}).format;

export const vehicleName = car => `${car.make} ${car.model}`;
export const slugFor = car => vehicleName(car).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + car.id;
export const today = () => new Date().toLocaleDateString('sv-SE');

export function useFleet() {
  const [result, setResult] = useState({ cars: [], status: 'loading' });
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    fetch(apiUrl('/api/cars/'), { signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error('Fleet request failed');
        return response.json();
      })
      .then(cars => {
        if (!Array.isArray(cars)) throw new Error('Invalid fleet response');
        if (!controller.signal.aborted) setResult({ cars, status: 'ready' });
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ cars: [], status: 'error' });
      });
    return () => controller.abort();
  }, [revision]);
  return { ...result, retry: () => {
    setResult({ cars: [], status: 'loading' });
    setRevision(value => value + 1);
  }};
}

export const compareIds = params => [...new Set((params.get('cars') || '').split(',').filter(Boolean))].slice(0, 3);
export function comparePath(ids, params) {
  return tripPath('/compare', params, { cars: ids.join(',') });
}

export const specs = [
  ['Category', car => car.type],
  ['Daily rate', car => price(car.price_per_day)],
  ['Power', car => car.horsepower ? `${car.horsepower} hp` : null],
  ['Range', car => car.range_miles ? `${car.range_miles} mi` : null],
  ['Fuel type', car => car.fuel_type || (/electric/i.test(car.type) ? 'Electric' : null)],
  ['Transmission', car => car.transmission],
  ['Seats', car => car.seats],
  ['Boot capacity', car => fleetMedia(car) ? '456 L rear · 283 L front' : car.boot_capacity],
  ['Safety features', car => Array.isArray(car.safety_features) ? car.safety_features.join(', ') : car.safety_features],
  ['Security deposit', car => car.security_deposit == null ? null : price(car.security_deposit)],
  ['Availability', car => car.availability ? 'Available' : 'Currently unavailable'],
];

export const validDate = value => /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value))
  && new Date(value).toISOString().slice(0, 10) === value;

export const dateLabel = value => new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium', timeZone: 'UTC',
}).format(new Date(value));

export const rentalDays = (start, end) => Math.max(1, (Date.parse(end) - Date.parse(start)) / 86400000);

export function tripDates(params) {
  const start = params?.get('pickup') || '';
  const end = params?.get('return') || '';
  return validDate(start) && validDate(end) && start >= today() && end >= start
    ? { start, end, days: rentalDays(start, end) } : null;
}

export function tripPath(path, params, extra = {}) {
  const query = new URLSearchParams();
  for (const key of ['pickup', 'return', 'cars']) {
    if (params?.get(key)) query.set(key, params.get(key));
  }
  for (const [key, value] of Object.entries(extra)) {
    if (value) query.set(key, value);
    else query.delete(key);
  }
  return path + (query.size ? '?' + query : '');
}

export function tripEstimate(car, params, distance = 100) {
  const dates = tripDates(params);
  if (!dates) return null;
  const rental = dates.days * Number(car.price_per_day);
  const mileage = distance * 10;
  return { ...dates, rental, distance, mileage, total: rental + mileage };
}
