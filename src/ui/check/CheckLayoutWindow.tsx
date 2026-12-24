// The Guard window: one list of what looks wrong across layers,
// keys, combos, behaviors, and saved-file round-trip, grouped cleanly with a
// one-click jump action to each affected item.

import { useEffect, useMemo, useState } from "react";
import { layerMetadataOf, morseProfilesOf } from "../../workbench/wanted";
import {
  type CheckSeverity,
  type CheckTarget,
  type LayoutFinding,
} from "../../workbench/layout-check";
import { canCheckSavedLayout, checkSavedLayout, type SavedLayoutCheck } from "../../workbench/layout-check-saved";
import { errorMessage } from "../../session/errors";
import { openBehaviorEditor } from "../behaviors/editor/store";
import { ChevronRightIcon, CloseIcon, ShieldIcon, SpinnerIcon, WarningIcon } from "../shared/icons";
import { Button, Chip, SectionLabel, Segmented } from "../shared/kit";
import { cx } from "../shared/cx";
import { useWorkbench } from "../shared/state";
import { useCapability } from "../shared/use-capabilities";
import { useTerms, useWording } from "../shared/terms";
import { useSharedDocumentTransfer } from "../shared/transfer-actions";
import { WordingPill } from "../shared/WordingPill";
import { categoryTitle, formatFinding, formatFixed, type FormatContext } from "./format";
import { useGuardReport } from "./useGuardReport";
import { closeCheckLayout } from "./store";
import { showToast } from "../shared/messages/store";
import { groupByUrgency } from "./urgency";

type SeverityFilter = "all" | CheckSeverity;

function SeverityDot({ severity }: { severity: CheckSeverity }) {
  if (severity === "error") {
    return <WarningIcon size={14} className="mt-0.5 shrink-0 text-danger" />;
  }
  if (severity === "warning") {
    return <WarningIcon size={14} className="mt-0.5 shrink-0 text-warn" />;
  }
  return <span className="mt-1.5 size-2 shrink-0 rounded-full bg-mute" aria-hidden />;
}

function FindingRow({
  finding,
  ctx,
  onJump,
  onDismiss,
}: {
  finding: LayoutFinding;
  ctx: FormatContext;
  onJump: (target: CheckTarget) => void;
  onDismiss: (finding: LayoutFinding) => void;
}) {
  const term = useTerms();
  const formatted = formatFinding(finding, ctx);
  return (
    <li
      data-finding={finding.id}
      data-severity={finding.severity}
      className={cx(
        "flex flex-wrap items-start gap-3 rounded-xl border px-3.5 py-2.5",
        finding.severity === "error"
          ? "border-danger/40 bg-danger-dim/20"
          : "border-line bg-well/50",
      )}
    >
      <SeverityDot severity={finding.severity} />
      <div className="min-w-0 flex-1">
        <div className="text-ui font-semibold text-ink">{formatted.title}</div>
        <p className="mt-0.5 text-body text-mute">{formatted.explanation}</p>
        {formatted.details && formatted.details.length > 0 && (
          <ul className="mt-1.5 flex flex-col gap-0.5 border-l-2 border-line-strong pl-2.5 text-small text-mute">
            {formatted.details.map((detail) => (
              <li key={detail}>{detail}</li>
            ))}
          </ul>
        )}
      </div>
      {finding.target && formatted.jumpLabel && (
        <Button
          variant="outline"
          className="shrink-0 py-1 text-body"
          onClick={() => onJump(finding.target!)}
        >
          {formatted.jumpLabel}
          <ChevronRightIcon size={12} />
        </Button>
      )}
        {finding.severity !== "error" && (
          <button
            type="button"
            onClick={() => onDismiss(finding)}
            className="ml-6 basis-full cursor-pointer text-left text-small text-faint underline-offset-2 hover:text-ink hover:underline"
          >
            {term("check.dismiss")}
          </button>
        )}
    </li>
  );
}

