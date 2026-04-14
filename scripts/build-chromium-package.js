#!/usr/bin/env node

const { execFileSync } = require("child_process");
const { mkdirSync } = require("fs");
const path = require("path");

const repoRoot = path.resolve(__dirname, "..");
const requestedOutputDir = process.argv[2] || "web-ext-artifacts";
const outputDir = path.resolve(repoRoot, requestedOutputDir);

mkdirSync(outputDir, { recursive: true });

const version = require(path.join(repoRoot, "manifest.json")).version;
const artifactPath = path.join(outputDir, `clear-domain-data-chromium-v${version}.zip`);

const pythonScript = `
from pathlib import Path
import sys
import zipfile

artifact = Path(sys.argv[1])
files = [
    Path("manifest.json"),
    Path("background.js"),
    Path("options.html"),
    Path("options.js"),
]

with zipfile.ZipFile(artifact, "w", compression=zipfile.ZIP_DEFLATED) as archive:
    for path in files:
        archive.write(path, path.as_posix())

    for path in sorted(Path("icons").glob("*")):
        if path.is_file():
            archive.write(path, path.as_posix())
`;

execFileSync("python", ["-c", pythonScript, artifactPath], {
  cwd: repoRoot,
  stdio: "inherit"
});

process.stdout.write(`${artifactPath}\n`);
