import { apiUrl } from '../api';
import { useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { setStoredAuth } from '../auth';
import { safeReturnPath } from '../bookingDraft';
export default function AuthPage({mode}){
 const signup=mode==='signup',location=useLocation(),navigate=useNavigate();
 const [fields,setFields]=useState({name:'',phone:'',email:'',password:''});
 const [show,setShow]=useState(false),[error,setError]=useState(''),[loading,setLoading]=useState(false);const pending=useRef(false);
 const returnPath=safeReturnPath(location.state?.from);
 const update=e=>setFields({...fields,[e.target.name]:e.target.value});
 const submit=async event=>{event.preventDefault();if(pending.current)return;pending.current=true;setError('');setLoading(true);
 try{const response=await fetch(apiUrl(`/api/auth/${signup?'register':'login'}/`),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(fields)});const data=await response.json();if(!response.ok||!data.success)throw new Error(data.error||'Authentication failed');setStoredAuth(data);navigate(returnPath);}
 catch(error){setError(error.message==='Failed to fetch'?'Connection unavailable. Your booking draft is preserved; please retry.':error.message);}
 finally{pending.current=false;setLoading(false);}};
 return <div className="auth-page"><aside><p className="eyebrow">AERODRIVE / YOUR JOURNEY</p><h1>{signup?'A new road.':'Welcome back.'}</h1><p>Choose your drive. Keep your plans.<br/>Continue when you’re ready.</p><span>EXPLORE FIRST. SIGN IN WHEN IT MATTERS.</span></aside><section className="auth-form"><p className="eyebrow">{signup?'CREATE YOUR ACCOUNT':'SIGN IN'}</p><h2>{signup?'Make it yours.':'Continue the journey.'}</h2><form onSubmit={submit}>{signup&&<><label htmlFor="auth-name">Full name</label><input id="auth-name" name="name" value={fields.name} onChange={update} autoComplete="name" required/><label htmlFor="auth-phone">Phone</label><input id="auth-phone" name="phone" value={fields.phone} onChange={update} autoComplete="tel" required/></>}<label htmlFor="auth-email">Email</label><input id="auth-email" name="email" type="email" value={fields.email} onChange={update} autoComplete="email" required/><label htmlFor="auth-password">Password</label><div className="password-field"><input id="auth-password" name="password" type={show?'text':'password'} value={fields.password} onChange={update} autoComplete={signup?'new-password':'current-password'} required minLength={signup?6:undefined}/><button type="button" onClick={()=>setShow(!show)} aria-label={show?'Hide password':'Show password'}>{show?'Hide':'Show'}</button></div>{error&&<p className="field-error" role="alert">{error}</p>}<button className="journey-button" type="submit" disabled={loading}>{loading?'Connecting…':signup?'Create account':'Sign in'}<ArrowUpRight size={16}/></button></form><p className="auth-switch">{signup?'Already registered?':'New to AeroDrive?'} <Link to={signup?'/login':'/signup'} state={{from:returnPath}}>{signup?'Sign in':'Create account'}</Link></p><Link className="auth-guest" to={returnPath.startsWith('/fleet')?returnPath:'/fleet'}>Skip for now — Explore as Guest →</Link><small>Guest exploration never creates an authenticated session.</small></section></div>;
}
