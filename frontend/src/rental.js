import { useEffect, useState } from 'react';
import { apiUrl } from './api';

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
export function comparePath(ids) {
  return ids.length ? `/compare?${new URLSearchParams({ cars: ids.join(',') })}` : '/compare';
}

export const specs = [
  ['Category', car => car.type],
  ['Daily rate', car => price(car.price_per_day)],
  ['Power', car => car.horsepower ? `${car.horsepower} hp` : null],
  ['Range', car => car.range_miles ? `${car.range_miles} mi` : null],
  ['Fuel type', car => car.fuel_type || (/electric/i.test(car.type) ? 'Electric' : null)],
  ['Transmission', car => car.transmission],
  ['Seats', car => car.seats],
  ['Boot capacity', car => car.boot_capacity],
  ['Safety features', car => Array.isArray(car.safety_features) ? car.safety_features.join(', ') : car.safety_features],
  ['Security deposit', car => car.security_deposit == null ? null : price(car.security_deposit)],
  ['Availability', car => car.availability ? 'Available' : 'Currently unavailable'],
];
