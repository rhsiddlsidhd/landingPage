import { expect, test, type Locator, type Page } from "@playwright/test";

async function openCompare(page: Page) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const compare = page.getByRole("region", {
    name: "관심 직업 3개, 나란히 놓고 보자.",
    exact: true,
  });
  await compare.scrollIntoViewIfNeeded();
  return compare;
}

async function fillSearch(search: Locator, query: string, option: Locator) {
  await expect(async () => {
    await search.fill("", { timeout: 1_000 });
    await search.fill(query, { timeout: 1_000 });
    await expect(option).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 15_000 });
}

test("navigates search options and selects the active job with the keyboard", async ({
  page,
}) => {
  const compare = await openCompare(page);
  const search = compare.getByRole("combobox", {
    name: "직업 검색",
    exact: true,
  });
  const listbox = compare.getByRole("listbox", {
    name: "직업 검색 후보",
    exact: true,
  });
  const first = listbox.getByRole("option", {
    name: "소프트웨어 개발자",
    exact: true,
  });
  const last = listbox.getByRole("option", { name: "웹 개발자", exact: true });

  await fillSearch(search, "개발", first);
  await expect(listbox).toBeVisible();
  await expect(search).toHaveAttribute("aria-expanded", "true");
  await expect(listbox.getByRole("option")).toHaveText([
    "소프트웨어 개발자",
    "웹 개발자",
  ]);
  await expect(listbox.getByRole("option", { selected: true })).toHaveCount(0);

  await search.press("ArrowDown");
  await expect(first).toHaveAttribute("aria-selected", "true");
  await expect(search).toHaveAttribute(
    "aria-activedescendant",
    (await first.getAttribute("id")) ?? "",
  );

  await search.press("Home");
  await expect(listbox.getByRole("option", { selected: true })).toHaveCount(0);
  await search.press("ArrowUp");
  await expect(last).toHaveAttribute("aria-selected", "true");
  await expect(search).toHaveAttribute(
    "aria-activedescendant",
    (await last.getAttribute("id")) ?? "",
  );

  await search.press("Enter");
  await expect(search).toHaveValue("");
  await expect(search).toHaveAttribute("aria-expanded", "false");
  await expect(listbox).toBeHidden();
  await expect(search).toBeFocused();
  const selected = compare.getByRole("list", {
    name: "고른 직업",
    exact: true,
  });
  await expect(selected.getByText("웹 개발자", { exact: true })).toBeVisible();
});

test("closes the search list on Escape and clears the query on a second Escape", async ({
  page,
}) => {
  const compare = await openCompare(page);
  const search = compare.getByRole("combobox", {
    name: "직업 검색",
    exact: true,
  });
  const listbox = compare.getByRole("listbox", {
    name: "직업 검색 후보",
    exact: true,
  });
  const option = listbox.getByRole("option", { name: "간호사", exact: true });

  await fillSearch(search, "간호사", option);
  await expect(listbox).toBeVisible();
  await search.press("Escape");
  await expect(listbox).toBeHidden();
  await expect(search).toHaveAttribute("aria-expanded", "false");
  await expect(search).toHaveValue("간호사");

  await search.press("Escape");
  await expect(search).toHaveValue("");
  await expect(listbox).toBeHidden();
});

test("caps selection at three jobs and prevents adding a fourth", async ({
  page,
}) => {
  const compare = await openCompare(page);
  const popular = compare.getByRole("list", { name: "인기 직업", exact: true });
  for (const name of ["중·고등 교사", "간호사", "운동선수"]) {
    await popular.getByRole("button", { name, exact: true }).click();
  }

  await expect(
    compare.getByText("직업은 최대 3개까지 고를 수 있어요.", { exact: true }),
  ).toBeVisible();
  await expect(
    compare.getByRole("combobox", { name: "직업 검색", exact: true }),
  ).toHaveJSProperty("readOnly", true);
  for (const name of ["헤어 디자이너", "경찰관", "사무원"]) {
    await expect(
      popular.getByRole("button", { name, exact: true }),
    ).toHaveAttribute("aria-disabled", "true");
  }

  const selected = compare.getByRole("list", {
    name: "고른 직업",
    exact: true,
  });
  await expect(selected.getByRole("listitem")).toHaveCount(3);
  const fourth = popular.getByRole("button", { name: "경찰관", exact: true });
  // Deliver the click even though Playwright treats aria-disabled as disabled.
  await fourth.click({ force: true });
  await expect(fourth).toBeFocused();
  await expect(fourth).toHaveAttribute("aria-pressed", "false");
  await expect(selected.getByRole("listitem")).toHaveCount(3);
  await expect(selected.getByText("경찰관", { exact: true })).toHaveCount(0);
  await expect(
    compare.getByRole("status").filter({ hasText: /개 선택됨$/ }),
  ).toHaveText("운동선수를 골랐어요. 3개 선택됨");
});

