export type NormalizedAllowFrom = {
  entries: string[];
  entriesLower: string[];
  hasWildcard: boolean;
  hasEntries: boolean;
};

export function normalizeAllowFrom(list?: Array<string>): NormalizedAllowFrom {
  const entries = (list ?? []).map((value) => String(value).trim()).filter(Boolean);
  const hasWildcard = entries.includes("*");
  const normalized = entries.filter((value) => value !== "*");
  const normalizedLower = normalized.map((value) => value.toLowerCase());
  return {
    entries: normalized,
    entriesLower: normalizedLower,
    hasWildcard,
    hasEntries: entries.length > 0,
  };
}

export function isSenderAllowed(params: {
  allow: NormalizedAllowFrom;
  senderId: string;
}): boolean {
  const { allow, senderId } = params;
  
  if (allow.hasWildcard) {
    return true;
  }
  
  if (!allow.hasEntries) {
    return false;
  }
  
  const senderIdLower = senderId.toLowerCase();
  return allow.entriesLower.includes(senderIdLower);
}
