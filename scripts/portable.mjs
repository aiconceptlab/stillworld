// Bundle the free game into a single file with no runtime network dependency.
import { readFileSync as read, writeFileSync, readdirSync } from "node:fs";
const html = read("dist/index.html", "utf8");
function data(file, type) {
  return "data:" + type + ";base64," + read("dist/" + file).toString("base64");
}
const js = read(
  "dist/" + html.match(/src="\.\/(assets\/[^"]+\.js)"/)[1],
  "utf8",
);
const style = read(
  "dist/" + html.match(/href="\.\/(assets\/[^"]+\.css)"/)[1],
  "utf8",
).replace(
  /url\(\.?\/?([^()]+?)\.(woff2?)\)/g,
  (_, name, ext) =>
    "url(" + data("assets/" + name + "." + ext, "font/" + ext) + ")",
);
const art = Object.fromEntries(
  readdirSync("dist/art")
    .filter((s) => s.endsWith(".webp"))
    .map((file) => ["./art/" + file, data("art/" + file, "image/webp")]),
);
const notices = [
  "react",
  "react-dom",
  "scheduler",
  "zod",
  "idb-keyval",
  "lucide-react",
  "@fontsource/dm-sans",
  "@fontsource/cinzel",
  "@fontsource/cormorant-garamond",
]
  .map((name) => {
    const license = name === "idb-keyval" ? "LICENCE" : "LICENSE";
    return name + "\n" + read("node_modules/" + name + "/" + license, "utf8");
  })
  .join("\n\n");
const out = html
  .replace(
    "</head>",
    () =>
      '<script type="text/plain" id="licenses">' +
      read("LICENSE", "utf8") +
      "\n" +
      notices.replaceAll("</script", "<\\/script") +
      "</script></head>",
  )
  .replace(/<script type="module"[^>]+><\/script>/, "")
  .replace(/<link rel="stylesheet"[^>]+>/, () => "<style>" + style + "</style>")
  .replace(
    "</body>",
    () =>
      "<script>window.stillworldArt=" +
      JSON.stringify(art) +
      '</script><script type="module">' +
      js.replaceAll("</script", "<\\/script") +
      "</script></body>",
  );
writeFileSync("Stillworld.html", out);
console.log("Portable player built, " + Object.keys(art).length + " images.");
