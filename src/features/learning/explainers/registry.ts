import { fileId, lazyRegistry } from '../../../app/lazyRegistry';
import type { ExplainerDef } from '../../../components/motion/Explainer';

// Animated explanations register themselves by file name convention:
//   src/features/learning/explainers/<id>.explainer.tsx
//   const def: ExplainerDef = { id: 'make-ten', title: '…', frames: [...] };
//   export default def;
// The file name IS the id (settings.test.tsx checks it). A lesson step uses
// one with `explainer: '<id>'`. An explanation's file is downloaded the first
// time a lesson step that has it is shown (loadExplainer), not with the site.
export const EXPLAINER_REGISTRY = lazyRegistry<{ default: ExplainerDef }, ExplainerDef>(
  import.meta.glob<{ default: ExplainerDef }>('./*.explainer.tsx'),
  fileId,
  (mod) => mod.default,
);

export const hasExplainer = (id: string): boolean => EXPLAINER_REGISTRY.has(id);
export const loadExplainer = (id: string): Promise<ExplainerDef | undefined> => EXPLAINER_REGISTRY.load(id);
