import type { ComponentType } from 'react';

// A studio section. Drop a file named `<anything>.showcase.tsx` anywhere under
// src/ that `export const showcase: Showcase = {...}` and it appears on
// /studio automatically (and alone on /studio/<id>, for screenshots).
export interface Showcase {
  /** url-safe id: /studio/<id> */
  id: string;
  /** visible section title (goes through <Zh>, so add zhuyin readings) */
  title: string;
  /** lower comes first */
  order: number;
  Component: ComponentType;
}
