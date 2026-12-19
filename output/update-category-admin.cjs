const fs=require('node:fs');
let p='app/admin/(dashboard)/products/page.tsx',s=fs.readFileSync(p,'utf8');
s=s.replace('import { products }','import { products, productCategories, catalogCategories }');
s=s.replace('  let allProducts: (typeof products.$inferSelect)[] = [];','  let allProducts: ((typeof products.$inferSelect) & {categoryIds:string[];categoryTags:{id:string;label:string;visible:boolean;sortOrder:number}[]})[] = [];');
s=s.replace('    [allProducts, kitAvailability] = await Promise.all([','    const [rows, availability, mappings, definitions] = await Promise.all([');
s=s.replace('      getKitAvailability(),','      getKitAvailability(),\n      db.select().from(productCategories),\n      db.select().from(catalogCategories),');
s=s.replace('    ]);','    ]);\n    kitAvailability=availability;\n    allProducts=rows.map(product=>{const ids=[...new Set([product.categoryId,...mappings.filter(m=>m.productId===product.id).map(m=>m.categoryId)])];return {...product,category:definitions.find(c=>c.id===product.categoryId)?.name||product.category,categoryIds:ids,categoryTags:ids.map(id=>{const c=definitions.find(c=>c.id===id);return {id,label:c?.name||id,visible:c?.visible??true,sortOrder:c?.sortOrder??200};})};});');
s=s.replace('Database Sync Required','Catalog temporarily unavailable').replace('The products table is missing columns. Run <code className="bg-white/10 px-2 py-1 rounded text-xs">npm run db:push</code> in your terminal to sync the schema, then refresh this page.','We could not load your catalog. Please refresh in a moment.');
fs.writeFileSync(p,s);
p='app/admin/(dashboard)/products/ProductsTable.tsx';s=fs.readFileSync(p,'utf8');
s=s.replace('import { useMemo, useState }','import { useEffect, useMemo, useState }');
s=s.replace('import type { Product } from "@/db/schema";','import type { Product } from "@/db/schema";\nimport Link from "next/link";\nimport { categoryOptions, matchesProductCategory, type CategoryTag } from "@/lib/product-categories";\ntype CatalogProduct=Product&{categoryIds?:string[];categoryTags?:CategoryTag[]};');
s=s.replace('initialProducts: Product[];','initialProducts: CatalogProduct[];');
s=s.replace('  const [products, setProducts] = useState(initialProducts);','  const [products, setProducts] = useState(initialProducts);\n  useEffect(()=>{setProducts(initialProducts);},[initialProducts]);');
s=s.replace('() => Array.from(new Set(products.map((product) => product.category).filter(Boolean))).sort((a, b) => a.localeCompare(b))','() => categoryOptions(products,true)');
s=s.replace('product.category === categoryFilter','matchesProductCategory(product,categoryFilter)');
s=s.replace('[categoryFilter, products, query, sortBy, statusFilter]','[categoryFilter, genderFilter, products, query, sortBy, statusFilter]');
s=s.replace('{categories.map((category) => <option key={category} value={category}>{category}</option>)}','{categories.map(category=><option key={category.id} value={category.id}>{category.label} ({category.count})</option>)}');
s=s.replace('        <div className="flex flex-wrap justify-end gap-2">','        <div className="flex flex-wrap justify-end gap-2">\n          <Link href="/admin/categories" className="inline-flex items-center rounded-xl border border-white/15 px-4 py-2 text-sm hover:bg-white/5">Categories</Link>');
fs.writeFileSync(p,s);
for(p of ['components/PerfumeCard.tsx','components/CelebrityFavoriteCard.tsx']){
 s=fs.readFileSync(p,'utf8');s=s.replace('import { showNavigationLoadingToast } from "@/lib/navigation-loading";','import { showNavigationLoadingToast } from "@/lib/navigation-loading";\nimport { productCategoryTags, type CategoryTag } from "@/lib/product-categories";');
 s=s.replaceAll('Array<{ id: string; label?: string }>','CategoryTag[]');
 if(p.includes('PerfumeCard')){
  const a=s.indexOf('  const categoryLine = (() => {'),b=s.indexOf('  const handleAddToCart',a);if(a<0||b<0)throw Error('Card category block missing');
  s=s.slice(0,a)+`  const categoryLine=productCategoryTags({categoryTags,categoryIds}).filter(tag=>tag.visible!==false).map(tag=>tag.label).slice(0,3).join(' / ') || (categoryTags.length||categoryIds.length?'':category);

`+s.slice(b);
 }else{
  const a=s.indexOf('  const labelSet = new Set<string>();'),b=s.indexOf('\n}\n',a);if(a<0||b<0)throw Error('Celebrity categories missing');
  s=s.slice(0,a)+`  const labels=productCategoryTags({categoryTags,categoryIds}).filter(tag=>tag.visible!==false).map(tag=>(tag.label||tag.id).toUpperCase());
  return labels.length?labels.slice(0,3):(categoryTags.length||categoryIds.length?[]:[category.toUpperCase()]);`+s.slice(b);
 }
 fs.writeFileSync(p,s);
}
console.log('Catalog and product cards updated.');
