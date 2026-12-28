import type { Meta, StoryObj } from "@storybook/react-vite";
import type { CSSProperties } from "react";
import { cx } from "../cx";
import { TOKEN_JOBS } from "./token-jobs";
import styles from "./Tokens.module.css";

const color = (token: string): CSSProperties => ({ background: token });

function Group({ name, sample }: { name: string; sample?: (token: string) => CSSProperties }) {
  return (
    <ul className={styles.grid}>
      {Object.entries(TOKEN_JOBS[name]).map(([token, job]) => (
        <li key={token} className={styles.token}>
          {sample ? <span className={cx(styles.swatch, name === "Shadows" && styles.raised)} style={sample(`var(--sm-${token})`)} /> : null}
          <span className={styles.name}>--sm-{token}</span>
          <span className={styles.job}>{job}</span>
        </li>
      ))}
    </ul>
  );
}

const meta: Meta = { title: "Tokens", parameters: { docs: { canvas: { sourceState: "none" } } } };
export default meta;

const COLORS = ["Surfaces", "Text and lines", "Actions and meaning", "Focus ring"];

function ColorGroups() {
  return COLORS.map((name) => (
    <section key={name} className={styles.section}>
      <h3 className={styles.heading}>{name}</h3>
      <Group name={name} sample={color} />
    </section>
  ));
}

export const Colors: StoryObj = { render: () => <ColorGroups /> };
export const Night: StoryObj = { render: () => <div data-theme="night" className={styles.night}><ColorGroups /></div> };
export const Shadows: StoryObj = { render: () => <Group name="Shadows" sample={(boxShadow) => ({ boxShadow })} /> };
export const Text: StoryObj = {
  render: () => (
    <ul className={styles.sizes}>
      {Object.entries(TOKEN_JOBS["Text sizes"]).map(([token, job]) => (
        <li key={token}>
          <span style={{ fontSize: `var(--sm-${token})` }}>Beans</span>
          <span className={styles.job}>--sm-{token}: {job}</span>
        </li>
      ))}
    </ul>
  ),
};
export const Space: StoryObj = { render: () => <Group name="Space" sample={(width) => ({ width })} /> };
export const Corners: StoryObj = { render: () => <Group name="Corners" sample={(borderRadius) => ({ borderRadius })} /> };
export const Borders: StoryObj = { render: () => <Group name="Borders" sample={(borderWidth) => ({ borderWidth })} /> };
export const Rest: StoryObj = { name: "Everything else", render: () => <Group name="Everything else" /> };
