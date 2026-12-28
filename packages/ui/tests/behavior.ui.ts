import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { isVisible, measureRing } from "../../../e2e/focus-ring";
import { openStory } from "./open-story";

test.describe("Button", () => {
  test("doesn't submit its form unless asked", async ({ page }) => {
    const story = await openStory(page, "button--in-form");
    await story.getByRole("button", { name: "Back" }).click();
    await expect(story.getByRole("status")).toHaveText("Submitted 0");
    await story.getByRole("button", { name: "Next" }).click();
    await expect(story.getByRole("status")).toHaveText("Submitted 1");
  });

  test("asChild makes one link, with the look and no button", async ({ page }) => {
    const story = await openStory(page, "button--as-link");
    const link = story.getByRole("link", { name: "Start planning" });
    await expect(link).toHaveCSS("min-height", "40px");
    await expect(link).not.toHaveAttribute("type");
    await expect(story.getByRole("button")).toHaveCount(0);
  });

  test("ignores clicks while disabled", async ({ page }) => {
    const story = await openStory(page, "button--disabled");
    await story.getByRole("button", { name: "Planning…" }).click({ force: true });
    await expect(story.getByRole("status")).toHaveText("Pressed 0");
  });

  test("a long label wraps inside its button", async ({ page }) => {
    const story = await openStory(page, "button--long-label");
    const button = story.getByRole("button");
    const { overflow, width } = await button.evaluate((element) => ({
      overflow: element.scrollWidth - element.clientWidth,
      width: element.getBoundingClientRect().width,
    }));
    expect(overflow).toBeLessThanOrEqual(0);
    expect(width).toBeLessThanOrEqual(200);
  });

  test("doesn't lift on hover when motion is reduced", async ({ page }) => {
    const story = await openStory(page, "button--with-icon");
    const button = story.getByRole("button");
    await button.hover();
    await expect(button).not.toHaveCSS("transform", "none");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(button).toHaveCSS("transform", "none");
  });
});

test("an icon button is named by its label", async ({ page }) => {
  const story = await openStory(page, "iconbutton--default");
  await expect(story.getByRole("button", { name: "Play the season" })).toHaveCSS("width", "44px");
});

test.describe("Field", () => {
  test("clicking the label focuses the input", async ({ page }) => {
    const story = await openStory(page, "field--default");
    await story.getByText("ZIP Code *").click();
    await expect(story.getByRole("textbox", { name: "ZIP Code *" })).toBeFocused();
  });

  test("a required field says so", async ({ page }) => {
    const story = await openStory(page, "field--default");
    await expect(story.getByRole("textbox")).toHaveAttribute("aria-required", "true");
    await expect(story.getByRole("textbox")).not.toHaveAttribute("aria-invalid");
  });

  test("an error is announced with its field, after the hint", async ({ page }) => {
    const story = await openStory(page, "field--with-error");
    const input = story.getByRole("textbox", { name: "ZIP Code *" });
    await expect(input).toHaveAccessibleDescription("Sets your frost dates. Enter a 5-digit ZIP code");
    await expect(input).toHaveAttribute("aria-invalid", "true");
  });

  test("a text area is labelled too", async ({ page }) => {
    const story = await openStory(page, "field--multi-line");
    await expect(story.getByRole("textbox", { name: "Anything else?" })).toBeVisible();
  });

  test("two fields don't share an id", async ({ page }) => {
    const story = await openStory(page, "field--two-fields");
    await expect(story.getByRole("spinbutton", { name: "Width (feet)" })).toHaveValue("4");
    await expect(story.getByRole("spinbutton", { name: "Length (feet)" })).toHaveValue("8");
  });
});

