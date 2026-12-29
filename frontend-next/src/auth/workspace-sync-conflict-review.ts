export type SyncConflictChoice = "device" | "server";
export type SyncConflictField = {
  key: string;
  label: string;
  deviceValue: unknown;
  serverValue: unknown;
  baseValue?: unknown;
  kind: "field" | "record";
};
export type SyncConflictItem = {
  id: string;
  collection: string;
  recordId: string;
  label: string;
  fields: SyncConflictField[];
};
export type SyncConflictReview = {
  items: SyncConflictItem[];
  twoWay: boolean;
};

const equal = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const record = (value: unknown): Record<string, unknown> =>
  value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};

function rowId(collection: string, value: unknown): string {
  const row = record(value);
  return String(collection === "dataHealthReviews" ? row.key ?? "" : row.id ?? "");
}
function labelFor(row: Record<string, unknown>, id: string): string {
  for (const key of ["name", "title", "label", "description", "category", "key"]) {
    const value = row[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return id || "Unidentified record";
}
function changedFields(base: unknown, device: unknown, server: unknown, twoWay: boolean): SyncConflictField[] {
  const b = record(base), d = record(device), s = record(server);
  const keys = [...new Set([...Object.keys(b), ...Object.keys(d), ...Object.keys(s)])].sort();
  const fields: SyncConflictField[] = [];
  for (const key of keys) {
    const deviceChanged = twoWay ? !equal(d[key], s[key]) : !equal(d[key], b[key]);
    const serverChanged = twoWay ? !equal(s[key], d[key]) : !equal(s[key], b[key]);
    if (twoWay && !deviceChanged) continue;
    if (!twoWay && !(deviceChanged && serverChanged && !equal(d[key], s[key]))) continue;
    fields.push({ key, label: key.replace(/([A-Z])/g, " $1").replace(/^./, c => c.toUpperCase()), deviceValue: d[key], serverValue: s[key], baseValue: b[key], kind: "field" });
  }
  return fields;
}

/** Build review items only for overlapping changes; first-sync has no common base. */
export function buildSyncConflictReview(
  baseCollections: Record<string, unknown[]>,
  deviceCollections: Record<string, unknown[]>,
  serverCollections: Record<string, unknown[]>,
  twoWay = false
): SyncConflictReview {
  const items: SyncConflictItem[] = [];
  const collections = new Set([...Object.keys(deviceCollections), ...Object.keys(serverCollections)]);
  for (const collection of collections) {
    const b = new Map((baseCollections[collection] ?? []).map(row => [rowId(collection, row), row]));
    const d = new Map((deviceCollections[collection] ?? []).map(row => [rowId(collection, row), row]));
    const s = new Map((serverCollections[collection] ?? []).map(row => [rowId(collection, row), row]));
    const ids = new Set([...b.keys(), ...d.keys(), ...s.keys()]);
    for (const id of ids) {
      const base = b.get(id), device = d.get(id), server = s.get(id);
      if (equal(device, server)) continue;
      if (!twoWay) {
        const dc = !equal(base, device), sc = !equal(base, server);
        if (!(dc && sc)) continue;
      }
      const deviceExists = device !== undefined, serverExists = server !== undefined;
      const fields = deviceExists && serverExists
        ? changedFields(base, device, server, twoWay)
        : [{ key: "$record", label: deviceExists ? "Record exists on device only" : "Record exists on server only", deviceValue: device, serverValue: server, baseValue: base, kind: "record" as const }];
      if (!fields.length) continue;
      const selected = record(deviceExists ? device : server);
      items.push({ id: collection + ":" + id, collection, recordId: id, label: labelFor(selected, id), fields });
    }
  }
  return { items, twoWay };
}

/** Apply explicit item/field choices to a server-based starting workspace. */
export function applySyncConflictChoices(
  startingCollections: Record<string, unknown[]>,
  deviceCollections: Record<string, unknown[]>,
  review: SyncConflictReview,
  choices: Record<string, SyncConflictChoice>,
  serverSourceCollections: Record<string, unknown[]> = startingCollections
): Record<string, unknown[]> {
  const result: Record<string, unknown[]> = Object.fromEntries(
    Object.entries(startingCollections).map(([name, rows]) => [name, [...rows]])
  );
  for (const item of review.items) {
    const rows = result[item.collection] ?? [];
    const index = rows.findIndex(row => rowId(item.collection, row) === item.recordId);
    const current = index >= 0 ? record(rows[index]) : {};
    if (item.fields.some(field => field.kind === "record")) {
      const choice = choices[item.id];
      if (!choice) throw new Error("Resolve every highlighted record conflict before applying the comparison.");
      const source = choice === "device" ? deviceCollections : serverSourceCollections;
      const selected = (source[item.collection] ?? []).find(row => rowId(item.collection, row) === item.recordId);
      if (selected === undefined) {
        if (index >= 0) rows.splice(index, 1);
      } else if (index >= 0) rows[index] = selected;
      else rows.push(selected);
      result[item.collection] = rows;
      continue;
    }
    const next = { ...current };
    for (const field of item.fields) {
      const choice = choices[item.id + "#" + field.key];
      if (!choice) throw new Error("Resolve every highlighted field before applying the comparison.");
      const source = choice === "device" ? deviceCollections : serverSourceCollections;
      const selected = (source[item.collection] ?? []).find(row => rowId(item.collection, row) === item.recordId);
      const value = record(selected)[field.key];
      if (value === undefined) delete next[field.key];
      else next[field.key] = value;
    }
    if (index >= 0) rows[index] = next;
    else rows.push(next);
    result[item.collection] = rows;
  }
  return result;
}
