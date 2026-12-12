const KEY='aerodrive_booking_draft';
export function readBookingDraft(){try{const value=JSON.parse(sessionStorage.getItem(KEY)||'null');return value&&typeof value==='object'?value:null;}catch{return null;}}
export function saveBookingDraft({carId,startDate,endDate,distance}){sessionStorage.setItem(KEY,JSON.stringify({carId,startDate,endDate,distance}));}
export function clearBookingDraft(){sessionStorage.removeItem(KEY);}
export function safeReturnPath(path){return typeof path==='string'&&/^\/(fleet|reservations|verify\/[^/?#]+|console\/[^/?#]+)(\?[^#]*)?$/.test(path)?path:'/fleet';}