test.describe("Select", () => {
  test("keyboard: opens, moves, picks and returns focus", async ({ page }) => {
    const story = await openStory(page, "select--default");
    const box = story.getByRole("combobox", { name: "Garden type" });
    await expect(box).toHaveText("Choose a garden type");
    await box.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("option", { name: "Raised beds" })).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(page.getByRole("option", { name: "In the ground" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(box).toHaveText("In the ground");
    await expect(box).toBeFocused();
  });

  test("Escape closes without changing the value", async ({ page }) => {
    const story = await openStory(page, "select--with-descriptions");
    const box = story.getByRole("combobox");
    await box.click();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("listbox")).toHaveCount(0);
    await expect(box).toHaveText("Full sun");
  });

  test("the last of 40 options can be reached at the bottom of a phone screen", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 600 });
    const story = await openStory(page, "select--many-at-the-bottom");
    await story.getByRole("combobox").focus();
    await page.keyboard.press("Enter");
    const list = page.getByRole("listbox");
    await expect(list).toBeInViewport({ ratio: 1 });
    await page.keyboard.press("End");
    const last = page.getByRole("option", { name: "Plant 40" });
    await expect(last).toBeInViewport({ ratio: 1 });
    await last.click();
    await expect(story.getByRole("combobox")).toHaveText("Plant 40");
  });

  test("the open list has no accessibility problems, and shows where you are", async ({ page }) => {
    const story = await openStory(page, "select--with-descriptions");
    await story.getByRole("combobox").focus();
    await page.keyboard.press("Enter");
    await expect(page.locator("[data-highlighted]")).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).include("[role=listbox]").analyze();
    expect(violations.map((rule) => rule.id)).toEqual([]);
    expect(isVisible(await measureRing(page, "[data-highlighted]"))).toBe(true);
    await expect(page.locator("[data-highlighted]")).toHaveCSS("font-size-adjust", "0.5");
  });

  test("a field's label and error reach it", async ({ page }) => {
    const story = await openStory(page, "select--in-field");
    const box = story.getByRole("combobox", { name: "Garden type *" });
    await expect(box).toHaveAccessibleDescription("Choose a garden type");
    await expect(box).toHaveAttribute("aria-invalid", "true");
  });
});

test.describe("Checkbox", () => {
  test("clicking the label toggles it", async ({ page }) => {
    const story = await openStory(page, "checkbox--default");
    const box = story.getByRole("checkbox", { name: "Tomatoes" });
    await story.getByText("Tomatoes").click();
    await expect(box).toBeChecked();
    await box.press("Space");
    await expect(box).not.toBeChecked();
  });

  test("is big enough to tap", async ({ page }) => {
    const story = await openStory(page, "checkbox--default");
    const { width, height } = (await story.getByRole("checkbox").boundingBox())!;
    expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
  });
});

test.describe("SegmentedControl", () => {
  test("reads as one choice, and arrow keys change it", async ({ page }) => {
    const story = await openStory(page, "segmentedcontrol--default");
    const group = story.getByRole("radiogroup", { name: "How much to plant" });
    await expect(group.getByRole("radio", { name: "Starter" })).toBeChecked();
    await page.keyboard.press("Tab");
    // Held for a moment, as a real key press is: Radix picks the option while the key is down.
    await page.keyboard.press("ArrowRight", { delay: 50 });
    await expect(group.getByRole("radio", { name: "Ambitious" })).toBeChecked();
    await expect(group.getByRole("radio", { name: "Starter" })).not.toBeChecked();
    await group.getByText("Starter").click();
    await expect(group.getByRole("radio", { name: "Starter" })).toBeChecked();
  });

  test("an option can explain itself", async ({ page }) => {
    const story = await openStory(page, "segmentedcontrol--with-explanations");
    await expect(story.getByRole("radio", { name: "Starter" })).toHaveAttribute("title", "Household-sized amounts");
  });
});

