/** Bar length of a ranked row: its count against the largest one in the table. */
export function shareOfTop(count: number, items: { count: number }[]): number {
  return count / Math.max(1, ...items.map((item) => item.count))
}
