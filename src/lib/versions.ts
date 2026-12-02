interface Build {
    platform: string;
    name: string;
    download: string;
}

interface Version {
    steel_version: string;
    mc_version: string;
    released_at: string;
    builds: Build[];
}

type Versions = Version[];

let cachedData: Versions | null = null;

export async function getVersions(): Promise<Versions> {
    if (cachedData) return cachedData;

    try {
        const headers: Record<string, string> = {};
        if (process.env.GITHUB_TOKEN) {
            headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
        }
        const res = await fetch(
            "https://api.github.com/repos/Steel-Foundation/SteelMC/releases",
            { headers },
        );
        const data = res.ok ? await res.json() : null;
        if (!Array.isArray(data)) {
            console.warn("Failed to fetch releases from GitHub API:", res.status);
            return (cachedData = []);
        }
        cachedData = data
            .map((ver: { tag_name: string, published_at: string, assets: [{ name: string, browser_download_url: string }] }) => {
                var parsed_version = ver.tag_name.match(/v(.*)\+mc(.*)/);
                if (parsed_version == null) return;
                return {
                    steel_version: parsed_version[1],
                    mc_version: parsed_version[2],
                    released_at: ver.published_at,
                    builds: ver.assets.map((asset) => {
                        return {
                            platform: asset.name
                                .replace("steel-", "")
                                .replace(".exe", ""),
                            name: asset.name,
                            download: asset.browser_download_url,
                        };
                    }),
                };
            })
            .filter((ver: {} | null) => ver != null);
        return cachedData as Versions;
    } catch (err) {
        console.warn("Failed to fetch releases from GitHub API:", err);
        return (cachedData = []);
    }
}
export async function steelVersion() {
    var versions = await getVersions();
    return versions[0]?.steel_version
}
export async function mcVersion() {
    var versions = await getVersions();
    return versions[0]?.mc_version
}