test.describe("Tabs", () => {
  test("arrow keys, Home and End move between tabs and wrap around", async ({ page }) => {
    const story = await openStory(page, "tabs--default");
    await expect(story.getByRole("tablist", { name: "Garden notes" })).toBeVisible();
    await page.keyboard.press("Tab");
    for (const [key, name] of [["ArrowRight", "Pests"], ["End", "Harvest"], ["ArrowRight", "Watering"], ["ArrowLeft", "Harvest"], ["Home", "Watering"]]) {
      await page.keyboard.press(key);
      const tab = story.getByRole("tab", { name });
      await expect(tab).toBeFocused();
      await expect(tab).toHaveAttribute("aria-selected", "true");
      await expect(story.getByRole("tabpanel", { name })).toBeVisible();
    }
  });

  test("only the open panel shows on screen", async ({ page }) => {
    const story = await openStory(page, "tabs--default");
    await story.getByRole("tab", { name: "Pests" }).click();
    await expect(story.getByText("What to know about pests.")).toBeVisible();
    await expect(story.getByText("What to know about watering.")).toBeHidden();
    await expect(story.getByRole("tabpanel")).toHaveCount(1);
  });

  test("every panel prints", async ({ page }) => {
    const story = await openStory(page, "tabs--default");
    await page.emulateMedia({ media: "print" });
    for (const name of ["watering", "pests", "harvest"]) await expect(story.getByText(`What to know about ${name}.`)).toBeVisible();
    await expect(story.getByRole("tablist")).toBeHidden();
  });

  test("a static tab isn't announced as a tab", async ({ page }) => {
    const story = await openStory(page, "tabs--static");
    await expect(story.getByText("Raised bed 1")).toBeVisible();
    for (const role of ["tab", "tablist", "tabpanel"] as const) await expect(story.getByRole(role)).toHaveCount(0);
    await expect(story.getByRole("button", { name: "Edit beds" })).toBeVisible();
    await expect(story.getByText("One bed, planted for spring.")).toBeVisible();
  });

  test("a focused tab in a long row scrolls into view", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 600 });
    const story = await openStory(page, "tabs--many-tabs");
    await page.keyboard.press("Tab");
    await page.keyboard.press("End");
    const last = story.getByRole("tab", { name: "Raised bed 12" });
    await expect(last).toBeFocused();
    // Not exactly 1, because the row scrolls to a fraction of a pixel.
    await expect(last).toBeInViewport({ ratio: 0.99 });
  });

  test("on a phone, the control at the end of the row moves above the tabs", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 600 });
    const story = await openStory(page, "tabs--with-end");
    const top = async (role: "button" | "tablist" | "tabpanel") => (await story.getByRole(role).boundingBox())!;
    const [end, tabs, panel] = [await top("button"), await top("tablist"), await top("tabpanel")];
    expect(end.y + end.height).toBeLessThanOrEqual(tabs.y);
    expect(Math.abs(tabs.y + tabs.height - panel.y)).toBeLessThanOrEqual(4);
  });
});

test.describe("Chip", () => {
  test("isn't a toggle unless it's given a state", async ({ page }) => {
    await expect((await openStory(page, "chip--default")).getByRole("button")).not.toHaveAttribute("aria-pressed");
    const chip = (await openStory(page, "chip--toggle")).getByRole("button", { name: "Seeds saved" });
    await expect(chip).toHaveAttribute("aria-pressed", "false");
    await chip.click();
    await expect(chip).toHaveAttribute("aria-pressed", "true");
  });
});

test.describe("Toast", () => {
  test("is announced when it appears", async ({ page }) => {
    const story = await openStory(page, "toast--adding");
    const region = story.getByRole("status");
    await expect(region).toBeAttached();
    await expect(region).toHaveText("");
    await story.getByRole("button").click();
    await expect(region).toHaveText("+10 XP");
  });

  test("doesn't block the button under it", async ({ page }) => {
    const story = await openStory(page, "toast--over-button");
    const toast = (await story.getByText("+10 XP").boundingBox())!;
    await page.mouse.click(toast.x + toast.width - 20, toast.y + toast.height / 2);
    await expect(story.getByRole("button")).toHaveText(/Pressed 1$/);
  });
});

test.describe("Progress", () => {
  for (const [name, shown] of [["below", "0"], ["above", "100"], ["not a number", "0"], ["fraction", "42"]]) {
    test(`a value ${name} shows ${shown}`, async ({ page }) => {
      const story = await openStory(page, "progress--odd-values");
      const bar = story.getByRole("progressbar", { name });
      await expect(bar).toHaveAttribute("aria-valuenow", shown);
      const share = await bar.evaluate((track) => (100 * track.firstElementChild!.getBoundingClientRect().width) / track.clientWidth);
      expect(Math.round(share)).toBe(Number(shown));
    });
  }
});

test("a live speech bubble announces changes", async ({ page }) => {
  await expect((await openStory(page, "speechbubble--live")).getByText("Two beds so far.")).toHaveAttribute("aria-live", "polite");
  await expect((await openStory(page, "speechbubble--default")).getByText("Tell me about your beds.")).not.toHaveAttribute("aria-live");
});

test("a card can be a link", async ({ page }) => {
  const story = await openStory(page, "card--as-link");
  await expect(story.getByRole("link", { name: "Spring beds" })).toHaveCSS("border-top-width", "3px");
});

