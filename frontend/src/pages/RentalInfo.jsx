import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiUrl } from '../api';
import { authHeaders } from '../auth';

function InformationPage({ title, children }) {
  return <div className="drive-paper"><div className="drive-wrap drive-page">
    <header className="drive-page-heading"><h1>{title}</h1></header>
    <div className="drive-booking drive-info">{children}</div>
  </div></div>;
}

export function About() {
  return <InformationPage title="About AeroDrive.">
    <p>AeroDrive brings the rental fleet, trip estimate and pickup checks into one account.</p>
    <h2>Browse at your own pace.</h2>
    <p>Compare up to three cars by daily rate, range and features. Keep track of your upcoming trips from your reservations.</p>
    <div className="drive-actions"><Link className="drive-button drive-primary" to="/fleet">Explore the fleet</Link><Link className="drive-button" to="/studio">Visit the 3D studio</Link></div>
  </InformationPage>;
}

export function Contact() {
  return <InformationPage title="Rental help.">
    <h2>Pickup and verification</h2>
    <p>Open your reservation to request or resend the pickup code and review the driver checks. Check the email address on your account if the code goes missing.</p>
    <div className="drive-actions"><Link className="drive-button drive-primary" to="/reservations">My reservations</Link><Link className="drive-button" to="/profile">My account</Link></div>
  </InformationPage>;
}

export function Profile() {
  const [state, setState] = useState({});
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    fetch(apiUrl('/api/auth/me/'), { headers: authHeaders(), signal: controller.signal })
      .then(async response => {
        if (response.status === 401) return setState({ expired: true });
        if (!response.ok) throw new Error('Account details are temporarily unavailable.');
        const data = await response.json();
        setState({ user: data.user });
      })
      .catch(error => { if (error.name !== 'AbortError') setState({ error: 'Account details are temporarily unavailable.' }); });
    return () => controller.abort();
  }, [revision]);

  return <InformationPage title="My account.">
    {state.user ? <><dl className="drive-data"><div><dt>Name</dt><dd>{state.user.name}</dd></div><div><dt>Email</dt><dd>{state.user.email}</dd></div>{state.user.phone && <div><dt>Phone</dt><dd>{state.user.phone}</dd></div>}</dl><Link className="drive-button drive-primary" to="/reservations">My reservations</Link></>
      : state.expired ? <p role="alert">Your session expired. <Link to="/login?redirect=%2Fprofile">Log in again</Link>.</p>
        : state.error ? <><p role="alert">{state.error}</p><button className="drive-button" onClick={() => { setState({}); setRevision(value => value + 1); }}>Retry</button></>
          : <p role="status">Loading account…</p>}
  </InformationPage>;
}

export function MissingPage() {
  return <InformationPage title="Page unavailable."><Link className="drive-button drive-primary" to="/">Back to AeroDrive</Link></InformationPage>;
}
