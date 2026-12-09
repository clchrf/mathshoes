import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { SettingsProvider } from '../features/settings/SettingsContext';
import { SpeechProvider } from '../components/speech/SpeechProvider';
import { ProgressProvider } from '../features/progress/ProgressContext';
import { Layout } from './Layout';
import { HomePage } from '../features/onboarding/HomePage';
import { ExplorePage } from '../features/assessment/ExplorePage';
import { MyLearningPage } from '../features/learning/MyLearningPage';
import { SkillMapPage } from '../features/progress/SkillMapPage';
import { LessonPage } from '../features/learning/LessonPage';
import { LabPage } from '../features/laboratory/LabPage';
import { PlaygroundPage } from '../features/playground/PlaygroundPage';
import { TownPage } from '../features/town/TownPage';
import { ToolboxPage } from '../features/toolbox/ToolboxPage';
import { WorksheetPage } from '../features/printables/WorksheetPage';
import { SettingsPage } from '../features/settings/SettingsPage';
import { AboutPage } from '../features/onboarding/AboutPage';
import { NotFoundPage } from './NotFoundPage';
import { DesignShowcasePage } from './DesignShowcasePage';

export function App() {
  return (
    <SettingsProvider>
      <SpeechProvider>
        <ProgressProvider>
          <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
            <Routes>
              <Route element={<Layout />}>
                <Route index element={<HomePage />} />
                <Route path="explore" element={<ExplorePage />} />
                <Route path="learn" element={<MyLearningPage />} />
                <Route path="learn/:lessonId" element={<LessonPage />} />
                <Route path="map" element={<SkillMapPage />} />
                <Route path="lab" element={<LabPage />} />
                <Route path="lab/:itemId" element={<LabPage />} />
                <Route path="town" element={<TownPage />} />
                <Route path="town/:placeId" element={<TownPage />} />
                <Route path="play" element={<PlaygroundPage />} />
                <Route path="play/:gameId" element={<PlaygroundPage />} />
                <Route path="tools" element={<ToolboxPage />} />
                <Route path="tools/:toolId" element={<ToolboxPage />} />
                <Route path="print" element={<WorksheetPage />} />
                <Route path="settings" element={<SettingsPage />} />
                <Route path="about" element={<AboutPage />} />
                <Route path="design" element={<DesignShowcasePage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </ProgressProvider>
      </SpeechProvider>
    </SettingsProvider>
  );
}
