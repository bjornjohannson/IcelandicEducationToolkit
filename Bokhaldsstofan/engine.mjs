// de-DE provides Icelandic-style dot grouping and decimal comma even on browsers
// whose ICU build does not include is-IS (which otherwise falls back to en-US).
export const money=n=>new Intl.NumberFormat('de-DE',{maximumFractionDigits:2}).format(n);
export const rnd=seed=>()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
export const close=(a,b)=>Number.isFinite(a)&&Math.abs(a-b)<0.51;
const line=(account,debit=0,credit=0)=>({account,debit,credit});
export const accounts=['Banki','Einkareikningur','Viðskiptakröfur','Erlendar viðskiptakröfur','Viðskiptaskuldir','Erlendar viðskiptaskuldir','Vörukaup','Erlend vörukaup','Sala','Erlend sala','Innskattur','Útskattur','Uppgjör vsk.','Auglýsingar','Skuldabréf','Vaxtatekjur','Vaxtagjöld','Tapaðar kröfur','Birgðareikningur','Vinnulaun','Fyrirframgreidd laun','Ógreidd laun','Launatengd gjöld','Lífeyrissjóður','Bifreið','Fyrning bifreiða','Afskriftir','Hagnaður af sölu bifreiðar','Tap af sölu bifreiðar','Veðskuld','Verðbætur','Ógreiddir vextir','Hlutabréf','Tap af hlutabréfum','Hagnaður af hlutabréfum','Arðstekjur','Hlutafé','Óráðstafað eigið fé','Leigutekjur','Húsaleiga','Rekstur bifreiðar','Gengishagnaður','Gengistap'];

// A small arithmetic parser: no JavaScript execution, network calls or external formulas.
export function calculate(raw,lookup=()=>{throw Error('Óþekkt reitatilvísun')}){
 if(raw==null||String(raw).trim()==='')return 0;
 let s=String(raw).trim().toUpperCase().replace(/\s|KR\.?/g,'').replace(/^=/,'').replace(/\$/g,'');
 // Accept Icelandic thousands grouping, decimal comma, and decimal dot in formulas.
 s=s.replace(/(?<![\d.])[1-9]\d{0,2}(?:\.\d{3})+(?:,\d+)?/g,x=>x.replace(/\./g,'')).replace(/,/g,'.');
 const tokens=s.match(/SUM|[A-Z]+\d+|\d*\.?\d+(?:E[+-]?\d+)?|[+*/()%^:;-]/g)||[];
 if(tokens.join('')!==s)throw Error('Notaðu tölur, + − * /, %, sviga eða SUM.');
 let p=0, steps=0;
 const primary=()=>{if(++steps>500)throw Error('Formúlan er of löng');let t=tokens[p++],v;
 if(t==='+'||t==='-')return(t==='-'?-1:1)*primary();
 if(t==='('){v=expr();if(tokens[p++]!==')')throw Error('Vantar lokasviga');}
 else if(t==='SUM'){if(tokens[p++]!=='(')throw Error('SUM þarf sviga');v=0;while(tokens[p]!==')'){
   if(/^[A-Z]+\d+$/.test(tokens[p]||'')&&tokens[p+1]===':'){let a=tokens[p++];p++;let b=tokens[p++];let m=a.match(/^([A-Z]+)(\d+)$/),n=(b||'').match(/^([A-Z]+)(\d+)$/);if(!n||m[1]!==n[1]||+n[2]-+m[2]>150||+n[2]<+m[2])throw Error('SUM styður lóðrétt bil, t.d. E5:E12');for(let i=+m[2];i<=+n[2];i++)v+=lookup(m[1]+i);}
   else v+=expr(); if(tokens[p]===';')p++;else if(tokens[p]!==')')throw Error('Ógilt SUM');
 }p++;}
 else if(/^[A-Z]+\d+$/.test(t||''))v=lookup(t);
 else if(t&&/^\d*\.?\d+(E[+-]?\d+)?$/.test(t))v=Number(t);else throw Error('Ófullgerð formúla');
 if(tokens[p]==='%'){p++;v/=100;}return v;};
 const power=()=>{let v=primary();if(tokens[p]==='^'){p++;v=v**power();}return v};
 const term=()=>{let v=power();while(['*','/'].includes(tokens[p])){let op=tokens[p++],b=power();v=op==='*'?v*b:v/b;}return v};
 const expr=()=>{let v=term();while(['+','-'].includes(tokens[p])){let op=tokens[p++],b=term();v=op==='+'?v+b:v-b;}return v};
 const answer=expr();if(p!==tokens.length||!Number.isFinite(answer))throw Error('Athugaðu formúluna; ekki má deila með núlli.');return answer;
}

