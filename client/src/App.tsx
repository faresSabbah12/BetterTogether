import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { PageFallback, RequireAdmin, RequireAuth } from '@/components/auth/commonRouters';
import { Layout } from '@/components/layout/Layout';
import { ThemeProvider } from '@/components/theme/ThemeProvider';
import { LanguageProvider } from '@/i18n';
import Home from '@/pages/Home';

/**
 * Only the homepage ships in the initial bundle; every other page is split out,
 * which keeps first load fast on mobile connections.
 */
const Journey = lazy(() => import('@/pages/Journey'));
const Symptoms = lazy(() => import('@/pages/Symptoms'));
const Management = lazy(() => import('@/pages/Management'));
const HusbandRole = lazy(() => import('@/pages/HusbandRole'));
const Activities = lazy(() => import('@/pages/Activities'));
const Resources = lazy(() => import('@/pages/Resources'));
const Stories = lazy(() => import('@/pages/Stories'));
const Faq = lazy(() => import('@/pages/Faq'));
const Myths = lazy(() => import('@/pages/Myths'));
const Tracker = lazy(() => import('@/pages/Tracker'));
const About = lazy(() => import('@/pages/About'));
const Contact = lazy(() => import('@/pages/Contact'));
const Legal = lazy(() => import('@/pages/Legal'));
const Profile = lazy(() => import('@/pages/Profile'));
const Admin = lazy(() => import('@/pages/Admin'));
const AdminRequests = lazy(() => import('@/pages/AdminRequests'));
const AdminStories = lazy(() => import('@/pages/AdminStories'));
const NotFound = lazy(() => import('@/pages/NotFound'));

function App() {
  return (
    <LanguageProvider>
      <ThemeProvider>
        <BrowserRouter>
          <Suspense fallback={<PageFallback />}>
            <Routes>
              <Route element={<Layout />}>
                <Route index element={<Home />} />
                <Route path="journey" element={<Journey />} />
                <Route path="symptoms" element={<Symptoms />} />
                <Route path="management" element={<Management />} />
                <Route path="husband" element={<HusbandRole />} />
                <Route path="activities" element={<Activities />} />
                <Route path="resources" element={<Resources />} />
                <Route path="stories" element={<Stories />} />
                <Route path="faq" element={<Faq />} />
                <Route path="myths" element={<Myths />} />
                <Route path="about" element={<About />} />
                <Route path="contact" element={<Contact />} />
                <Route path="privacy" element={<Legal page="privacy" />} />
                <Route path="accessibility" element={<Legal page="accessibility" />} />
                <Route path="disclaimer" element={<Legal page="disclaimer" />} />
                <Route element={<RequireAuth />}>
                  <Route path="tracker" element={<Tracker />} />
                  <Route path="profile" element={<Profile />} />
                  <Route path="profile/edit" element={<Profile />} />
                </Route>
                <Route element={<RequireAdmin />}>
                  <Route path="admin" element={<Admin />} />
                  <Route path="admin/requests" element={<AdminRequests />} />
                  <Route path="admin/stories" element={<AdminStories />} />
                </Route>
                <Route path="*" element={<NotFound />} />
              </Route>
            </Routes>
          </Suspense>
        </BrowserRouter>
      </ThemeProvider>
    </LanguageProvider>
  );
}

export default App;
