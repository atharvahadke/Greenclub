import { GITHUB_SYNC_CONFIG, type GitHubSyncConfig } from '../config/githubConfig';
import type { GreenClubDataset } from '../types/greenClub';

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'awaiting_key' | 'error';

export interface SyncState {
  status: SyncStatus;
  message: string;
  lastSyncedAt?: string;
  commitUrl?: string;
  commitSha?: string;
}

const CONFIG_STORAGE_KEY = 'green_club_github_config_v1';

export function loadGitHubConfig(): GitHubSyncConfig {
  if (typeof window === 'undefined') {
    return GITHUB_SYNC_CONFIG;
  }
  try {
    const raw = window.localStorage.getItem(CONFIG_STORAGE_KEY);
    if (!raw) return GITHUB_SYNC_CONFIG;
    const parsed = JSON.parse(raw) as Partial<GitHubSyncConfig>;
    return {
      token: parsed.token?.trim() ? parsed.token : GITHUB_SYNC_CONFIG.token,
      owner: parsed.owner?.trim() ? parsed.owner : GITHUB_SYNC_CONFIG.owner,
      repo: parsed.repo?.trim() ? parsed.repo : GITHUB_SYNC_CONFIG.repo,
      branch: parsed.branch?.trim() ? parsed.branch : GITHUB_SYNC_CONFIG.branch,
      filePath: parsed.filePath?.trim() ? parsed.filePath : GITHUB_SYNC_CONFIG.filePath,
    };
  } catch {
    return GITHUB_SYNC_CONFIG;
  }
}

export function saveGitHubConfig(config: GitHubSyncConfig): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(config));
}

export function isPlaceholderGitHubConfig(config: GitHubSyncConfig): boolean {
  const token = config.token.trim();
  const owner = config.owner.trim();
  return (
    !token ||
    token === 'github_key' ||
    !owner ||
    owner === 'your-github-username' ||
    !config.repo.trim() ||
    !config.filePath.trim()
  );
}

export function encodeJsonToBase64(dataset: GreenClubDataset): string {
  const jsonText = JSON.stringify(dataset, null, 2) + '\n';
  const bytes = new TextEncoder().encode(jsonText);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export async function pushDatasetToGitHub(
  dataset: GreenClubDataset,
  commitMessage: string,
  config: GitHubSyncConfig,
): Promise<SyncState> {
  if (isPlaceholderGitHubConfig(config)) {
    return {
      status: 'awaiting_key',
      message:
        config.token.trim() === 'github_key'
          ? "Saved locally. Replace 'github_key' in src/config/githubConfig.ts (or below) to auto-commit JSON to GitHub."
          : 'Saved locally. Complete GitHub owner, repo, and token to enable automatic commits.',
    };
  }

  const cleanPath = config.filePath.replace(/^\/+/, '');
  const endpoint = `https://api.github.com/repos/${encodeURIComponent(config.owner)}/${encodeURIComponent(config.repo)}/contents/${cleanPath
    .split('/')
    .map(encodeURIComponent)
    .join('/')}`;

  const headers: Record<string, string> = {
    Authorization: `Bearer ${config.token.trim()}`,
    Accept: 'application/vnd.github+json',
    'Content-Type': 'application/json',
  };

  try {
    let currentSha: string | undefined;
    const getRes = await fetch(`${endpoint}?ref=${encodeURIComponent(config.branch)}`, {
      method: 'GET',
      headers,
    });

    if (getRes.ok) {
      const existing = (await getRes.json()) as { sha?: string };
      currentSha = existing.sha;
    } else if (getRes.status !== 404) {
      const errBody = (await getRes.json().catch(() => ({}))) as { message?: string };
      return {
        status: 'error',
        message: `GitHub read failed (${getRes.status}): ${errBody.message ?? 'Check repo path or token permissions.'}`,
      };
    }

    const putBody: Record<string, string> = {
      message: commitMessage,
      content: encodeJsonToBase64(dataset),
      branch: config.branch,
    };
    if (currentSha) {
      putBody.sha = currentSha;
    }

    const putRes = await fetch(endpoint, {
      method: 'PUT',
      headers,
      body: JSON.stringify(putBody),
    });

    if (!putRes.ok) {
      const errBody = (await putRes.json().catch(() => ({}))) as { message?: string };
      return {
        status: 'error',
        message: `GitHub commit failed (${putRes.status}): ${errBody.message ?? 'Unable to push JSON update.'}`,
      };
    }

    const result = (await putRes.json()) as {
      commit?: { sha?: string; html_url?: string };
    };

    return {
      status: 'synced',
      message: `Committed "${commitMessage}" to ${config.owner}/${config.repo} (${config.branch}).`,
      lastSyncedAt: new Date().toISOString(),
      commitSha: result.commit?.sha?.slice(0, 7),
      commitUrl: result.commit?.html_url,
    };
  } catch (err) {
    return {
      status: 'error',
      message:
        err instanceof Error
          ? `Network error during GitHub sync: ${err.message}`
          : 'Network error during GitHub sync.',
    };
  }
}

export async function pullDatasetFromGitHub(
  config: GitHubSyncConfig,
): Promise<{ ok: true; dataset: GreenClubDataset } | { ok: false; error: string }> {
  if (isPlaceholderGitHubConfig(config)) {
    return { ok: false, error: "Replace 'github_key' and repo details before pulling from GitHub." };
  }

  const cleanPath = config.filePath.replace(/^\/+/, '');
  const endpoint = `https://api.github.com/repos/${encodeURIComponent(config.owner)}/${encodeURIComponent(config.repo)}/contents/${cleanPath
    .split('/')
    .map(encodeURIComponent)
    .join('/')}?ref=${encodeURIComponent(config.branch)}`;

  try {
    const res = await fetch(endpoint, {
      headers: {
        Authorization: `Bearer ${config.token.trim()}`,
        Accept: 'application/vnd.github+json',
      },
    });
    if (!res.ok) {
      const errBody = (await res.json().catch(() => ({}))) as { message?: string };
      return { ok: false, error: `GitHub fetch failed (${res.status}): ${errBody.message ?? 'Not found'}` };
    }
    const data = (await res.json()) as { content?: string };
    if (!data.content) {
      return { ok: false, error: 'GitHub response did not include file content.' };
    }
    const binary = atob(data.content.replace(/\n/g, ''));
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const decoded = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(decoded) as GreenClubDataset;
    return { ok: true, dataset: parsed };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to parse JSON from GitHub.',
    };
  }
}
