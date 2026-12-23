// 動一動: a short movement break the child may choose at the end of a short
// piece (一小段). One idea at a time, each doable sitting down, most with a
// little counting in it. No timer: the child says 好了 when done; 換一個 shows
// the next idea in a fixed order (never random). Hypothesis, not a claim:
// brief movement between pieces may help children who find sitting still
// hard to come back to the math (see EVIDENCE.md).
import { useState } from 'react';
import { Button } from '../../components/accessibility/Button';
import { Zh } from '../../components/zhuyin/ZhuyinText';

const MOVE_IDEAS = [
  '深呼吸，慢慢數 1、2、3。',
  '肩膀往上聳，再放下來，做 5 次。',
  '兩隻手伸高高，數到 5，再放下來。',
  '看看遠遠的地方，再看看自己的手，做 3 次。',
  '輕輕拍手 10 下：先拍 5 下，再拍 5 下。',
  '身體往左轉、往右轉，一共轉 4 次。',
];

export function MoveBreak() {
  const [open, setOpen] = useState(false);
  const [i, setI] = useState(0);
  if (!open) return <Button label="動一動" icon="break" size="lg" onClick={() => setOpen(true)} />;
  return (
    <div className="move-break" role="group" aria-label="動一動">
      <p className="move-break__idea" aria-live="polite">
        <Zh speak>{MOVE_IDEAS[i % MOVE_IDEAS.length]}</Zh>
      </p>
      <p className="move-break__note">
        <Zh speak>坐著做也可以。做好了就按好了。</Zh>
      </p>
      <div className="move-break__actions">
        <Button label="換一個" icon="swap" size="lg" onClick={() => setI((n) => n + 1)} />
        <Button label="好了" icon="check" variant="primary" size="lg" onClick={() => setOpen(false)} />
      </div>
    </div>
  );
}
