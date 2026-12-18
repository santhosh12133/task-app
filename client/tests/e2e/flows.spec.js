import { test, expect } from '@playwright/test';

test('landing page loads with auth options', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Log in' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Sign up' })).toBeVisible();
});

test('signup form requires an email and password', async ({ page }) => {
  await page.goto('/auth');
  await page.getByRole('button', { name: 'Sign up' }).click();
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByText('Enter a valid email address')).toBeVisible();
  await expect(page.getByText('Password must be at least 8 characters')).toBeVisible();
});

test('switching back to login hides the name field', async ({ page }) => {
  await page.goto('/auth');
  await page.getByRole('button', { name: 'Sign up' }).click();
  await expect(page.getByLabel('Full name')).toBeVisible();
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page.getByLabel('Full name')).toHaveCount(0);
});

test.describe('Workspace with a simulated API', () => {
  test.beforeEach(async ({ page }) => {
    const user = { _id: 'local-user', name: 'Test User', email: 'user@example.test' };
    const tasks = [];
    await page.route(url => url.pathname.startsWith('/api/'), async route => {
      const req = route.request();
      const path = new URL(req.url()).pathname;
      if (path === '/api/tasks' && req.method() === 'POST') {
        const task = { ...req.postDataJSON(), _id: 'task-1', status: 'todo', completed: false };
        tasks.push(task);
        return route.fulfill({ status: 201, json: { task } });
      }
      const fixtures = {
        '/api/auth/login': { user, token: 'local-session' },
        '/api/auth/me': { user },
        '/api/tasks': { tasks },
        '/api/notes': { notes: [] },
        '/api/dashboard/overview': { summary: {} },
        '/api/ai/schedule': { schedule: [] },
      };
      if (!fixtures[path]) return route.abort();
      return route.fulfill({ json: fixtures[path] });
    });
    await page.goto('/');
    await page.getByLabel('Email').fill(user.email);
    await page.getByLabel('Password', { exact: true }).fill('local-test-only');
    await page.getByRole('button', { name: 'Log in' }).click();
    await expect(page.getByRole('button', { name: 'Open tasks' })).toBeVisible();
  });

  test('dashboard shows navigation and workspace', async ({ page }) => {
    await expect(page.getByRole('navigation', { name: 'Primary navigation' })).toBeVisible();
    await expect(page.getByRole('main')).toBeVisible();
  });

  test('task list has an empty state', async ({ page }) => {
    await page.getByRole('button', { name: 'Open tasks' }).click();
    await expect(page.getByRole('heading', { name: 'No tasks found' })).toBeVisible();
  });

  test('create a task and show the reorder area', async ({ page }) => {
    await page.getByRole('button', { name: 'Open tasks' }).click();
    await page.getByLabel('Task title').fill('Review the roadmap');
    await page.getByRole('button', { name: 'Save task' }).click();
    await expect(page.getByText('Review the roadmap', { exact: true })).toBeVisible();
    await expect(page.getByText('Drag to reorder')).toBeVisible();
  });

  test('AI assistant panel is accessible', async ({ page }) => {
    await page.getByRole('navigation').getByRole('button', { name: 'AI Assistant' }).click();
    await expect(page.getByRole('heading', { name: 'AI Assistant' })).toBeVisible();
  });
});

for (const width of [375, 768]) {
  test('login fits the viewport at ' + width + 'px', async ({ page }) => {
    await page.setViewportSize({ width, height: 720 });
    await page.goto('/');
    await expect(page.getByLabel('Email')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Log in' })).toBeInViewport();
  });
}
