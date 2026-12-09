import type { WidgetComponent } from './types';

// Widgets register themselves by file name convention:
//   src/features/learning/widgets/<Name>Widget.tsx
//   export const widgetType = 'balls';
//   export default function BallsWidget(props: WidgetProps<...>) {...}
interface WidgetModule {
  widgetType: string;
  default: WidgetComponent;
}

const modules = import.meta.glob<WidgetModule>('./*Widget.tsx', { eager: true });

export const WIDGETS: Record<string, WidgetComponent> = {};
for (const mod of Object.values(modules)) {
  if (mod.widgetType && mod.default) WIDGETS[mod.widgetType] = mod.default;
}

export function getWidget(type: string): WidgetComponent | undefined {
  return WIDGETS[type];
}
