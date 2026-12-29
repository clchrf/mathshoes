import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { SettingsProvider } from "../features/settings/SettingsContext";
import { SpeechProvider } from "../components/speech/SpeechProvider";
import { ProgressProvider } from "../features/progress/ProgressContext";
import { Layout } from "./Layout";
import { ErrorBoundary } from "./ErrorBoundary";
import { NotFoundPage } from "./NotFoundPage";
import { lazyNamed } from "./lazyPage";
import { PondShell } from "../features/pond/PondShell";
import { PondHomePage } from "../features/pond/PondHomePage";
import { ProfilesProvider } from "../features/profiles/ProfilesContext";

// Only the pond home (the child's first page) is in the first download. Every
// other page is its own file, loaded the first time it is opened; after that
// the service worker keeps them all on this device (offline).
// Suspense fallbacks: Layout (whole pages) and PondShell (pond pages).
const HomePage = lazyNamed(() => import("../features/onboarding/HomePage"), "HomePage");
const ExplorePage = lazyNamed(() => import("../features/assessment/ExplorePage"), "ExplorePage");
const MyLearningPage = lazyNamed(() => import("../features/learning/MyLearningPage"), "MyLearningPage");
const SkillMapPage = lazyNamed(() => import("../features/progress/SkillMapPage"), "SkillMapPage");
const LessonPage = lazyNamed(() => import("../features/learning/LessonPage"), "LessonPage");
const LabPage = lazyNamed(() => import("../features/laboratory/LabPage"), "LabPage");
const PlaygroundPage = lazyNamed(() => import("../features/playground/PlaygroundPage"), "PlaygroundPage");
const TownPage = lazyNamed(() => import("../features/town/TownPage"), "TownPage");
const ToolboxPage = lazyNamed(() => import("../features/toolbox/ToolboxPage"), "ToolboxPage");
const WorksheetPage = lazyNamed(() => import("../features/printables/WorksheetPage"), "WorksheetPage");
const SettingsPage = lazyNamed(() => import("../features/settings/SettingsPage"), "SettingsPage");
const AboutPage = lazyNamed(() => import("../features/onboarding/AboutPage"), "AboutPage");
const DesignShowcasePage = lazyNamed(() => import("./DesignShowcasePage"), "DesignShowcasePage");
const ActivityPage = lazyNamed(() => import("../features/world/ActivityPage"), "ActivityPage");
const PlacePage = lazyNamed(() => import("../features/world/PlacePage"), "PlacePage");
const TodayPage = lazyNamed(() => import("../features/world/TodayPage"), "TodayPage");
const TheaterPage = lazyNamed(() => import("../features/theater/TheaterPage"), "TheaterPage");
// 家長角落: children never download it unless someone opens it.
const GrownupsRoutes = lazyNamed(() => import("../features/grownups/GrownupsRoutes"), "GrownupsRoutes");
// 一題一頁 (a grown-up's worksheet, one problem per screen).
const OnePageChild = lazyNamed(() => import("../features/onepage/OnePageChild"), "OnePageChild");

export function App() {
  return (
    <ErrorBoundary scope="app">
      {/* who plays on this device: everything inside reads that child's records (or none, in 大人示範) */}
      <ProfilesProvider>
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
                      <Route path="one-page" element={<OnePageChild />} />
                      <Route path="grownups/*" element={<GrownupsRoutes />} />
                    </Route>
                    <Route path="*" element={<NotFoundPage />} />
                  </Route>
                </Routes>
              </BrowserRouter>
            </ProgressProvider>
          </SpeechProvider>
        </SettingsProvider>
      </ProfilesProvider>
    </ErrorBoundary>
  );
}
