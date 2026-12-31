export function snapshotBackpressure(bufferedBytes: number, snapshot: boolean) {
  if (bufferedBytes > 512 * 1024) return 'close'
  if (snapshot && bufferedBytes > 32 * 1024) return 'skip'
  return 'send'
}
