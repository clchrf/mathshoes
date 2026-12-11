// 關於數鞋 (家長角落 › about), v2: the world, the characters, what the design
// is based on (and what is NOT known yet), and privacy. No efficacy claims
// beyond EVIDENCE.md: the site itself has not been evaluated.
import { Zh } from '../../components/zhuyin/ZhuyinText';
import { FrogMascot } from '../../components/branding/FrogMascot';
import { BRAND } from '../../components/branding/Brand';
import { CAST_MEMBERS } from '../../components/characters/cast';
import { NumberShoe } from '../../components/shoes/NumberShoe';
import { HOME_PLACES, WORLD_PLACE_BY_ID } from '../../world/places';
import '../grownups/grownups.css';

const BELIEFS = [
  '數學本身就是遊戲：把鞋子接起來剛好走到荷葉，就是在做加法。不用分數、貼紙或抽獎當獎勵。',
  '不貼標籤，也不比較：沒有分數、排名、計時、生命值或排行榜。',
  '答錯一次不代表不懂，答對一次也不代表已經學會；跳過只是還沒有資料。',
  '注音、朗讀、大按鈕和其他操作方式，是每個人都可以用的偏好，不會影響任何紀錄。',
  '不追求讓孩子多花時間在網站上：一天玩一小段，然後去生活裡找數學。',
];

const RESEARCH = [
  '數鞋的設計參考了幼兒數學的研究，整理在專案的 EVIDENCE.md 文件裡，分成「有研究支持」「從其他情境推論」和「還沒有驗證」三種。',
  '有研究支持的方向，例如照發展的順序安排內容、使用一直線的數線和數字棋盤、從實物慢慢變成數字。不過這些研究幾乎都是老師或大人帶著做、用的是實體教具，不是在網站上做的。',
  '數鞋網站本身的效果，還沒有被研究驗證。我們會在家長同意下，請小朋友試玩、觀察哪裡卡住；在那之前，新設計的效果都只是假設。',
  '我們不做「開發大腦」「右腦」「學習風格」這類沒有證據的說法。',
];

const PRIVACY = [
  '不需要帳號，不蒐集姓名、生日、學校或位置。',
  '學習紀錄只存在這台裝置的瀏覽器裡，可以在「設定」清除。',
  '沒有廣告、沒有內購，也沒有第三方追蹤。',
  '進入家長角落前的大人確認，只是一個讓孩子不會不小心點進來的小關卡，不是密碼保護。',
];

function List({ items }: { items: string[] }) {
  return (
    <ul className="gu-list">
      {items.map((t) => (
        <li key={t}>
          <Zh speak>{t}</Zh>
        </li>
      ))}
    </ul>
  );
}

export function AboutPage() {
  return (
    <div className="stack-lg gu-about">
      <div className="gu-about__hero">
        <FrogMascot size={112} pose="stand" />
        <div>
          <h1>
            <Zh>關於數鞋</Zh>
          </h1>
          <p className="gu-lead">
            <span className="num">{BRAND.name}</span> <Zh>{BRAND.tagline}</Zh>
          </p>
          <p className="muted">
            <Zh>免費、開放的台灣繁體中文數學網站，給 3～8 歲的孩子：數感、零到一百，還有整數的加法和減法、規律和空間。</Zh>
          </p>
        </div>
      </div>

      <section className="panel stack" aria-labelledby="about-world">
        <h2 id="about-world">
          <Zh>池塘邊的小鞋店</Zh>
        </h2>
        <p>
          <Zh speak>小青蛙在池塘邊開了一家小鞋店。這裡的鞋子很特別：鞋子的號碼，就是它有幾步長。三號鞋三步長，十號鞋十步長。所以「數鞋」的每一步，都是數線上的一格。</Zh>
        </p>
        <div className="gu-about__shoes" aria-hidden="true">
          <NumberShoe n={3} stepPx={28} />
          <NumberShoe n={2} stepPx={28} />
        </div>
        <p className="muted">
          <Zh>三號鞋和二號鞋接起來，和五號鞋一樣長。</Zh>
        </p>
        <ul className="gu-places list-plain">
          {HOME_PLACES.map((id) => {
            const p = WORLD_PLACE_BY_ID[id];
            return (
              <li key={id} className="gu-place">
                <span className="gu-place__name">
                  <Zh>{p.name}</Zh>
                </span>
                <span className="muted">
                  <Zh>{p.about}</Zh>
                </span>
              </li>
            );
          })}
          <li className="gu-place">
            <span className="gu-place__name">
              <Zh>{WORLD_PLACE_BY_ID.shop.name}</Zh>
            </span>
            <span className="muted">
              <Zh>{WORLD_PLACE_BY_ID.shop.about}</Zh>
            </span>
          </li>
        </ul>
      </section>

      <section className="stack" aria-labelledby="about-cast">
        <h2 id="about-cast">
          <Zh>角色</Zh>
        </h2>
        <p className="muted">
          <Zh>每個角色身上都長著一個數學結構，也帶著一句想法口訣。角色不考孩子，而是和孩子一起想；他們也會卡住，再深呼吸換個方法。</Zh>
        </p>
        <ul className="gu-cast list-plain">
          {CAST_MEMBERS.map((c) => (
            <li key={c.id} className="gu-cast__item">
              <c.Component size={72} />
              <div>
                <p className="gu-cast__name">
                  <Zh>{c.id === 'frog' ? c.name : `${c.species}${c.name}`}</Zh>
                </p>
                <p className="gu-cast__mantra">
                  <Zh>{`「${c.mantra}」`}</Zh>
                </p>
                <p className="muted">
                  <Zh>{c.personality}</Zh>
                </p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="panel stack" aria-labelledby="about-beliefs">
        <h2 id="about-beliefs">
          <Zh>我們相信</Zh>
        </h2>
        <List items={BELIEFS} />
      </section>

      <section className="panel stack" aria-labelledby="about-research">
        <h2 id="about-research">
          <Zh>研究依據</Zh>
        </h2>
        <List items={RESEARCH} />
      </section>

      <section className="panel stack" aria-labelledby="about-privacy">
        <h2 id="about-privacy">
          <Zh>隱私</Zh>
        </h2>
        <List items={PRIVACY} />
      </section>
    </div>
  );
}
