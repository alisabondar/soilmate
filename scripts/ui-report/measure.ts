import ts from "typescript";

export type SourceFile = { path: string; text: string };

const withoutComments = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, "");

/** How many different raw values the stylesheets use, and how many of them style buttons. */
export function measureCss(files: SourceFile[]) {
  const hexColors = new Set<string>();
  const fontSizes = new Set<string>();
  const boxShadows = new Set<string>();
  const breakpoints = new Set<string>();
  let buttonStylesheets = 0;

  for (const file of files) {
    const css = withoutComments(file.text);
    // Declarations end at ";" or "}"; a selector like "a:hover" ends at "{", so it never matches.
    for (const [, property, raw] of css.matchAll(/([\w-]+)\s*:\s*([^;{}]+)(?=[;}])/g)) {
      const value = raw.replace(/!important/, "").trim().replace(/\s+/g, " ");
      for (const [hex] of value.matchAll(/#[0-9a-f]{3,8}\b/gi)) hexColors.add(hex.toLowerCase());
      if (property === "font-size") fontSizes.add(value);
      if (property === "box-shadow") boxShadows.add(value);
    }
    // Only @media: container queries measure a component, not the screen.
    for (const [query] of css.matchAll(/@media[^{]*/g)) {
      for (const [, width] of query.matchAll(/max-width\s*:\s*([\d.]+px)/g)) breakpoints.add(width);
    }
    if ([...css.matchAll(/([^{};]+)\{/g)].some(([, selector]) => /btn|button/i.test(selector))) buttonStylesheets += 1;
  }

  return {
    hexColors: hexColors.size,
    fontSizes: fontSizes.size,
    boxShadows: boxShadows.size,
    breakpoints: breakpoints.size,
    buttonStylesheets,
  };
}

/** The JSX tags in a file, in order, such as "button" or "Tabs.Root". */
function tagsIn(source: ts.SourceFile): string[] {
  const tags: string[] = [];
  const visit = (node: ts.Node) => {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) tags.push(node.tagName.getText(source));
    ts.forEachChild(node, visit);
  };
  visit(source);
  return tags;
}

const parse = (file: SourceFile) => ts.createSourceFile(file.path, file.text, ts.ScriptTarget.Latest, false, ts.ScriptKind.TSX);

export type RawElements = { button: number; input: number };

/** Raw buttons and fields in each file that has any. A textarea counts as an input. */
export function countRawElements(files: SourceFile[]): Record<string, RawElements> {
  return Object.fromEntries(
    files
      .map((file) => {
        const tags = tagsIn(parse(file));
        const count = (...names: string[]) => tags.filter((tag) => names.includes(tag)).length;
        return [file.path, { button: count("button"), input: count("input", "textarea") }] as const;
      })
      .filter(([, { button, input }]) => button + input > 0),
  );
}

/** How many elements come from the library, next to the raw ones. The `listed` exceptions don't count against it. */
export function measureTsx(files: SourceFile[], listed = 0) {
  let libraryElements = 0;
  for (const file of files) {
    const source = parse(file);
    const fromLibrary = new Set<string>();
    for (const statement of source.statements) {
      if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier)) continue;
      if (statement.moduleSpecifier.text !== "@soilmate/ui") continue;
      const names = statement.importClause?.namedBindings;
      if (names && ts.isNamedImports(names)) names.elements.forEach((name) => fromLibrary.add(name.name.text));
    }
    // "Tabs.Root" belongs to "Tabs".
    libraryElements += tagsIn(source).filter((tag) => fromLibrary.has(tag.split(".")[0])).length;
  }

  const raw = Object.values(countRawElements(files));
  const rawButtons = raw.reduce((sum, { button }) => sum + button, 0);
  const rawInputs = raw.reduce((sum, { input }) => sum + input, 0);
  const total = libraryElements + rawButtons + rawInputs - listed;
  return { rawButtons, rawInputs, libraryElements, adoption: total ? libraryElements / total : 0 };
}

/** A raw element that stays, from ui-exceptions.json. */
export type Exception = { file: string; element: keyof RawElements; count: number; reason: string };

/** Raw elements beyond the listed ones, and listings that no longer match anything. */
export function compareExceptions(actual: Record<string, RawElements>, exceptions: Exception[]) {
  const allowed = (file: string, element: keyof RawElements) =>
    exceptions.filter((item) => item.file === file && item.element === element).reduce((sum, { count }) => sum + count, 0);
  const elements = ["button", "input"] as const;
  const unlisted = Object.entries(actual).flatMap(([file, raw]) =>
    elements
      .filter((element) => raw[element] > allowed(file, element))
      .map((element) => `${file}: ${raw[element]} raw ${element}, ${allowed(file, element)} listed`));
  const unused = [...new Set(exceptions.map(({ file }) => file))].flatMap((file) =>
    elements
      .filter((element) => allowed(file, element) > (actual[file]?.[element] ?? 0))
      .map((element) => `${file}: ${allowed(file, element)} ${element} listed, ${actual[file]?.[element] ?? 0} found`));
  const listed = [...new Set(exceptions.map(({ file }) => file))].reduce((sum, file) =>
    sum + elements.reduce((part, element) => part + Math.min(allowed(file, element), actual[file]?.[element] ?? 0), 0), 0);
  return { unlisted, unused, listed };
}

/** One message for each file with more raw values than it's allowed. A file not in the budget is allowed none. */
export function compareBudget(actual: Record<string, number>, budget: Record<string, number>): string[] {
  return Object.entries(actual)
    .filter(([path, count]) => count > (budget[path] ?? 0))
    .map(([path, count]) => `${path}: ${count} raw values, ${budget[path] ?? 0} allowed`);
}
