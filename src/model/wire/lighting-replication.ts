// How a split keyboard's lighting reaches the other half.
// Ours, not generated: see model/wire.ts.

import type { LightingNodeId } from "./lighting";

/** Board-reported state of the replication recovery machine. */
export type LightingReplicationHealth = "Healthy" | "Resynchronizing" | "Stale" | "Diverged" | "Halted";

/** Both sides of the lighting replication handshake in one read. */
export interface LightingReplicaStatus {
  central: LightingCentralReplicaState;
  /** `None` when the board wired no replication machine, as an unsplit build does. */
  replication: LightingReplicationMachine | undefined;
  /** `None` when the board has heard nothing from the peripheral since boot, which is distinct from having heard something stale. */
  peripheral: LightingPeripheralReplicaState | undefined;
}

/** Central-side replication machine, supplied by the board. */
export interface LightingReplicationMachine {
  /** Last revision the peripheral acknowledged. */
  last_acked_revision: number | undefined;
  /** A snapshot is in flight and its acknowledgement is still pending. */
  awaiting_ack: boolean;
  /** Bumped whenever the central restarts replication, so a host can tell a resend apart from a stuck retry. */
  generation: number;
  link_up: boolean;
  /** Durable state changed but no full snapshot carrying it has yet been acknowledged. */
  durable_dirty: boolean;
  /** Fast context changed but no matching update has yet been acknowledged. */
  context_dirty: boolean;
  health: LightingReplicationHealth;
  /** Digest set the central expects the peripheral to hold. */
  expected_digests: LightingReplicaDigests | undefined;
  /** Age of the last successful digest comparison. */
  last_attested_age_ms: number | undefined;
  /** Consecutive mismatches observed after a recovery snapshot. */
  mismatch_count: number;
}

/** FNV-1a-32 digests of the durable right-half projection at `revision`. */
export interface LightingReplicaDigests {
  schema: number;
  revision: number;
  settings: number;
  overlay: number;
  scenes: number;
  conditional_scenes: number;
}

/** Last state heard from a peripheral renderer. */
export interface LightingPeripheralReplicaState {
  node: LightingNodeId;
  /** Central revision whose snapshot the peripheral last applied. */
  applied_revision: number | undefined;
  /** The peripheral engine's own revision, which advances locally as well and so is not comparable to `applied_revision`. */
  engine_revision: number;
  /** Layer state the peripheral is rendering from: the replicated context, which is where staleness shows up first. */
  effective_layer: number;
  default_layer: number;
  active_bits: number;
  powered: boolean;
  wake_active: boolean;
  effective_output_enabled: boolean;
  age_ms: number;
  /** Digest set recomputed from the state this renderer applied. */
  digests: LightingReplicaDigests | undefined;
}

/** The lighting authority's own state, as the central half sees it. */
export interface LightingCentralReplicaState {
  /** Live engine revision: what the authority would replicate now. */
  revision: number;
  /** Engine revision of the last frame the central presented. */
  presented_revision: number | undefined;
  /** Layer state the central's last presented frame was rendered from. */
  effective_layer: number;
  default_layer: number;
  active_bits: number;
  /** Live USB/VBUS power as the engine sees it. */
  powered: boolean;
  /** Whether a configured wake layer currently overrides output policy. */
  wake_active: boolean;
  /** Final live output decision after mode, power, and wake inputs. */
  effective_output_enabled: boolean;
}
