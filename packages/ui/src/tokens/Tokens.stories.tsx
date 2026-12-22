import type { Meta, StoryObj } from "@storybook/react-vite";
import styles from "./Tokens.module.css";

const COLORS: Record<string, string> = {
  cloth: "The green table behind everything",
  frame: "Dark edge of sheets and boxes",
  page: "The album's page",
  paper: "Cards and bars on a page",
  field: "Inside form fields and chips",
  garden: "The drawn garden's lawn",
  ink: "Text, borders and hard shadows",
  "ink-muted": "Less important text",
  title: "Headings",
  placeholder: "Example text in an empty field",
  rule: "Thin dividing lines",
  "accent-green": "Small green details",
  action: "The main button",
  "action-hover": "The main button, pointer over it",
  "on-action": "Text on the main button",
  danger: "Errors and deleting",
  "danger-soft": "Behind red text, pointer over it",
  info: "Neutral notes",
  highlight: "Gold buttons, progress and XP",
  "highlight-hover": "Gold buttons, pointer over them",
  selected: "The option in use",
  track: "The empty part of a progress bar",
  "focus-on-cloth": "Focus ring on green",
  "focus-on-paper": "Focus ring on cream",
  "focus-on-garden": "Focus ring on the lawn",
};

const meta: Meta = { title: "Tokens" };
export default meta;

export const Colors: StoryObj = {
  render: () => (
    <ul className={styles.grid}>
      {Object.entries(COLORS).map(([name, job]) => (
        <li key={name} className={styles.token}>
          <span className={styles.swatch} style={{ background: `var(--sm-${name})` }} />
          <span className={styles.name}>--sm-{name}</span>
          <span className={styles.job}>{job}</span>
        </li>
      ))}
    </ul>
  ),
};
