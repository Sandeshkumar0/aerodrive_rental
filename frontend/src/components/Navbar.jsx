import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { clearStoredAuth, getStoredAuth } from '../auth';
import { apiUrl } from '../api';
import { tripPath } from '../rental';

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, refresh } = getStoredAuth();
  const params = new URLSearchParams(location.search);
  const linkTo = path => tripPath(path, params);
  const authQuery = ['/login', '/signup'].includes(location.pathname) ? location.search
    : '?' + new URLSearchParams({ redirect: location.pathname + location.search + location.hash });
  const links = [['Fleet', '/fleet'], ['3D Studio', '/studio'], ['Compare', '/compare'], ['Reserve', '/booking'], ['My reservations', '/reservations'], ['About', '/about']];
  if (user?.is_admin) links.push(['Admin', '/admin']);

  function logout() {
    fetch(apiUrl('/api/auth/logout/'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh }) }).catch(() => {});
    clearStoredAuth();
    navigate(linkTo('/'));
    setOpen(false);
  }

  function navLink([label, path]) {
    return <Link key={path} to={linkTo(path)} aria-current={location.pathname === path ? 'page' : undefined} onClick={() => setOpen(false)}>{label}</Link>;
  }

  const account = user ? <><Link to="/profile" onClick={() => setOpen(false)}>{user.name}</Link><button type="button" onClick={logout}>Log out</button></>
    : <><Link to={'/login' + authQuery} onClick={() => setOpen(false)}>Log in</Link><Link to={'/signup' + authQuery} onClick={() => setOpen(false)}>Sign up</Link></>;

  return <header className="atelier-header drive-identity delivery-header">
    <div className="drive-wrap delivery-header-row">
      <Link to={linkTo('/')} className="atelier-logo" onClick={() => setOpen(false)}><span className="atelier-monogram" aria-hidden="true">A<span>/</span>D</span>AeroDrive</Link>
      <nav className="atelier-desktop" aria-label="Main navigation">{links.map(navLink)}</nav>
      <div className="atelier-account">{account}</div>
      <Link className="delivery-reservations" to={linkTo('/booking')} onClick={() => setOpen(false)}>Reserve</Link>
      <button type="button" className="atelier-menu" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="mobile-navigation" onClick={() => setOpen(value => !value)}>{open ? <X /> : <Menu />}</button>
    </div>
    <nav hidden={!open} id="mobile-navigation" className="atelier-mobile" aria-label="Mobile navigation">{links.filter(([, path]) => path !== '/booking').map(navLink)}{account}</nav>
  </header>;
}
