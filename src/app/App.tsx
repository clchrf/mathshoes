import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom';
import { SettingsProvider } from '../features/settings/SettingsContext';
import { SpeechProvider } from '../components/speech/SpeechProvider';
import { ProgressProvider } from '../features/progress/ProgressContext';
import { Layout } from './Layout';
import { HomePage } from '../features/onboarding/HomePage';
import { ExplorePage } from '../features/assessment/ExplorePage';
import { LessonPage } from '../features/learning/LessonPage';
import { PlaygroundPage } from '../features/playground/PlaygroundPage';
import { TownPage } from '../features/town/TownPage';
import { NotFoundPage } from './NotFoundPage';
import { StudioPage } from './studio/StudioPage';
import { ActivityPage } from '../features/world/ActivityPage';
import { PlacePage } from '../features/world/PlacePage';
import { TodayPage } from '../features/world/TodayPage';
import { TheaterPage } from '../features/theater/TheaterPage';

// The grown-ups' area is its own chunk: children never download it unless
// someone opens 大人.
const GrownupsRoutes = lazy(() => import('../features/grownups/GrownupsRoutes').then((m) => ({ default: m.GrownupsRoutes })));

/**
 * Old addresses keep working (ARCHITECTURE_V2 §2): `:name` in `to` is filled
 * from the old route's params; the query string and hash are kept.
 */
function Moved({ to }: { to: string }) {
  const params = useParams();
  const { search, hash } = useLocation();
  const pathname = to.replace(/:(\w+)/g, (_, k: string) => encodeURIComponent(params[k] ?? ''));
  return <Navigate to={{ pathname, search, hash }} replace />;
}

export function App() {
  return (
    <SettingsProvider>
      <SpeechProvider>
        <ProgressProvider>
          <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
            <Routes>
              <Route path="studio" element={<StudioPage />} />
              <Route path="studio/:sectionId" element={<StudioPage />} />
              <Route element={<Layout />}>
                {/* the child's world */}
                <Route index element={<HomePage />} />
                <Route path="today" element={<TodayPage />} />
                <Route path="place/:placeId" element={<PlacePage />} />
                <Route path="explore" element={<ExplorePage />} />
                <Route path="go/:activityId" element={<ActivityPage />} />
                <Route path="learn/:lessonId" element={<LessonPage />} />
                <Route path="town/:placeId" element={<TownPage />} />
                <Route path="play/:gameId" element={<PlaygroundPage />} />
                <Route path="theater/:episodeId" element={<TheaterPage />} />
                {/* 家長角落 */}
                <Route
                  path="grownups/*"
                  element={
                    <Suspense fallback={null}>
                      <GrownupsRoutes />
                    </Suspense>
                  }
                />
                {/* old addresses */}
                <Route path="settings" element={<Moved to="/grownups/settings" />} />
                <Route path="tools" element={<Moved to="/grownups/tools" />} />
                <Route path="tools/:toolId" element={<Moved to="/grownups/tools/:toolId" />} />
                <Route path="print" element={<Moved to="/grownups/print" />} />
                <Route path="print/:sheetId" element={<Moved to="/grownups/print/:sheetId" />} />
                <Route path="map" element={<Moved to="/grownups/learning" />} />
                <Route path="about" element={<Moved to="/grownups/about" />} />
                <Route path="learn" element={<Moved to="/" />} />
                <Route path="lab" element={<Moved to="/" />} />
                <Route path="lab/:itemId" element={<Moved to="/" />} />
                <Route path="play" element={<Moved to="/" />} />
                <Route path="town" element={<Moved to="/place/town" />} />
                <Route path="design" element={<Moved to="/studio" />} />
                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </ProgressProvider>
      </SpeechProvider>
    </SettingsProvider>
  );
}
