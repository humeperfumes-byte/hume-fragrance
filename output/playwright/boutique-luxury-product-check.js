async (page) => {
  const requireValue = (value, message) => { if (!value) throw new Error(message); };
  await page.getByRole('navigation', { name: 'Scent categories' }).getByRole('button', { name: 'Woody', exact: true }).click();
  await page.waitForTimeout(1400);
  await page.mouse.click(350, 520);
  const product = page.getByRole('dialog', { name: 'Cedar Ritual', exact: true });
  await product.waitFor();
  requireValue((await product.textContent()).includes('Bergamot · Cardamom'), 'The 3D bottle must open its scent notes');
  requireValue((await product.textContent()).includes('HUME FRAGRANCE'), 'Product panel must use HUME Fragrance branding');
  await page.screenshot({ path: 'output/playwright/boutique-luxury-product.png', scale: 'css' });
  await product.getByRole('button', { name: 'Add to bag · ₹799', exact: true }).click();
  const bag = page.getByRole('dialog', { name: 'Your bag (1)', exact: true });
  await bag.waitFor();
  await bag.getByRole('button', { name: 'Increase Cedar Ritual quantity', exact: true }).click();
  await page.getByRole('dialog', { name: 'Your bag (2)', exact: true }).waitFor();
  requireValue(await page.getByRole('dialog').getByText('₹1,598', { exact: true }).count() === 2, 'Bag totals should remain correct');
  await page.screenshot({ path: 'output/playwright/boutique-luxury-cart.png', scale: 'css' });
  await page.getByRole('button', { name: 'Remove Cedar Ritual from bag', exact: true }).click();
  await page.getByRole('heading', { name: 'Your bag (0)', exact: true }).waitFor();
  await page.getByRole('button', { name: 'Continue exploring', exact: true }).click();
  await page.getByRole('navigation', { name: 'Scent categories' }).getByRole('button', { name: 'View all shelves', exact: true }).click();
  await page.waitForTimeout(1400);
  await page.screenshot({ path: 'output/playwright/boutique-luxury-desktop.png', scale: 'css' });
  return { realBottleSelection: 'passed', scentNotes: 'passed', humeFragranceBranding: 'passed', addToCart: 'passed', quantitiesAndTotals: 'passed', removal: 'passed' };
}
