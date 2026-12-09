import { Zh } from '../../components/zhuyin/ZhuyinText';
import { FrogMascot } from '../../components/branding/FrogMascot';
import { BRAND } from '../../components/branding/Brand';
import '../progress/pages.css';

const SECTIONS: Array<{ title: string; items: string[] }> = [
  {
    title: '我們相信',
    items: [
      '數學不只有一種學法。每個孩子都可以找到適合自己的方式。',
      '我們不追求讓孩子多花時間在網站上，而是幫孩子找到學習的方法。',
      '答錯一次不代表不懂，答對一次也不代表已經學會。',
    ],
  },
  {
    title: '給大人的說明',
    items: [
      '數鞋是免費、開放的數學自主學習網站，內容是零到一百的數感，以及整數的加法和減法。',
      '注音、朗讀、大按鈕和簡單畫面都是學習偏好，每個人都可以用，不會影響任何紀錄。',
      '網站不顯示分數、排名，也不跟別人比較；沒有計時、生命值或排行榜。',
      '探險小任務只是幫忙找一個開始的地方，不是測驗，也不能用來判斷能力。',
      '課程設計參考的研究整理在專案的 EVIDENCE.md 文件裡。尚未驗證的地方會寫成假設。',
    ],
  },
  {
    title: '隱私',
    items: [
      '不需要帳號，不蒐集姓名、生日、學校或位置。',
      '學習紀錄只存在這台裝置的瀏覽器裡，可以在「學習設定」清除。',
      '沒有廣告，也沒有第三方追蹤。',
    ],
  },
];

export function AboutPage() {
  return (
    <main id="main" className="page stack-lg about">
      <div className="row">
        <FrogMascot size={104} pose="stand" />
        <div>
          <h1>
            <Zh>關於數鞋</Zh>
          </h1>
          <p className="muted">
            <span className="num">{BRAND.name}</span> <Zh>{BRAND.tagline}</Zh>
          </p>
        </div>
      </div>
      {SECTIONS.map((sec) => (
        <section key={sec.title} className="panel stack" aria-labelledby={`about-${sec.title}`}>
          <h2 id={`about-${sec.title}`}>
            <Zh>{sec.title}</Zh>
          </h2>
          <ul className="about-list">
            {sec.items.map((t) => (
              <li key={t}>
                <Zh speak>{t}</Zh>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
