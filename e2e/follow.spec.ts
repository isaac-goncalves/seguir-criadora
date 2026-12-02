import { test, expect } from '@playwright/test';

test('seguir e deixar de seguir a Ana pela página', async ({ page }) => {
  await page.goto('/');

  const count = page.getByTestId('followers-count');
  const followBtn = page.getByRole('button', { name: 'Seguir', exact: true });
  const unfollowBtn = page.getByRole('button', { name: 'Deixar de seguir' });

  await expect(page.getByRole('heading', { name: 'Ana Souza' })).toBeVisible();
  await expect(count).toHaveText('0');
  await expect(followBtn).toBeEnabled();

  await followBtn.click();
  await expect(count).toHaveText('1');
  await expect(unfollowBtn).toBeEnabled();

  // o estado vem do servidor + userId no localStorage
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Ana Souza' })).toBeVisible();
  await expect(count).toHaveText('1');
  await expect(unfollowBtn).toBeEnabled();

  await unfollowBtn.click();
  await expect(count).toHaveText('0');
  await expect(followBtn).toBeEnabled();
  await expect(page.getByRole('alert')).toBeHidden();
});
