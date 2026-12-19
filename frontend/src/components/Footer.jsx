import { Link, useLocation } from 'react-router-dom';
import { tripPath } from '../rental';

export default function Footer() {
  const { search } = useLocation();
  const linkTo = path => tripPath(path, new URLSearchParams(search));
  return <footer className="atelier-footer drive-identity delivery-footer">
    <div className="drive-wrap">
      <div className="delivery-footer-row">
        <Link to={linkTo('/')} className="footer-wordmark">AeroDrive.</Link>
        <nav aria-label="Footer navigation">
          <div><h2>Explore</h2><Link to={linkTo('/fleet')}>Fleet</Link><Link to={linkTo('/studio')}>3D Studio</Link><Link to={linkTo('/compare')}>Compare</Link></div>
          <div><h2>Help</h2><Link to={linkTo('/reservations')}>My reservations</Link><Link to="/contact">Rental help</Link><Link to="/about">About</Link></div>
        </nav>
      </div>
      <p className="delivery-disclosure">Rental prototype. Verification and monitoring are simulated.</p>
      <div className="asset-credit">
        <p>Lucid photos resized and converted to WebP. The front photo is masked in the delivery bay. <a href="https://commons.wikimedia.org/wiki/File:2022_Lucid_Air_Dream_Edition_(white)_front.jpg">Front</a> and <a href="https://commons.wikimedia.org/wiki/File:2022_Lucid_Air_Dream_Edition_(white)_rear.jpg">rear</a> by DestinationFearFan. <a href="https://commons.wikimedia.org/wiki/File:Lucid_Air_Dream_edition,_IAA_Open_Space_2023,_Munich_(P1120054).jpg">Front trunk</a> by Matti Blume. <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.</p>
        <p>Ferrari 458 Italia model by <a href="https://sketchfab.com/models/57bf6cc56931426e87494f554df1dab6">vicent091036</a> via Three.js. Materials and lighting adapted. <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.</p>
      </div>
    </div>
  </footer>;
}
