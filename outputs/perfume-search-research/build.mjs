import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { Workbook, SpreadsheetFile } from '@oai/artifact-tool';

const split = s => s.split('|').map(x => x.trim());
// Candidate queries for exploration. No traffic, frequency or ranking claims.
const groups = [
{
 name: '01 First perfume', stage: 'Discover / compare', intent: 'Choosing a first purchase',
 core: 'how to choose my first perfume|perfume buying guide for beginners|how to find my signature scent|what perfume should I buy first|how to know which perfume suits me|how to buy perfume online without smelling it|perfume quiz for beginners|how many perfumes do I need|one perfume for every occasion|best first perfume in India|how to start a perfume collection|how to describe the perfume I like|how to choose perfume for someone else|how to avoid buying the wrong perfume|should I buy samples before a full bottle|how to choose between two perfumes|what to check before buying perfume|why do I dislike popular perfumes|how to choose a subtle first fragrance|perfume blind buying mistakes',
 anchors: 'men|women|college students|office workers|teenagers|people who like mild scents|people who dislike sweet scents|people who like fresh scents|people buying online|people buying on a budget',
 patterns: ['best beginner perfume for {}','first perfume buying tips for {}','everyday fragrance recommendations for {}','how to choose a signature scent for {}','perfume discovery sets for {}','small perfume bottles for {}','perfume selection quiz for {}','fragrance starter kits for {}'],
},
{
 name: '02 Scent families and notes', stage: 'Learn preferences', intent: 'Understanding scent',
 core: 'perfume scent families explained|top middle and base notes meaning|what does perfume dry down mean|how to read a perfume notes list|fresh vs sweet perfume|woody vs spicy perfume|floral vs fruity perfume|what does gourmand mean in perfume|what does aquatic perfume smell like|what does amber smell like in perfume|what is a green fragrance|what is a powdery perfume|what is a skin scent|what makes a perfume smell clean|why does perfume smell different after an hour|can perfume notes predict the smell|what is a fragrance accord|how to find perfumes with similar notes|how to identify perfume notes|perfume notes chart for beginners',
 anchors: 'vanilla|oud|rose|jasmine|sandalwood|musk|bergamot|vetiver|patchouli|leather',
 patterns: ['what does {} smell like in perfume','{} perfume for beginners','best {} perfume samples','{} perfumes that are not overpowering','is {} perfume sweet','is {} perfume suitable for daily wear','which notes go with {} in perfume','how to choose a {} fragrance'],
},
{
 name: '03 Formats and concentrations', stage: 'Understand products', intent: 'Comparing product types',
 core: 'EDP vs EDT perfume difference|parfum vs eau de parfum|perfume vs body spray|attar vs perfume spray|perfume oil vs alcohol perfume|body mist vs perfume|what does cologne mean|what is extrait de parfum|does higher concentration mean better perfume|which perfume concentration lasts longer|what is solid perfume|what is a perfume decant|what is a perfume tester bottle|perfume refill vs new bottle|roll on perfume vs spray|alcohol free perfume meaning|natural vs synthetic perfume ingredients|is eau de toilette only for men|why do perfumes contain alcohol|what is a perfume travel atomizer',
 anchors: 'eau de parfum|eau de toilette|extrait de parfum|perfume oil|attar|body mist|solid perfume|roll on perfume|cologne|alcohol free perfume',
 patterns: ['how to use {}','how long does {} last','is {} good for beginners','{} for everyday wear','{} for hot weather','{} sample size options','how to store {}','how much {} should I apply'],
},
{
 name: '04 Longevity and projection', stage: 'Evaluate performance', intent: 'Setting wear expectations',
 core: 'long lasting perfume meaning|projection vs longevity perfume|sillage meaning in perfume|why can I not smell my own perfume|nose blindness vs weak perfume|why does perfume fade quickly on me|how to test perfume longevity|how to test perfume projection|does perfume last longer on clothes or skin|does expensive perfume last longer|how long should perfume last|why does perfume last longer on my friend|does perfume get stronger with age|does perfume performance change after delivery|how far should perfume project|perfume that lasts all day|how to make perfume last longer|does rubbing wrists affect perfume|how many hours should an EDP last|why is my perfume strong at first then gone',
 anchors: 'fresh perfumes|citrus perfumes|woody perfumes|sweet perfumes|floral perfumes|oud perfumes|budget perfumes|perfume samples|oil perfumes|light perfumes',
 patterns: ['how long do {} last on skin','how to compare the projection of {}','why do {} fade quickly','how to test {} through the day','do {} last longer on clothes','how to make {} last longer','are {} noticeable to other people','how to tell if {} suit my skin'],
},
{
 name: '05 Occasions and lifestyle', stage: 'Compare options', intent: 'Matching daily needs',
 core: 'daytime vs evening perfume|office perfume etiquette|perfume for first job|perfume for college beginners|how to choose a wedding perfume|perfume for a first date|everyday perfume vs special occasion perfume|one fragrance for work and evenings|perfume for people who commute daily|perfume for close indoor spaces|how to choose a gym fragrance|perfume for interviews|perfume gift for someone new to fragrances|how to choose a birthday perfume gift|perfume for restaurant visits|perfume for outdoor events|how to avoid overpowering perfume at work|perfume for a long working day|how many sprays for an office|how to choose perfume for a formal event',
 anchors: 'office wear|college|date nights|weddings|daily commuting|weekend outings|formal dinners|outdoor events|holidays|gifting',
 patterns: ['best perfume for {}','subtle fragrance for {}','fresh perfume for {}','woody perfume for {}','unisex perfume for {}','perfume sample set for {}','how to choose a fragrance for {}','affordable perfume for {}'],
},
{
 name: '06 Weather and seasons', stage: 'Compare local suitability', intent: 'Matching climate',
 core: 'best perfume for Indian weather|summer vs winter perfume|does humidity affect perfume|does heat make perfume stronger|why does perfume smell different in summer|how to choose perfume for monsoon|perfume for dry weather|perfume for air conditioned offices|fresh vs sweet perfume in summer|can I wear oud in hot weather|how to test perfume in humid weather|perfume for summer weddings in India|winter evening fragrance ideas|perfume for coastal cities|perfume for Delhi summer|perfume for Mumbai humidity|perfume for Chennai heat|perfume for Bengaluru weather|should I change perfume with the seasons|how to carry perfume in summer',
 anchors: 'hot humid weather|dry summer heat|cool winter days|winter evenings|rainy days|tropical holidays|summer office days|summer evenings|outdoor summer events|air conditioned environments',
 patterns: ['best perfume for {}','fresh fragrances for {}','woody scents for {}','light perfumes for {}','long lasting fragrances for {}','perfume samples to try for {}','how to choose perfume for {}','sweet fragrances for {}'],
},
{
 name: '07 Budget and value', stage: 'Compare / buy', intent: 'Assessing affordability',
 core: 'are expensive perfumes worth it|cheap vs expensive perfume difference|how much should I spend on my first perfume|perfume cost per ml explained|small bottle vs large bottle perfume value|perfume gift set vs single bottle|is a perfume discovery set worth buying|why are niche perfumes expensive|budget perfume vs designer perfume|perfume discounts too good to be true|best value perfume sample set|how to compare perfume prices|is a bigger perfume bottle always better value|perfume sample price per ml|hidden delivery costs when buying perfume|affordable perfume that does not smell harsh|how to build a perfume collection on a budget|perfume starter kit price India|perfume subscription vs discovery set|how to avoid wasting money on perfume',
 anchors: '500|1000|1500|2000|2500|3000|4000|5000|7500|10000',
 patterns: ['best perfume under {} rupees','perfume sample set under {} rupees','perfume gift set under {} rupees','long lasting perfume under {} rupees','everyday perfume under {} rupees','unisex fragrance under {} rupees','first perfume under {} rupees','perfume discovery kit under {} rupees'],
},
{
 name: '08 Samples and discovery kits', stage: 'Sample / buy', intent: 'Trying before full size',
 core: 'perfume samples India|sample set perfume|luxury perfume testers|samples of perfume|luxury perfume tester set|perfume discovery set|sample perfumes|fragrance samples|travel set perfume|mini testers perfume|perfume trial kit|best perfume samples|tester perfumes India|expensive perfume testers|sample pack perfume|perfumes testers|perfumes samples|perfumes tester box and kit|tester perfume set|perfume testers India',
 anchors: 'perfume samples|fragrance sample packs|perfume discovery sets|mini perfume testers|perfume trial kits|travel perfume sets|customizable perfume kits|luxury fragrance samples|perfume tester boxes|perfume sampler gifts',
 patterns: ['where to buy {} in India','how to choose {}','are {} worth buying','{} for first time buyers','{} with online delivery','compare prices of {}','{} for men and women','{} before buying a full bottle'],
},
{
 name: '09 Authenticity and trust', stage: 'Verify before purchase', intent: 'Reducing purchase uncertainty',
 core: 'how to check if perfume is original|original vs fake perfume difference|designer perfume vs inspired perfume|what is a perfume clone|are inspired perfumes the same as originals|are tester perfumes genuine|tester bottle vs retail bottle|what is a grey market perfume|can a perfume batch code prove authenticity|how to check perfume seller reviews|why is the same perfume cheaper online|sealed vs unboxed perfume|are perfume decants original|what to check on a perfume ingredient label|can I return perfume if I dislike the smell|how to identify a trustworthy perfume website|why does my new perfume smell different|how to spot fake perfume reviews|what is a niche perfume brand|branded perfume samples vs inspired samples',
 anchors: 'perfume websites|perfume marketplaces|local perfume shops|perfume decant sellers|designer tester sellers|inspired perfume brands|perfume sample sellers|Instagram perfume stores|discount fragrance stores|niche perfume retailers',
 patterns: ['how to verify {}','are {} reliable','what to ask {} before buying','how to compare reviews of {}','return policies to check at {}','authenticity questions for {}','red flags when buying from {}','how to compare prices across {}'],
},
{
 name: '10 Application storage and customization', stage: 'Use / personalize', intent: 'Using and exploring fragrance',
 core: 'where to spray perfume|how many sprays of perfume should I use|should I rub perfume after spraying|how far away to hold perfume bottle|perfume before or after getting dressed|how to store perfume bottles|does perfume expire|can I keep perfume in the bathroom|can I leave perfume in the car|how to clean a travel perfume atomizer|how to refill a perfume atomizer|how to layer perfumes for beginners|customize perfume|custom perfume vs custom sample kit|how to create a signature fragrance|can I choose my own perfume samples|can I mix two perfumes|how to pack perfume for travel|can I take perfume samples on a plane|how to keep a perfume testing journal',
 anchors: 'a 3ml perfume sample|a 5ml perfume decant|a 10ml travel spray|a 30ml perfume bottle|a 50ml perfume bottle|a 100ml perfume bottle|a refillable perfume atomizer|a perfume oil roller|a perfume discovery kit|a mini perfume gift set',
 patterns: ['how to store {}','how to travel with {}','how to use {}','how long will {} last','how to label {}','how to prevent leaks from {}','how to organize {}','how to pack {} safely'],
},
];

