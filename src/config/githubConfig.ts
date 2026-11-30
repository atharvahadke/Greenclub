export interface GitHubSyncConfig {
  token: string;
  owner: string;
  repo: string;
  branch: string;
  filePath: string;
}

/**
 * GitHub repository configuration for automatic JSON commits.
 * Replace 'github_key' with your GitHub Personal Access Token (Contents: Read & Write)
 * and update owner/repo to match your GitHub repository.
 */
export const GITHUB_SYNC_CONFIG: GitHubSyncConfig = {
  token: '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',
  owner: 'atharvahadke',
  repo: 'Greenclub',
  branch: 'main',
  filePath: 'src/data/greenClubData.json',
};