test("selects a clicked option and keeps focus in the search box", async ({
  page,
}) => {
  const compare = await openCompare(page);
  const search = compare.getByRole("combobox", {
    name: "직업 검색",
    exact: true,
  });
  const listbox = compare.getByRole("listbox", {
    name: "직업 검색 후보",
    exact: true,
  });
  const option = listbox.getByRole("option", { name: "간호사", exact: true });

  await fillSearch(search, "간호사", option);
  await option.click();
  await expect(search).toBeFocused();
  await expect(search).toHaveValue("");
  await expect(search).toHaveAttribute("aria-expanded", "false");
  await expect(
    compare
      .getByRole("list", { name: "고른 직업", exact: true })
      .getByText("간호사", { exact: true }),
  ).toBeVisible();
});

test("moves focus after each removal and updates the submit button", async ({
  page,
}) => {
  const compare = await openCompare(page);
  const popular = compare.getByRole("list", { name: "인기 직업", exact: true });
  const selected = compare.getByRole("list", {
    name: "고른 직업",
    exact: true,
  });
  const submit = compare.getByRole("button", { name: "비교하기", exact: true });
  await popular.getByRole("button", { name: "간호사", exact: true }).click();
  await popular.getByRole("button", { name: "경찰관", exact: true }).click();
  await expect(submit).toBeEnabled();

  await selected
    .getByRole("button", { name: "간호사 제거", exact: true })
    .click();
  await expect(compare.getByText("고른 직업", { exact: true })).toBeFocused();
  await expect(
    compare.getByRole("button", { name: "결과 보기", exact: true }),
  ).toBeEnabled();

  await selected
    .getByRole("button", { name: "경찰관 제거", exact: true })
    .click();
  await expect(compare.getByText("인기 직업", { exact: true })).toBeFocused();
  await expect(selected).toBeHidden();
  await expect(submit).toBeDisabled();
  await expect(
    compare.getByText("직업을 1개 이상 골라 주세요.", { exact: true }),
  ).toBeVisible();
});

test("announces selections and removals with the correct Korean particles", async ({
  page,
}) => {
  const compare = await openCompare(page);
  const popular = compare.getByRole("list", { name: "인기 직업", exact: true });
  // NearViewport also renders a status region; pick the selection announcer.
  const status = compare.getByRole("status").filter({ hasText: /개 선택됨$/ });

  await popular.getByRole("button", { name: "경찰관", exact: true }).click();
  await expect(status).toHaveText("경찰관을 골랐어요. 1개 선택됨");
  await compare
    .getByRole("button", { name: "경찰관 제거", exact: true })
    .click();
  await expect(status).toHaveText("경찰관을 뺐어요. 0개 선택됨");

  await popular.getByRole("button", { name: "간호사", exact: true }).click();
  await expect(status).toHaveText("간호사를 골랐어요. 1개 선택됨");
  await compare
    .getByRole("button", { name: "간호사 제거", exact: true })
    .click();
  await expect(status).toHaveText("간호사를 뺐어요. 0개 선택됨");
});

test("toggles aria-pressed when pressing a popular job button twice", async ({
  page,
}) => {
  const compare = await openCompare(page);
  const popular = compare.getByRole("list", { name: "인기 직업", exact: true });
  const nurse = popular.getByRole("button", { name: "간호사", exact: true });

  await expect(nurse).toHaveAttribute("aria-pressed", "false");
  await nurse.click();
  await expect(nurse).toHaveAttribute("aria-pressed", "true");
  await nurse.click();
  await expect(nurse).toHaveAttribute("aria-pressed", "false");
});
