import { lazy } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Layout from './components/layout/Layout'
const About = lazy(() => import('./pages/About'))
const BMS = lazy(() => import('./pages/BMS'))
const BookConsultation = lazy(() => import('./pages/BookConsultation'))
const Cart = lazy(() => import('./pages/Cart'))
const Contact = lazy(() => import('./pages/Contact'))
const CookiePolicy = lazy(() => import('./pages/CookiePolicy'))
const DigitalTwin = lazy(() => import('./pages/DigitalTwin'))
const Home = lazy(() => import('./pages/Home'))
const IndustryDetails = lazy(() => import('./pages/IndustryDetails'))
const IoT = lazy(() => import('./pages/IoT'))
const ManageConsultation = lazy(() => import('./pages/ManageConsultation'))
const MobileApp = lazy(() => import('./pages/MobileApp'))
const NotFound = lazy(() => import('./pages/NotFound'))
const Partners = lazy(() => import('./pages/Partners'))
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy'))
const Projects = lazy(() => import('./pages/Projects'))
const ServiceDetails = lazy(() => import('./pages/ServiceDetails'))
const Solutions = lazy(() => import('./pages/Solutions'))
const Store = lazy(() => import('./pages/Store'))
const TermsOfUse = lazy(() => import('./pages/TermsOfUse'))

/** Old project addresses (the case studies, and the project pages since taken down) lead to the Projects page. */
function LegacyProjectRedirect() {
  const { search, hash } = useLocation()
  return <Navigate to={`/projects${search}${hash}`} replace />
}

export default function App() {
  return <Routes><Route element={<Layout />}>
    <Route path="/" element={<Home />} />
    <Route path="/about" element={<About />} />
    {/* The services' own list has been taken down: its address leads to the Solutions page. Each service keeps its page below. */}
    <Route path="/services" element={<Navigate to="/solutions" replace />} />
    <Route path="/services/building-management" element={<BMS />} />
    <Route path="/services/building-management-systems" element={<Navigate to="/services/building-management" replace />} />
    <Route path="/services/iot" element={<IoT />} />
    <Route path="/services/digital-twin" element={<DigitalTwin />} />
    <Route path="/services/:serviceId" element={<ServiceDetails />} />
    <Route path="/industries/:industryId" element={<IndustryDetails />} />
    <Route path="/solutions" element={<Solutions />} />
    <Route path="/digital-twin" element={<Navigate to="/solutions#digital-twin" replace />} />
    <Route path="/projects" element={<Projects />} />
    <Route path="/projects/:id" element={<LegacyProjectRedirect />} />
    <Route path="/case-studies" element={<LegacyProjectRedirect />} />
    <Route path="/case-studies/:id" element={<LegacyProjectRedirect />} />
    <Route path="/partners" element={<Partners />} />
    <Route path="/mobile-app" element={<MobileApp />} />
    <Route path="/store" element={<Store />} />
    <Route path="/cart" element={<Cart />} />
    <Route path="/contact" element={<Contact />} />
    <Route path="/book-consultation" element={<BookConsultation />} />
    <Route path="/book-consultation/manage" element={<ManageConsultation />} />
    <Route path="/privacy-policy" element={<PrivacyPolicy />} />
    <Route path="/terms-of-use" element={<TermsOfUse />} />
    <Route path="/cookie-policy" element={<CookiePolicy />} />
    <Route path="*" element={<NotFound />} />
  </Route></Routes>
}
