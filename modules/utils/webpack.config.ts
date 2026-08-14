import path from "node:path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const config = {
  entry: ['./src/oscal.ts', './src/pdf.ts', './src/util.ts'],
  module: {
    rules: [
      {
        test: /\.ts?$/,
        use: 'ts-loader',
        exclude: /node_modules/
      },
    ],
  },
  resolve: {
    extensions: ['.tsx', '.ts', '.js'],

  },
  output: {
    filename: "bundle.js",
    path: path.resolve(__dirname, "./dist")
  },
};

export default config