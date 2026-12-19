// Download links for the /download page.
//
// The training app's links come from the latest published release of
// SparksLyse-Community/sparkslyse-training-application, read at build time: each
// file is matched by its extension, so a new version needs no change here, only a
// rebuild of the site. Pre-releases count (the app is in alpha); drafts do not.
// While a platform has no file, the page shows "Coming soon" for it.
//
// The chat app has no desktop build yet: put a file's URL in `url` once one exists.

export type Platform = "windows" | "linux" | "macos";

export interface DownloadFile {
  label: string;
  url: string | null;
}

export interface PlatformBuild {
  platform: Platform;
  files: DownloadFile[];
  /** Translation key for a short note under the platform name. */
  note?: "download.trainingWindowsNote";
}

export interface AppDownloads {
  builds: PlatformBuild[];
  /** Release version, such as "0.1.0", when it comes from GitHub. */
  version?: string;
  /** Page listing every version. */
  releases?: string;
}

export const platformNames: Record<Platform, string> = {
  windows: "Windows",
  linux: "Linux",
  macos: "macOS",
};

const TRAINING_REPO = "SparksLyse-Community/sparkslyse-training-application";

interface Release {
  tag_name: string;
  draft: boolean;
  assets: { name: string; browser_download_url: string }[];
}

async function latestRelease(repo: string): Promise<Release | null> {
  // GITHUB_TOKEN is optional: it only lifts the API rate limit, for example in CI.
  const token = process.env.GITHUB_TOKEN;
  try {
    // Not /releases/latest: it skips pre-releases.
    const response = await fetch(`https://api.github.com/repos/${repo}/releases?per_page=10`, {
      headers: {
        Accept: "application/vnd.github+json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
    if (!response.ok) throw new Error(`GitHub API: ${response.status}`);
    const releases = (await response.json()) as Release[];
    return releases.find((release) => !release.draft) ?? null; // newest first
  } catch (error) {
    console.warn(`[downloads] Latest release of ${repo} unavailable, showing "coming soon":`, error);
    return null;
  }
}

function pick(release: Release | null, pattern: RegExp): string | null {
  return release?.assets.find((asset) => pattern.test(asset.name))?.browser_download_url ?? null;
}

let cache: Promise<Record<"chat" | "training", AppDownloads>> | undefined;
let cachedAt = 0;

// Fetch once per build. In dev, refresh every 10 minutes so a new release shows up
// without spending the API's 60 requests an hour on every page load.
const DEV_TTL = 10 * 60 * 1000;

export function getDownloads() {
  if (import.meta.env.DEV && Date.now() - cachedAt > DEV_TTL) cache = undefined;
  if (!cache) cachedAt = Date.now();
  cache ??= (async (): Promise<Record<"chat" | "training", AppDownloads>> => {
    const training = await latestRelease(TRAINING_REPO);
    return {
      chat: {
        builds: [
          { platform: "windows", files: [{ label: ".exe", url: null }] },
          {
            platform: "linux",
            files: [
              { label: "AppImage", url: null },
              { label: ".deb", url: null },
              { label: ".rpm", url: null },
            ],
          },
        ],
      },
      training: {
        version: training?.tag_name.replace(/^v/, ""),
        releases: `https://github.com/${TRAINING_REPO}/releases`,
        builds: [
          {
            platform: "windows",
            files: [{ label: ".exe", url: pick(training, /\.exe$/i) }],
            note: "download.trainingWindowsNote",
          },
          {
            platform: "linux",
            files: [
              { label: "AppImage", url: pick(training, /\.AppImage$/i) },
              { label: ".deb", url: pick(training, /\.deb$/i) },
              { label: ".rpm", url: pick(training, /\.rpm$/i) },
            ],
          },
        ],
      },
    };
  })();
  return cache;
}
