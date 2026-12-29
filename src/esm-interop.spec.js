const { execFileSync } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");

const root = path.resolve(__dirname, "..");

describe("native ES module interop", () => {
  let dir;

  beforeAll(() => {
    execFileSync(
      "npx",
      ["babel", "src", "--ignore", "*.spec.js", "--out-dir", "dist"],
      {
        cwd: root,
      },
    );
    dir = fs.mkdtempSync(
      path.join(os.tmpdir(), "css-to-react-native-transform-"),
    );
    fs.writeFileSync(
      path.join(dir, "package.json"),
      JSON.stringify({ name: "consumer", type: "module" }),
    );
    const pkgDir = path.join(
      dir,
      "node_modules",
      "css-to-react-native-transform",
    );
    fs.mkdirSync(pkgDir, { recursive: true });
    fs.cpSync(path.join(root, "dist"), path.join(pkgDir, "dist"), {
      recursive: true,
    });
    fs.copyFileSync(
      path.join(root, "package.json"),
      path.join(pkgDir, "package.json"),
    );
    for (const dep of ["css-mediaquery", "css-to-react-native", "css"]) {
      fs.symlinkSync(
        path.join(root, "node_modules", dep),
        path.join(dir, "node_modules", dep),
      );
    }
  });

  afterAll(() => {
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it("lets a default import be called directly", () => {
    fs.writeFileSync(
      path.join(dir, "esm.mjs"),
      'import transform from "css-to-react-native-transform";\n' +
        'process.stdout.write(JSON.stringify(transform(".cl { color: red; }")));\n',
    );
    const out = execFileSync(process.execPath, ["esm.mjs"], {
      cwd: dir,
      encoding: "utf8",
    });
    expect(JSON.parse(out)).toEqual({ cl: { color: "red" } });
  });

  it("keeps the CommonJS default export", () => {
    fs.writeFileSync(
      path.join(dir, "cjs.cjs"),
      'const transform = require("css-to-react-native-transform").default;\n' +
        'process.stdout.write(JSON.stringify(transform(".cl { color: red; }")));\n',
    );
    const out = execFileSync(process.execPath, ["cjs.cjs"], {
      cwd: dir,
      encoding: "utf8",
    });
    expect(JSON.parse(out)).toEqual({ cl: { color: "red" } });
  });
});
