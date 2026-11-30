import test from 'node:test';
import assert from 'node:assert/strict';
import {
  encodeJsonToBase64,
  isPlaceholderGitHubConfig,
  pushDatasetToGitHub,
} from './githubSync';
import { getBundledSeedDataset } from './dataStore';

test('isPlaceholderGitHubConfig recognizes default github_key placeholder', () => {
  assert.equal(
    isPlaceholderGitHubConfig({
      token: 'github_key',
      owner: 'club-admin',
      repo: 'green-club',
      branch: 'main',
      filePath: 'src/data/greenClubData.json',
    }),
    true,
  );

  assert.equal(
    isPlaceholderGitHubConfig({
      token: 'ghp_example_real_token_123',
      owner: 'club-admin',
      repo: 'green-club',
      branch: 'main',
      filePath: 'src/data/greenClubData.json',
    }),
    false,
  );
});

test('encodeJsonToBase64 preserves UTF-8 currency symbol ₹ accurately', () => {
  const dataset = getBundledSeedDataset();
  const encoded = encodeJsonToBase64(dataset);
  const decoded = Buffer.from(encoded, 'base64').toString('utf8');
  const parsed = JSON.parse(decoded) as typeof dataset;
  assert.equal(parsed.currencySymbol, '₹');
  assert.equal(parsed.electricityRatePerKwh, 5);
  assert.equal(parsed.students.length, 0);
  assert.equal(parsed.logs.length, 0);
});

test('pushDatasetToGitHub returns awaiting_key cleanly when token is github_key', async () => {
  const dataset = getBundledSeedDataset();
  const result = await pushDatasetToGitHub(dataset, 'test commit', {
    token: 'github_key',
    owner: 'your-github-username',
    repo: 'green-club-mobile-fasting',
    branch: 'main',
    filePath: 'src/data/greenClubData.json',
  });
  assert.equal(result.status, 'awaiting_key');
});
