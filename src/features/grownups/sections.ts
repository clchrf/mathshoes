// The sections of the grown-ups corner (BLUEPRINT §5), in nav order.
import type { UiIconName } from '../../components/icons/UiIcon';

export const GROWNUPS_BASE = '/grownups';

export interface GrownupsSection {
  /** path under /grownups ('' = the hub) */
  path: string;
  /** short nav label */
  label: string;
  /** hub card title (defaults to label) */
  title?: string;
  /** one line on the hub card */
  description: string;
  icon: UiIconName;
  /** an existing page outside the corner (settings, tools, print, about keep their own addresses) */
  href?: string;
}

export const GROWNUPS_SECTIONS: GrownupsSection[] = [
  { path: '', label: '總覽', description: '家長角落的每個地方。', icon: 'parent' },
  { path: 'learning', label: '孩子在學什麼', description: '照九條學習路線，看孩子正在學什麼、接下來通常是什麼。', icon: 'map' },
  { path: 'assign', label: '指定練習', title: '指定今天的冒險', description: '學校這週在教什麼，就先練什麼：選 1～2 個活動，排在孩子今天的冒險最前面。', icon: 'place-path' },
  {
    path: 'summary',
    label: '給老師的一頁',
    title: '給老師、治療師看的一頁',
    description: '把這台裝置上的學習紀錄整理成一頁 A4，印出來或存成 PDF，由你決定給誰看。',
    icon: 'page',
  },
  { path: 'together', label: '這週一起玩', description: '三個不用螢幕的小遊戲，跟著孩子最近學的內容挑。', icon: 'footsteps' },
  { path: 'stories', label: '今晚的故事', title: '今晚的數學故事', description: '一則短短的故事和三種難度的問題，大人念、孩子答。', icon: 'story' },
  { path: 'print', label: '列印', description: '數鞋步道桌遊、數鞋卡、十格板、直式學習單和故事題學習單。', icon: 'print' },
  { path: 'one-page', label: '一題一頁', description: '把學習單的題目一題一題分開：字大、有注音、可以聽題目，也能一頁一題印出來。都在這台裝置上做。', icon: 'eye' },
  { path: 'feedback', label: '意見回饋', description: '孩子在哪裡卡住、哪裡有壓力、注音或念法有錯，寫信告訴我們。信由你自己寄出。', icon: 'mail' },
  { path: 'backup', label: '紀錄備份', title: '紀錄備份和搬家', description: '把這台裝置的學習紀錄存成一個檔案，換手機或平板時再載入。檔案不會上傳到任何地方。', icon: 'box' },
  { path: 'children', label: '孩子和示範', title: '幾個孩子一起用、大人示範', description: '兄弟姊妹或幾個學生用同一台裝置：每個孩子選一隻小動物，紀錄分開存。在孩子面前示範時用「大人示範」，不會記錄。', icon: 'children' },
  { path: 'tools', href: '/tools', label: '工具箱', description: '十格板、數線、百數表……大人和老師示範用的數學工具。', icon: 'tools' },
  { path: 'settings', href: '/settings', label: '設定', description: '注音、朗讀、大按鈕、操作方式和每天建議時間。', icon: 'settings' },
  { path: 'about', href: '/about', label: '關於數鞋', description: '數鞋的世界和角色、研究依據，還有隱私。', icon: 'shoe' },
];

/** where a section's link goes */
export const sectionTo = (s: GrownupsSection) => s.href ?? grownupsPath(s.path);

export const grownupsPath = (path: string) => (path ? `${GROWNUPS_BASE}/${path}` : GROWNUPS_BASE);
