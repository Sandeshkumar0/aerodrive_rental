import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, ArrowUpRight } from 'lucide-react';
import { clearStoredAuth,getStoredAuth } from '../auth';
import { apiUrl } from '../api';
export default function Navbar(){
 const [open,setOpen]=useState(false),location=useLocation(),navigate=useNavigate();const{user,refresh}=getStoredAuth();
 const logout=()=>{fetch(apiUrl('/api/auth/logout/'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({refresh})}).catch(()=>{});clearStoredAuth();navigate('/');setOpen(false);};
 const links=[['Fleet','/fleet'],['How it works','/#chapter-2'],['Rental info','/#chapter-5'],['Reservations','/reservations'],...(user?.is_admin?[['Admin','/admin']]:[])];
 return <header className="atelier-header"><Link to="/" className="atelier-logo" onClick={()=>setOpen(false)}><span className="atelier-monogram">A<span>/</span>D</span>AeroDrive<small>MOTION, CONSIDERED.</small></Link><nav className="atelier-desktop" aria-label="Main navigation">{links.map(([name,path])=><Link key={path} to={path} aria-current={location.pathname===path?'page':undefined}>{name}</Link>)}</nav><div className="atelier-account">{user?<><span>{user.name}</span><button onClick={logout}>Log out</button></>:<><Link to="/login">Sign in</Link><Link className="atelier-signup" to="/signup">Book a car <ArrowUpRight size={14}/></Link></>}</div><button className="atelier-menu" aria-label={open?'Close menu':'Open menu'} aria-expanded={open} aria-controls="mobile-navigation" onClick={()=>setOpen(!open)}>{open?<X/>:<Menu/>}</button>{open&&<nav id="mobile-navigation" className="atelier-mobile" aria-label="Mobile navigation">{[...links,...(!user?[['Sign in','/login'],['Sign up','/signup']]:[])].map(([name,path])=><Link key={path} to={path} onClick={()=>setOpen(false)}>{name}<ArrowUpRight size={18}/></Link>)}{user&&<button onClick={logout}>Log out</button>}</nav>}</header>;
}
