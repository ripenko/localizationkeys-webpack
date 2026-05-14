"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_fs_1 = __importDefault(require("node:fs"));
const node_path_1 = __importDefault(require("node:path"));
const localizationKeysGenerator_1 = require("./localizationKeysGenerator");
const PLUGIN_NAME = "LocalizationKeysWebpackPlugin";
class LocalizationKeysWebpackPlugin {
    constructor(options) {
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
    apply(compiler) {
        const inputPath = node_path_1.default.resolve(compiler.context, this.options.input);
        const outputPath = node_path_1.default.resolve(compiler.context, this.options.output);
        const outputDir = node_path_1.default.dirname(outputPath);
        const logger = compiler.getInfrastructureLogger(PLUGIN_NAME);
        const generate = () => {
            if (!node_fs_1.default.existsSync(inputPath)) {
                logger.warn(`[localizationkeys] Input file not found: ${inputPath}`);
                return;
            }
            const source = node_fs_1.default.readFileSync(inputPath, "utf8");
            const json = (0, localizationKeysGenerator_1.parseJsoncObject)(source, inputPath);
            const generatedSource = (0, localizationKeysGenerator_1.generateLocalizationKeysClass)(json, {
                className: this.options.className,
                isDefaultImport: this.options.isDefaultImport,
                allKeysProperty: this.options.allKeysProperty,
                indent: this.options.indent,
            });
            node_fs_1.default.mkdirSync(outputDir, { recursive: true });
            const previousSource = node_fs_1.default.existsSync(outputPath)
                ? node_fs_1.default.readFileSync(outputPath, "utf8")
                : null;
            if (previousSource === generatedSource) {
                return;
            }
            node_fs_1.default.writeFileSync(outputPath, generatedSource, "utf8");
            logger.info(`[localizationkeys] Generated ${node_path_1.default.relative(compiler.context, outputPath)}`);
        };
        compiler.hooks.beforeRun.tap(PLUGIN_NAME, generate);
        compiler.hooks.watchRun.tap(PLUGIN_NAME, generate);
        compiler.hooks.thisCompilation.tap(PLUGIN_NAME, (compilation) => {
            compilation.fileDependencies.add(inputPath);
            compilation.contextDependencies.add(node_path_1.default.dirname(inputPath));
        });
    }
}
exports.default = LocalizationKeysWebpackPlugin;
