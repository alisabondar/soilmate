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

/** Raw buttons and fields next to library elements. Adoption is the library's share of them. */
export function measureTsx(files: SourceFile[]) {
  let rawButtons = 0;
  let rawInputs = 0;
  let libraryElements = 0;

  for (const file of files) {
    const source = ts.createSourceFile(file.path, file.text, ts.ScriptTarget.Latest, false, ts.ScriptKind.TSX);
    const fromLibrary = new Set<string>();
    for (const statement of source.statements) {
      if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier)) continue;
      if (statement.moduleSpecifier.text !== "@soilmate/ui") continue;
      const names = statement.importClause?.namedBindings;
      if (names && ts.isNamedImports(names)) names.elements.forEach((name) => fromLibrary.add(name.name.text));
    }

    const visit = (node: ts.Node) => {
      if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
        const tag = node.tagName.getText(source);
        if (tag === "button") rawButtons += 1;
        else if (tag === "input" || tag === "textarea") rawInputs += 1;
        // "Tabs.Root" belongs to "Tabs".
        else if (fromLibrary.has(tag.split(".")[0])) libraryElements += 1;
      }
      ts.forEachChild(node, visit);
    };
    visit(source);
  }

  const total = libraryElements + rawButtons + rawInputs;
  return { rawButtons, rawInputs, libraryElements, adoption: total ? libraryElements / total : 0 };
}

/** One message for each file with more raw values than it's allowed. A file not in the budget is allowed none. */
export function compareBudget(actual: Record<string, number>, budget: Record<string, number>): string[] {
  return Object.entries(actual)
    .filter(([path, count]) => count > (budget[path] ?? 0))
    .map(([path, count]) => `${path}: ${count} raw values, ${budget[path] ?? 0} allowed`);
}
