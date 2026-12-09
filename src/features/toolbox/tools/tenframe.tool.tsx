import { FrameTool } from '../FrameTool';

export const toolMeta = {
  id: 'tenframe',
  title: '十格板',
  description: '用實心和空心圓球填十格板，看出 5 和 10 的組合。',
  order: 30,
};

export default function Tool() {
  return <FrameTool cells={10} storageKey="tool:tenframe" />;
}
