/** Feature 032: how a unit is named on the expense screens. Plain text only; callers never interpret it. */
export type UnitLabelInput = { name: string; body_number: string; plate_number: string };

/** "ROLNET-1 · Body 0607 · TRB 4137": the Add/Edit expense Unit choice. */
export const unitLabel = (unit: UnitLabelInput) => `${unit.name} · Body ${unit.body_number} · ${unit.plate_number}`;

/** "ROLNET-1 · Body 0607": the list filter and the delete confirmation. */
export const unitShortLabel = (unit: Pick<UnitLabelInput, "name" | "body_number">) => `${unit.name} · Body ${unit.body_number}`;
