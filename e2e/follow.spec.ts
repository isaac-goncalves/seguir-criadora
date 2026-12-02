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

test('botão fica desabilitado enquanto a requisição está em andamento', async ({ page }) => {
  // segura o POST até o teste liberar
  let release!: () => void;
  const gate = new Promise<void>((resolve) => (release = resolve));
  await page.route('**/creators/ana/followers', async (route) => {
    await gate;
    await route.continue();
  });

  await page.goto('/');
  const button = page.locator('#follow-btn');
  await expect(button).toHaveText('Seguir');
  await expect(button).toBeEnabled();

  await button.click();
  await expect(button).toBeDisabled();
  await expect(button).toHaveAttribute('aria-busy', 'true');

  release();
  await expect(button).toHaveText('Deixar de seguir');
  await expect(button).toBeEnabled();
  await expect(page.getByTestId('followers-count')).toHaveText('1');

  // limpa o estado para os outros testes
  await button.click();
  await expect(page.getByTestId('followers-count')).toHaveText('0');
});

test('erro da API aparece na tela e o botão volta ao estado anterior', async ({ page }) => {
  await page.route('**/creators/ana/followers', (route) =>
    route.fulfill({ status: 500, contentType: 'application/json', body: '{"error":"falha simulada"}' })
  );

  await page.goto('/');
  const button = page.getByRole('button', { name: 'Seguir', exact: true });
  await button.click();

  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page.getByRole('alert')).toContainText('falha simulada');
  await expect(button).toBeEnabled();
  await expect(page.getByTestId('followers-count')).toHaveText('0');
});