const rows = [];
const all = new Set();
for (let g = 0; g < groups.length; g++) {
 const group = groups[g];
 const queries = [...split(group.core), ...group.patterns.flatMap(p => split(group.anchors).map(a => p.replace('{}', a)))];
 if (queries.length !== 100) throw new Error(`${group.name}: ${queries.length}`);
 for (let i = 0; i < queries.length; i++) {
  const q = queries[i]; const key = q.toLowerCase().replace(/[^a-z0-9]/g,'');
  if (all.has(key)) throw new Error(`Duplicate: ${q}`); all.add(key);
  rows.push([`${g+1}.${String(i+1).padStart(3,'0')}`, group.name, q, group.intent, group.stage, '']);
 }
}

const out = fileURLToPath(new URL('./', import.meta.url));
const wb = Workbook.create();
const sheet = wb.worksheets.add('Search ideas');
sheet.showGridLines = false;
sheet.getRange('A1:F1').merge(); sheet.getRange('A1').values = [['HUME beginner perfume searches — 1,000 candidate ideas']];
sheet.getRange('A2:F2').merge(); sheet.getRange('A2').values = [['10 categories × 100 ideas. Editorial hypotheses, not verified Google queries. No search volumes or popularity order.']];
sheet.getRange('A3:F3').merge(); sheet.getRange('A3').values = [['Use filters to review a category. Add Keep / Maybe / Skip in Your decision. Stage and intent are editorial labels.']];
sheet.getRange('A4:F4').merge(); sheet.getRange('A4').values = [['Research setting to validate: India. Prepared 24 Oct 2026. Broader budgets and luxury terms do not imply HUME offers those products.']];
sheet.getRange('A5:F5').merge(); sheet.getRange('A5').values = [['Demand validation: Google Keyword Planner (India + English), then Search Console for your own site. No demand data imported.']];
sheet.getRange('A6:F6').merge(); sheet.getRange('A6').values = [['Method reference: https://support.google.com/google-ads/answer/7337243/use-keyword-planner?hl=en']];
const headers = ['ID','Category','Candidate search','Intent','Buying stage','Your decision'];
sheet.getRange('A8:F1008').values = [headers,...rows];
sheet.tables.add('A8:F1008',true,'PerfumeSearchIdeas');
sheet.freezePanes.freezeRows(8);
sheet.getRange('A1:F1008').format.font.name='Arial';
sheet.getRange('A1:F1008').format.font.size=11;
sheet.getRange('A1:F1008').format.verticalAlignment='center';
sheet.getRange('A1:F1008').format.rowHeight=30;
sheet.getRange('A1:F1').format.font.size=16;
sheet.getRange('A1:F1').format.font.bold=true;
sheet.getRange('A1:F1').format.fill='#172C28';
sheet.getRange('A1:F1').format.font.color='#FFFFFF';
sheet.getRange('A1:F1').format.rowHeight=40;
sheet.getRange('A2:F6').format.font.color='#5E6662';
sheet.getRange('A2:F6').format.font.size=10;
sheet.getRange('A8:F8').format.fill='#172C28';
sheet.getRange('A8:F8').format.font.color='#FFFFFF';
sheet.getRange('A8:F8').format.font.bold=true;
sheet.getRange('A8:F8').format.rowHeight=32;
sheet.getRange('A1:A1008').format.columnWidth=9;
sheet.getRange('B1:B1008').format.columnWidth=34;
sheet.getRange('C1:C1008').format.columnWidth=68;
sheet.getRange('D1:D1008').format.columnWidth=38;
sheet.getRange('E1:E1008').format.columnWidth=30;
sheet.getRange('F1:F1008').format.columnWidth=16;
sheet.getRange('C9:C1008').format.wrapText=true;
sheet.getRange('F9:F1008').format.fill='#FFF3D8';
sheet.getRange('F9:F1008').dataValidation={rule:{type:'list',values:['Keep','Maybe','Skip']}};
wb.recalculate();
console.log((await wb.inspect({kind:'table',range:'Search ideas!A8:F12',include:'values',tableMaxRows:5,tableMaxCols:6,maxChars:1800})).ndjson);
const preview=await wb.render({sheetName:'Search ideas',range:'A1:F16',scale:1});
await fs.writeFile(`${out}preview.png`,new Uint8Array(await preview.arrayBuffer()));
await (await SpreadsheetFile.exportXlsx(wb)).save(`${out}perfume-search-ideas.xlsx`);
const esc = v => '"'+String(v).replaceAll('"','""')+'"';
await fs.writeFile(`${out}perfume-search-ideas.csv`,'\uFEFF'+[headers,...rows].map(r=>r.map(esc).join(',')).join('\r\n'),'utf8');
const md = '# Beginner perfume search ideas\n\n1,000 editorial candidate queries. 100 per category. Not verified searches, search volumes, popularity rankings or demand data. Prepared 24 October 2026.\n\n'+groups.map((g,i)=>'## '+g.name+'\n\n'+rows.filter(r=>r[1]===g.name).map((r,j)=>`${j+1}. ${r[2]}`).join('\n')).join('\n\n');
await fs.writeFile(`${out}perfume-search-ideas.md`,md,'utf8');
console.log(JSON.stringify({count:rows.length,unique:all.size,categories:groups.map(g=>({category:g.name,count:rows.filter(r=>r[1]===g.name).length})),file:`${out}perfume-search-ideas.xlsx`}));
