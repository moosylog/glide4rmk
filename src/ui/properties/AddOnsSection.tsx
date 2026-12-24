// Properties → Details → Add-ons (ADR 0028): what the keyboard has
// beyond keys, only where its firmware drives it (ADR 0083). A built-in add-on
// (the Go60's touchpads) is shown as fitted; a module is switched on or off for
// this layout, kept in the layout file, one Undo step. With none offered the
// section is gone, and the layout keeps the modules it has.

import { fittedAddOns, offeredAddOns, withPlace } from "../../model/boards/add-ons";
import { useWorkbench } from "../shared/state";
import { useCapabilities } from "../shared/use-capabilities";
import { BigSwitch } from "./BigSwitch";

export function AddOnsSection({ label }: { label: string }) {
  const { bundle, state, io } = useWorkbench();
  const capabilities = useCapabilities();
  const places = bundle.boardProfile?.addOns ?? [];
  const offered = offeredAddOns(places, capabilities.has("pointing"));
  if (offered.length === 0) return null;
  const fitted = new Set(fittedAddOns(places, state.notes.modules).map(({ id }) => id));

  return (
    <>
      <span className={label}>Add-ons</span>
      <div className="flex flex-col gap-2">
        {offered.map((place) =>
          place.builtIn ? (
            <div key={place.id} className="flex items-baseline justify-between rounded-xl border border-line bg-raised px-4 py-3">
              <span className="text-ui font-semibold text-ink">{place.label}</span>
              <span className="text-small text-mute">Built in</span>
            </div>
          ) : (
            <BigSwitch
              key={place.id}
              name={place.label}
              state={fitted.has(place.id) ? `Fitted: the ${place.noun} module, saved with this layout` : `Not fitted`}
              on={fitted.has(place.id)}
              onChange={(on) => io.setNotes({ modules: withPlace(places, state.notes.modules, place, on) })}
            />
          ),
        )}
      </div>
    </>
  );
}
