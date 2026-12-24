import type { CSSProperties } from "react";
import PixelSprite from "../PixelSprite";

export interface SeedPacket {
  name: string;
  quantity: number;
  /** Band color, the card's rarity color. */
  rar: string;
  /** Window sky, the card's background. */
  bg: string;
}

/** The most packets the fan shows; more would crowd the header. */
const FAN_MAX = 5;

/** One seed packet per plant in the plan, fanned out like a hand of cards. */
export default function SeedPacketFan({ packets }: { packets: SeedPacket[] }) {
  const shown = packets.slice(0, FAN_MAX);
  if (!shown.length) return null;
  return (
    <ul className="album-packets" aria-label="Your seed packets">
      {shown.map((packet, index) => (
        <li
          key={packet.name}
          className="album-packet"
          data-surface="day"
          style={{ "--rar": packet.rar, "--bg": packet.bg, "--i": index, "--n": shown.length } as CSSProperties}
        >
          <div className="album-packet-top" aria-hidden="true">
            <span>SoilMate</span>
          </div>
          <div className="album-packet-window" aria-hidden="true">
            <PixelSprite plantName={packet.name} scale={3} motion="sway" delay={index * 0.35} />
          </div>
          <p className="album-packet-name">{packet.name}</p>
          <p className="album-packet-qty px">
            {packet.quantity} {packet.quantity === 1 ? "plant" : "plants"}
          </p>
        </li>
      ))}
    </ul>
  );
}
