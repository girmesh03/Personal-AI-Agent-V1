/**
 * @module pages/Landing
 * @description Public landing view assembling LandingHero, LandingFeaturesDeck,
 * LandingArchitectureShowcase, and LandingFooter inside a clean flex Container.
 */

import Container from '@mui/material/Container';
import LandingHero from '../components/landing/LandingHero.jsx';
import LandingFeaturesDeck from '../components/landing/LandingFeaturesDeck.jsx';
import LandingArchitectureShowcase from '../components/landing/LandingArchitectureShowcase.jsx';
import LandingFooter from '../components/landing/LandingFooter.jsx';

/**
 * Public platform landing page.
 *
 * @component Landing
 * @returns {JSX.Element} Full landing experience.
 */
export const Landing = () => (
  <Container
    maxWidth="lg"
    sx={{
      py: { xs: 5, sm: 7, md: 9 },
      minHeight: '100%',
      display: 'flex',
      flexDirection: 'column',
    }}
  >
    <LandingHero />
    <LandingFeaturesDeck />
    <LandingArchitectureShowcase />
    <LandingFooter />
  </Container>
);

export default Landing;
