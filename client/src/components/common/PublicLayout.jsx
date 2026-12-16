// client/src/components/common/PublicLayout.jsx
// Wraps every public-facing page with the site Navbar and Footer, so
// navigation is always available no matter which page you land on or
// arrive at directly (deep link, refresh, browser back/forward). Before
// this, only the homepage reliably had a working nav bar — every other
// public page (Doctors, Doctor Detail, Services, Testimonials, Booking,
// Login, Register) had no way back to the homepage except the browser's
// own back button.
import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';

export default function PublicLayout() {
  return (
    <>
      <Navbar />
      <Outlet />
      <Footer />
    </>
  );
}
