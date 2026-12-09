import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const OWNER = 'SteveKinzey';
const REPO = 'httpsnap';
const ASSET_NAME = 'HTTPSNAP.dmg';

// Reads the published releases so the private status page can show what is
// actually live right now, instead of only what the project files say.
export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const { accessToken } = await base44.asServiceRole.connectors.getConnection('github');
    const res = await fetch(`https://api.github.com/repos/${OWNER}/${REPO}/releases?per_page=5`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        'User-Agent': 'httpsnap-app',
      },
      signal: AbortSignal.timeout(20000),
    });
    if (!res.ok) {
      return Response.json({ error: `GitHub answered ${res.status}` }, { status: 502 });
    }

    const releases = await res.json();
    const list = Array.isArray(releases) ? releases : [];

    const summarise = (release) => {
      const assets = release.assets || [];
      const asset = assets.find((item) => item.name === ASSET_NAME) || assets[0] || null;
      return {
        tag: release.tag_name,
        name: release.name,
        url: release.html_url,
        draft: Boolean(release.draft),
        prerelease: Boolean(release.prerelease),
        publishedAt: release.published_at || release.created_at,
        asset: asset
          ? {
              name: asset.name,
              sizeBytes: asset.size,
              downloadCount: asset.download_count,
              uploadedAt: asset.updated_at,
              downloadUrl: asset.browser_download_url,
            }
          : null,
      };
    };

    return Response.json({
      found: list.length > 0,
      latest: list.length > 0 ? summarise(list[0]) : null,
      recent: list.map(summarise),
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}