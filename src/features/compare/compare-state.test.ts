import assert from "node:assert/strict";
import { test } from "node:test";
import type { JobIndexEntry, Slug } from "../../lib/types.ts";
import {
  clearActive,
  closeList,
  escapeList,
  getSelectedSlugs,
  initialCompareState,
  isAtLimit,
  moveActive,
  openList,
  toggleJob,
  typeQuery,
} from "./compare-state.ts";

const nurse: JobIndexEntry = {
  slug: "nurse" as Slug,
  name: "간호사",
  aliases: [],
  chosung: "ㄱㅎㅅ",
  field: "보건",
  isco08: "2221",
  popularRank: 1,
};
const researcher: JobIndexEntry = {
  slug: "researcher" as Slug,
  name: "연구원",
  aliases: [],
  chosung: "ㅇㄱㅇ",
  field: "과학",
  isco08: "2111",
  popularRank: 2,
};
const teacher: JobIndexEntry = {
  slug: "teacher" as Slug,
  name: "교사",
  aliases: [],
  chosung: "ㄱㅅ",
  field: "교육",
  isco08: "2330",
  popularRank: 3,
};
const designer: JobIndexEntry = {
  slug: "designer" as Slug,
  name: "디자이너",
  aliases: [],
  chosung: "ㄷㅈㅇㄴ",
  field: "디자인",
  isco08: "2166",
  popularRank: 4,
};

const searching = {
  ...initialCompareState,
  query: "간호",
  open: true,
  activeIndex: 0,
};

test("adding a job appends it, announces the count, and clears the search", () => {
  const state = { ...searching, selected: [researcher] };
  assert.deepEqual(toggleJob(state, nurse), {
    ...initialCompareState,
    selected: [researcher, nurse],
    selectionAnnouncement: "간호사를 골랐어요. 2개 선택됨",
  });
});

test("removing a job by slug closes the list and keeps the query", () => {
  const state = { ...searching, selected: [nurse, researcher, teacher] };
  assert.deepEqual(toggleJob(state, { ...researcher }), {
    ...initialCompareState,
    selected: [nurse, teacher],
    selectionAnnouncement: "연구원을 뺐어요. 2개 선택됨",
    query: searching.query,
  });
});

test("adding at the selection limit returns the same state object", () => {
  const state = { ...searching, selected: [nurse, researcher, teacher] };
  assert.strictEqual(toggleJob(state, designer), state);
});

test("typing opens the list and clears the active option", () => {
  const query = "연구";
  assert.deepEqual(typeQuery(initialCompareState, query), {
    ...initialCompareState,
    query: "연구",
    open: true,
  });
  assert.deepEqual(typeQuery(searching, query), {
    ...searching,
    query: "연구",
    activeIndex: null,
  });
});

test("opening the list preserves the query and any active option", () => {
  const state = { ...initialCompareState, query: "간호" };
  assert.deepEqual(openList(state), {
    ...state,
    open: true,
  });
  assert.deepEqual(openList(searching), searching);
});

test("moving without an active option opens the list at the first or last option", () => {
  const down = moveActive(initialCompareState, true, 2);
  const up = moveActive(initialCompareState, false, 2);
  assert.deepEqual(down, {
    ...initialCompareState,
    open: true,
    activeIndex: 0,
  });
  assert.deepEqual(up, { ...initialCompareState, open: true, activeIndex: 2 });
});

test("moving advances one option and clamps at the ends", () => {
  const last = { ...searching, activeIndex: 2 };
  assert.deepEqual(moveActive(searching, true, 2), {
    ...searching,
    activeIndex: 1,
  });
  assert.deepEqual(moveActive(last, false, 2), { ...last, activeIndex: 1 });
  assert.deepEqual(moveActive(searching, false, 2), searching);
  assert.deepEqual(moveActive(last, true, 2), last);
});

test("Escape closes the expanded list and clears the query on a second press", () => {
  const closed = escapeList(searching, true);
  assert.deepEqual(closed, {
    ...searching,
    open: false,
    activeIndex: null,
  });
  assert.deepEqual(escapeList(closed, false), initialCompareState);
});

test("Escape clears the query when an open list has no visible candidates", () => {
  const state = { ...initialCompareState, query: "없는 직업", open: true };
  assert.deepEqual(escapeList(state, false), initialCompareState);
});

test("closing the list clears the active option and keeps the query", () => {
  assert.deepEqual(closeList(searching), {
    ...searching,
    open: false,
    activeIndex: null,
  });
});

test("clearing the active option leaves the list open", () => {
  assert.deepEqual(clearActive(searching), {
    ...searching,
    activeIndex: null,
  });
});

test("adding the first job announces one selection", () => {
  assert.deepEqual(toggleJob(initialCompareState, nurse), {
    ...initialCompareState,
    selected: [nurse],
    selectionAnnouncement: "간호사를 골랐어요. 1개 선택됨",
  });
});

test("transitions that change nothing return the same state object", () => {
  const closed = initialCompareState;
  const opened = { ...initialCompareState, open: true, activeIndex: 2 };
  assert.strictEqual(openList(opened), opened);
  assert.strictEqual(closeList(closed), closed);
  assert.strictEqual(clearActive(closed), closed);
  assert.strictEqual(moveActive(opened, true, 2), opened);
  assert.strictEqual(escapeList(closed, false), closed);
});

test("isAtLimit is true only at three selected jobs", () => {
  assert.equal(isAtLimit(initialCompareState), false);
  assert.equal(
    isAtLimit({ ...initialCompareState, selected: [nurse, researcher] }),
    false,
  );
  assert.equal(
    isAtLimit({
      ...initialCompareState,
      selected: [nurse, researcher, teacher],
    }),
    true,
  );
});

test("getSelectedSlugs lists the selected slugs", () => {
  assert.deepEqual([...getSelectedSlugs(initialCompareState)], []);
  assert.deepEqual(
    [
      ...getSelectedSlugs({
        ...initialCompareState,
        selected: [nurse, teacher],
      }),
    ],
    ["nurse", "teacher"],
  );
});
