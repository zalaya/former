import { expect, test } from '@playwright/test'

test('moves a contact row, edits it, and submits through the native form', async ({ page }) => {
  await page.goto('/')
  const mediumForm = page.getByRole('heading', { name: 'Medium' }).locator('..')
  await mediumForm.getByRole('button', { name: 'Load example values' }).click()
  await expect(mediumForm.getByLabel('Email')).toHaveValue('ada@example.com')

  await mediumForm.getByRole('button', { name: 'Add contact' }).click()
  await mediumForm.getByRole('button', { name: 'Add contact' }).click()
  const contacts = mediumForm.getByLabel('Contact email')
  await contacts.nth(0).fill('first@example.com')
  await mediumForm.getByRole('button', { name: 'Move up' }).nth(1).click()

  await expect(contacts.nth(0)).toHaveValue('')
  await contacts.nth(1).fill('moved@example.com')
  await contacts.nth(1).press('Enter')

  await expect(contacts.nth(0)).toHaveAttribute('aria-invalid', 'true')
  await expect(contacts.nth(1)).not.toHaveAttribute('aria-invalid', 'true')
  await expect(mediumForm.getByText('Enter a valid contact email address')).toBeVisible()
})
