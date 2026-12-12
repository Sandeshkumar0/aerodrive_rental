import { apiUrl } from '../api';
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Camera, FileText, Fingerprint, KeySquare, Loader2, Navigation, ShieldCheck, Upload } from 'lucide-react';
import { IKImage } from 'imagekitio-react';
import { useNavigate, useParams } from 'react-router-dom';
import { authHeaders } from '../auth';
import OTPInput from '../components/verification/OTPInput';

const FACE_API_CDN = 'https://unpkg.com/face-api.js@0.22.2/dist/face-api.min.js';
const FACE_API_MODELS_PATH = '/models';

const loadScript = (src) => new Promise((resolve, reject) => {
  const existing = document.querySelector(`script[src="${src}"]`);
  if (existing) return resolve();
  const script = document.createElement('script');
  script.src = src;
  script.async = true;
  script.onload = () => resolve();
  script.onerror = (e) => reject(e);
  document.body.appendChild(script);
});

export default function Verification() {
  const { bookingId } = useParams();
  const [step, setStep] = useState(1);
  const [otp, setOtp] = useState('');
  const [licenseUrl, setLicenseUrl] = useState('');
  const [selfieUrl, setSelfieUrl] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [matchResult, setMatchResult] = useState(null);
  const [error, setError] = useState('');
  const [faceApiReady, setFaceApiReady] = useState(false);
  const [facePrecheck, setFacePrecheck] = useState(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [consent,setConsent] = useState(false);
  const [cameraReady,setCameraReady] = useState(false);
  const [cameraError,setCameraError] = useState('');
  const [expiresAt,setExpiresAt] = useState(null);
  const [now,setNow] = useState(Date.now);
  useEffect(()=>{const controller=new AbortController();fetch(apiUrl(`/api/booking/${bookingId}/`),{headers:authHeaders(),signal:controller.signal}).then(r=>{if(!r.ok)throw new Error();return r.json();}).then(data=>{if(data.booking_otp_expires_at)setExpiresAt(Date.parse(data.booking_otp_expires_at));}).catch(()=>{});const timer=setInterval(()=>setNow(Date.now()),1000);return()=>{controller.abort();clearInterval(timer);};},[bookingId]);
  useEffect(()=>()=>{streamRef.current?.getTracks().forEach(track=>track.stop());},[]);
  const startCamera = async () => {
    if(!consent)return;
    setCameraError('');setSelfieUrl('');setCameraReady(false);
    if(!navigator.mediaDevices?.getUserMedia){setCameraError('Camera unavailable. Use a supported browser over HTTPS.');return;}
    try{const stream=await navigator.mediaDevices.getUserMedia({video:true});streamRef.current?.getTracks().forEach(track=>track.stop());streamRef.current=stream;if(videoRef.current){videoRef.current.srcObject=stream;setCameraReady(true);}else{stream.getTracks().forEach(track=>track.stop());}}
    catch{setCameraError('Camera access was not granted. You can retry after checking your browser permissions.');}
  };

  const navigate = useNavigate();

  useEffect(() => {
    // Best-effort face-api.js load; degrade gracefully if CDN/models missing.
    const init = async () => {
      try {
        await loadScript(FACE_API_CDN);
        const api = window.faceapi;
        if (!api) return;

        // Models must exist in /public/models. If they don't, this will throw.
        await api.nets.tinyFaceDetector.loadFromUri(FACE_API_MODELS_PATH);
        await api.nets.faceLandmark68Net.loadFromUri(FACE_API_MODELS_PATH);
        await api.nets.faceRecognitionNet.loadFromUri(FACE_API_MODELS_PATH);
        setFaceApiReady(true);
      } catch {
        setFaceApiReady(false);
      }
    };

    init();
  }, []);

  const verifyOtp = async () => {
    setIsScanning(true);
    setError('');
    try {
      const res = await fetch(apiUrl('/api/verify-otp/'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({ booking_id: bookingId, otp, action: 'confirm_booking' })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'OTP verification failed');
      } else {
        setStep(2);
      }
    } catch {
      setError('Could not verify OTP.');
    }
    setIsScanning(false);
  };

  const uploadLicense = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg','image/png'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setError('Choose a JPEG or PNG image up to 5 MiB.'); return;
    }
    setIsScanning(true); setError('');
    try {
      const image = await new Promise((resolve,reject)=>{
        const reader = new FileReader(); reader.onload=()=>resolve(reader.result); reader.onerror=reject; reader.readAsDataURL(file);
      });
      const response = await fetch(apiUrl('/api/imagekit/upload/'), {method:'POST',headers:{'Content-Type':'application/json',...authHeaders()},body:JSON.stringify({image_b64:image})});
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Upload failed. Please retry.');
      setLicenseUrl(data.url);
    } catch(error) { setError(error.message || 'Upload failed. Please retry.'); }
    finally { setIsScanning(false); }
  };

  const captureSelfie = async () => {
    if(!consent||!videoRef.current?.videoWidth){setError('Enable the camera and wait for a live preview before capture.');return;}
    setIsScanning(true);
    setError('');

    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 480;
    const ctx = canvas.getContext('2d');
    if (videoRef.current) {
      ctx.drawImage(videoRef.current, 0, 0, 640, 480);
    }
    const imageB64 = canvas.toDataURL('image/jpeg', 0.85);

    try {
      const res = await fetch(apiUrl('/api/imagekit/upload/'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({
          image_b64: imageB64,
          folder: '/aerodrive/selfies',
          file_name: `${bookingId}-driver-selfie.jpg`
        })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Selfie upload failed');
      } else {
        setSelfieUrl(data.url);
        streamRef.current?.getTracks().forEach(track=>track.stop());
        setCameraReady(false);
      }
    } catch {
      setError('Could not upload selfie.');
    }
    setIsScanning(false);
  };

  const runFacePrecheck = async () => {
    setFacePrecheck(null);
    if (!faceApiReady || !licenseUrl || !selfieUrl) return;

    try {
      const api = window.faceapi;
      if (!api) return;

      const detectorOptions = new api.TinyFaceDetectorOptions({ inputSize: 416, scoreThreshold: 0.5 });

      const licenseImg = await api.fetchImage(licenseUrl);
      const selfieImg = await api.fetchImage(selfieUrl);

      const lic = await api
        .detectSingleFace(licenseImg, detectorOptions)
        .withFaceLandmarks()
        .withFaceDescriptor();

      const sel = await api
        .detectSingleFace(selfieImg, detectorOptions)
        .withFaceLandmarks()
        .withFaceDescriptor();

      if (!lic || !sel) {
        setFacePrecheck({ ok: false, message: 'Face not detected in one of the images (pre-check).' });
        return;
      }

      const distance = api.euclideanDistance(lic.descriptor, sel.descriptor);
      // Very rough mapping to a %; NOT authoritative.
      const roughSimilarity = Math.max(0, Math.min(100, Math.round((1 - distance) * 100)));

      setFacePrecheck({
        ok: true,
        faceDetected: true,
        distance: Number(distance.toFixed(4)),
        similarity: roughSimilarity,
        message: `Face detected (pre-check). Rough similarity: ${roughSimilarity}% (not authoritative).`,
      });
    } catch {
      // Don't block the flow.
      setFacePrecheck({ ok: false, message: 'Face pre-check unavailable (models missing or blocked).' });
    }
  };

  const verifyIdentity = async () => {
    setIsScanning(true);
    setError('');

    // Best-effort browser pre-check; never blocks backend verification.
    await runFacePrecheck();

    try {
      const res = await fetch(apiUrl('/api/verify-documents/'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({
          booking_id: bookingId,
          license_url: licenseUrl,
          selfie_url: selfieUrl,
          otp
        })
      });
      const data = await res.json();
      setMatchResult(data);
      if (data.verified) setStep(3);
      if (!res.ok) setError(data.error || 'Identity verification failed');
    } catch {
      setError('Could not verify identity.');
    }
    setIsScanning(false);
  };

  return (
    <div className="min-h-screen pt-24 pb-20 px-4 flex items-center justify-center relative overflow-hidden">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-emerald-500/10 rounded-full blur-[120px] pointer-events-none"></div>
      
      <div className="w-full max-w-4xl relative z-10">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-black font-display text-white mb-2">Your next step.</h1>
          <p className="text-zinc-400">OTP first. Then consent, sample document upload, and a driver photo. Identity matching is simulated.</p>
        </div>

        <div className="flex justify-center mb-12">
          <div className="flex items-center space-x-4">
            {[
              { num: 1, icon: KeySquare },
              { num: 2, icon: FileText },
              { num: 3, icon: ShieldCheck }
            ].map(s => (
              <div key={s.num} className="flex items-center">
                <div className={`flex items-center justify-center w-12 h-12 rounded-full border-2 ${
                  step >= s.num ? 'border-emerald-500 bg-emerald-500/20 text-emerald-400' : 'border-white/10 bg-slate-900 text-zinc-500'
                } transition-colors`}>
                  <s.icon className="w-5 h-5" />
                </div>
                {s.num < 3 && (
                  <div className={`w-16 h-1 rounded-full mx-2 ${step > s.num ? 'bg-emerald-500' : 'bg-white/10'}`}></div>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="glass-panel p-8 rounded-3xl border border-white/10 relative overflow-hidden">
          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div
                key="otp"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6 text-center"
              >
                <div className="w-20 h-20 bg-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center mx-auto">
                  <KeySquare className="w-10 h-10" />
                </div>
                <h3 className="text-2xl font-bold text-white">Enter Email OTP</h3>
                <p className="text-zinc-400">Use the 6-digit code sent when you booked this vehicle.</p>
                <OTPInput value={otp} onChange={setOtp} disabled={isScanning}/>
                <p className="contract-note" role="status">{Number.isFinite(expiresAt)?`Server code expiry: ${Math.max(0,Math.floor((expiresAt-now)/1000))} seconds remaining (local clock estimate).`:'Code validity is checked by the server. Expiry timing is unavailable.'} No booking-OTP resend endpoint is available.</p>
                <p className="contract-note">If email delivery is not configured, contact the demo administrator. Creating a booking does not confirm that an email was delivered.</p>
                {error && <div role="alert" className="bg-red-500/10 border border-red-500/30 text-red-300 text-sm rounded-xl p-3 max-w-xs mx-auto">{error}</div>}
                <button onClick={verifyOtp} disabled={isScanning || !/^\d{6}$/.test(otp)} className="w-full max-w-xs mx-auto py-4 rounded-xl font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition-colors flex justify-center items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed">
                  {isScanning ? <Loader2 className="w-6 h-6 animate-spin" /> : <><Fingerprint className="w-5 h-5" /><span>Verify OTP</span></>}
                </button>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="docs"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <div className="consent-panel"><strong>Capture with your permission</strong><p>Matching is simulated. Use sample documents only. Captured images are sent to the configured ImageKit storage through the existing API and may be retained there. No raw images are stored in your browser’s localStorage.</p><label><input type="checkbox" checked={consent} onChange={event=>{setConsent(event.target.checked);if(!event.target.checked){streamRef.current?.getTracks().forEach(track=>track.stop());setCameraReady(false);}}}/>I consent to this demonstration capture and upload.</label><p>Face the camera, keep your face inside the guide, and use even front lighting.</p></div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
                  <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
                    <h3 className="text-xl font-bold text-white mb-4 flex items-center"><Upload className="w-5 h-5 mr-2 text-emerald-400" /> Driver License</h3>
                    {licenseUrl ? (
                      <IKImage src={licenseUrl} alt="Driver license" className="w-full h-64 object-cover rounded-xl mb-4 border border-white/10" />
                    ) : (
                      <div className="w-full h-64 rounded-xl mb-4 border border-white/10 bg-slate-900 flex items-center justify-center text-zinc-500">No license uploaded</div>
                    )}
                    <input type="file" accept="image/jpeg,image/png" aria-label="Upload driver license" disabled={isScanning||!consent} onChange={uploadLicense}/>
                    <p className="text-sm mt-2">JPEG or PNG · up to 5 MiB · sample documents only</p>
                  </div>

                  <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
                    <h3 className="text-xl font-bold text-white mb-4 flex items-center"><Camera className="w-5 h-5 mr-2 text-emerald-400" /> Current Driver</h3>
                    <div className="video-surface relative w-full h-64 bg-black rounded-xl overflow-hidden mb-4 border border-white/10">
                      {selfieUrl ? (
                        <IKImage src={selfieUrl} alt="Current driver" className="w-full h-full object-cover" />
                      ) : (
                        <><video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover"></video><div className="camera-guide"/></>
                      )}
                    </div>
                    {cameraError&&<p role="alert" className="field-error">{cameraError}</p>}
                    <button onClick={startCamera} disabled={!consent||isScanning} className="journey-button">{selfieUrl?'Retake photo':'Enable camera'}</button>
                    <button disabled={!consent||!cameraReady||isScanning} onClick={captureSelfie} className="w-full py-3 rounded-xl font-bold bg-white/5 hover:bg-white/10 text-white transition-colors flex justify-center items-center space-x-2">
                      {isScanning ? <Loader2 className="w-5 h-5 animate-spin" /> : <><Camera className="w-5 h-5" /><span>Capture photo</span></>}
                    </button>
                  </div>
                </div>

                {!faceApiReady && (
                  <div className="text-xs text-zinc-500 mb-4">
                    Face pre-check unavailable (face-api.js models not loaded). Backend verification will still work.
                  </div>
                )}

                {facePrecheck && (
                  <div className={`text-sm rounded-xl p-3 mb-6 border ${facePrecheck.ok ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200' : 'bg-white/5 border-white/10 text-zinc-300'}`}>
                    {facePrecheck.message}
                  </div>
                )}

                {error && <div role="alert" className="bg-red-500/10 border border-red-500/30 text-red-300 text-sm rounded-xl p-3 mb-6">{error}</div>}
                {matchResult && !matchResult.verified && <div role="alert" className="bg-red-500/10 border border-red-500/30 text-red-300 text-sm rounded-xl p-3 mb-6">Match failed. Confidence: {matchResult.confidence}%</div>}
                <button onClick={verifyIdentity} disabled={!consent || !licenseUrl || !selfieUrl || isScanning} className="w-full py-4 rounded-xl font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition-colors flex justify-center items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed">
                  {isScanning ? <Loader2 className="w-6 h-6 animate-spin" /> : <><ShieldCheck className="w-5 h-5" /><span>Verify Identity</span></>}
                </button>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div
                key="done"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6 text-center"
              >
                <div className="w-20 h-20 bg-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center mx-auto">
                  <ShieldCheck className="w-10 h-10" />
                </div>
                <h3 className="text-3xl font-black text-white">The server activated your rental</h3>
                <p className="text-emerald-400 font-mono">SIMULATED MATCH SCORE: {matchResult?.confidence}%</p>
                <button onClick={() => navigate(`/console/${bookingId}`)} className="w-full max-w-sm mx-auto py-4 rounded-xl font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition-colors flex justify-center items-center space-x-2">
                  <Navigation className="w-5 h-5" />
                  <span>Open Driver Console</span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
