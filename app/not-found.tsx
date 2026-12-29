import type { Metadata } from "next";
import Link from "next/link";
import { Button, Card } from "@soilmate/ui";
import { Rosie } from "./components/Rosie";
import NavAlbumsLink from "./components/albums/NavAlbumsLink";
import SiteFooter from "./components/site/SiteFooter";
import SiteTopBar from "./components/site/SiteTopBar";
import "./not-found.css";

export const metadata: Metadata = { title: "Page not found · SoilMate" };

/** What an address that leads nowhere shows. */
export default function NotFound() {
  return (
    <div>
      <SiteTopBar
        links={<NavAlbumsLink />}
        action={<Button asChild><Link href="/planner">Start planning</Link></Button>}
      />

      <main className="container not-found">
        <Card variant="sheet" className="not-found-card">
          <Rosie size={96} className="rosie-float" />
          <h1 className="not-found-title">Nothing planted here</h1>
          <p>This page doesn&apos;t exist. Any garden you&apos;ve saved is still in your albums.</p>
          <div className="not-found-links">
            <Button asChild><Link href="/">Back to the start</Link></Button>
            <Button variant="secondary" asChild><Link href="/albums">Open your albums</Link></Button>
          </div>
        </Card>
      </main>

      <SiteFooter />
    </div>
  );
}
