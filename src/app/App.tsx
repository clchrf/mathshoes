import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { SettingsProvider } from "../features/settings/SettingsContext";
import { SpeechProvider } from "../components/speech/SpeechProvider";
import { ProgressProvider } from "../features/progress/ProgressContext";
import { Layout } from "./Layout";
import { ErrorBoundary } from "./ErrorBoundary";
import { HomePage } from "../features/onboarding/HomePage";
import { ExplorePage } from "../features/assessment/ExplorePage";
import { MyLearningPage } from "../features/learning/MyLearningPage";
import { SkillMapPage } from "../features/progress/SkillMapPage";
import { LessonPage } from "../features/learning/LessonPage";
import { LabPage } from "../features/laboratory/LabPage";
import { PlaygroundPage } from "../features/playground/PlaygroundPage";
import { TownPage } from "../features/town/TownPage";
import { ToolboxPage } from "../features/toolbox/ToolboxPage";
import { WorksheetPage } from "../features/printables/WorksheetPage";
import { SettingsPage } from "../features/settings/SettingsPage";
import { AboutPage } from "../features/onboarding/AboutPage";
import { NotFoundPage } from "./NotFoundPage";
import { DesignShowcasePage } from "./DesignShowcasePage";
import { PondShell } from "../features/pond/PondShell";
import { PondHomePage } from "../features/pond/PondHomePage";
import { ActivityPage } from "../features/world/ActivityPage";
import { PlacePage } from "../features/world/PlacePage";
import { TodayPage } from "../features/world/TodayPage";
import { TheaterPage } from "../features/theater/TheaterPage";

// 家長角落 is its own chunk: children never download it unless someone opens it.
const GrownupsRoutes = lazy(() =>
  import("../features/grownups/GrownupsRoutes").then((m) => ({
    default: m.GrownupsRoutes,
  })),
);
// 一題一頁 (a grown-up's worksheet, one problem per screen): its own small chunk too.
const OnePageChild = lazy(() =>
  import("../features/onepage/OnePageChild").then((m) => ({
    default: m.OnePageChild,
  })),
);

export function App() {
  return (
    <ErrorBoundary scope="app">
      <SettingsProvider>
        <SpeechProvider>
          <ProgressProvider>
            <BrowserRouter
              basename={import.meta.env.BASE_URL.replace(/\/$/, "")}
            >
              <Routes>
                <Route element={<Layout />}>
                  <Route path="start" element={<HomePage />} />
                  <Route path="explore" element={<ExplorePage />} />
                  <Route path="learn" element={<MyLearningPage />} />
                  <Route path="learn/:lessonId" element={<LessonPage />} />
                  <Route path="map" element={<SkillMapPage />} />
                  <Route path="lab" element={<LabPage />} />
                  <Route path="lab/:itemId" element={<LabPage />} />
                  <Route
                    path="town"
                    element={<Navigate to="/place/town" replace />}
                  />
                  <Route path="town/:placeId" element={<TownPage />} />
                  <Route path="play" element={<Navigate to="/" replace />} />
                  <Route path="play/:gameId" element={<PlaygroundPage />} />
                  <Route path="tools" element={<ToolboxPage />} />
                  <Route path="tools/:toolId" element={<ToolboxPage />} />
                  <Route path="print" element={<WorksheetPage />} />
                  <Route path="settings" element={<SettingsPage />} />
                  <Route path="about" element={<AboutPage />} />
                  <Route path="design" element={<DesignShowcasePage />} />
                  {/* 池塘冒險: the child's home. 數鞋小鎮 and 數學遊樂場 now live on its map. */}
                  <Route element={<PondShell />}>
                    <Route index element={<PondHomePage />} />
                    <Route path="pond" element={<Navigate to="/" replace />} />
                    <Route path="today" element={<TodayPage />} />
                    <Route path="place/:placeId" element={<PlacePage />} />
                    <Route path="go/:activityId" element={<ActivityPage />} />
                    <Route
                      path="theater/:episodeId"
                      element={<TheaterPage />}
                    />
                    <Route
                      path="one-page"
                      element={
                        <Suspense fallback={null}>
                          <OnePageChild />
                        </Suspense>
                      }
                    />
                    <Route
                      path="grownups/*"
                      element={
                        <Suspense fallback={null}>
                          <GrownupsRoutes />
                        </Suspense>
                      }
                    />
                  </Route>
                  <Route path="*" element={<NotFoundPage />} />
                </Route>
              </Routes>
            </BrowserRouter>
          </ProgressProvider>
        </SpeechProvider>
      </SettingsProvider>
    </ErrorBoundary>
  );
}
