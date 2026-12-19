export const lucid = {
  name: 'Lucid Air Dream Edition',
  front: '/fleet/lucid-front.webp',
  rear: '/fleet/lucid-rear.webp',
  frunk: '/fleet/lucid-frunk.webp',
  cargoSource: 'https://evkx.net/models/lucid/air/air_dream_edition_performance/',
};

export const fleetMedia = car => car && `${car.make} ${car.model}` === lucid.name ? lucid : null;
