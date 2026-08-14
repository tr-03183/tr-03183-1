export interface Token {
  text: string;
  start: number;
  end: number;
  isOperator: boolean;
}

function isWhitespace(byte: number): boolean {
  return byte === 0x00 || byte === 0x09 || byte === 0x0a || byte === 0x0c || byte === 0x0d || byte === 0x20;
}

function isDelimiter(byte: number): boolean {
  return (
    byte === 0x28 /* ( */ ||
    byte === 0x29 /* ) */ ||
    byte === 0x3c /* < */ ||
    byte === 0x3e /* > */ ||
    byte === 0x5b /* [ */ ||
    byte === 0x5d /* ] */ ||
    byte === 0x7b /* { */ ||
    byte === 0x7d /* } */ ||
    byte === 0x2f /* / */ ||
    byte === 0x25 /* % */
  );
}

// Tokenizes a content stream just well enough to walk its operators safely:
// strings, hex strings, names, arrays and dicts are recognized and skipped
// over whole (their contents are never misread as operators), and every
// other whitespace-delimited run is classified as either a numeric operand
// or an operator keyword.
export function tokenize(bytes: Uint8Array): Token[] {
  const tokens: Token[] = [];
  const len = bytes.length;
  let i = 0;

  while (i < len) {
    const byte = bytes[i]!;

    if (isWhitespace(byte)) {
      i++;
      continue;
    }

    if (byte === 0x25 /* % comment */) {
      while (i < len && bytes[i] !== 0x0a && bytes[i] !== 0x0d) i++;
      continue;
    }

    if (byte === 0x28 /* ( string literal */) {
      const start = i;
      i++;
      let depth = 1;
      while (i < len && depth > 0) {
        const c = bytes[i]!;
        if (c === 0x5c /* backslash */) {
          i += 2;
          continue;
        }
        if (c === 0x28) depth++;
        else if (c === 0x29) depth--;
        i++;
      }
      tokens.push({ text: "", start, end: i, isOperator: false });
      continue;
    }

    if (byte === 0x3c /* < */) {
      if (bytes[i + 1] === 0x3c) {
        tokens.push({ text: "<<", start: i, end: i + 2, isOperator: false });
        i += 2;
        continue;
      }
      const start = i;
      i++;
      while (i < len && bytes[i] !== 0x3e) i++;
      i++;
      tokens.push({ text: "", start, end: i, isOperator: false });
      continue;
    }

    if (byte === 0x3e /* > */) {
      if (bytes[i + 1] === 0x3e) {
        tokens.push({ text: ">>", start: i, end: i + 2, isOperator: false });
        i += 2;
        continue;
      }
      i++; // stray '>' - shouldn't happen, skip defensively
      continue;
    }

    if (byte === 0x5b || byte === 0x5d /* [ ] */) {
      tokens.push({ text: String.fromCharCode(byte), start: i, end: i + 1, isOperator: false });
      i++;
      continue;
    }

    if (byte === 0x2f /* / name */) {
      const start = i;
      i++;
      while (i < len && !isWhitespace(bytes[i]!) && !isDelimiter(bytes[i]!)) i++;
      tokens.push({ text: "", start, end: i, isOperator: false });
      continue;
    }

    if (byte === 0x7b || byte === 0x7d /* { } PostScript calculator fn */) {
      tokens.push({ text: String.fromCharCode(byte), start: i, end: i + 1, isOperator: false });
      i++;
      continue;
    }

    // Bare token: a number, or an operator keyword.
    {
      const start = i;
      while (i < len && !isWhitespace(bytes[i]!) && !isDelimiter(bytes[i]!)) i++;
      const text = Buffer.from(bytes.slice(start, i)).toString("latin1");
      const isNumber = /^[+-]?(\d+\.?\d*|\.\d+)$/.test(text);
      const isKeywordLiteral = text === "true" || text === "false" || text === "null";
      tokens.push({ text, start, end: i, isOperator: !isNumber && !isKeywordLiteral });
      continue;
    }
  }

  return tokens;
}
