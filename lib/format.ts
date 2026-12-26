export function countLabel(count: number, partial = false) {
  if (count === 0) return "Empty";
  return partial ? `${count}+ items` : `${count} ${count === 1 ? "item" : "items"}`;
}

/** Counts in 1024s like Google does, so a 15 GB plan reads as 15 GB. */
export function formatBytes(bytes: number) {
  const units = ["bytes", "KB", "MB", "GB", "TB"];
  let value = bytes;
  let unit = 0;
  // 1023.5 would round up to 1024, so move on to the next unit first.
  while (value >= 1023.5 && unit < units.length - 1) {
    value /= 1024;
    unit++;
  }
  return `${Number(value.toFixed(unit > 2 ? 1 : 0))} ${units[unit]}`;
}
