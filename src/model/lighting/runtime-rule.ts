import type {
  LightingAdvancedConditionalSceneCell,
  LightingMaintenanceCondition,
  LightingPredicate,
  LightingSplitTransportCondition,
} from "../wire";

/** The editor's semantic view of a self-describing lighting rule. The first
 * seven fields deliberately retain the former advanced-cell shape so existing
 * controls and previews remain stable while the transport uses RULES. */
export type RuntimeLightingRule = LightingAdvancedConditionalSceneCell & {
  maintenance?: LightingMaintenanceCondition;
  split_transport?: LightingSplitTransportCondition;
  /** Preserved verbatim so a newer firmware's rule is never rewritten lossy. */
  unknown_predicates?: LightingPredicate[];
};
