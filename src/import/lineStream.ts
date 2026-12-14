export function createLineSplitter(onLine: (line: string) => void): { push(chunk: string): void; end(): void } {
  let tail = ''
  const emit = (line: string) => {
    const clean = line.endsWith('\r') ? line.slice(0, -1) : line
    if (clean.length > 0) onLine(clean)
  }
  return {
    push(chunk) {
      const text = tail + chunk
      let start = 0
      let newline = text.indexOf('\n', start)
      while (newline !== -1) {
        emit(text.slice(start, newline))
        start = newline + 1
        newline = text.indexOf('\n', start)
      }
      tail = text.slice(start)
    },
    end() {
      emit(tail)
      tail = ''
    },
  }
}
