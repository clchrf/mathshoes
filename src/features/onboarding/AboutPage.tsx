import { Zh } from '../../components/zhuyin/ZhuyinText';
import { FrogMascot } from '../../components/branding/FrogMascot';
import { BRAND } from '../../components/branding/Brand';
import { LinkButton } from '../../components/accessibility/Button';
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
      '題目怎麼來、參考了哪些文件，寫在最下面的「資料來源」。',
    ],
  },
  {
    title: '隱私',
    items: [
      '不需要帳號，不蒐集姓名、生日、學校或位置。',
      '學習紀錄只存在這台裝置的瀏覽器裡，可以在「學習設定」清除。',
      '幾個孩子用同一台裝置時，每個孩子選一隻小動物，紀錄分開存；不用打名字，也不存名字。大人示範時什麼都不會存下來。',
      '打開過一次之後，沒有網路也可以玩（學習紀錄本來就只存在這台裝置）。',
      '沒有廣告，也沒有第三方追蹤。',
      '「意見回饋」只是幫大人寫好一封電子郵件，由大人自己寄出；網站不會送出任何東西，信裡也不會附上學習紀錄。',
    ],
  },
];

const REPO = 'https://github.com/clchrf/mathshoes/blob/main';

/** 資料來源: where the content comes from, with links for grown-ups. */
const SOURCES: Array<{ text: string; links?: Array<{ label: string; href: string }> }> = [
  {
    text: '每一題都是程式照規則出的，題目的文字是數鞋自己寫的，答案由程式計算。我們沒有複製教科書、考試或其他網站的題目。',
  },
  {
    text: '題目的範圍和順序，參考教育部的《十二年國民基本教育課程綱要 數學領域》（第一學習階段）和《幼兒園教保活動課程大綱》（認知領域）。',
    links: [
      { label: '數學領域課綱（國家教育研究院）', href: 'https://www.naer.edu.tw/upload/1/16/doc/815/十二年國民基本教育課程綱要國民中小學暨普通型高級中等學校-數學領域.pdf' },
      { label: '數學領域課綱（教育部主管法規查詢系統）', href: 'https://edu.law.moe.gov.tw/LawContent.aspx?id=GL001788' },
      { label: '幼兒園教保活動課程大綱（教育部主管法規查詢系統）', href: 'https://edu.law.moe.gov.tw/LawContent.aspx?id=GL001586' },
      { label: '數鞋的能力和課綱對照表', href: `${REPO}/docs/CURRICULUM_MAP.md` },
    ],
  },
  {
    text: '注音是數鞋自己整理的，讀音參照教育部《國語辭典簡編本》，「一」「不」標本調。2026 年 12 月 24 日已用電腦和辭典比對過每一個讀音，但這不等於人工校對：讀音還在請人校對，如果發現讀錯，是數鞋的錯，歡迎告訴我們。',
    links: [
      {
        label: '中華民國教育部（Ministry of Education, R.O.C.）。《國語辭典簡編本》（版本編號：2014_20260929）網址：https://dict.concised.moe.edu.tw/',
        href: 'https://dict.concised.moe.edu.tw/',
      },
      { label: '注音比對紀錄（ZHUYIN_CHECK.md）', href: `${REPO}/docs/ZHUYIN_CHECK.md` },
    ],
  },
  {
    text: '課程設計參考的研究整理在研究依據文件裡；還沒有驗證的地方寫成假設。',
    links: [{ label: '研究依據（EVIDENCE.md）', href: `${REPO}/EVIDENCE.md` }],
  },
  {
    text: '青蛙、角色、圖示和數學圖像都是數鞋自己畫的。字型是開放字型授權（SIL Open Font License）的 Noto Sans TC、Nunito 等，放在數鞋自己的網站上。',
  },
  {
    text: '數鞋不代表教育部、國家教育研究院或任何機關。如果發現題目、讀音或出處有錯，請到 GitHub 告訴我們。',
    links: [{ label: '回報問題（GitHub）', href: 'https://github.com/clchrf/mathshoes/issues' }],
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
      <section className="panel stack" aria-labelledby="about-feedback">
        <h2 id="about-feedback">
          <Zh>意見回饋</Zh>
        </h2>
        <p>
          <Zh speak>孩子在哪裡卡住、哪裡讓孩子覺得有壓力，或注音、念法有錯，都歡迎寫信告訴我們。</Zh>
        </p>
        <div>
          <LinkButton to="/grownups/feedback" label="寫意見回饋" icon="mail" />
        </div>
      </section>
      <section className="panel stack" aria-labelledby="about-sources">
        <h2 id="about-sources">
          <Zh>資料來源</Zh>
        </h2>
        <ul className="about-list">
          {SOURCES.map((src) => (
            <li key={src.text}>
              <Zh speak>{src.text}</Zh>
              {src.links && (
                <ul className="about-links list-plain">
                  {src.links.map((l) => (
                    <li key={l.href}>
                      <a href={l.href} rel="noreferrer" data-speak={l.label} data-speak-kind="ui">
                        <Zh>{l.label}</Zh>
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
