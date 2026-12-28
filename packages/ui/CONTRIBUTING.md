# Contributing

How the library changes without breaking the app that runs on it.

## Adding a component

It needs all of these:

1. **Two real uses** in the app. One use stays in the app.
2. **Its own folder** in `src`, exported from `src/index.ts`. It takes what it shows as props, and knows nothing about plants or gardens.
3. **Tokens only.** No raw colors, text sizes, corners or shadows. If a job has no token yet, add one.
4. **A story for each state,** including long text. Every story gets the shared checks by itself.
5. **A test for its behavior** in `tests/behavior.ui.ts`: keyboard, screen reader names, printing.
6. **A docs page** beside its stories: when to use it, when not to, keyboard, options.
7. **A changelog note.**

## Adding a changelog note

```bash
bunx changeset
```

Pick the kind of version, then write what changed for someone using the component.

| Kind | When |
|---|---|
| Patch | A fix. Nothing to change in the app |
| Minor | Something new, or something marked as going away |
| Major | An option removed or renamed, or one that now does something else |

`bun run ui:changes` fails if the library has changed since the last release and no note is waiting. It can't tell whether one note covers every change, so check that yourself. After a new version, it starts again once the tag is made.

## Retiring something

1. Mark it with `@deprecated` in the code, and name what to use instead.
2. Say the same in the changelog, in a minor version.
3. Keep both working for at least one minor version.
4. Remove the old one in a major version.

## Releasing

1. `bun run ui:version` turns the waiting notes into a version number and a changelog entry. Add the date to its heading.
2. Commit, push to `main`, and wait for every check to pass. The docs publish themselves.
3. `bun run ui:tag`, then push the tag it names.

Nothing is published to npm.