export function CheckLayoutWindow() {
  const hasCombos = useCapability("combos") !== undefined;
  const { bundle, state, dispatch, io } = useWorkbench();
  const [fixed, setFixed] = useState<readonly string[]>([]);
  const { workspaceName } = useSharedDocumentTransfer();
  const term = useTerms();
  const wording = useWording();
  const [filter, setFilter] = useState<SeverityFilter>("all");
  const [fileCheck, setFileCheck] = useState<{
    busy: boolean;
    result: SavedLayoutCheck | null;
    error: string | null;
  }>({ busy: false, result: null, error: null });

  // Reset a previous file-check result when the layout changes.
  useEffect(() => {
    setFileCheck((prev) => (prev.result || prev.error ? { busy: false, result: null, error: null } : prev));
  }, [state.want]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) closeCheckLayout();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const report = useGuardReport(fileCheck.result?.check ?? null, fileCheck.result?.formatLabel);

  const formatCtx = useMemo<FormatContext>(
    () => ({
      wording,
      cols: bundle.caps.num_cols,
      metadata: layerMetadataOf(state),
      keys: bundle.model.keys,
      labels: state.notes.labels,
      profiles: morseProfilesOf(state),
    }),
    [wording, bundle, state],
  );

  const visible = useMemo(
    () => (filter === "all" ? report.findings : report.findings.filter((f) => f.severity === filter)),
    [report.findings, filter],
  );

  const groups = useMemo(() => groupByUrgency(visible), [visible]);

  const jumpTo = (target: CheckTarget) => {
    if (target.kind === "layer") {
      dispatch({ type: "show", mode: "keymap" });
      dispatch({ type: "show", layer: target.layer });
      dispatch({ type: "select", selection: null });
    } else if (target.kind === "key") {
      dispatch({ type: "show", mode: "keymap" });
      dispatch({ type: "show", layer: target.layer });
      dispatch({ type: "select", selection: { type: "key", row: target.row, col: target.col } });
    } else if (target.kind === "encoder") {
      dispatch({ type: "show", mode: "keymap" });
      dispatch({ type: "show", layer: target.layer });
      dispatch({ type: "select", selection: { type: "encoder", id: target.id } });
    } else if (target.kind === "combo") {
      dispatch({ type: "show", mode: "keymap" });
      dispatch({ type: "select", selection: { type: "combo", index: target.index } });
    } else {
      openBehaviorEditor(target.behavior, target.slot);
    }
    closeCheckLayout();
  };

  const runFileCheck = async () => {
    setFileCheck({ busy: true, result: null, error: null });
    try {
      const result = await checkSavedLayout(bundle, state, {
        name: workspaceName,
        previous: bundle.workspace?.sourceText,
      });
      setFileCheck({ busy: false, result, error: null });
    } catch (error) {
      setFileCheck({ busy: false, result: null, error: errorMessage(error) });
    }
  };

  const fixable = report.findings.filter((finding) => finding.fix);
  const fixAll = async () => {
    const lines = fixable.map((finding) => formatFixed(finding, formatCtx));
    const result = await io.apply("fix_layout", { fixes: fixable.map((finding) => finding.fix!) });
    if (result.ok) setFixed(lines);
    // Guard speaks for itself.
    else if (!result.guarded) showToast(result.message, { tone: "danger" });
  };

  const canCheckFile = canCheckSavedLayout(bundle);
  const { counts } = report;

  const filterItems = [
    { value: "all" as const, label: term("check.filterAll", { count: counts.total }) },
    ...(counts.error > 0
      ? [{ value: "error" as const, label: term("check.filterErrors", { count: counts.error }) }]
      : []),
    ...(counts.warning > 0
      ? [{ value: "warning" as const, label: term("check.filterWarnings", { count: counts.warning }) }]
      : []),
    ...(counts.info > 0
      ? [{ value: "info" as const, label: term("check.filterInfo", { count: counts.info }) }]
      : []),
  ];
  const activeFilter = filterItems.some((item) => item.value === filter) ? filter : "all";

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-well/80 backdrop-blur-md sm:p-4"
      onClick={closeCheckLayout}
    >
      <div
        role="dialog"
        aria-label={term("check.title")}
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[85dvh] w-full max-w-2xl flex-col overflow-hidden border-line-strong bg-panel shadow-2xl max-sm:h-dvh max-sm:max-h-none sm:rounded-2xl sm:border"
      >
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div className="min-w-0">
            <h2 className="flex items-center gap-2 text-title font-bold text-ink">
              <ShieldIcon size={18} className="shrink-0 text-accent" />
              {term("check.title")}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              {counts.total === 0 ? (
                <span className="text-body text-ok">{term("check.allGood")}</span>
              ) : (
                <>
                  {counts.error > 0 && (
                    <Chip tone="danger">{term("check.filterErrors", { count: counts.error })}</Chip>
                  )}
                  {counts.warning > 0 && (
                    <Chip tone="accent">{term("check.filterWarnings", { count: counts.warning })}</Chip>
                  )}
                  {counts.info > 0 && (
                    <Chip tone="neutral">{term("check.filterInfo", { count: counts.info })}</Chip>
                  )}
                </>
              )}
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <WordingPill />
            <button
              type="button"
              aria-label="Close"
              onClick={closeCheckLayout}
              className="flex size-7 cursor-pointer items-center justify-center rounded-md text-mute hover:bg-hover hover:text-ink"
            >
              <CloseIcon size={16} />
            </button>
          </div>
        </div>

        {filterItems.length > 2 && (
          <div className="shrink-0 border-b border-line-soft px-5 py-2.5">
            <Segmented
              items={filterItems}
              value={activeFilter}
              onChange={setFilter}
              size="sm"
              layout="fit"
            />
          </div>
        )}

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          {fixed.length > 0 && (
            <div data-testid="check-fixlog" role="status" className="mb-4 flex items-start justify-between gap-3 rounded-xl border border-line bg-well/50 px-3.5 py-2.5">
              <div className="min-w-0">
                <div className="text-ui font-semibold text-ink">
                  {fixed.length === 1 ? term("check.fixedOne") : term("check.fixedMany", { count: fixed.length })}
                </div>
                <ul className="mt-1 flex flex-col gap-0.5 text-small text-mute">
                  {fixed.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
              <Button variant="ghost" className="shrink-0 py-1 text-body" onClick={() => setFixed([])}>
                {term("check.dismissLog")}
              </Button>
            </div>
          )}
          {fixable.length > 0 && (
            <Button className="mb-4 py-1 text-body" onClick={() => void fixAll()}>
              {term("check.fixAll", { count: fixable.length })}
            </Button>
          )}
          {counts.total === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-line-soft bg-well/50 px-6 py-10 text-center">
              <ShieldIcon size={28} className="text-ok" />
              <div className="mt-3 text-ui font-semibold text-ink">{term("check.allGood")}</div>
              <p className="mt-1 text-body text-mute">{term(hasCombos ? "check.allGoodDetail" : "check.allGoodDetailNoCombos")}</p>
            </div>
          ) : groups.length === 0 ? (
            <p className="py-8 text-center text-body text-mute">{term("check.noMatchFilter")}</p>
          ) : (
            <div className="flex flex-col gap-6">
              <p className="text-body text-mute">{term("check.lead")}</p>
              {groups.map((group) => (
                <section key={group.severity} data-urgency={group.severity} aria-label={term(group.heading)}>
                  <div className="flex items-center justify-between gap-2 px-0.5">
                    <h3 className="text-ui font-bold text-ink">{term(group.heading)}</h3>
                    <span className="tnum text-small text-faint">{group.count}</span>
                  </div>
                  <p className="mb-3 mt-0.5 px-0.5 text-body text-mute">{term(group.lead)}</p>
                  <div className="flex flex-col gap-4">
                    {group.categories.map(({ category, items }) => (
                      <section key={category} aria-label={categoryTitle(category, wording)}>
                        <div className="mb-2 flex items-center justify-between gap-2 px-0.5">
                          <SectionLabel>{categoryTitle(category, wording)}</SectionLabel>
                          <span className="tnum text-small text-faint">{items.length}</span>
                        </div>
                        <ul className="flex flex-col gap-2">
                          {items.map((finding) => (
                            <FindingRow key={finding.id} finding={finding} ctx={formatCtx} onJump={jumpTo} onDismiss={report.dismiss} />
                          ))}
                        </ul>
                      </section>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
          {report.hidden > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2 text-small text-mute">
              <span>{term("check.hidden", { count: report.hidden })}</span>
              <Button variant="ghost" className="py-1 text-small" onClick={report.restore}>
                {term("check.restore")}
              </Button>
            </div>
          )}
        </div>

        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-line px-5 py-3">
          <div className="flex min-w-0 items-center gap-2 text-body">
            {canCheckFile && (
              <Button
                variant="outline"
                className="py-1 text-body"
                disabled={fileCheck.busy}
                reason={term("check.fileCheckBusy")}
                onClick={() => void runFileCheck()}
              >
                {fileCheck.busy && <SpinnerIcon size={13} />}
                {fileCheck.busy ? term("check.fileCheckBusy") : term("check.runFileCheck")}
              </Button>
            )}
            {fileCheck.result?.check.ok && (
              <span className="text-small text-ok">
                {term("check.fileCheckPassed", { format: fileCheck.result.formatLabel })}
              </span>
            )}
            {fileCheck.error && (
              <span className="text-small text-danger">
                {term("check.fileCheckFailed", { reason: fileCheck.error })}
              </span>
            )}
          </div>
          <Button variant="ghost" onClick={closeCheckLayout}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}
