import type { ReactNode } from "react";
import styles from "./TopBar.module.css";

export interface TopBarProps {
  /** A link to the home page. The app passes its own links, so routing stays with the app. */
  home: ReactNode;
  badge?: ReactNode;
  /** Page links. Phones have no room for them, so they need to be reachable elsewhere too. */
  links?: ReactNode;
  /** Hidden on phones as well. Put it in the footer there. */
  themeSwitch?: ReactNode;
  action?: ReactNode;
}

export function TopBar({ home, badge, links, themeSwitch, action }: TopBarProps) {
  return (
    <nav aria-label="Main" className={styles.bar}>
      <div className={styles.inner}>
        <div className={styles.home}>{home}</div>
        <div className={styles.end}>
          {badge}
          {links ? <div className={styles.links}>{links}</div> : null}
          {themeSwitch ? <div className={styles.themeSwitch}>{themeSwitch}</div> : null}
          {action}
        </div>
      </div>
    </nav>
  );
}