export function journal(seed){
 const r=rnd(seed),pick=a=>a[Math.floor(r()*a.length)],m=pick([1,1.2,1.4,1.6]),fmt=money;
 const qty=pick([80,120,160]),unit=pick([500,750,1000]),fx=pick([110,120,130]),tfx=fx+pick([1,2,3]),portion=pick([0.25,0.5]),freight=200000*m,insurance=100000*m,ads=75000*m,tollRate=pick([0.1,0.12]),mark=pick([0.4,0.5,0.6]),interestRate=pick([0.03,0.04,0.05]);
 const imported=qty*unit*fx,shipping=freight+insurance,customBase=(qty*unit*tfx+shipping)*portion,toll=customBase*tollRate,iv=(customBase+toll)*0.25,cost=(imported+shipping)*portion+toll,net=cost*(1+mark),gross=net*1.25,interest=gross/2*interestRate,note=gross/2+interest,discount=pick([0.96,0.97,0.98]);
 const own=250000*m,claim=250000*m,paid=claim*0.9,loss=claim-paid,foreign=pick([30000,40000,50000]),foreignRate=pick([16,17,18]);
 const tasks=[];const add=(title,text,entries,hint,steps,topic)=>tasks.push({id:'j'+(tasks.length+1),title,text,entries,hint,steps,topic});
 add('Persónulegur kostnaður',`Fyrirtækið greiðir úr banka ${fmt(own)} kr. með vsk. fyrir viðgerð á sumarbústað eigandans. Bókaðu greiðsluna.`,[line('Einkareikningur',own),line('Banki',0,own)],'Viðgerðin er fyrir eigandann persónulega. Er þetta kostnaður fyrirtækisins?',[
 `Öll greiðslan, ${fmt(own)} kr., er úttekt eiganda.`,`Debet Einkareikningur og kredit Banki. Enginn innskattur af þessum persónulegu útgjöldum.`],'Eigandi');
 add('Fullnaðargreiðsla kröfu',`Viðskiptavinur skuldar ${fmt(claim)} kr. vegna vörusölu með 25% vsk. Hann greiðir ${fmt(paid)} kr. í banka sem fullnaðargreiðslu. Afgangurinn er endanlega tapaður.`,[line('Banki',paid),line('Tapaðar kröfur',loss/1.25),line('Útskattur',loss-loss/1.25),line('Viðskiptakröfur',0,claim)],'Aðeins ógreiddi hlutinn tapast. Skiptu honum í tap án vsk. og leiðréttingu útskatts.',[
 `Ógreitt: ${fmt(claim)} − ${fmt(paid)} = ${fmt(loss)}.`,`Tap án vsk.: ${fmt(loss)} / 1,25 = ${fmt(loss/1.25)}.`,`Lækkun útskatts: ${fmt(loss)} − ${fmt(loss/1.25)} = ${fmt(loss-loss/1.25)}.`,`Krafan fer öll út í kredit; banki, tap og útskattur fara í debet.`],'Tapaðar kröfur');
 add('Vörukaup frá útlöndum',`Hljóðbúðin flytur inn ${qty} hátalara á ${fmt(unit)} USD stykkið. Gengi USD er ${fx}. Greitt úr banka; vörurnar fara í tollvörugeymslu.`,[line('Erlend vörukaup',imported),line('Banki',0,imported)],'Reiknaðu fyrst erlendu heildarupphæðina og margfaldaðu svo með greiðslugenginu.',[`${qty} × ${fmt(unit)} × ${fx} = ${fmt(imported)} kr.`,`Enginn innskattur er bókaður hér; hann kemur þegar leyst er úr tolli.`],'Innflutningur');
 add('Sala til útlanda',`Vörur eru seldar til Danmerkur gegn gjaldfresti fyrir ${fmt(foreign)} DKK. Gengi DKK er ${foreignRate}. Þetta er útflutningssala án útskatts.`,[line('Erlendar viðskiptakröfur',foreign*foreignRate),line('Erlend sala',0,foreign*foreignRate)],'Gjaldfrestur stofnar kröfu, ekki bankainnstæðu.',[`${fmt(foreign)} × ${foreignRate} = ${fmt(foreign*foreignRate)} kr.`,`Debet erlend krafa, kredit erlend sala. Enginn útskattur.`],'Gengi');
 add('Flutningur og auglýsing',`Vegna hátalaranna í lið 3 greiðum við flutning ${fmt(freight)} kr. og tryggingu ${fmt(insurance)} kr. (án innlends vsk.). Auglýsing kostar ${fmt(ads)} kr. með 25% vsk. Allt greitt úr banka.`,[line('Erlend vörukaup',shipping),line('Auglýsingar',ads/1.25),line('Innskattur',ads-ads/1.25),line('Banki',0,shipping+ads)],'Flutningur og trygging tilheyra vörukostnaði. Auglýsingin er sérstakur rekstrarkostnaður.',[`${fmt(freight)} + ${fmt(insurance)} = ${fmt(shipping)} í erlend vörukaup.`,`Auglýsing án vsk.: ${fmt(ads)} / 1,25 = ${fmt(ads/1.25)}. Innskattur: ${fmt(ads-ads/1.25)}.`,`Banki lækkar um ${fmt(shipping+ads)}.`],'Innflutningur');
 add('Leyst úr tolli',`Við leysum ${qty*portion} af ${qty} hátölurum úr tolli. Tollgengi USD er ${tfx}, tollur ${tollRate*100}% og vsk. 25%. Flutnings- og tryggingarkostnaði úr lið 5 er skipt jafnt á allar einingar. Greitt úr banka.`,[line('Erlend vörukaup',toll),line('Innskattur',iv),line('Banki',0,toll+iv)],'Notaðu tollgengið, hlutdeild þeirra vara sem eru leystar út og bættu tollinum við stofn vsk.',[
 `Tollverð: (${qty} × ${fmt(unit)} × ${tfx} + ${fmt(shipping)}) × ${portion} = ${fmt(customBase)}.`,`Tollur: ${fmt(customBase)} × ${tollRate*100}% = ${fmt(toll)}.`,`Innskattur: (${fmt(customBase)} + ${fmt(toll)}) × 25% = ${fmt(iv)}.`,`Banki: tollur + vsk. = ${fmt(toll+iv)}.`],'Tollur');
 add('Sala og skuldabréf',`Allir ${qty*portion} útleystu hátalararnir eru seldir með ${mark*100}% álagningu og 25% vsk. Helmingur söluverðs með vsk. er greiddur í banka; fyrir hinum helmingnum fáum við eins árs skuldabréf. ${interestRate*100}% ársvöxtum er bætt við skuldabréfið við útgáfu.`,[line('Banki',gross/2),line('Skuldabréf',note),line('Sala',0,net),line('Útskattur',0,net*0.25),line('Vaxtatekjur',0,interest)],'Vörukostnaður notar greiðslugengi vörukaupanna, hlutdeild flutnings og allan toll af útleystu vörunum. Innskattur er ekki vörukostnaður.',[
 `Kostnaður útleystra vara: (${fmt(imported)} + ${fmt(shipping)}) × ${portion} + ${fmt(toll)} = ${fmt(cost)}.`,`Sala án vsk.: ${fmt(cost)} × ${1+mark} = ${fmt(net)}. Með vsk.: ${fmt(gross)}.`,`Banki og höfuðstóll skuldabréfs: hvort ${fmt(gross/2)}.`,`Vextir: ${fmt(gross/2)} × ${interestRate*100}% × 1 ár = ${fmt(interest)}. Skuldabréf samtals ${fmt(note)}.`],'Skuldabréf');
 add('Skuldabréf selt í banka',`Skuldabréfið úr lið 7 er selt í banka á genginu ${discount}. Andvirðið er lagt á bankareikning.`,[line('Banki',note*discount),line('Vaxtagjöld',note*(1-discount)),line('Skuldabréf',0,note)],'Skuldabréfið fer út á fullu nafnverði. Mismunurinn er vaxtakostnaður.',[`Banki: ${fmt(note)} × ${discount} = ${fmt(note*discount)}.`,`Vaxtagjöld: ${fmt(note)} − ${fmt(note*discount)} = ${fmt(note*(1-discount))}.`],'Skuldabréf');
 const formulas=[
 [['Úttekt eiganda',`=${own}`]],
 [['Ógreidd krafa',`=${claim}-${paid}`],['Tap án vsk.',`=(${claim}-${paid})/1.25`],['Leiðrétting útskatts',`=(${claim}-${paid})-(${claim}-${paid})/1.25`]],
 [['Kaupverð í krónum',`=${qty}*${unit}*${fx}`]],
 [['Sala í krónum',`=${foreign}*${foreignRate}`]],
 [['Flutningur og trygging',`=${freight}+${insurance}`],['Auglýsing án vsk.',`=${ads}/1.25`],['Innskattur',`=${ads}-${ads}/1.25`],['Bankagreiðsla',`=${freight}+${insurance}+${ads}`]],
 [['Tollstofn',`=(${qty}*${unit}*${tfx}+${shipping})*${portion}`],['Tollur',`=${customBase}*${tollRate}`],['Innskattur',`=(${customBase}+${toll})*25%`],['Bankagreiðsla',`=${toll}+${iv}`]],
 [['Vörukostnaður',`=(${imported}+${shipping})*${portion}+${toll}`],['Sala án vsk.',`=${cost}*(1+${mark})`],['Útskattur',`=${net}*25%`],['Banki',`=${net}*1.25/2`],['Vextir',`=${gross}/2*${interestRate}`],['Skuldabréf',`=${gross}/2+${interest}`]],
 [['Banki',`=${note}*${discount}`],['Vaxtagjöld',`=${note}*(1-${discount})`]]];
 tasks.forEach((t,i)=>t.formulas=formulas[i]);
 return tasks;
}

