import fs from "node:fs";
import path from "node:path";
import type { Compiler, WebpackPluginInstance } from "webpack";

import {
  generateLocalizationKeysClass,
  parseJsoncObject,
  type LocalizationKeysGeneratorOptions,
} from "./localizationKeysGenerator";

export interface LocalizationKeysWebpackPluginOptions extends LocalizationKeysGeneratorOptions {
  input: string;
  output: string;
}

interface NormalizedPluginOptions {
  input: string;
  output: string;
  className: string;
  isDefaultImport: boolean;
  allKeysProperty: string;
  indent: string;
}

const PLUGIN_NAME = "LocalizationKeysWebpackPlugin";

export default class LocalizationKeysWebpackPlugin implements WebpackPluginInstance {
  private readonly options: NormalizedPluginOptions;

  constructor(options: LocalizationKeysWebpackPluginOptions) {
    if (!options.input) {
      throw new Error(`[localizationkeys] "input" option is required`);
    }

    if (!options.output) {
      throw new Error(`[localizationkeys] "output" option is required`);
    }

    this.options = {
      input: options.input,
      output: options.output,
      className: options.className ?? "LocalizationKeys",
      isDefaultImport: options.isDefaultImport ?? false,
      allKeysProperty: options.allKeysProperty ?? "AllKeys",
      indent: options.indent ?? "    ",
    };
  }

  apply(compiler: Compiler): void {
    const inputPath = path.resolve(compiler.context, this.options.input);
    const outputPath = path.resolve(compiler.context, this.options.output);
    const outputDir = path.dirname(outputPath);
    const logger = compiler.getInfrastructureLogger(PLUGIN_NAME);

    const generate = (): void => {
      if (!fs.existsSync(inputPath)) {
        logger.warn(`[localizationkeys] Input file not found: ${inputPath}`);

        return;
      }

      const source = fs.readFileSync(inputPath, "utf8");
      const json = parseJsoncObject(source, inputPath);

      const generatedSource = generateLocalizationKeysClass(json, {
        className: this.options.className,
        isDefaultImport: this.options.isDefaultImport,
        allKeysProperty: this.options.allKeysProperty,
        indent: this.options.indent,
      });

      fs.mkdirSync(outputDir, { recursive: true });

      const previousSource = fs.existsSync(outputPath)
        ? fs.readFileSync(outputPath, "utf8")
        : null;

      if (previousSource === generatedSource) {
        return;
      }

      fs.writeFileSync(outputPath, generatedSource, "utf8");

      logger.info(
        `[localizationkeys] Generated ${path.relative(compiler.context, outputPath)}`,
      );
    };

    compiler.hooks.beforeRun.tap(PLUGIN_NAME, generate);
    compiler.hooks.watchRun.tap(PLUGIN_NAME, generate);

    compiler.hooks.thisCompilation.tap(PLUGIN_NAME, (compilation) => {
      compilation.fileDependencies.add(inputPath);
      compilation.contextDependencies.add(path.dirname(inputPath));
    });
  }
}
