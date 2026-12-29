import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { build } from "esbuild";

const arquivo = (nome, mime) => "data:" + mime + ";base64," + readFileSync(nome).toString("base64");
const capa = arquivo("public/encontrao.webp", "image/webp");
const marca = arquivo("public/ejc.svg","image/svg+xml");

const pacote = await build({
  entryPoints:["src/previa/Previa.tsx"],
  outdir:"previa", write:false, bundle:true, minify:true, legalComments:"inline",
  format:"iife", platform:"browser", jsx:"automatic", charset:"utf8",
  define: {
    "import.meta.env.MODE": '"previa"', "import.meta.env.DEV":"false",
    "process.env.NODE_ENV":'"production"',
  },
  plugins:[{
    name:"recursos-locais",
    setup(b) {
      b.onResolve({filter:/^@fontsource-variable\//},(args)=>({ path:path.resolve("node_modules",args.path) }));
      b.onResolve({filter:/^\/encontrao\.webp$/},()=>({ path:"/encontrao.webp", external:true }));
    }
  }],
  loader:{ ".png":"dataurl", ".woff2":"dataurl" },
});
const js = pacote.outputFiles.find((f) => f.path.endsWith(".js")).text
  .replaceAll("/ejc.svg",marca).replaceAll(/<\/script/gi,"<\\/script");
const css = pacote.outputFiles.find((f) => f.path.endsWith(".css")).text.replaceAll("/encontrao.webp",capa);
const documento = `<!doctype html><html lang="pt-BR"><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer">
<title>EJC 2027 · Prévia interativa</title>
<link rel="icon" href="${marca}">
<style>${css}</style></head>
<body><div id="raiz"></div><script>${js}</script></body></html>`;
writeFileSync("previa.html", documento);
console.log("Prévia interativa gerada em previa.html");

writeFileSync("cadastro.html", documento.replace("<body>", "<body data-cadastro>").replace("Prévia interativa", "Cadastro do jovem · Prévia"));