export function extras(seed){const r=rnd(seed+900),pick=a=>a[Math.floor(r()*a.length)],gross=pick([25000,35000,45000]),wage=pick([250000,300000,400000]),booked=8000;return[
 {id:'x1',title:'Fyrirframgreidd laun í vörum',topic:'Laun',text:`Starfsmaður tekur út vörur fyrir ${money(gross)} kr. með 25% vsk. Öll úttektin er fyrirframgreidd laun næsta árs.`,entries:[line('Fyrirframgreidd laun',gross),line('Sala',0,gross/1.25),line('Útskattur',0,gross-gross/1.25)],hint:'Launin tilheyra næsta ári. Fyrirframgreiðslan er eign í ár.',steps:[`Fyrirframgreidd laun í debet: ${money(gross)}.`,`Sala án vsk.: ${money(gross)}/1,25 = ${money(gross/1.25)}. Útskattur ${money(gross-gross/1.25)}.`,`Enginn kostnaður á Vinnulaun á þessu ári.`]},
 {id:'x2',title:'Mismunur í lífeyrissjóð',topic:'Laun',text:`Laun ársins eru ${money(wage)} kr. Mótframlag fyrirtækis er 8%. Þegar eru bókaðar ${money(booked)} kr. vegna mótframlags á Launatengd gjöld. Óbókaður mismunur er ógreiddur.`,entries:[line('Launatengd gjöld',wage*0.08-booked),line('Lífeyrissjóður',0,wage*0.08-booked)],hint:'Reiknaðu heildarframlag ársins, síðan hvað vantar eftir fyrri bókanir.',steps:[`Heild: ${money(wage)} × 8% = ${money(wage*0.08)}.`,`Eftir að bóka: ${money(wage*0.08)} − ${money(booked)} = ${money(wage*0.08-booked)}.`,`Debet kostnaður, kredit ógreidd skuld við lífeyrissjóð.`]},
 {id:'x3',title:'Ógreiddir dagpeningar',topic:'Laun',text:`Ógreiddir dagpeningar starfsmanns eru ${money(gross)} kr. og skal bóka þá sem laun.`,entries:[line('Vinnulaun',gross),line('Ógreidd laun',0,gross)],hint:'Kostnaðurinn er kominn til, þótt ekki sé búið að greiða.',steps:[`${money(gross)} í debet á Vinnulaun og kredit á Ógreidd laun.`,`Banki breytist ekki fyrr en greitt er.`]},
 {id:'x4',title:'Íbúð sem hluti launa',topic:'Laun',text:`Húsvörður hefur afnot af íbúð fyrirtækisins. Færa skal ${money(gross)} kr. leigu ársins og sömu upphæð sem hluta launa hans. Enginn vsk. er á leigunni.`,entries:[line('Vinnulaun',gross),line('Leigutekjur',0,gross)],hint:'Fyrirtækið veitir húsnæði í stað peningalauna.',steps:[`Vinnulaun debet ${money(gross)}; Leigutekjur kredit ${money(gross)}.`,`Engin bankagreiðsla og engin ógreidd laun myndast við þessi skipti.`]}
 ]}

