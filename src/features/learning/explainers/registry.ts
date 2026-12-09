import type { ExplainerDef } from '../../../components/motion/Explainer';

// Animated explanations register themselves by file name convention:
//   src/features/learning/explainers/<id>.explainer.tsx
//   const def: ExplainerDef = { id: 'make-ten', title: '…', frames: [...] };
//   export default def;
// A lesson step uses one with `explainer: '<id>'`.
const modules = import.meta.glob<{ default: ExplainerDef }>('./*.explainer.tsx', { eager: true });

export const EXPLAINERS: Record<string, ExplainerDef> = {};
for (const mod of Object.values(modules)) {
  if (mod.default?.id) EXPLAINERS[mod.default.id] = mod.default;
}

export function getExplainer(id: string): ExplainerDef | undefined {
  return EXPLAINERS[id];
}
