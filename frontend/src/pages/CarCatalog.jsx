import { apiUrl } from '../api';
import { lazy, Suspense, useRef, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar, MailCheck } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { IKImage } from 'imagekitio-react';
import { authHeaders, getStoredAuth } from '../auth';
import { readBookingDraft, saveBookingDraft, clearBookingDraft } from '../bookingDraft';

const VehicleViewer = lazy(() => import('../components/VehicleViewer'));

export default function CarCatalog() {
  const [cars, setCars] = useState([]);
  const [draft] = useState(readBookingDraft);
  const [searchParams] = useSearchParams();
  const requestedId = searchParams.get('vehicle') || draft?.carId || '';
  const [manufacturer, setManufacturer] = useState('All');
  const [fleetError, setFleetError] = useState('');
  const [confirmation, setConfirmation] = useState(null);
  const [filter, setFilter] = useState('All');
  const [detailCar, setDetailCar] = useState(null);
  const detailDialog = useRef(null);
  useEffect(() => { if (detailCar) detailDialog.current?.showModal(); else detailDialog.current?.close(); }, [detailCar]);
  const [selectedCar, setSelectedCar] = useState(null);
  const [bookingStep, setBookingStep] = useState('details');
  const [startDate, setStartDate] = useState(draft?.startDate || '');
  const [endDate, setEndDate] = useState(draft?.endDate || '');
  const [distance, setDistance] = useState(draft?.distance || 100);
  const [billAmount, setBillAmount] = useState(null);
  const [loading, setLoading] = useState(false);
  const submitting = useRef(false);
  const [bookingError, setBookingError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    fetch(apiUrl('/api/cars/'))
      .then(res => {if(!res.ok)throw new Error();return res.json();})
      .then(data => {setCars(data);const chosen=data.find(car=>String(car.id)===String(requestedId));if(chosen)setSelectedCar(chosen);})
      .catch(() => setFleetError('The fleet is unavailable. Reload this page to retry.'));
  }, [requestedId]);

  const getCurrentUser = () => {
    return getStoredAuth().user;
  };

  const beginBooking = (car) => {
    setSelectedCar(car);
    setBookingStep('details');
    setBillAmount(null);
    setBookingError('');
  };

  const handleBookingRequest = async () => {
    const user = getCurrentUser();
    if (!user) {
      saveBookingDraft({carId:selectedCar.id,startDate,endDate,distance});
      navigate('/login',{state:{from:`/fleet?vehicle=${selectedCar.id}`}});
      return;
    }

    if (submitting.current) return;
    submitting.current = true;
    setLoading(true);
    setBookingError('');
    try {
      const res = await fetch(apiUrl('/api/book-car/'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({
          car_id: selectedCar.id,
          start_date: startDate,
          end_date: endDate,
          distance: distance
        })
      });
      const data = await res.json();
      if (!res.ok) {
        setBookingError(data.error || 'Booking failed. Please try again.');
      } else {
        clearBookingDraft();
        setConfirmation(data);
        setBillAmount(data.total_cost);
        setBookingStep('success');
      }
    } catch (e) {
      console.error(e);
      setBookingError('Booking failed. Please try again.');
    } finally {
      submitting.current = false;
      setLoading(false);
    }
  };

  const filteredCars = cars.filter(c => (filter==='All'||c.type.toLowerCase().includes(filter.toLowerCase())) && (manufacturer==='All'||c.make===manufacturer));

  return (
    <div className="collection min-h-screen pt-24 pb-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
      
      <div className="mb-12 flex flex-col md:flex-row justify-between items-end gap-6">
        <div>
          <h1 className="text-5xl font-black font-display tracking-tight text-white mb-2">The collection.</h1>
          <p className="text-zinc-400">Considered design. Exceptional journeys. Explore our sample fleet.</p>
        </div>
        
        {/* Sticky Filter Bar */}
        <div className="collection-filters flex space-x-2 bg-slate-900/80 p-2 rounded-xl border border-white/5 backdrop-blur-xl">
          {['All', 'Sedan', 'SUV', 'Electric'].map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                filter === f ? 'bg-emerald-500 text-slate-950' : 'text-zinc-400 hover:text-white hover:bg-white/5'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <label className="manufacturer-filter">MANUFACTURER <select aria-label="Filter by manufacturer" value={manufacturer} onChange={e=>setManufacturer(e.target.value)}>{['All',...new Set(cars.map(c=>c.make))].map(make=><option key={make}>{make}</option>)}</select></label>
      {fleetError&&<p role="alert">{fleetError}</p>}
      <section className="featured-studio" aria-label="Ferrari design showcase">
        <div><p className="eyebrow">THE DESIGN STUDIO / 01</p><h2>Italian lines.<br/><i>Every angle.</i></h2><p>Explore a detailed Ferrari 458 Italia in three dimensions. A design showcase, separate from our bookable sample fleet.</p><button onClick={() => setDetailCar({showcase:true,make:'Ferrari',model:'458 Italia'})}>Open the 3D studio ↗</button></div>
        <Suspense fallback={<div className="vehicle-viewer">Loading the studio…</div>}><VehicleViewer/></Suspense>
      </section>
      <div className="inspiration-grid">
        {[{make:'Ferrari',model:'458 Italia',image_url:'https://images.unsplash.com/photo-1542754725-7eeb45c3ae5d?auto=format&fit=crop&w=1100&q=85',credit:'Viktor Theo',source:'https://unsplash.com/photos/7nn15fCDL4w'}, {make:'Lamborghini',model:'Aventador',image_url:'https://images.unsplash.com/photo-1658140917225-bd53664c13f6?auto=format&fit=crop&w=1100&q=85',credit:'Stephan Louis',source:'https://unsplash.com/photos/ulI87xZjL9U'}].map(c=><article key={c.make}><button onClick={()=>setDetailCar({...c,inspiration:true})}><img src={c.image_url} alt={`${c.make} ${c.model}`} loading="lazy"/><span>{c.make} <i>{c.model}</i> ↗</span></button><small>Design inspiration · Photo: <a href={c.source}>{c.credit} / Unsplash</a> · Not available to book</small></article>)}
      </div>
      <p className="eyebrow">AVAILABLE IN THE SAMPLE FLEET</p>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {filteredCars.map((car, idx) => (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.1 }}
            key={car.id}
            className="group glass-panel rounded-2xl overflow-hidden flex flex-col relative perspective-1000 tilt-card"
          >
            <div className="relative h-64 overflow-hidden bg-slate-900 transform-style-3d">
              <motion.button aria-label={`Explore ${car.make} ${car.model}`} onClick={()=>setDetailCar(car)} whileHover={{ scale: 1.05 }} transition={{ duration: 0.6 }} className="detail-trigger w-full h-full">
                <IKImage
                  src={car.image_url}
                  alt={`${car.make} ${car.model}`}
                  className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity"
                />
              </motion.button>
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 to-transparent"></div>
              <div className="absolute top-4 right-4">
                {car.availability ? (
                  <span className="bg-emerald-500/20 text-emerald-400 text-xs font-bold px-3 py-1 rounded-full border border-emerald-500/30 backdrop-blur-md">Available</span>
                ) : (
                  <span className="bg-red-500/20 text-red-400 text-xs font-bold px-3 py-1 rounded-full border border-red-500/30 backdrop-blur-md">Booked</span>
                )}
              </div>
            </div>
            
            <div className="p-6 flex flex-col flex-grow relative z-10 bg-slate-950">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-2xl font-black font-display text-white">{car.make}</h3>
                  <p className="text-zinc-400 text-lg">{car.model}</p>
                </div>
                <div className="text-right">
                  <span className="text-emerald-400 font-bold text-xl flex items-center">{car.price_per_day}</span>
                  <span className="text-zinc-500 text-sm">/day</span>
                </div>
              </div>
              
              <div className="flex gap-2 mb-6">
                <span className="bg-white/5 text-zinc-300 text-xs px-2 py-1 rounded border border-white/10">{car.type}</span>
                <span className="bg-white/5 text-zinc-300 text-xs px-2 py-1 rounded border border-white/10">{car.range_miles} mi</span>
                <span className="bg-white/5 text-zinc-300 text-xs px-2 py-1 rounded border border-white/10">{car.horsepower} HP</span>
              </div>
              
              <button className="detail-button" onClick={()=>setDetailCar(car)}>Explore this vehicle <span>↗</span></button>
              <button 
                onClick={() => car.availability && beginBooking(car)}
                disabled={!car.availability}
                className={`mt-auto w-full py-3 rounded-xl font-bold transition-all flex items-center justify-center space-x-2 ${
                  car.availability 
                    ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950' 
                    : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                }`}
              >
                <span>{car.availability ? 'Book Now' : 'Currently Unavailable'}</span>
              </button>
            </div>
          </motion.div>
        ))}
      </div>

      <dialog ref={detailDialog} className="vehicle-detail" onCancel={()=>setDetailCar(null)} onClick={e=>{if(e.target===e.currentTarget)setDetailCar(null);}}>
        {detailCar&&<><button className="detail-close" aria-label="Close vehicle details" onClick={()=>setDetailCar(null)}>Close ×</button>
        {detailCar.showcase?<Suspense fallback={<div className="vehicle-viewer">Loading 3D model…</div>}><VehicleViewer/></Suspense>:<div className="detail-image-stage"><img className="detail-photo" src={detailCar.image_url} alt={`${detailCar.make} ${detailCar.model}`}/></div>}
        <div className="detail-content"><p className="eyebrow">{detailCar.showcase?'INTERACTIVE DESIGN SHOWCASE':detailCar.inspiration?'AUTOMOTIVE INSPIRATION':'VEHICLE DETAILS'}</p><h2>{detailCar.make} <i>{detailCar.model}</i></h2>
        {detailCar.showcase?<p>Drag the model to explore its exterior and cabin from every angle. Ferrari 458 Italia by vicent091036, CC BY 4.0, via Three.js. Materials and lighting adapted. Showcase only; not a bookable rental. This asset has no separate door animation.</p>:detailCar.inspiration?<p>Real automotive photography, free under the Unsplash License. Photo by <a href={detailCar.source}>{detailCar.credit}</a>. This vehicle is inspiration and is not part of the rental inventory.</p>:<><div className="detail-specs"><div><span>DAILY RATE</span><strong>{detailCar.price_per_day}</strong></div><div><span>POWER</span><strong>{detailCar.horsepower} HP</strong></div><div><span>RANGE</span><strong>{detailCar.range_miles} mi</strong></div></div><p>{detailCar.type} · {detailCar.features}</p><p>{detailCar.availability?'Available for a sample reservation.':'Currently unavailable.'} Seating specifications are not provided by the API.</p><button disabled={!detailCar.availability} className="reserve" onClick={()=>{setDetailCar(null);beginBooking(detailCar);}}>Reserve this vehicle ↗</button></>}
        </div></>}
      </dialog>
      {/* Booking Modal */}
      <AnimatePresence>
        {selectedCar && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              className="glass-panel w-full max-w-lg rounded-3xl overflow-hidden border border-white/10"
            >
              <div className="p-8">
                <h3 className="text-3xl font-black font-display text-white mb-2">Book {selectedCar.make} {selectedCar.model}</h3>
                
                {bookingStep === 'details' && (
                  <>
                    <p className="text-zinc-400 mb-8">Select your dates to proceed.</p>
                    {!getCurrentUser()&&<p className="contract-note">Guest preview. Sign in to submit; your selected vehicle and dates will be preserved.</p>}
                    <div className="booking-summary">Daily rate: <strong>{selectedCar.price_per_day}</strong> · listed API rate. Final total and additional charges are calculated by the server after submission; no quote endpoint is available.</div>
                    <div className="space-y-6">
                      <div>
                        <label className="block text-sm font-medium text-zinc-300 mb-2" htmlFor="booking-start">Start Date</label>
                        <div className="relative">
                          <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 w-5 h-5" />
                          <input id="booking-start" type="date" value={startDate} onChange={e=>setStartDate(e.target.value)} className="w-full bg-slate-900 border border-white/10 rounded-xl py-3 pl-10 pr-4 text-white focus:outline-none focus:border-emerald-500 transition-colors" />
                        </div>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-zinc-300 mb-2" htmlFor="booking-end">End Date</label>
                        <div className="relative">
                          <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 w-5 h-5" />
                          <input id="booking-end" type="date" min={startDate} value={endDate} onChange={e=>setEndDate(e.target.value)} className="w-full bg-slate-900 border border-white/10 rounded-xl py-3 pl-10 pr-4 text-white focus:outline-none focus:border-emerald-500 transition-colors" />
                        </div>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-zinc-300 mb-2" htmlFor="booking-distance">Estimated Distance (miles)</label>
                        <input id="booking-distance" type="number" min="1" value={distance} onChange={e=>setDistance(e.target.value)} className="w-full bg-slate-900 border border-white/10 rounded-xl py-3 px-4 text-white focus:outline-none focus:border-emerald-500 transition-colors" />
                      </div>
                      <div className="flex gap-4 pt-4">
                        <button onClick={() => setSelectedCar(null)} className="flex-1 py-3 rounded-xl font-bold bg-white/5 hover:bg-white/10 text-white transition-colors">Cancel</button>
                        <button disabled={!startDate || !endDate || endDate<startDate || Number(distance)<1 || loading} onClick={handleBookingRequest} className="flex-1 py-3 rounded-xl font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                          {loading ? 'Processing...' : getCurrentUser()?'Submit reservation':'Sign in to continue'}
                        </button>
                      </div>
                      {bookingError && (
                        <div role="alert" className="mt-4 bg-red-500/10 border border-red-500/30 text-red-300 text-sm rounded-xl p-3">
                          {bookingError}
                        </div>
                      )}
                    </div>
                  </>
                )}

                {bookingStep === 'success' && (
                  <>
                    <div className="text-center py-4">
                      <MailCheck className="w-16 h-16 text-emerald-400 mx-auto mb-4" />
                      <h4 className="text-2xl font-bold text-white mb-2">Reservation created</h4>
                      <p className="text-zinc-400 mb-6">The server created your reservation. Continue with OTP and identity verification. Email delivery requires configured SMTP; this response does not confirm delivery.</p>
                      {billAmount && (
                        <div className="bg-white/5 p-4 rounded-xl border border-white/10 text-center mb-6">
                          <p className="text-zinc-400 text-sm">Server-returned total</p>
                          <p className="text-3xl font-bold text-emerald-400 flex items-center justify-center">{billAmount}</p>
                        </div>
                      )}
                      <p className="contract-note">Server duration: {confirmation?.days} day(s) · estimated distance: {confirmation?.distance} miles. Pickup and return times are not supported by this API.</p>
                      <button onClick={() => navigate(`/verify/${confirmation.booking_id}`)} className="w-full py-3 rounded-xl font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition-colors">
                        Continue to OTP verification
                      </button>
                    </div>
                  </>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
