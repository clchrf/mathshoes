// If a page breaks (for example a saved record in a shape the page does not
// expect), the child sees a calm note and a way on, never a blank screen.
// A page's file that could not be downloaded (flaky network, or a new version
// was published meanwhile; see chunkLoad.ts) gets the same calm note; its
// 再試一次 reloads the page, because a failed download is not retried otherwise.
// Nothing is sent anywhere: there is no error reporting service.
import { Component, useState, type ErrorInfo, type ReactNode } from 'react';
import { Zh } from '../components/zhuyin/ZhuyinText';
import { clearAll, loadChildList } from '../engine/persistence/storage';
import { isChunkLoadError } from './chunkLoad';

interface Props {
  children: ReactNode;
  /** 'page': inside the site's frame (header stays); 'app': the whole site */
  scope: 'page' | 'app';
  /** a new key (e.g. the address) clears the error */
  resetKey?: string;
}

interface State {
  failed: boolean;
  /** the failure was a file that could not be downloaded */
  download?: boolean;
  key?: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { failed: false, key: this.props.resetKey };

  static getDerivedStateFromError(error: unknown) {
    return { failed: true, download: isChunkLoadError(error) };
  }

  static getDerivedStateFromProps(props: Props, state: State) {
    // moving to another page leaves the broken one behind
    if (props.resetKey !== state.key) return { failed: false, download: false, key: props.resetKey };
    return null;
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    // local only (developer console); no tracking, no network
    console.error('mathshoes: a page failed to show', error, info.componentStack);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    // a file that did not download is fetched again only by loading the page again
    const retry = this.state.download ? () => window.location.reload() : this.props.scope === 'page' ? () => this.setState({ failed: false }) : undefined;
    return <Oops retry={retry} download={!!this.state.download} />;
  }
}

function Oops({ retry, download }: { retry?: () => void; download: boolean }) {
  const [asking, setAsking] = useState(false);
  const home = () => window.location.assign(import.meta.env.BASE_URL || '/');
  const startOver = () => {
    // learning records only; the grown-up's settings stay
    clearAll(false);
    home();
  };
  return (
    <main id="main" className="page oops">
      <h1>
        <Zh>這一頁沒有順利打開</Zh>
      </h1>
      <p>
        <Zh speak>{download ? '不是你的錯，可能是網路不太穩。可以再試一次，或先回到池塘。' : '不是你的錯。可以再試一次，或先回到池塘。'}</Zh>
      </p>
      <div className="row">
        {retry && (
          <button type="button" className="btn btn--primary btn--lg" onClick={retry} data-speak="再試一次" data-speak-kind="ui">
            <Zh>再試一次</Zh>
          </button>
        )}
        <button type="button" className={`btn ${retry ? 'btn--secondary' : 'btn--primary'} btn--lg`} onClick={home} data-speak="回到池塘" data-speak-kind="ui">
          <Zh>回到池塘</Zh>
        </button>
      </div>
      <details className="oops__grownups">
        <summary data-speak="給大人：一直打不開怎麼辦？" data-speak-kind="ui">
          <Zh>給大人：一直打不開怎麼辦？</Zh>
        </summary>
        <p>
          <Zh>
            {loadChildList().length > 1
              ? '現在這個孩子的學習紀錄可能壞掉了。清除後他會從頭開始，學習設定會留著；其他孩子的紀錄不會改變。'
              : '這台裝置上存的學習紀錄可能壞掉了。清除後會從頭開始，學習設定會留著。'}
          </Zh>
        </p>
        {asking ? (
          <div className="row">
            <button type="button" className="btn btn--secondary btn--lg" onClick={startOver} data-speak="確定清除學習紀錄" data-speak-kind="ui">
              <Zh>確定清除學習紀錄</Zh>
            </button>
            <button type="button" className="btn btn--ghost btn--lg" onClick={() => setAsking(false)} data-speak="不要清除" data-speak-kind="ui">
              <Zh>不要清除</Zh>
            </button>
          </div>
        ) : (
          <button type="button" className="btn btn--secondary btn--lg" onClick={() => setAsking(true)} data-speak="清除學習紀錄" data-speak-kind="ui">
            <Zh>清除學習紀錄</Zh>
          </button>
        )}
      </details>
    </main>
  );
}
