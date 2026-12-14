// Self-check for the pure parts of the GitHub importer: npm test
import assert from "node:assert/strict";
import { buildTree, detectTemplate, parseRepo, shouldImport } from "../modules/dashboard/lib/github-import";

assert.deepEqual(parseRepo("vercel/next.js"), { owner: "vercel", repo: "next.js" });
assert.deepEqual(parseRepo("https://github.com/a-b/c_d.git"), { owner: "a-b", repo: "c_d" });
assert.deepEqual(parseRepo("github.com/o/r/tree/main/src"), { owner: "o", repo: "r" });
assert.equal(parseRepo("not a repo"), null);

assert.equal(detectTemplate(JSON.stringify({ dependencies: { next: "15" } })), "NEXTJS");
assert.equal(detectTemplate(JSON.stringify({ devDependencies: { "@angular/core": "19" } })), "ANGULAR");
assert.equal(detectTemplate(JSON.stringify({ dependencies: { express: "5" } })), "EXPRESS");
assert.equal(detectTemplate("{broken"), "REACT");
assert.equal(detectTemplate(undefined), "REACT");

assert.equal(shouldImport("src/index.ts", 100), true);
assert.equal(shouldImport("node_modules/x/index.js", 10), false);
assert.equal(shouldImport("public/logo.png", 10), false);
assert.equal(shouldImport("package-lock.json", 10), false);
assert.equal(shouldImport("src/huge.json", 500_000), false);

const tree = buildTree("demo", [
  { path: "package.json", content: "{}" },
  { path: ".gitignore", content: "node_modules" },
  { path: "src/app.test.ts", content: "a" },
  { path: "src/lib/.env.local", content: "b" },
]);
assert.deepEqual(tree, {
  folderName: "demo",
  items: [
    { filename: "package", fileExtension: "json", content: "{}" },
    { filename: ".gitignore", fileExtension: "", content: "node_modules" },
    { folderName: "src", items: [
      { filename: "app.test", fileExtension: "ts", content: "a" },
      { folderName: "lib", items: [{ filename: ".env", fileExtension: "local", content: "b" }] },
    ] },
  ],
});
console.log("github-import checks passed");
