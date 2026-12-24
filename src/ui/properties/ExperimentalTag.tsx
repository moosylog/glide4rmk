// The mark beside a part that is still being tried out.

import { useTerms } from "../shared/terms";

export function ExperimentalTag() {
  const term = useTerms();
  return <span className="ml-2 rounded-full border border-current px-1.5 align-middle text-caption font-medium">{term("studio.experimental")}</span>;
}
