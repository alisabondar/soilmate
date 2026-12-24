import { expect, test } from "bun:test";
import { compareBudget, compareExceptions, countRawElements, measureCss, measureTsx } from "./measure";

test("measureCss counts distinct values", () => {
  const css = ".btn{color:#FFF;font-size:1rem;box-shadow:none}.b{color:#fff;font-size:2rem}@media (max-width:560px){.b{color:#000}}";
  expect(measureCss([{ path: "a.css", text: css }])).toEqual({
    hexColors: 2, fontSizes: 2, boxShadows: 1, breakpoints: 1, buttonStylesheets: 1,
  });
});

test("measureCss ignores comments, and class names that only look like colors", () => {
  const css = "/* .btn { color: #123456 } */ #fade .x { font-size: 1rem !important } .y { font-size: 1rem }";
  expect(measureCss([{ path: "a.css", text: css }])).toEqual({
    hexColors: 0, fontSizes: 1, boxShadows: 0, breakpoints: 0, buttonStylesheets: 0,
  });
});

test("only screen widths count as breakpoints", () => {
  const css = "@container (max-width: 90px) { .x { top: 0 } } @media print and (max-width: 700px) { .x { top: 0 } }";
  expect(measureCss([{ path: "a.css", text: css }]).breakpoints).toBe(1);
});

test("measureTsx works out adoption", () => {
  const text = 'import { Button } from "@soilmate/ui";\n<><Button/><Button/><Button/><button/></>';
  expect(measureTsx([{ path: "a.tsx", text }])).toEqual({
    rawButtons: 1, rawInputs: 0, libraryElements: 3, adoption: 0.75,
  });
});

test("measureTsx follows renamed and compound imports, and skips text that isn't an element", () => {
  const text = `import { Tabs, Button as B } from "@soilmate/ui";
import { Card } from "./card";
// <button> in a comment
const note = "<input>";
<Tabs.Root><B>Go</B><Card/><textarea/></Tabs.Root>`;
  expect(measureTsx([{ path: "a.tsx", text }])).toEqual({
    rawButtons: 0, rawInputs: 1, libraryElements: 2, adoption: 2 / 3,
  });
});

test("adoption is 0 when there is nothing to count", () => {
  expect(measureTsx([]).adoption).toBe(0);
});

test("a file may go down but not up, and a new file starts at zero", () => {
  expect(compareBudget({ "a.css": 4 }, { "a.css": 5 })).toEqual([]);
  expect(compareBudget({ "a.css": 6 }, { "a.css": 5 })).toEqual(["a.css: 6 raw values, 5 allowed"]);
  expect(compareBudget({ "new.css": 1 }, {})).toEqual(["new.css: 1 raw values, 0 allowed"]);
});

const slider = { file: "a.tsx", element: "input" as const, count: 1, reason: "The library has no slider" };

test("countRawElements counts each file, with a textarea as an input", () => {
  const files = [{ path: "a.tsx", text: "<><button/><button/><textarea/></>" }, { path: "b.tsx", text: "<p/>" }];
  expect(countRawElements(files)).toEqual({ "a.tsx": { button: 2, input: 1 } });
});

test("a listed raw element is allowed, one more isn't, and a listing nobody needs has to go", () => {
  expect(compareExceptions({ "a.tsx": { button: 0, input: 1 } }, [slider])).toEqual({ unlisted: [], unused: [], listed: 1 });
  expect(compareExceptions({ "a.tsx": { button: 1, input: 2 } }, [slider])).toEqual({
    unlisted: ["a.tsx: 1 raw button, 0 listed", "a.tsx: 2 raw input, 1 listed"], unused: [], listed: 1,
  });
  expect(compareExceptions({}, [slider])).toEqual({ unlisted: [], unused: ["a.tsx: 1 input listed, 0 found"], listed: 0 });
});

test("listed elements don't count against adoption", () => {
  const text = 'import { Button } from "@soilmate/ui";\n<><Button/><input/></>';
  expect(measureTsx([{ path: "a.tsx", text }], 1).adoption).toBe(1);
});
