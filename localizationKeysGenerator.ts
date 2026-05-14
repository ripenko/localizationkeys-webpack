import {
  parse as parseJsonc,
  printParseErrorCode,
  type ParseError,
} from "jsonc-parser";

export interface LocalizationKeysGeneratorOptions {
  className?: string;
  isDefaultImport?: boolean;
  allKeysProperty?: string;
  indent?: string;
}

export type JsonObject = Record<string, unknown>;

interface NormalizedGeneratorOptions {
  className: string;
  isDefaultImport: boolean;
  allKeysProperty: string;
  indent: string;
}

const DEFAULT_OPTIONS: NormalizedGeneratorOptions = {
  className: "LocalizationKeys",
  isDefaultImport: false,
  allKeysProperty: "AllKeys",
  indent: "    ",
};

const IDENTIFIER_REGEXP = /^[$A-Z_a-z][$0-9A-Z_a-z]*$/;

const RESERVED_WORDS = new Set([
  "break",
  "case",
  "catch",
  "class",
  "const",
  "continue",
  "debugger",
  "default",
  "delete",
  "do",
  "else",
  "enum",
  "export",
  "extends",
  "false",
  "finally",
  "for",
  "function",
  "if",
  "import",
  "in",
  "instanceof",
  "new",
  "null",
  "return",
  "super",
  "switch",
  "this",
  "throw",
  "true",
  "try",
  "typeof",
  "var",
  "void",
  "while",
  "with",
  "yield",
  "let",
  "static",
  "implements",
  "interface",
  "package",
  "private",
  "protected",
  "public",
]);

const UNSAFE_CLASS_STATIC_NAMES = new Set([
  "constructor",
  "prototype",
  "name",
  "length",
  "arguments",
  "caller",
]);

export function parseJsoncObject(
  source: string,
  filename = "JSONC input",
): JsonObject {
  const errors: ParseError[] = [];

  const value = parseJsonc(source, errors, {
    allowTrailingComma: true,
  });

  if (errors.length > 0) {
    const details = errors
      .map((error) => {
        const code = printParseErrorCode(error.error);

        return `${code} at offset ${error.offset}`;
      })
      .join("; ");

    throw new Error(
      `[localizationkeys] Failed to parse ${filename}: ${details}`,
    );
  }

  if (!isPlainObject(value)) {
    throw new Error(
      `[localizationkeys] ${filename} must contain an object at root level`,
    );
  }

  return value;
}

export function generateLocalizationKeysClass(
  json: JsonObject,
  options: LocalizationKeysGeneratorOptions = {},
): string {
  const normalizedOptions = normalizeOptions(options);

  assertValidClassName(normalizedOptions.className);

  const exportPrefix = normalizedOptions.isDefaultImport
    ? "export default"
    : "export";

  const lines: string[] = [
    `${exportPrefix} class ${normalizedOptions.className} {`,
  ];

  for (const [key, value] of Object.entries(json)) {
    lines.push(...renderClassMember(key, value, key, 1, normalizedOptions));
  }

  lines.push("}");

  return `${lines.join("\n")}\n`;
}

function normalizeOptions(
  options: LocalizationKeysGeneratorOptions,
): NormalizedGeneratorOptions {
  return {
    className: options.className ?? DEFAULT_OPTIONS.className,
    isDefaultImport: options.isDefaultImport ?? DEFAULT_OPTIONS.isDefaultImport,
    allKeysProperty: options.allKeysProperty ?? DEFAULT_OPTIONS.allKeysProperty,
    indent: options.indent ?? DEFAULT_OPTIONS.indent,
  };
}

function renderClassMember(
  key: string,
  value: unknown,
  keyPath: string,
  depth: number,
  options: NormalizedGeneratorOptions,
): string[] {
  const indentation = getIndent(depth, options.indent);
  const propertyName = formatClassPropertyName(key);

  if (isPlainObject(value)) {
    return [
      `${indentation}public static readonly ${propertyName} = {`,
      ...renderObjectProperties(value, keyPath, depth + 1, options),
      `${indentation}} as const;`,
    ];
  }

  return [
    `${indentation}${formatJsDoc(value)}`,
    `${indentation}public static readonly ${propertyName} = ${toStringLiteral(keyPath)};`,
  ];
}

function renderObjectProperties(
  obj: JsonObject,
  objPath: string,
  depth: number,
  options: NormalizedGeneratorOptions,
): string[] {
  const indentation = getIndent(depth, options.indent);
  const lines: string[] = [
    `${indentation}${formatObjectPropertyName(options.allKeysProperty)}: ${toStringLiteral(objPath)},`,
  ];

  for (const [key, value] of Object.entries(obj)) {
    const childPath = `${objPath}.${key}`;
    const propertyName = formatObjectPropertyName(key);

    if (isPlainObject(value)) {
      lines.push(
        `${indentation}${propertyName}: {`,
        ...renderObjectProperties(value, childPath, depth + 1, options),
        `${indentation}},`,
      );

      continue;
    }

    lines.push(
      `${indentation}${formatJsDoc(value)}`,
      `${indentation}${propertyName}: ${toStringLiteral(childPath)},`,
    );
  }

  return lines;
}

function getIndent(depth: number, indent: string): string {
  return indent.repeat(depth);
}

function isPlainObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function assertValidClassName(className: string): void {
  if (!isSafeIdentifier(className)) {
    throw new Error(`[localizationkeys] Invalid className: "${className}"`);
  }
}

function isSafeIdentifier(value: string): boolean {
  return IDENTIFIER_REGEXP.test(value) && !RESERVED_WORDS.has(value);
}

function formatClassPropertyName(key: string): string {
  if (isSafeIdentifier(key) && !UNSAFE_CLASS_STATIC_NAMES.has(key)) {
    return key;
  }

  return `[${toStringLiteral(key)}]`;
}

function formatObjectPropertyName(key: string): string {
  if (isSafeIdentifier(key)) {
    return key;
  }

  return `[${toStringLiteral(key)}]`;
}

function toStringLiteral(value: string): string {
  return JSON.stringify(value);
}

function formatJsDoc(value: unknown): string {
  const text = String(value)
    .replace(/\*\//g, "*\\/")
    .replace(/\r?\n|\r/g, " ")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;")
    .trim();

  return `/** ${text} */`;
}
