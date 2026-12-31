import { Suspense } from "react";
import { afterEach, describe, expect, it } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { SettingsProvider } from "../settings/SettingsContext";
import { SpeechProvider } from "../../components/speech/SpeechProvider";
import { ProgressProvider } from "../progress/ProgressContext";
import { PlaygroundPage } from "./PlaygroundPage";
import { GAMES } from "./games";
import { activityFor } from "../../world/activities";
import { isWorkPress } from "../world/visitWork";
import { LabPage } from "../laboratory/LabPage";
import { LAB_ITEMS } from "../laboratory/labItems";

/** Renders the page and waits for a game that loads on first use (no 準備中 stand-in left). */
async function renderAt(path: string) {
  const r = render(
    <SettingsProvider>
      <SpeechProvider>
        <ProgressProvider>
          <MemoryRouter initialEntries={[path]}>
            <Suspense fallback={<p className="preparing" />}>
              <Routes>
                <Route path="/play" element={<PlaygroundPage />} />
                <Route path="/play/:gameId" element={<PlaygroundPage />} />
                <Route path="/lab" element={<LabPage />} />
                <Route path="/lab/:itemId" element={<LabPage />} />
                <Route path="/place/:placeId" element={<p>place</p>} />
              </Routes>
            </Suspense>
          </MemoryRouter>
        </ProgressProvider>
      </SpeechProvider>
    </SettingsProvider>,
  );
  await waitFor(() => expect(document.querySelector(".preparing")).toBeNull());
  return r;
}

function pressEverything() {
  // 我做完了 leaves the page (back to the place on the map); it has its own test
  for (const b of screen.getAllByRole("button")) {
    if (
      !(b as HTMLButtonElement).disabled &&
      b.textContent !== "我做完了" &&
      b.getAttribute("data-speak") !== "我做完了"
    )
      fireEvent.click(b);
  }
}

afterEach(() => {
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
});

describe("playground pages", () => {
  it("我做完了 records the game as done for today (not right or wrong) and goes back to its place", async () => {
    await renderAt("/play/maketen");
    // not offered before the child has done anything here (visitWork.ts)
    expect(screen.queryByRole("button", { name: "我做完了" })).toBeNull();
    const work = [...document.querySelectorAll<HTMLElement>("main button")].find(isWorkPress);
    fireEvent.click(work!);
    fireEvent.click(screen.getByRole("button", { name: "我做完了" }));
    const saved = JSON.parse(
      localStorage.getItem("mathshoes:v1:progress") ?? "{}",
    );
    expect(Object.keys(saved.activityLog ?? {})).toContain("make-ten-cards");
    expect(JSON.stringify(saved.skills ?? {})).toBe("{}");
  });

  it("every game has a place on the pond map", async () => {
    for (const g of GAMES)
      expect(activityFor("classic", g.id)?.placeId).toBeTruthy();
  });

  for (const g of GAMES) {
    it(`plays ${g.id} without errors`, async () => {
      await renderAt(`/play/${g.id}`);
      expect(screen.getByRole("heading", { level: 1 }).textContent).toContain(
        g.title.slice(0, 1),
      );
      pressEverything();
      pressEverything();
    });
  }

  it("frog jump writes the path as an expression", async () => {
    await renderAt("/play/frogjump");
    fireEvent.click(screen.getByRole("button", { name: "跳 5" }));
    fireEvent.click(screen.getByRole("button", { name: "跳 2" }));
    expect(screen.getByText("3＋5＋2＝10")).toBeTruthy();
  });

  it("apple packing names tens and ones", async () => {
    await renderAt("/play/applebox");
    const pack = screen.getByRole("button", { name: /裝一箱/ });
    fireEvent.click(pack);
    fireEvent.click(pack);
    fireEvent.click(pack);
    for (let i = 0; i < 3; i++)
      fireEvent.click(screen.getByRole("button", { name: "多一箱" }));
    for (let i = 0; i < 4; i++)
      fireEvent.click(screen.getByRole("button", { name: "多一顆" }));
    fireEvent.click(screen.getByRole("button", { name: "確定" }));
    expect(screen.getByText("34＝30＋4")).toBeTruthy();
  });

  it("數字拼圖: one finished board is a short piece; its end says what was found", async () => {
    // all five pairs found (card indexes of 1+9, 2+8, 3+7, 4+6, 5+5)
    const board = {
      selected: [],
      found: [
        [0, 9],
        [1, 8],
        [2, 7],
        [3, 6],
        [4, 5],
      ],
      miss: null,
      frameHelp: false,
    };
    localStorage.setItem("mathshoes:v1:play:maketen", JSON.stringify(board));
    await renderAt("/play/maketen");
    expect(screen.queryByRole("button", { name: "再玩一次" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "完成這一小段" }));
    expect(
      screen.getByRole("heading", { name: "這一小段做完了" }),
    ).toBeTruthy();
    expect(
      document.querySelector(".chunk-end__finding")?.textContent,
    ).toContain("合起來都是");
    fireEvent.click(screen.getByRole("button", { name: "再一小段" }));
    // a new board, nothing found yet
    expect(document.body.textContent).toContain("找到的配對：0 對");
  });

  it("數字拼圖 with 一小段一小段學 off: 再玩一次 starts a new board, as before", async () => {
    localStorage.setItem(
      "mathshoes:v1:settings",
      JSON.stringify({ shortPieces: false }),
    );
    const board = {
      selected: [],
      found: [
        [0, 9],
        [1, 8],
        [2, 7],
        [3, 6],
        [4, 5],
      ],
      miss: null,
      frameHelp: false,
    };
    localStorage.setItem("mathshoes:v1:play:maketen", JSON.stringify(board));
    await renderAt("/play/maketen");
    expect(screen.queryByRole("button", { name: "完成這一小段" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "再玩一次" }));
    expect(
      screen.queryByRole("heading", { name: "這一小段做完了" }),
    ).toBeNull();
    expect(document.body.textContent).toContain("找到的配對：0 對");
  });

  it("shop describes the payment", async () => {
    await renderAt("/play/shop");
    fireEvent.click(screen.getByRole("button", { name: "放一個十元" }));
    fireEvent.click(screen.getByRole("button", { name: "放一個十元" }));
    for (let i = 0; i < 7; i++)
      fireEvent.click(screen.getByRole("button", { name: "放一個一元" }));
    expect(document.body.textContent).toContain("剛好 27 元");
  });
});

describe("lab pages", () => {
  it("lists every lab item", async () => {
    await renderAt("/lab");
    for (const item of LAB_ITEMS)
      expect(
        screen.getByRole("link", { name: new RegExp(item.title) }),
      ).toBeTruthy();
  });

  for (const item of LAB_ITEMS) {
    it(`opens ${item.id} (widget or a calm 準備中 note)`, async () => {
      await renderAt(`/lab/${item.id}`);
      expect(document.querySelector(".lab-stage")).toBeTruthy();
      pressEverything();
    });
  }
});
