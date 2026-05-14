import type { Compiler, WebpackPluginInstance } from "webpack";
import { type LocalizationKeysGeneratorOptions } from "./localizationKeysGenerator";
export interface LocalizationKeysWebpackPluginOptions extends LocalizationKeysGeneratorOptions {
    input: string;
    output: string;
}
export default class LocalizationKeysWebpackPlugin implements WebpackPluginInstance {
    private readonly options;
    constructor(options: LocalizationKeysWebpackPluginOptions);
    apply(compiler: Compiler): void;
}
