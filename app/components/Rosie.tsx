import type { RosieMood } from "../../lib/rosie";
import "./rosie.art.css";

type RosieProps = {
  mood?: RosieMood;
  /** CSS pixels; only whole multiples of the 32-pixel grid, so every pixel stays square. */
  size?: 32 | 64 | 96;
  className?: string;
  /** Leave out for a decorative Rosie (most of them): it is then hidden from screen readers. */
  label?: string;
};

/** Rosie the radish, SoilMate's buddy, from the sprites exported to public/rosie/. */
export function Rosie({ mood = "hello", size = 32, className, label }: RosieProps) {
  return (
    // A plain <img> on purpose: next/image would resample the pixel art and blur it.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/rosie/${mood}.svg`}
      width={size}
      height={size}
      alt={label ?? ""}
      aria-hidden={label ? undefined : true}
      draggable={false}
      className={className ? `rosie ${className}` : "rosie"}
    />
  );
}
