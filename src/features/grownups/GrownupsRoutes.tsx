// 家長角落 (BLUEPRINT §5): mounted by App at grownups/*. A calm adult check
// comes first (remembered for the browser session), then the sections as
// nested routes inside GrownupsLayout. 意見回饋 is the one page without the
// check: it only helps a grown-up write an email they send themselves.
import { useCallback, useState } from 'react';
import { Route, Routes } from 'react-router-dom';
import { Zh } from '../../components/zhuyin/ZhuyinText';
import { LinkButton } from '../../components/accessibility/Button';
import { LearningPage } from './LearningPage';
import { PrintablesPage } from '../printables/PrintablesPage';
import { AdultGate } from './AdultGate';
import { AssignPage } from './AssignPage';
import { GrownupsLayout } from './GrownupsLayout';
import { GrownupsHome } from './GrownupsHome';
import { TogetherPage } from './TogetherPage';
import { StoriesPage } from './StoriesPage';
import { OnePageAdmin } from '../onepage/OnePageAdmin';
import { OnePagePrint } from '../onepage/OnePagePrint';
import { FeedbackPage } from '../feedback/FeedbackPage';
import { SummaryPage } from './summary/SummaryPage';
import { BackupPage } from '../backup/BackupPage';
import { ChildrenPage } from '../profiles/ChildrenPage';
import { isGatePassed, rememberGate } from './gate';
import { GROWNUPS_BASE } from './sections';

export function GrownupsRoutes() {
  const [ok, setOk] = useState(isGatePassed);
  const pass = useCallback(() => {
    rememberGate();
    setOk(true);
  }, []);
  return (
    <Routes>
      <Route element={<GrownupsLayout />}>
        <Route path="feedback" element={<FeedbackPage />} />
      </Route>
      <Route path="*" element={ok ? <CheckedRoutes /> : <AdultGate onPass={pass} />} />
    </Routes>
  );
}

/** Everything behind the adult check. */
function CheckedRoutes() {
  return (
    <Routes>
      <Route element={<GrownupsLayout />}>
        <Route index element={<GrownupsHome />} />
        <Route path="learning" element={<LearningPage />} />
        <Route path="assign" element={<AssignPage />} />
        <Route path="summary" element={<SummaryPage />} />
        <Route path="together" element={<TogetherPage />} />
        <Route path="stories" element={<StoriesPage />} />
        <Route path="stories/:storyId" element={<StoriesPage />} />
        <Route path="print" element={<PrintablesPage />} />
        <Route path="print/:sheetId" element={<PrintablesPage />} />
        <Route path="one-page" element={<OnePageAdmin />} />
        <Route path="one-page/print" element={<OnePagePrint />} />
        <Route path="backup" element={<BackupPage />} />
        <Route path="children" element={<ChildrenPage />} />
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
