export interface LocalizationKeysGeneratorOptions {
    className?: string;
    isDefaultImport?: boolean;
    allKeysProperty?: string;
    indent?: string;
}
export type JsonObject = Record<string, unknown>;
export declare function parseJsoncObject(source: string, filename?: string): JsonObject;
export declare function generateLocalizationKeysClass(json: JsonObject, options?: LocalizationKeysGeneratorOptions): string;
