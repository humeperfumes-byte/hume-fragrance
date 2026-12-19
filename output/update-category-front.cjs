const fs=require('node:fs');
let p='components/Collection.tsx',s=fs.readFileSync(p,'utf8');
s=s.replace('import { isVisibleNatureCategory } from "@/lib/nature-categories";','import { categoryOptions, matchesProductCategory } from "@/lib/product-categories";');
let a=s.indexOf('  const categories = useMemo('),b=s.indexOf('  return (',a);if(a<0||b<0)throw Error('Home categories missing');
s=s.slice(0,a)+`  const [showAllCategories,setShowAllCategories]=useState(false);
  const categories=useMemo(()=>[{id:'all',label:'All fragrances',count:perfumes.length},...categoryOptions(perfumes)],[perfumes]);
  const filteredPerfumes=activeCategory==='all'?perfumes:perfumes.filter(p=>matchesProductCategory(p,activeCategory));
  const visiblePerfumes=filteredPerfumes.slice(0,8);
  const visibleCategories=showAllCategories?categories:categories.slice(0,9);
  const collectionHref=activeCategory==='all'?'/shop':'/shop?filter=nature&value='+encodeURIComponent(activeCategory);

`+s.slice(b);
s=s.replace('className="flex flex-wrap justify-center gap-2 md:gap-4 mb-12 md:mb-16"','className="flex flex-wrap justify-center gap-2 mb-8 md:mb-10"');
s=s.replace('              onClick={() => setActiveCategory(cat.id)}','              onClick={() => setActiveCategory(cat.id)}\n              aria-pressed={activeCategory===cat.id}');
a=s.indexOf('              className={`text-[10px]');b=s.indexOf('            >',a);if(a<0||b<0)throw Error('Home chip missing');
s=s.slice(0,a)+'              className={`inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-xs transition-colors md:text-sm ${activeCategory===cat.id?\'border-foreground bg-foreground text-background\':\'border-border bg-background text-muted-foreground hover:border-foreground hover:text-foreground\'}`}\n'+s.slice(b);
s=s.replace('              {cat.label}','              {cat.label}<span className="text-[10px] opacity-60>{cat.count}</span>'.replace('opacity-60>','opacity-60">'));
a=s.indexOf('          {categories.length > 10 && (');b=s.indexOf('        </motion.div>',a);if(a<0||b<0)throw Error('Home expansion missing');
s=s.slice(0,a)+`          {categories.length>9&&<button type="button" onClick={()=>setShowAllCategories(v=>!v)} aria-expanded={showAllCategories} className="rounded-full border border-dashed border-border px-4 py-2.5 text-xs text-foreground hover:border-foreground">{showAllCategories?'Show fewer':'+ '+(categories.length-9)+' more families'}</button>}
`+s.slice(b);
s=s.replace('            href="/shop"','            href={collectionHref}').replace('            See All Products',"            View {activeCategory==='all'?'all fragrances':categories.find(c=>c.id===activeCategory)?.label+' fragrances'}");
fs.writeFileSync(p,s);
p='app/shop/ShopContent.tsx';s=fs.readFileSync(p,'utf8');
s=s.replace('import { isVisibleNatureCategory } from "@/lib/nature-categories";','import { categoryOptions, matchesProductCategory, normalizeCategoryId } from "@/lib/product-categories";\nimport { usePathname } from "next/navigation";\nimport {Sheet,SheetContent,SheetTitle,SheetDescription} from "@/components/ui/sheet";');
s=s.replace('  options: string[];','  options: {value:string;label:string;count:number}[];');
a=s.indexOf('const normalizeKey = ');b=s.indexOf('const celebrityMap:',a);s=s.slice(0,a)+s.slice(b);
a=s.indexOf('const prettifyCategory =');b=s.indexOf('function filterPerfumes(',a);s=s.slice(0,a)+s.slice(b);
a=s.indexOf('    case "nature": {');b=s.indexOf('    case "gender":',a);s=s.slice(0,a)+'    case "nature": return allPerfumes.filter(p=>matchesProductCategory(p,filterValue));\n'+s.slice(b);
s=s.replace('  const router = useRouter();','  const router = useRouter();\n  const pathname=usePathname();');
a=s.indexOf('  const dynamicNatureOptions = useMemo(');b=s.indexOf('  const setFilter = ',a);if(a<0||b<0)throw Error('Shop options missing');
s=s.slice(0,a)+`  const natureOptions=useMemo(()=>categoryOptions(perfumes),[perfumes]);
  const filterConfigs:FilterConfig[]=useMemo(()=>baseFilterConfigs.map(config=>{
    if(config.type==='nature')return {...config,label:'Scent families',options:natureOptions.map(c=>({value:c.id,label:c.label,count:c.count}))};
    const labels=config.type==='selection'?['Best Seller','HUME Special']:config.type==='gender'?['Men','Women','Unisex']:['Gym','Daily Wear','Office','Date Night','Party','Evening','Formal','Special Events'];
    return {...config,options:labels.map(label=>({value:label,label,count:filterPerfumes(perfumes,config.type,label).length})).filter(option=>option.count>0)};
  }),[perfumes,natureOptions]);
  const activeFilterLabel=activeFilterType==='nature'?(natureOptions.find(c=>c.id===normalizeCategoryId(activeFilterValue||''))?.label||activeFilterValue):activeFilterValue;

`+s.slice(b);
s=s.replace('    router.replace(`/shop?filter=${type}&value=${encodeURIComponent(value)}`);','    const params=new URLSearchParams(searchParams.toString());params.set("filter",type);params.set("value",value);\n    router.replace(`${pathname}?${params.toString()}`,{scroll:false});');
s=s.replace('    router.replace("/shop");','    const params=new URLSearchParams(searchParams.toString());params.delete("filter");params.delete("value");router.replace(pathname+(params.size?`?${params}`:""),{scroll:false});');
s=s.replaceAll('activeFilterValue === option','normalizeCategoryId(activeFilterValue||\'\') === normalizeCategoryId(option.value)').replaceAll('setFilter(config.type, option)','setFilter(config.type, option.value)').replaceAll('key={option}','key={option.value}').replaceAll('{option}','{option.label}<span className="ml-2 text-[10px] opacity-50">{option.count}</span>');
s=s.replace('                {activeFilterValue}','                {activeFilterLabel}');
s=s.replace('                  <ul className="grid grid-cols-2 gap-x-3 gap-y-2">','                  <ul className="grid grid-cols-1 gap-1.5">');
s=s.replace('                            onClick={() => setFilter(config.type, option.value)}','                            aria-pressed={isActive}\n                            onClick={() => setFilter(config.type, option.value)}');
a=s.indexOf('          <AnimatePresence>\r\n            {mobileFiltersOpen && (');if(a<0)a=s.indexOf('          <AnimatePresence>\n            {mobileFiltersOpen && (');
b=s.indexOf('          <div className="flex-1">',a);if(a<0||b<0)throw Error('Mobile sheet missing');
s=s.slice(0,a)+`          <Sheet open={mobileFiltersOpen} onOpenChange={setMobileFiltersOpen}>
            <SheetContent side="bottom" className="max-h-[88dvh] overflow-y-auto rounded-t-3xl bg-background p-6">
              <SheetTitle className="text-xl">Find your fragrance</SheetTitle><SheetDescription>Choose a scent family or explore by occasion and gender.</SheetDescription>
              <button onClick={()=>{clearFilter();setMobileFiltersOpen(false);}} className="my-5 text-sm underline underline-offset-4">All fragrances ({perfumes.length})</button>
              <div className="space-y-6 pb-8">{filterConfigs.map(config=><section key={config.type}><h3 className="mb-3 text-sm font-medium">{config.label}</h3><div className="flex flex-wrap gap-2">{config.options.map(option=>{const active=activeFilterType===config.type&&normalizeCategoryId(activeFilterValue||'')===normalizeCategoryId(option.value);return <button key={option.value} aria-pressed={active} onClick={()=>setFilter(config.type,option.value)} className={\`rounded-full border px-4 py-2.5 text-sm \${active?'border-foreground bg-foreground text-background':'border-border text-muted-foreground'}\`}>{option.label}<span className="ml-2 text-xs opacity-50">{option.count}</span></button>;})}</div></section>)}</div>
            </SheetContent>
          </Sheet>

`+s.slice(b);
s=s.replace('          <div className="flex-1">','          <div className="min-w-0 flex-1">');
s=s.replace('  disableTopPadding = false,','  disableTopPadding = false,').replace('<main className="pt-24 pb-20">','<main className={disableTopPadding?"pb-20":"pt-24 pb-20"}>');
fs.writeFileSync(p,s);
console.log('Homepage and shop now share category IDs, names, counts and ordering.');
