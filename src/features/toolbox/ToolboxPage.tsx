import type { ComponentType } from 'react';
import { useParams } from 'react-router-dom';
import { ActivityExit, ActivityHeader, ActivityIndex, ItemNotFound, useRecordRecent } from './activityKit';
import './toolbox.css';

/**
 * 數學工具箱: standalone digital manipulatives. Every tool is a file
 *   ./tools/<id>.tool.tsx
 * exporting `toolMeta = { id, title, description, order }` and a default
 * component. Tools are collected automatically (no central list to edit).
 */
export interface ToolMeta {
  id: string;
  title: string;
  description: string;
  order: number;
}

interface ToolModule {
  toolMeta?: ToolMeta;
  default?: ComponentType;
}

const modules = import.meta.glob<ToolModule>('./tools/*.tool.tsx', { eager: true });

export const TOOLS: Array<{ meta: ToolMeta; Component: ComponentType }> = Object.values(modules)
  .filter((m): m is Required<ToolModule> => Boolean(m.toolMeta && m.default))
  .map((m) => ({ meta: m.toolMeta, Component: m.default }))
  .sort((a, b) => a.meta.order - b.meta.order);

const BACK = { backTo: '/tools', backLabel: '回到工具箱' };

export function ToolboxPage() {
  const { toolId } = useParams();
  const tool = toolId ? TOOLS.find((t) => t.meta.id === toolId) : undefined;
  useRecordRecent('tool', tool?.meta.id, tool?.meta.title, `/tools/${toolId ?? ''}`);

  if (!toolId) {
    return (
      <main id="main" className="page activity activity--toolbox">
        <ActivityIndex
          title="數學工具箱"
          intro="挑一個數學工具，想怎麼擺就怎麼擺。"
          listLabel="數學工具"
          entries={TOOLS.map((t) => ({ id: t.meta.id, title: t.meta.title, description: t.meta.description, path: `/tools/${t.meta.id}` }))}
        />
      </main>
    );
  }

  return (
    <main id="main" className="page activity activity--toolbox">
      {tool ? (
        <>
          <ActivityHeader title={tool.meta.title} purpose={tool.meta.description} />
          <tool.Component key={tool.meta.id} />
          <ActivityExit {...BACK} />
        </>
      ) : (
        <ItemNotFound {...BACK} />
      )}
    </main>
  );
}
