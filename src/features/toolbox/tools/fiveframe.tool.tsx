import { FrameTool } from '../FrameTool';

export const toolMeta = {
  id: 'fiveframe',
  title: '五格板',
  description: '把圓球放進五個格子，看看離 5 還差幾個。',
  order: 20,
};

export default function Tool() {
  return <FrameTool cells={5} storageKey="tool:fiveframe" />;
}
