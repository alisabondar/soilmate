import type { CSSProperties } from "react";
import Link from "next/link";
import { Button, Card } from "@soilmate/ui";
import GardenDiorama from "./components/GardenDiorama";
import NavAlbumsLink from "./components/albums/NavAlbumsLink";
import PixelSprite from "./components/PixelSprite";
import { Rosie } from "./components/Rosie";
import SiteFooter from "./components/site/SiteFooter";
import SiteTopBar from "./components/site/SiteTopBar";
import { createExampleGardenPlan } from "../lib/garden-plan";
import { findPlantFacts } from "../lib/plant-facts";
import "./components/card-frame.art.css";
import "./home.css";
import "./home.art.css";

interface HeroCard {
  plant: string;
  color: string;
  bg: string;
}

const heroCards: HeroCard[] = [
  { plant: "Tomato", color: "#a33224", bg: "#fde3d6" },
  { plant: "Lavender", color: "#5e2f6e", bg: "#efe2f2" },
  { plant: "Swiss Chard", color: "#3f6b35", bg: "#e2f0d4" },
  { plant: "Sunflower", color: "#8a5a00", bg: "#fdf0c8" },
];

const SUN_SHORT: Record<string, string> = { full_sun: "Full", partial_shade: "Part", shade: "Shade" };

/** Rarity and stats from the real plant facts, using the same rules as the results album. */
function cardDetails(plant: string) {
  const fact = findPlantFacts(plant);
  const rarity = fact?.easyCare ? "Easy" : (fact?.daysToMaturity ?? 0) >= 90 ? "Patient" : "Common";
  const stats: [string, string][] = [
    ["Sun", fact ? SUN_SHORT[fact.sunNeeds] ?? "Full" : "Full"],
    ["Days", fact ? String(fact.daysToMaturity) : "—"],
  ];
  return { rarity, stats };
}

interface Feature {
  title: string;
  body: string;
  tag: string;
  sprite: string;
  color: string;
}

const features: Feature[] = [
  { title: "Season view", body: "Your beds in 3D. Drag through the year to see what to plant, what to pick, and when space frees up.", tag: "Season", sprite: "Zinnia", color: "#3f6b35" },
  { title: "Real climate data", body: "Your ZIP sets the hardiness zone and your last and first frost dates.", tag: "Zone", sprite: "Pea", color: "#2d6c8a" },
  { title: "Planting guide", body: "What to sow or transplant and when, with dates you can add to your calendar.", tag: "Timing", sprite: "Radish", color: "#8a5a00" },
  { title: "Shopping list", body: "Seeds, starts, and soil, with how much to buy for your beds.", tag: "Supplies", sprite: "Potato", color: "#b83c5a" },
  { title: "Neighbor check", body: "Flags good companions and plants that shouldn't share a bed.", tag: "Pairs", sprite: "Onion", color: "#2d6c8a" },
  { title: "Crop rotation", body: "Save each season and see what to move where next year.", tag: "Seasons", sprite: "Pumpkin", color: "#8a5a00" },
];

const steps = [
  { title: "Where", body: "Your ZIP code and garden type" },
  { title: "Your space", body: "Each bed's size and sunny side" },
  { title: "What to grow", body: "Vegetables, herbs, flowers, or all" },
];

export default function Home() {
  const examplePlan = createExampleGardenPlan();

  return (
    <div className="home">
      <SiteTopBar
        links={
          <>
            <a href="#how-it-works">How it works</a>
            <a href="#features">Features</a>
            <NavAlbumsLink />
          </>
        }
        action={<Button asChild><Link href="/planner">Start planning</Link></Button>}
      />

      <main id="top">
        <section className="home-hero" aria-labelledby="home-title">
          <div className="container home-hero-grid">
            <div className="home-cover" data-surface="day">
              <div className="home-cover-rings" aria-hidden="true">
                <span />
                <span />
                <span />
              </div>
              <div className="home-cover-body">
                <h1 id="home-title" className="home-title">Collect a garden that fits your space and climate.</h1>
                <p className="home-cover-lead">
                  Three quick questions, then a planted garden with dates for your frost zone.
                </p>
                <ol className="home-steps" id="how-it-works" aria-label="How it works">
                  {steps.map((step, index) => (
                    <li key={step.title}>
                      <span className="home-step-num px" aria-hidden="true">{index + 1}</span>
                      <span>
                        <b>{step.title}</b>
                        {step.body}
                      </span>
                    </li>
                  ))}
                </ol>
                <div className="home-actions">
                  <Button size="lg" className="home-start" asChild><Link href="/planner">Start planning</Link></Button>
                  <Button variant="ghost" size="lg" asChild><a href="#features">See what you get</a></Button>
                </div>
              </div>
            </div>

            <div className="home-showcase">
              {examplePlan ? (
                <Card asChild>
                  <figure className="home-sample">
                    {/* Rosie peeks over the card's top edge; she introduces herself in the planner. */}
                    <span className="home-rosie-peek" aria-hidden="true">
                      <Rosie mood="hello" size={64} className="rosie-float" />
                    </span>
                    <figcaption className="home-kicker">Example garden · drag through the season</figcaption>
                    {/* Opens in July, when most of the sample is ready to pick. */}
                    <GardenDiorama layout={examplePlan.layout} initialMonth={6} showTasks={false} showLabels={false} />
                  </figure>
                </Card>
              ) : null}
            </div>
          </div>
        </section>

        <section className="home-section" id="features" aria-labelledby="features-title">
          <Card variant="sheet" className="container home-page-sheet">
            <header className="home-section-head">
              <h2 id="features-title" className="home-heading">Everything in your album</h2>
              <p>Each plan comes with the full set. No cards to trade for.</p>
            </header>
            <ul className="home-features">
              {features.map((feature) => (
                <li
                  key={feature.title}
                  className="card-frame home-feature"
                  data-surface="day"
                  style={{ "--rar": feature.color } as CSSProperties}
                >
                  <span className="home-rarity px">{feature.tag}</span>
                  <div className="home-feature-art">
                    <PixelSprite plantName={feature.sprite} scale={3} motion="sway" />
                  </div>
                  <h3 className="home-feature-title">{feature.title}</h3>
                  <p className="home-feature-body">{feature.body}</p>
                </li>
              ))}
            </ul>
          </Card>
        </section>

        <section className="home-section" aria-labelledby="cta-title">
          <Card variant="sheet" className="container home-cta">
            <div className="home-cta-text">
              <h2 id="cta-title" className="home-heading">Ready to plant?</h2>
              <p className="home-cta-body">Start your album: every plant you grow becomes a card to collect.</p>
              <Button size="lg" className="home-start" asChild><Link href="/planner">Start planning</Link></Button>
            </div>
            <ul className="home-fan" aria-label="Sample plant cards">
              {heroCards.map((card, index) => {
                const { rarity, stats } = cardDetails(card.plant);
                return (
                  <li
                    key={card.plant}
                    className="card-frame home-card"
                    data-surface="day"
                    style={{ "--rar": card.color, "--bg": card.bg, "--i": index } as CSSProperties}
                  >
                    <span className="home-rarity px">{rarity}</span>
                    <div className="home-card-art">
                      <PixelSprite plantName={card.plant} scale={3} motion="sway" delay={index * 0.3} />
                    </div>
                    <p className="home-card-name">{card.plant}</p>
                    <dl className="home-stats">
                      {stats.map(([label, value]) => (
                        <div key={label}>
                          <dt>{label}</dt>
                          <dd>{value}</dd>
                        </div>
                      ))}
                    </dl>
                  </li>
                );
              })}
            </ul>
          </Card>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