test.describe("TopBar", () => {
  for (const width of [320, 390, 1280]) {
    test(`is one row at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 600 });
      const bar = (await openStory(page, "topbar--default")).getByRole("navigation", { name: "Main" });
      const middles = await bar.locator("a:visible, button:visible, span:visible").evaluateAll((slots) =>
        slots.map((slot) => { const box = slot.getBoundingClientRect(); return box.top + box.height / 2; }),
      );
      expect(middles.length).toBeGreaterThanOrEqual(3);
      expect(Math.max(...middles) - Math.min(...middles)).toBeLessThanOrEqual(2);
    });
  }

  for (const id of ["topbar--default", "topbar--long-action"]) {
    test(`cuts nothing off at 320 and 561px: ${id}`, async ({ page }) => {
      for (const width of [320, 561]) {
        await page.setViewportSize({ width, height: 600 });
        const bar = (await openStory(page, id)).getByRole("navigation");
        const outside = await bar.evaluate((nav) => {
          const frame = nav.getBoundingClientRect();
          return [...nav.querySelectorAll("a, button, span")]
            .map((slot) => ({ text: slot.textContent, box: slot.getBoundingClientRect() }))
            .filter(({ box }) => box.width > 0 && (box.left < frame.left || box.right > frame.right || box.top < frame.top || box.bottom > frame.bottom))
            .map(({ text }) => text);
        });
        expect(outside).toEqual([]);
      }
    });
  }

  test("links and the theme switch leave the tab order on phones", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 600 });
    const story = await openStory(page, "topbar--default");
    await page.keyboard.press("Tab");
    await expect(story.getByRole("link", { name: "SoilMate home" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(story.getByRole("link", { name: "Start planning" })).toBeFocused();
  });
});

test.describe("FieldGroup", () => {
  test("each label works its own checkbox", async ({ page }) => {
    const story = await openStory(page, "field--group");
    await story.getByText("Flowers").click();
    await expect(story.getByRole("checkbox", { name: "Flowers" })).toBeChecked();
    await expect(story.getByRole("checkbox", { name: "Vegetables" })).not.toBeChecked();
  });

  test("the error belongs to the whole group", async ({ page }) => {
    const story = await openStory(page, "field--group");
    const group = story.getByRole("group", { name: "What do you want to grow? *" });
    await expect(group).toHaveAccessibleDescription("Pick any. Pick at least one");
    await expect(story.getByRole("checkbox", { name: "Herbs" })).not.toHaveAttribute("aria-invalid");
  });
});

test("a segmented control in a field gets its error, and isn't stretched", async ({ page }) => {
  const story = await openStory(page, "field--segmented");
  const group = story.getByRole("radiogroup", { name: "Amount" });
  await expect(group).toHaveAccessibleDescription("Pick one");
  await expect(group).toHaveAttribute("aria-invalid", "true");
  expect((await group.boundingBox())!.width).toBeLessThan(400);
});

for (const width of [320, 390]) {
  test(`every notes tab is in view at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 600 });
    const story = await openStory(page, "tabs--wrapping");
    for (const tab of await story.getByRole("tab").all()) await expect(tab).toBeInViewport({ ratio: 0.99 });
  });
}

test("a title tab is as big as the tabs it stands in for, on the smallest phones too", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 600 });
  const size = (element: Element) => getComputedStyle(element).fontSize;
  const title = await (await openStory(page, "tabs--static")).getByText("Raised bed 1").evaluate(size);
  const tab = await (await openStory(page, "tabs--many-tabs")).getByRole("tab").first().evaluate(size);
  expect(title).toBe(tab);
});

test("a button among the top bar's links keeps its own colors", async ({ page }) => {
  const story = await openStory(page, "topbar--button-in-links");
  await expect(story.getByRole("link", { name: "Start planning" })).toHaveCSS("color", "rgb(255, 248, 232)");
});

test("a top bar link keeps the space before its count", async ({ page }) => {
  const story = await openStory(page, "topbar--default");
  const link = story.getByRole("link", { name: "Your albums" });
  await link.evaluate((element) => { element.innerHTML = "Your albums <span>(3)</span>"; });
  expect(await link.evaluate((element) => (element as HTMLElement).innerText)).toBe("Your albums (3)");
});

