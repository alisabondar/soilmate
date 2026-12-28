import Link from "next/link";
import type { ReactNode } from "react";
import { TopBar } from "@soilmate/ui";
import LevelBadge from "../progress/LevelBadge";
import ThemeSwitch from "./ThemeSwitch";

interface SiteTopBarProps {
  /** The gardener's level. Left out while a page is loading. */
  badge?: boolean;
  /** Hidden on phones, so each link needs to be somewhere else there too. */
  links?: ReactNode;
  action?: ReactNode;
}

/** The bar at the top of every page. */
export default function SiteTopBar({ badge = true, links, action }: SiteTopBarProps) {
  return (
    <TopBar
      home={<Link href="/" aria-label="SoilMate home">SoilMate</Link>}
      badge={badge ? <LevelBadge /> : null}
      links={links}
      themeSwitch={<ThemeSwitch />}
      action={action}
    />
  );
}