export function balance(seed){
 const r=rnd(seed+71),pick=a=>a[Math.floor(r()*a.length)],scale=pick([0.8,1,1.2,1.4]),f=n=>n*scale;
 const rows=[];const add=(id,name,type,d=0,c=0)=>rows.push({id,name,type,d:f(d),c:f(c),ed:0,ec:0});
 add('bank','Banki','asset',1500200);add('purchases','Vörukaup','expense',9600000);add('inventory','Birgðareikningur','asset',40000);add('sales','Sala','income',0,pick([18500000,20500000,22000000]));add('far','Erlendar viðskiptakröfur','asset',1064000);add('ap','Viðskiptaskuldir','liability',0,65000);add('ar','Viðskiptakröfur','asset',260000);add('car','Bifreið','asset',2600000);add('dep','Fyrning bifreiða','contra',0,1880000);add('carcost','Rekstur bifreiðar','expense',304000);add('rent','Húsaleiga','expense',3400000);add('wages','Vinnulaun','expense',5600000);add('paycost','Launatengd gjöld','expense',448000);add('pension','Lífeyrissjóður','liability',0,672000);add('mortgage','Veðskuld','liability',0,1200000);add('invat','Innskattur','vat',200000);add('outvat','Útskattur','vat',0,320000);add('vat','Uppgjör vsk.','asset');add('interest','Vaxtagjöld','expense',77800);add('shares','Hlutabréf','asset',420000);add('fap','Erlendar viðskiptaskuldir','liability',0,140000);add('capital','Hlutafé','equity',0,1782000);
 const initial=rows.reduce((a,x)=>a+x.d-x.c,0);rows.push({id:'retained',name:'Óráðstafað eigið fé',type:'equity',d:Math.max(-initial,0),c:Math.max(initial,0),ed:0,ec:0});
 for(const [id,name,type] of [['fxgain','Gengishagnaður','income'],['fxloss','Gengistap','expense'],['index','Verðbætur','expense'],['intdue','Ógreiddir vextir','liability'],['cargain','Hagnaður af sölu bifreiðar','income'],['carloss','Tap af sölu bifreiðar','expense'],['depexp','Afskriftir','expense'],['shareloss','Tap af hlutabréfum','expense'],['sharegain','Hagnaður af hlutabréfum','income'],['dividend','Arðstekjur','income']]) add(id,name,type);
 const get=id=>rows.find(x=>x.id===id),changes=[];
 const task=(title,text,lines,hint,steps)=>{const entries=lines.map(([id,d,c])=>{let row=get(id);row.ed+=d||0;row.ec+=c||0;return line(row.name,d||0,c||0)});changes.push({id:'b'+(changes.length+1),title,text,entries,hint,steps,topic:'Reikningsjöfnuður'})};
 const oldFx=140,newFx=pick([136,138,142,144]),fxDelta=get('far').d/oldFx*newFx-get('far').d;
 task('Gengisleiðrétting',`Erlenda viðskiptakrafan er bókuð á genginu ${oldFx}; árslokagengi er ${newFx}. Gengi erlendrar skuldar er óbreytt.`,fxDelta>0?[['far',fxDelta],['fxgain',0,fxDelta]]:[['far',0,-fxDelta],['fxloss',-fxDelta]],'Finndu erlendu upphæðina með því að deila með gamla genginu.',[`${money(get('far').d)} / ${oldFx} × ${newFx} = ${money(get('far').d+fxDelta)}.`,`Mismunur ${money(Math.abs(fxDelta))} er ${fxDelta>0?'gengishagnaður; krafan hækkar':'gengistap; krafan lækkar'}.`]);
 const pensionPaid=f(pick([200000,250000,300000])),contrib=f(pick([100000,150000,175000]));
 task('Lífeyrissjóður',`Óbókuð greiðsla úr banka til lífeyrissjóðs er ${money(pensionPaid)} kr. Auk þess er óbókað og ógreitt mótframlag fyrirtækisins ${money(contrib)} kr.`,[['pension',pensionPaid,contrib],['bank',0,pensionPaid],['paycost',contrib]],'Greiðslan lækkar skuldina; nýtt mótframlag hækkar hana.',[`Greiðsla: debet Lífeyrissjóður, kredit Banki ${money(pensionPaid)}.`,`Mótframlag: debet Launatengd gjöld, kredit Lífeyrissjóður ${money(contrib)}.`]);
 const idxOld=500,idxNew=pick([504,505,510]),annual=pick([0.04,0.06,0.08]),months=pick([5,6,7]),indexed=get('mortgage').c*idxNew/idxOld,indexDelta=indexed-get('mortgage').c,int=indexed*annual*months/12;
 task('Verðbætur og vextir',`Veðskuld ber ${annual*100}% ársvexti. Síðast var greitt 1. ${({5:'ágúst',6:'júlí',7:'júní'})[months]}. Vísitala var ${idxOld} en er ${idxNew} í árslok. Færðu verðbætur og ógreidda vexti fyrir ${months} mánuði. Reiknaðu vexti af uppfærðum höfuðstól, eins og í fyrirmyndinni.`,[['index',indexDelta],['mortgage',0,indexDelta],['interest',int],['intdue',0,int]],'Uppfærðu skuldina fyrst. Reiknaðu síðan ársvexti í réttu hlutfalli árs.',[`${money(get('mortgage').c)} × ${idxNew}/${idxOld} = ${money(indexed)}. Verðbætur ${money(indexDelta)}.`,`${money(indexed)} × ${annual*100}% × ${months}/12 = ${money(int)} í vaxtagjöld og ógreidda vexti.`]);
 const carGross=f(pick([1750000,2000000,2250000])),trade=f(pick([600000,800000,900000])),carNet=carGross/1.25,carVat=carGross-carNet,carBook=get('car').d-get('dep').c,carDelta=trade-carBook,depRate=pick([0.1,0.15,0.2]);
 task('Bifreiðaskipti',`Nýr vsk.-bíll kostar ${money(carGross)} kr. með 25% vsk. Gamli bíllinn (ekki vsk.-bíll) er tekinn upp í á ${money(trade)} kr. Afgangur er greiddur úr banka. Taktu gamla bílinn og fyrningar hans út og afskrifaðu nýja bílinn um ${depRate*100}% af verði án vsk.`,[['car',carNet,get('car').d],['dep',get('dep').c,carNet*depRate],['invat',carVat],['bank',0,carGross-trade],carDelta>=0?['cargain',0,carDelta]:['carloss',-carDelta],['depexp',carNet*depRate]],'Gamla eignin og fyrningarnar fara út. Berðu uppítökuverð saman við bókfært verð gamla bílsins.',[`Gamli bíllinn: ${money(get('car').d)} − ${money(get('dep').c)} = ${money(carBook)} bókfært verð.`,`${carDelta>=0?'Hagnaður':'Tap'}: ${money(Math.abs(carDelta))}. Enginn útskattur af gamla bílnum samkvæmt forsendunni.`,`Nýr bíll án vsk.: ${money(carGross)} / 1,25 = ${money(carNet)}. Innskattur ${money(carVat)}.`,`Bankagreiðsla: ${money(carGross)} − ${money(trade)} = ${money(carGross-trade)}.`,`Fyrning nýja bíls: ${money(carNet)} × ${depRate*100}% = ${money(carNet*depRate)}.`]);
 const closing=f(pick([25000,30000,50000])),markup=pick([0.5,0.6,0.8]),inventoryGross=closing*(1+markup)*1.25,invDelta=closing-get('inventory').d;
 task('Vörubirgðir',`Árslokabirgðir eru á söluverði ${money(inventoryGross)} kr. með ${markup*100}% álagningu og 25% vsk. Færðu breytinguna frá byrjunarbirgðum.`,invDelta>=0?[['inventory',invDelta],['purchases',0,invDelta]]:[['inventory',0,-invDelta],['purchases',-invDelta]],'Taktu vsk. út fyrst, síðan álagninguna. Færslan er aðeins breyting birgða.',[`${money(inventoryGross)} / 1,25 / ${1+markup} = ${money(closing)} í lokabirgðir.`,`Breyting frá ${money(get('inventory').d)} er ${money(Math.abs(invDelta))}. ${invDelta>=0?'Birgðir hækka og vörukaup lækka.':'Birgðir lækka og vörukaup hækka.'}`]);
 const buy=4.2,sell=pick([3.8,4,4.4,4.6]),divRate=pick([0.08,0.1,0.12]),nominal=get('shares').d/buy,shareDelta=nominal*sell-get('shares').d,div=nominal*divRate;
 task('Hlutabréf og móttekinn arður',`Hlutabréfin voru keypt á genginu ${buy}; árslokagengi er ${sell}. Færðu þau til þess virðis. Óbókaður ${divRate*100}% arður af nafnverði var lagður í banka.`,[...(shareDelta>=0?[['shares',shareDelta],['sharegain',0,shareDelta]]:[['shares',0,-shareDelta],['shareloss',-shareDelta]]),['bank',div],['dividend',0,div]],'Arður reiknast af nafnverði, ekki kaupverði eða markaðsverði.',[`Nafnverð: ${money(get('shares').d)} / ${buy} = ${money(nominal)}.`,`Nýtt virði: ${money(nominal)} × ${sell} = ${money(nominal*sell)}; ${shareDelta>=0?'hagnaður':'tap'} ${money(Math.abs(shareDelta))}.`,`Arður: ${money(nominal)} × ${divRate*100}% = ${money(div)}. Debet Banki, kredit Arðstekjur.`]);
 const paidRate=pick([0.05,0.08,0.1]),payout=get('capital').c*paidRate;
 task('Greiddur arður',`Fyrirtækið greiddi hluthöfum ${paidRate*100}% arð af hlutafé úr banka. Óbókað.`,[['retained',payout],['bank',0,payout]],'Þetta er ráðstöfun eigin fjár, ekki rekstrargjald.',[`${money(get('capital').c)} × ${paidRate*100}% = ${money(payout)}.`,`Debet Óráðstafað eigið fé; kredit Banki.`]);
 const input=get('invat').d+get('invat').ed,output=get('outvat').c;
 task('Uppgjör vsk.',`Lokaðu innskatti og útskatti á Uppgjör vsk. Mundu innskattinn af nýja bílnum.`,[['invat',0,input],['outvat',output],['vat',input,output]],'Núllaðu innskatt og útskatt. Mismunurinn verður krafa eða skuld.',[`Innskattur samtals ${money(input)}: kredit Innskattur og debet Uppgjör vsk.`,`Útskattur ${money(output)}: debet Útskattur og kredit Uppgjör vsk.`,`Mismunur ${money(Math.abs(input-output))} er ${input>output?'eign':'skuld'}.`]);
 let revenue=0,expense=0,asset=0,liability=0,equityD=0,equityC=0;
 rows.forEach((row,i)=>{row.row=i+5;row.final={H:0,I:0,J:0,K:0,L:0,M:0};let n=row.d+row.ed-row.c-row.ec;
 if(['asset','liability','contra','vat'].includes(row.type)){row.final[n>=0?'H':'I']=Math.abs(n);asset+=Math.max(n,0);liability+=Math.max(-n,0);}
 else if(row.type==='expense'){row.final.J=n;expense+=n;}
 else if(row.type==='income'){row.final.K=-n;revenue-=n;}
 else{row.final[n>=0?'L':'M']=Math.abs(n);equityD+=Math.max(n,0);equityC+=Math.max(-n,0);}
 });
 const formulas=[
 [['Nýtt virði kröfu',`=${get('far').d}/${oldFx}*${newFx}`],['Gengismunur',`=ABS(${get('far').d}/${oldFx}*${newFx}-${get('far').d})`]],
 [['Greiðsla',`=${pensionPaid}`],['Nýtt mótframlag',`=${contrib}`]],
 [['Uppfærður höfuðstóll',`=${get('mortgage').c}*${idxNew}/${idxOld}`],['Verðbætur',`=${indexed}-${get('mortgage').c}`],['Vextir',`=${indexed}*${annual}*${months}/12`]],
 [['Bókfært verð gamla bíls',`=${get('car').d}-${get('dep').c}`],['Hagnaður (+) eða tap (−)',`=${trade}-(${get('car').d}-${get('dep').c})`],['Nýr bíll án vsk.',`=${carGross}/1.25`],['Innskattur',`=${carGross}-${carGross}/1.25`],['Bankagreiðsla',`=${carGross}-${trade}`],['Afskrift',`=${carGross}/1.25*${depRate}`]],
 [['Lokabirgðir',`=${inventoryGross}/1.25/(1+${markup})`],['Breyting birgða',`=${inventoryGross}/1.25/(1+${markup})-${get('inventory').d}`]],
 [['Nafnverð',`=${get('shares').d}/${buy}`],['Nýtt markaðsvirði',`=${get('shares').d}/${buy}*${sell}`],['Gengismunur',`=ABS(${get('shares').d}/${buy}*${sell}-${get('shares').d})`],['Arðstekjur',`=${get('shares').d}/${buy}*${divRate}`]],
 [['Greiddur arður',`=${get('capital').c}*${paidRate}`]],
 [['Innskattur til uppgjörs',`=${get('invat').d}+${carVat}`],['Útskattur til uppgjörs',`=${output}`],['Vsk. krafa (+) eða skuld (−)',`=${input}-${output}`]]];
 changes.forEach((t,i)=>t.formulas=formulas[i]);
 const profit=revenue-expense,equity=equityC-equityD+profit;
 return{rows,changes,profit,equity,asset,liability,expense,revenue,equityD,equityC,seed};
}

export function gradeEntries(expected,actual){
 const sums=rows=>{const a={};for(const x of rows){if(!x.account&&!x.debit&&!x.credit)continue;const key=x.account||'(reikning vantar)';a[key]??={debit:0,credit:0};a[key].debit+=x.debit||0;a[key].credit+=x.credit||0;}return a};
 const a=sums(actual),e=sums(expected),names=[...new Set([...Object.keys(a),...Object.keys(e)])];
 const mistakes=names.filter(n=>!close(a[n]?.debit||0,e[n]?.debit||0)||!close(a[n]?.credit||0,e[n]?.credit||0));return{ok:!mistakes.length,mistakes};
}