test("Night garden darkens the page, but not a day surface", async ({ page }) => {
  const story = await openStory(page, "card--item", "night");
  await expect(story).toHaveCSS("background-color", "rgb(13, 24, 19)");
  await expect(story).toHaveCSS("color-scheme", "dark");
  const card = story.locator("p").first().locator("..");
  const night = await card.evaluate((element) => getComputedStyle(element).backgroundColor);
  await page.locator("#storybook-root").evaluate((root) => root.setAttribute("data-surface", "day"));
  await expect(card).not.toHaveCSS("background-color", night);
  await expect(card).toHaveCSS("color", "rgb(43, 33, 24)");
  await expect(card).toHaveCSS("color-scheme", "light");
});

test("a night block on a day page has light text", async ({ page }) => {
  const story = await openStory(page, "tokens--night");
  await expect(story.locator('[data-theme="night"]')).toHaveCSS("color", "rgb(243, 234, 210)");
});

test("an icon-only segment is still named, and says so on hover", async ({ page }) => {
  const story = await openStory(page, "segmentedcontrol--icon-only");
  const night = story.getByRole("radio", { name: "Night", exact: true });
  await expect(night).toHaveAttribute("title", "Night");
  await expect(night).toHaveText("");
  await night.click();
  await expect(night).toBeChecked();
});

test("the top bar doesn't print", async ({ page }) => {
  const story = await openStory(page, "topbar--default");
  await page.emulateMedia({ media: "print" });
  await expect(story.locator("nav")).toBeHidden();
});

for (const [id, surface, theme] of [["card--sheet", "", "day"], ["card--item", "", "day"], ["tabs--default", "", "day"], ["card--sheet", "day", "day"], ["card--sheet", "", "night"], ["card--sheet", "day", "night"]] as const) {
  test(`prints black on white, without shadows: ${id}, ${theme}${surface && " on a day surface"}`, async ({ page }) => {
    const story = await openStory(page, id, theme);
    if (surface) await page.locator("#storybook-root").evaluate((root) => root.setAttribute("data-surface", "day"));
    await page.emulateMedia({ media: "print" });
    const card = story.locator("p").first().locator("..");
    await expect(card).toHaveCSS("background-color", "rgb(255, 255, 255)");
    await expect(card).toHaveCSS("color", "rgb(0, 0, 0)");
    await expect(card).toHaveCSS("box-shadow", "none");
  });
}

test.describe("In high-contrast mode, where backgrounds are dropped", () => {
  test.beforeEach(({ page }) => page.emulateMedia({ forcedColors: "active" }));

  /** The color drawn near the left or right edge of something, as a one-pixel picture. */
  async function colorAt(page: Page, target: Locator, side: "left" | "right" = "left") {
    const box = (await target.boundingBox())!;
    const clip = { x: Math.round(side === "left" ? box.x + 7 : box.x + box.width - 7), y: Math.round(box.y + box.height / 2), width: 1, height: 1 };
    return (await page.screenshot({ clip })).toString("base64");
  }

  test("the chosen segment stands out", async ({ page }) => {
    const story = await openStory(page, "segmentedcontrol--default");
    const chosen = await colorAt(page, story.getByRole("radio", { name: "Starter" }));
    expect(chosen).not.toBe(await colorAt(page, story.getByRole("radio", { name: "Ambitious" })));
  });

  test("a selected chip stands out", async ({ page }) => {
    const selected = await colorAt(page, (await openStory(page, "chip--selected")).getByRole("button"));
    expect(selected).not.toBe(await colorAt(page, (await openStory(page, "chip--default")).getByRole("button")));
  });

  test("a speech bubble has no tail, which would be a solid block", async ({ page }) => {
    const story = await openStory(page, "speechbubble--default");
    const tail = await story.getByText("Tell me about your beds.").evaluate((bubble) =>
      ["::before", "::after"].map((part) => getComputedStyle(bubble, part).display));
    expect(tail).toEqual(["none", "none"]);
  });

  test("a progress bar shows how full it is", async ({ page }) => {
    const track = (await openStory(page, "progress--medium")).getByRole("progressbar");
    expect(await colorAt(page, track, "left")).not.toBe(await colorAt(page, track, "right"));
  });
});
