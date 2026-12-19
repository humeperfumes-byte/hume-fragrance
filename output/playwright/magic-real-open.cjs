async (page) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('https://griffin-extra-bosnia-lip.trycloudflare.com/shop', { waitUntil: 'domcontentloaded', timeout: 120000 });
  return { title: await page.title(), url: page.url() };
}
