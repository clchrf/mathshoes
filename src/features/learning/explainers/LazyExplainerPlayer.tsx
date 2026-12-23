// The player for one animated explanation, whose file loads the first time it
// is opened (see registry.ts); suspends to the nearest <Suspense> meanwhile.
import { useLazyItem } from '../../../app/lazyRegistry';
import { ExplainerPlayer } from '../../../components/motion/Explainer';
import { EXPLAINER_REGISTRY } from './registry';

export function LazyExplainerPlayer({ id, onClose }: { id: string; onClose?: () => void }) {
  const def = useLazyItem(EXPLAINER_REGISTRY, id);
  return def ? <ExplainerPlayer def={def} onClose={onClose} /> : null;
}
