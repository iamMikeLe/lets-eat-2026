export type Measure = (text: string) => number

// A word wider than the line is cut into pieces that fit.
function splitWord(word: string, maxWidth: number, measure: Measure): string[] {
  const pieces: string[] = []
  let piece = ''
  for (const char of word) {
    if (piece && measure(piece + char) > maxWidth) {
      pieces.push(piece)
      piece = ''
    }
    piece += char
  }
  if (piece) pieces.push(piece)
  return pieces
}

function wrap(text: string, maxWidth: number, measure: Measure): string[] {
  const lines: string[] = []
  let line = ''

  for (const word of text.split(/\s+/).filter(Boolean)) {
    const candidate = line ? `${line} ${word}` : word
    if (measure(candidate) <= maxWidth) {
      line = candidate
      continue
    }
    if (line) lines.push(line)
    const pieces = splitWord(word, maxWidth, measure)
    line = pieces.pop() ?? ''
    lines.push(...pieces)
  }

  if (line) lines.push(line)
  return lines
}

// Wraps text like the preview does: whitespace collapses, and when the text
// runs past `maxLines` the last line ends with an ellipsis.
export function fitLines(
  text: string,
  maxWidth: number,
  maxLines: number,
  measure: Measure,
): string[] {
  const lines = wrap(text, maxWidth, measure)
  if (lines.length <= maxLines) return lines

  const visible = lines.slice(0, maxLines)
  let last = visible[maxLines - 1] ?? ''
  while (last && measure(`${last}…`) > maxWidth) {
    last = last.slice(0, -1).trimEnd()
  }
  visible[maxLines - 1] = `${last}…`
  return visible
}
