import fs from "node:fs/promises";
import path from "node:path";
import satori from "satori";
import { Resvg } from "@resvg/resvg-js";
import { scenes } from "../src/components/art/scenes.ts";

const ROOT = process.cwd();
const DIST = path.join(ROOT, "dist");
const OG_DIR = path.join(DIST, "og");

const WIDTH = 1200;
const HEIGHT = 630;

const FONT_DIR = path.join(
  ROOT,
  "node_modules",
  "@fontsource",
  "host-grotesk",
  "files",
);

async function loadFont(filename) {
  const buffer = await fs.readFile(path.join(FONT_DIR, filename));

  return buffer.buffer.slice(
    buffer.byteOffset,
    buffer.byteOffset + buffer.byteLength,
  );
}

async function findHtmlFiles(directory) {
  const entries = await fs.readdir(directory, {
    withFileTypes: true,
  });

  const files = [];

  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      files.push(...(await findHtmlFiles(fullPath)));
    } else if (entry.name.endsWith(".html")) {
      files.push(fullPath);
    }
  }

  return files;
}

function getPageUrl(file) {
  const relative = path.relative(DIST, file);

  if (relative === "index.html") {
    return "/";
  }

  if (relative.endsWith("/index.html")) {
    return "/" + relative.replace(/\/index\.html$/, "").replaceAll("\\", "/");
  }

  return "/" + relative.replace(/\.html$/, "").replaceAll("\\", "/");
}

function decodeHtmlEntities(text) {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) =>
      String.fromCodePoint(parseInt(code, 16)),
    );
}

function getMetadata(html) {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);

  const descriptionMatch =
    html.match(
      /<meta\b[^>]*\bname=["']description["'][^>]*\bcontent="([^"]*)"/i,
    ) ??
    html.match(
      /<meta\b[^>]*\bcontent="([^"]*)"[^>]*\bname=["']description["']/i,
    );

  const title = decodeHtmlEntities(
    titleMatch?.[1]?.replace(/[<>]/g, "").trim() ?? "SparksLyse",
  );

  const description = decodeHtmlEntities(descriptionMatch?.[1]?.trim() ?? "");

  return {
    title,
    description,
  };
}

function slugify(url) {
  if (url === "/") {
    return "home";
  }

  return url
    .replace(/^\/|\/$/g, "")
    .replaceAll("/", "-")
    .replace(/[^a-zA-Z0-9-_]/g, "-");
}

function drawBackground() {
  const { width, body } = scenes.rise();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="${(width - WIDTH) / 2} 10 ${WIDTH} ${HEIGHT}">${body}</svg>`;

  return toDataUri(new Resvg(svg).render().asPng());
}

function toDataUri(png) {
  return `data:image/png;base64,${Buffer.from(png).toString("base64")}`;
}

const box = (style, children) => ({
  type: "div",
  props: { style: { display: "flex", ...style }, children },
});

async function generateImage({ title, description, background, logo, regularFont, mediumFont }) {
  const heading = title.replace(/\s*[|-]\s*SparksLyse$/, "");

  const svg = await satori(
    box(
      {
        width: WIDTH,
        height: HEIGHT,
        flexDirection: "column",
        alignItems: "center",
        padding: "48px 80px",
        backgroundImage: `url(${background})`,
        backgroundSize: `${WIDTH}px ${HEIGHT}px`,
        color: "#0a1a26",
        fontFamily: "Host Grotesk",
        textAlign: "center",
      },
      [
        box({ alignItems: "center", gap: 14, fontSize: 32, fontWeight: 500 }, [
          { type: "img", props: { src: logo, width: 48, height: 48 } },
          "SparksLyse",
        ]),
        box(
          {
            marginTop: 36,
            maxWidth: 1000,
            justifyContent: "center",
            fontSize: heading.length > 60 ? 46 : heading.length > 30 ? 56 : 68,
            fontWeight: 500,
            letterSpacing: "-0.03em",
            lineHeight: 1.1,
          },
          heading,
        ),
        box(
          {
            marginTop: 18,
            maxWidth: 860,
            justifyContent: "center",
            fontSize: 26,
            lineHeight: 1.4,
            color: "#43535f",
          },
          description,
        ),
      ],
    ),
    {
      width: WIDTH,
      height: HEIGHT,
      fonts: [
        { name: "Host Grotesk", data: regularFont, weight: 400 },
        { name: "Host Grotesk", data: mediumFont, weight: 500 },
      ],
    },
  );

  return new Resvg(svg).render().asPng();
}

async function main() {
  console.log("Generating OpenGraph images...");

  await fs.mkdir(OG_DIR, {
    recursive: true,
  });

  const regularFont = await loadFont("host-grotesk-latin-400-normal.woff");

  const mediumFont = await loadFont("host-grotesk-latin-500-normal.woff");

  const background = drawBackground();

  const logo = toDataUri(await fs.readFile(path.join(ROOT, "public", "logo.png")));

  const htmlFiles = await findHtmlFiles(DIST);

  for (const file of htmlFiles) {
    const url = getPageUrl(file);

    if (url.startsWith("/og")) {
      continue;
    }

    const html = await fs.readFile(file, "utf8");

    const metadata = getMetadata(html);

    const png = await generateImage({
      ...metadata,
      background,
      logo,
      regularFont,
      mediumFont,
    });

    const filename = `${slugify(url)}.png`;

    const output = path.join(OG_DIR, filename);

    await fs.writeFile(output, png);

    console.log(`  ✓ ${url} → /og/${filename}`);
  }

  console.log("OpenGraph generation complete.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
