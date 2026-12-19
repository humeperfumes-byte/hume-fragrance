async (page) => {
 await page.setViewportSize({width:390,height:844});
 await page.getByRole('heading',{name:'Your moments (2)'}).scrollIntoViewIfNeeded();
 const boxes=await page.locator('article').evaluateAll(nodes=>nodes.map(node=>{const r=node.getBoundingClientRect();return {width:r.width,height:r.height};}));
 const viewport=await page.evaluate(()=>({width:innerWidth,documentWidth:document.documentElement.scrollWidth}));
 if(viewport.documentWidth>viewport.width || boxes.some(box=>box.width>390 || box.height>320))throw new Error('Compact mobile layout overflow');
 await page.screenshot({path:'output/playwright/motion-compact-mobile.png'});
 await page.locator('article summary').first().click();
 if(!await page.getByLabel('Title',{exact:true}).first().isVisible())throw new Error('Editor did not expand');
 await page.locator('article summary').first().click();
 await page.locator('input[type=file]').setInputFiles(['C:/Users/athen/OneDrive/Desktop/hume fragrance/public/images/perfume-1.jpg','C:/Users/athen/OneDrive/Desktop/hume fragrance/public/images/perfume-2.jpg']);
 if(!await page.getByRole('button',{name:'Upload 2 files to ImageKit',exact:true}).isEnabled())throw new Error('Batch selection failed');
 console.log(JSON.stringify({mobileCards:boxes,viewport,editorWorks:true,batchSelectionWorks:true}));
}
