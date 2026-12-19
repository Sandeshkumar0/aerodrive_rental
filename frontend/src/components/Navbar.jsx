import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, ArrowUpRight } from 'lucide-react';
import { clearStoredAuth,getStoredAuth } from '../auth';
import { apiUrl } from '../api';
export default function Navbar(){
 const [open,setOpen]=useState(false),location=useLocation(),navigate=useNavigate();const{user,refresh}=getStoredAuth();
 const logout=()=>{fetch(apiUrl('/api/auth/logout/'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({refresh})}).catch(()=>{});clearStoredAuth();navigate('/');setOpen(false);};
 const authQuery=['/login','/signup'].includes(location.pathname) ? location.search : '';
 const links=[['Fleet','/fleet'],['3D Studio','/studio'],['Reservations','/reservations'],...(user?.is_admin?[['Admin','/admin']]:[])];
 return <header className="atelier-header drive-identity"><Link to="/" className="atelier-logo" onClick={()=>setOpen(false)}><span className="atelier-monogram">A<span>/</span>D</span>AeroDrive</Link><nav className="atelier-desktop" aria-label="Main navigation">{links.map(([name,path])=><Link key={path} to={path} aria-current={location.pathname===path?'page':undefined}>{name}</Link>)}</nav><div className="atelier-account">{user?<><Link to="/profile">{user.name}</Link><button onClick={logout}>Log out</button></>:<><Link to={'/login' + authQuery}>Log in</Link><Link className="atelier-signup" to={'/signup' + authQuery}>Sign up <ArrowUpRight size={14}/></Link></>}</div><button className="atelier-menu" aria-label={open?'Close menu':'Open menu'} aria-expanded={open} aria-controls="mobile-navigation" onClick={()=>setOpen(!open)}>{open?<X/>:<Menu/>}</button>{open&&<nav id="mobile-navigation" className="atelier-mobile" aria-label="Mobile navigation">{[...links,...(user?[['My account','/profile']]:[['Log in','/login' + authQuery],['Sign up','/signup' + authQuery]])].map(([name,path])=><Link key={path} to={path} onClick={()=>setOpen(false)}>{name}<ArrowUpRight size={18}/></Link>)}{user&&<button onClick={logout}>Log out</button>}</nav>}</header>;
}
