// 家長角落 (BLUEPRINT §5): mounted by App at grownups/*. A calm adult check
// comes first (remembered for the browser session), then the sections as
// nested routes inside GrownupsLayout.
import { useCallback, useState } from 'react';
import { Route, Routes } from 'react-router-dom';
import { Zh } from '../../components/zhuyin/ZhuyinText';
import { LinkButton } from '../../components/accessibility/Button';
import { SkillMapPage } from '../progress/SkillMapPage';
import { SettingsPage } from '../settings/SettingsPage';
import { ToolboxPage } from '../toolbox/ToolboxPage';
import { PrintablesPage } from '../printables/PrintablesPage';
import { AboutPage } from '../onboarding/AboutPage';
import { AdultGate } from './AdultGate';
import { GrownupsLayout } from './GrownupsLayout';
import { GrownupsHome } from './GrownupsHome';
import { TogetherPage } from './TogetherPage';
import { StoriesPage } from './StoriesPage';
import { isGatePassed, rememberGate } from './gate';
import { GROWNUPS_BASE } from './sections';

export function GrownupsRoutes() {
  const [ok, setOk] = useState(isGatePassed);
  const pass = useCallback(() => {
    rememberGate();
    setOk(true);
  }, []);
  if (!ok) return <AdultGate onPass={pass} />;
  return (
    <Routes>
      <Route element={<GrownupsLayout />}>
        <Route index element={<GrownupsHome />} />
        <Route path="learning" element={<SkillMapPage />} />
        <Route path="together" element={<TogetherPage />} />
        <Route path="stories" element={<StoriesPage />} />
        <Route path="stories/:storyId" element={<StoriesPage />} />
        <Route path="print" element={<PrintablesPage />} />
        <Route path="print/:sheetId" element={<PrintablesPage />} />
        <Route path="tools" element={<ToolboxPage />} />
        <Route path="tools/:toolId" element={<ToolboxPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="about" element={<AboutPage />} />
        <Route path="*" element={<GrownupsNotFound />} />
      </Route>
    </Routes>
  );
}

function GrownupsNotFound() {
  return (
    <div className="panel stack">
      <h1>
        <Zh>找不到這一頁</Zh>
      </h1>
      <p>
        <Zh>這個網址在家長角落裡沒有對應的頁面。</Zh>
      </p>
      <LinkButton to={GROWNUPS_BASE} label="回到家長角落" icon="arrow-left" variant="primary" />
    </div>
  );
}
