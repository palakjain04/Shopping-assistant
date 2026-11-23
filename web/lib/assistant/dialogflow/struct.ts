/** google.protobuf.Struct <-> plain JSON (the gRPC client returns Structs as {fields: {...}}). */

type Json = null | boolean | number | string | Json[] | { [k: string]: Json };

interface PValue {
  nullValue?: unknown;
  numberValue?: number | null;
  stringValue?: string | null;
  boolValue?: boolean | null;
  structValue?: PStruct | null;
  listValue?: { values?: PValue[] | null } | null;
  kind?: string;
}
export interface PStruct {
  fields?: Record<string, PValue> | null;
}

export function valueToJson(v: PValue | null | undefined): Json {
  if (!v) return null;
  const kind = v.kind ?? Object.keys(v).find((k) => k.endsWith("Value") && (v as Record<string, unknown>)[k] != null);
  switch (kind) {
    case "numberValue":
      return v.numberValue ?? 0;
    case "stringValue":
      return v.stringValue ?? "";
    case "boolValue":
      return !!v.boolValue;
    case "structValue":
      return structToJson(v.structValue);
    case "listValue":
      return (v.listValue?.values ?? []).map(valueToJson);
    default:
      return null;
  }
}

export function structToJson(s: PStruct | null | undefined): Record<string, Json> {
  const out: Record<string, Json> = {};
  for (const [k, v] of Object.entries(s?.fields ?? {})) out[k] = valueToJson(v);
  return out;
}

export function jsonToValue(j: unknown): PValue {
  if (j === null || j === undefined) return { nullValue: "NULL_VALUE" };
  if (typeof j === "number") return { numberValue: j };
  if (typeof j === "string") return { stringValue: j };
  if (typeof j === "boolean") return { boolValue: j };
  if (Array.isArray(j)) return { listValue: { values: j.map(jsonToValue) } };
  return { structValue: jsonToStruct(j as Record<string, unknown>) };
}

export function jsonToStruct(o: Record<string, unknown>): PStruct {
  const fields: Record<string, PValue> = {};
  for (const [k, v] of Object.entries(o)) if (v !== undefined) fields[k] = jsonToValue(v);
  return { fields };
}

/** OpenAPI tool outputs may arrive wrapped, e.g. {"200": {...}} or {"response": {...}}. */
export function unwrapToolOutput(o: Record<string, unknown>): Record<string, unknown> {
  let cur = o;
  for (let i = 0; i < 3; i++) {
    const keys = Object.keys(cur);
    if (keys.length === 1 && /^(\d{3}|response|body|output|result)$/.test(keys[0]) && cur[keys[0]] && typeof cur[keys[0]] === "object" && !Array.isArray(cur[keys[0]])) {
      cur = cur[keys[0]] as Record<string, unknown>;
    } else break;
  }
  return cur;
}
