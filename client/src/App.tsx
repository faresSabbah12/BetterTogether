import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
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
const NotFound = lazy(() => import('@/pages/NotFound'));

/** Three quiet dots, held back 300ms so a fast load never flashes them. */
function PageFallback() {
  return (
    <div
      className="container-page flex animate-fade-in justify-center gap-1.5 py-32 [animation-delay:300ms]"
      aria-busy="true"
    >
      {[0, 150, 300].map((delay) => (
        <span
          key={delay}
          className="size-2 animate-noor-typing rounded-full bg-primary/60"
          style={{ animationDelay: `${delay}ms` }}
        />
      ))}
    </div>
  );
}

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
                <Route path="tracker" element={<Tracker />} />
                <Route path="about" element={<About />} />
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
