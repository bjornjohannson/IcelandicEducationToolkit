export const column=n=>{let s='';for(n++;n;n=Math.floor((n-1)/26))s=String.fromCharCode(65+(n-1)%26)+s;return s};
export const position=ref=>{const m=ref.replace(/\$/g,'').toUpperCase().match(/^([A-Z]+)(\d+)$/);if(!m)throw Error('#REF!');return{c:[...m[1]].reduce((n,c)=>n*26+c.charCodeAt(0)-64,0)-1,r:+m[2]}};
export const address=(r,c)=>column(c)+r;
export const number=n=>new Intl.NumberFormat('de-DE',{maximumFractionDigits:2}).format(n);
export function parseLiteral(raw){const s=String(raw??'').trim();if(!s)return 0;if(/^[+-]?(?:\d{1,3}(?:\.\d{3})+|\d+)(?:,\d+)?%?$/.test(s)){const n=Number(s.replace(/\./g,'').replace(',','.').replace('%',''));return s.endsWith('%')?n/100:n}if(/^[+-]?\d*\.\d+%?$/.test(s)){let n=Number(s.replace('%',''));return s.endsWith('%')?n/100:n}return s.startsWith("'")?s.slice(1):s}
export const isCalculation=raw=>{const s=String(raw??'').trim();return s.startsWith('=')||(!s.startsWith("'")&&(/[*/^+−×÷]/.test(s)||/\d\s*-\s*\d/.test(s)||/^(SUM|IF|IFERROR|ROUND|ROUNDUP|ROUNDDOWN|MIN|MAX|AVERAGE|ABS)\s*\(/i.test(s))&&/^[\d\sA-Z_$.,;:+*/^%()=<>"&−–×÷-]+$/i.test(s))};
export function evaluateFormula(raw,get){
 let s=raw.trim().replace(/^=/,'').replace(/[−–]/g,'-').replace(/×/g,'*').replace(/÷/g,'/');
 // Icelandic grouped thousands, including 300.000/1,25.
 s=s.replace(/\b\d{1,3}(?:\.\d{3})+(?:,\d+)?\b/g,n=>n.replace(/\./g,''));
 // Comma decimals are accepted with semicolon-separated functions or without functions.
 if(s.includes(';')||!/[A-Z]+\s*\(/i.test(s))s=s.replace(/(\d),(\d)/g,'$1.$2');
 const tokens=[];let i=0;
 while(i<s.length){if(/\s/.test(s[i])){i++;continue}let rest=s.slice(i),m;
 if(s[i]==='"'){let v='';i++;let closed=false;while(i<s.length){if(s[i]==='"'){if(s[i+1]==='"'){v+='"';i+=2}else{i++;closed=true;break}}else v+=s[i++]}if(!closed)throw Error('#VALUE!');tokens.push({t:'str',v});continue}
 if((m=rest.match(/^\$?[A-Z]+\$?\d+/i))){tokens.push({t:'ref',v:m[0].replace(/\$/g,'').toUpperCase()});i+=m[0].length;continue}
 if((m=rest.match(/^(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?/i))){tokens.push({t:'num',v:Number(m[0])});i+=m[0].length;continue}
 if((m=rest.match(/^[A-Z_]+/i))){tokens.push({t:'name',v:m[0].toUpperCase()});i+=m[0].length;continue}
 if((m=rest.match(/^(<>|>=|<=|[+\-*/^%():;,=&<>])/))){tokens.push({t:m[0],v:m[0]});i+=m[0].length;continue}throw Error('#NAME?');
 }
 let p=0;const peek=()=>tokens[p]?.t,accept=t=>peek()===t?(p++,true):false,need=t=>{if(!accept(t))throw Error('#VALUE!')};
 function atom(){let t=tokens[p++];if(!t)throw Error('#VALUE!');let a;
 if(t.t==='num'||t.t==='str')a={kind:'literal',v:t.v};
 else if(t.t==='ref'){if(accept(':')){let to=tokens[p++];if(to?.t!=='ref')throw Error('#REF!');a={kind:'range',from:t.v,to:to.v}}else a={kind:'ref',v:t.v}}
 else if(t.t==='+'||t.t==='-')a={kind:'unary',op:t.t,a:atom()};
 else if(t.t==='('){a=expr();need(')')}
 else if(t.t==='name'){if(['TRUE','FALSE'].includes(t.v))a={kind:'literal',v:t.v==='TRUE'};else{need('(');let args=[];if(peek()!==')')do{args.push(expr())}while(accept(';')||accept(','));need(')');a={kind:'call',name:t.v,args}}}
 else throw Error('#VALUE!');while(accept('%'))a={kind:'percent',a};return a;
 }
 function pow(){let a=atom();if(accept('^'))a={kind:'binary',op:'^',a,b:pow()};return a}
 function product(){let a=pow();while(peek()==='*'||peek()==='/'){let op=tokens[p++].t;a={kind:'binary',op,a,b:pow()}}return a}
 function sum(){let a=product();while(['+','-','&'].includes(peek())){let op=tokens[p++].t;a={kind:'binary',op,a,b:product()}}return a}
 function expr(){let a=sum();while(['=','<>','>','<','>=','<='].includes(peek())){let op=tokens[p++].t;a={kind:'binary',op,a,b:sum()}}return a}
 const tree=expr();if(p!==tokens.length)throw Error('#VALUE!');const num=v=>{if(v===''||v==null)return 0;if(typeof v==='boolean')return+v;if(typeof v!=='number')throw Error('#VALUE!');return v};
 function run(n){if(n.kind==='literal')return n.v;if(n.kind==='ref')return get(n.v);if(n.kind==='range'){let a=position(n.from),b=position(n.to);if((Math.abs(a.r-b.r)+1)*(Math.abs(a.c-b.c)+1)>10000)throw Error('#REF!');let arr=[];for(let r=Math.min(a.r,b.r);r<=Math.max(a.r,b.r);r++)for(let c=Math.min(a.c,b.c);c<=Math.max(a.c,b.c);c++)arr.push(get(address(r,c)));return arr}
 if(n.kind==='unary')return(n.op==='-'?-1:1)*num(run(n.a));if(n.kind==='percent')return num(run(n.a))/100;
 if(n.kind==='binary'){let a=run(n.a),b=run(n.b);switch(n.op){case'=':return a===b;case'<>':return a!==b;case'>':return a>b;case'<':return a<b;case'>=':return a>=b;case'<=':return a<=b;case'&':return String(a)+String(b)}a=num(a);b=num(b);switch(n.op){case'+':return a+b;case'-':return a-b;case'*':return a*b;case'/':if(b===0)throw Error('#DIV/0!');return a/b;case'^':return a**b}}
 if(n.kind==='call'){if(n.name==='IF'){if(n.args.length<2||n.args.length>3)throw Error('#VALUE!');return run(n.args[0])?run(n.args[1]):n.args[2]?run(n.args[2]):false}if(n.name==='IFERROR'){if(n.args.length!==2)throw Error('#VALUE!');try{return run(n.args[0])}catch{return run(n.args[1])}}
 const a=n.args.map(run).flat(Infinity),nums=a.filter(x=>typeof x==='number');switch(n.name){case'SUM':return nums.reduce((s,v)=>s+v,0);case'MIN':return nums.length?Math.min(...nums):0;case'MAX':return nums.length?Math.max(...nums):0;case'AVERAGE':if(!nums.length)throw Error('#DIV/0!');return nums.reduce((s,v)=>s+v,0)/nums.length;case'COUNT':return nums.length;case'ABS':return Math.abs(num(a[0]));case'ROUND':{let k=10**num(a[1]??0);return Math.sign(num(a[0]))*Math.round((Math.abs(a[0])+Number.EPSILON)*k)/k}case'ROUNDUP':{let k=10**num(a[1]??0);return Math.sign(num(a[0]))*Math.ceil(Math.abs(a[0])*k)/k}case'ROUNDDOWN':{let k=10**num(a[1]??0);return Math.sign(num(a[0]))*Math.floor(Math.abs(a[0])*k)/k}default:throw Error('#NAME?')}}
 throw Error('#VALUE!');}
 const value=run(tree);if(typeof value==='number'&&!Number.isFinite(value))throw Error('#NUM!');return value;
}
export function reader(cells,maxRow=300,maxCol=20){const cache=new Map();function get(ref,path=[]){ref=ref.replace(/\$/g,'').toUpperCase();let p=position(ref);if(p.r<1||p.r>maxRow||p.c>=maxCol)throw Error('#REF!');if(path.includes(ref)||path.length>250)throw Error('#CIRC!');if(cache.has(ref))return cache.get(ref);let raw=cells[ref]??'',v=isCalculation(raw)?evaluateFormula(String(raw),r=>get(r,[...path,ref])):parseLiteral(raw);cache.set(ref,v);return v;}return get;}
export function shiftFormula(raw,dr,dc){if(!String(raw).startsWith('='))return raw;return raw.split(/("(?:[^"]|"")*")/g).map((part,i)=>i%2?part:part.replace(/(\$?)([A-Z]+)(\$?)(\d+)/gi,(full,ac,c,ar,r)=>{let p=position(c+r),nr=+r+(ar?0:dr),nc=p.c+(ac?0:dc);return nr<1||nc<0?'#REF!':ac+column(nc)+ar+nr})).join('')}
