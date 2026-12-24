// One of GLIDE's key pictures on its own, in the text colour, filling its box.

import { iconData } from "./keyIconData";

export function Picture({ name }: { name: string }) {
  const icon = iconData(name);
  if (!icon) return null;
  return (
    <svg
      viewBox={icon.viewBox}
      className="size-full"
      fill={icon.fill}
      stroke={icon.stroke}
      strokeWidth={icon.strokeWidth}
      strokeLinecap={icon.strokeLinecap as "round" | undefined}
      strokeLinejoin={icon.strokeLinejoin as "round" | undefined}
      aria-hidden="true"
      // Static markup from the repo's picture data, never user input.
      dangerouslySetInnerHTML={{ __html: icon.body }}
    />
  );
}
