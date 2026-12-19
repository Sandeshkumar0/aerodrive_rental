import { Outlet, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import Navbar from './Navbar';

export default function MainLayout() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    const destination = hash && document.getElementById(hash.slice(1));
    if (destination) destination.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [pathname, hash]);
  return (
    <div className="min-h-screen flex flex-col bg-slate-950 font-sans selection:bg-emerald-500/30 selection:text-emerald-200">
      <Navbar />
      <main className="site-main flex-grow flex flex-col">
        <Outlet />
      </main>
    </div>
  );
}
