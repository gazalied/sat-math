// Original, deterministic SAT-style mathematics. Each of 19 skills has three
// independently parameterized templates; no network access or evaluation of user code.
const gcd=(a,b)=>{a=a<0n?-a:a;b=b<0n?-b:b;while(b){[a,b]=[b,a%b]}return a||1n};
function reduce(n,d){if(!d)return null;if(d<0n){n=-n;d=-d}const g=gcd(n,d);return [n/g,d/g]}
function parseRational(raw){
  const s=String(raw).trim().replace(/−/g,'-').replace(/⁄/g,'/').replace(/\s+/g,'');
  if(s.length>100)return null;
  if(/^[+-]?\d+\/[+-]?\d+$/.test(s)){const [n,d]=s.split('/').map(BigInt);return reduce(n,d)}
  if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(s))return null;
  const sign=s.startsWith('-')?-1n:1n,body=s.replace(/^[+-]/,''),[whole,decimal='']=body.split('.');
  return reduce(sign*BigInt((whole||'0')+decimal),10n**BigInt(decimal.length));
}
const format=([n,d])=>d===1n?String(n):String(n)+'/'+String(d);
const frac=(n,d)=>format(reduce(BigInt(n),BigInt(d)));
const num=s=>{const r=parseRational(s);return r?format(r):String(s).trim()};
export function checkAnswer(q,input){
  if(typeof input!=='string'&&typeof input!=='number')return false;
  const a=parseRational(q.answer),b=parseRational(input);
  if(a&&b)return a[0]===b[0]&&a[1]===b[1];
  return String(q.answer).trim().toLowerCase()===String(input).trim().toLowerCase();
}
function rng(seed){let h=2166136261;for(const ch of String(seed)){h^=ch.charCodeAt(0);h=Math.imul(h,16777619)}let a=h>>>0;return ()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
const plus=(n)=>n<0?' − '+Math.abs(n):' + '+n;
const linear=(a,b,x='x')=> (a===1?x:a===-1?'−'+x:a+x)+(b===0?'':plus(b));
const par=(n)=>n<0?'('+n+')':String(n);
const signedTerm=(n,x)=>n===0?'':n<0?' − '+(Math.abs(n)===1?'':Math.abs(n))+x:' + '+(n===1?'':n)+x;
const poly=(a,b,c)=> (a===1?'x²':a===-1?'−x²':a+'x²')+signedTerm(b,'x')+(c?plus(c):'');
const rootFactor=r=>'(x'+plus(-r)+')';
const choicesFor=(answer,wrong,rand,numeric)=>{
  const vals=[String(answer)];const equivalence=v=>numeric?num(v):String(v).trim().toLowerCase();
  for(const e of wrong||[]){const s=String(e);if(!vals.some(x=>equivalence(x)===equivalence(s)))vals.push(s);if(vals.length===4)break}
  if(vals.length<4&&numeric){const r=parseRational(answer);if(r){for(const offset of [1,-1,2,-2,3,-3,4]){const s=format(reduce(r[0]+BigInt(offset)*r[1],r[1]));if(!vals.some(x=>equivalence(x)===s))vals.push(s);if(vals.length===4)break}}}
  if(vals.length!==4)throw Error('Insufficient distinct choices: '+answer+' '+JSON.stringify(wrong));
  for(let i=3;i>0;i--){const j=Math.floor(rand()*(i+1));[vals[i],vals[j]]=[vals[j],vals[i]]}return vals;
};
const n=(prompt,answer,solution,wrong=[],extra={})=>({prompt,answer:String(answer),solution,wrong,numeric:true,...extra});
const m=(prompt,answer,solution,wrong,extra={})=>({prompt,answer:String(answer),solution,wrong,numeric:false,...extra});
// Difficulty tiers reflect task complexity, not official College Board calibration.
const triangle=(a,b,hyp='?')=>({type:'svg',alt:`Right triangle: vertical leg ${a}, horizontal leg ${b}, hypotenuse ${hyp}.`,svg:`<svg viewBox="0 0 320 190" role="img" aria-label="Right triangle" xmlns="http://www.w3.org/2000/svg"><path d="M58 154 L58 34 L267 154 Z" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M58 139 H73 V154" fill="none" stroke="currentColor" stroke-width="1.5"/><g fill="currentColor" font-size="17" text-anchor="middle"><text x="36" y="99">${a}</text><text x="163" y="179">${b}</text><text x="181" y="80">${hyp}</text></g><path d="M232 154 Q235 140 244 141" fill="none" stroke="currentColor" stroke-width="1.5"/><text x="228" y="142" font-size="16" fill="currentColor">θ</text></svg>`});
function lineGraph(x1,y1,x2,y2){
 const xmin=0,xmax=Math.max(x1,x2)+1,ymin=Math.min(0,y1,y2)-3,ymax=Math.max(0,y1,y2)+3;
 const x=v=>Math.round(38+(v-xmin)/(xmax-xmin)*250),y=v=>Math.round(152-(v-ymin)/(ymax-ymin)*122);
 const line=`M${x(x1)} ${y(y1)} L${x(x2)} ${y(y2)}`;
 const axes=`M38 17 V166 M29 ${y(0)} H299`;
 return {type:'svg',alt:`Graph of a line through (${x1}, ${y1}) and (${x2}, ${y2}).`,svg:`<svg viewBox="0 0 320 180" role="img" aria-label="Line through two points" xmlns="http://www.w3.org/2000/svg"><path d="${axes}" stroke="currentColor" stroke-width="1.4" fill="none" opacity=".65"/><path d="${line}" stroke="currentColor" stroke-width="2.5" fill="none"/><g fill="currentColor"><circle cx="${x(x1)}" cy="${y(y1)}" r="4"/><circle cx="${x(x2)}" cy="${y(y2)}" r="4"/><text x="${x(x1)+6}" y="${y(y1)+18}" font-size="13">(${x1}, ${y1})</text><text x="${x(x2)-5}" y="${y(y2)-7}" text-anchor="end" font-size="13">(${x2}, ${y2})</text><text x="298" y="${y(0)+17}" font-size="13">x</text><text x="25" y="16" font-size="13">y</text></g></svg>`};
}
const templates={
1:[
 (r)=>{const a=r(2,9),x=r(-8,14),b=r(-15,20),c=a*x+b;return n(`If ${linear(a,b)} = ${c}, what is the value of x?`,x,[`Subtract ${b} from both sides: ${a}x = ${c-b}.`,`Divide by ${a}: x = ${x}.`],[x+1,c-b,frac(c,a)])},
 (r)=>{const a=r(2,7),x=r(2,10),b=r(2,9),d=a*(x+b),e=r(1,10),c=d+e;return n(`Solve ${a}(x + ${b}) + ${e} = ${c}.`,x,[`Subtract ${e}: ${a}(x + ${b}) = ${d}.`,`Divide by ${a}: x + ${b} = ${x+b}.`,`Subtract ${b}: x = ${x}.`],[x+b,x-b,d])},
 (r)=>{const a=r(2,9),q=r(10,20),b=r(2,7),p=q+a*b;return n(`A club has ${p} dollars and spends ${a} dollars per ticket. Another club has ${q} dollars and buys no tickets. After how many tickets will the first club have the same amount of money left?`,b,[`The remaining balance is ${p} − ${a}t.`,`Set ${p} − ${a}t = ${q}, so ${a}t = ${p-q}.`,`t = ${b}.`],[p-q,b+1,p])}
],
2:[
 (r)=>{const x=r(1,9),y=r(2,11),a=r(2,6),b=r(2,5),c=a*x+b*y;return n(`The point (${x}, y) lies on the line ${a}x + ${b}y = ${c}. What is y?`,y,[`Substitute x = ${x}: ${a*x} + ${b}y = ${c}.`,`Subtract ${a*x} and divide by ${b}: y = ${y}.`],[c-a*x,c/b,y+1].map(v=>Number.isInteger(v)?v:frac(c,b)))},
 (r)=>{const a=r(2,8),b=r(1,9),x=r(2,8);return n(`A line has equation y = ${linear(a,b)}. For which x-value is y equal to ${a*x+b}?`,x,[`Set the equation equal to ${a*x+b}.`,`Subtract ${b}, giving ${a}x = ${a*x}.`,`x = ${x}.`],[a*x,a*x+b,x+b])},
 (r)=>{const f=r(3,9),v=r(2,6),t=r(4,10),total=f+v*t;return m(`A delivery service charges a fixed fee of $${f} plus $${v} per kilometer. A customer pays $${total}. Which equation in distance d models the purchase?`,`${f} + ${v}d = ${total}`,[`The fixed cost contributes ${f} only once.`,`The distance charge is ${v}d; their sum must equal ${total}.`],[`${f}d + ${v} = ${total}`,`${f} + ${v}d = ${total+v}`,`${v}d = ${total}`])}
],
3:[
 (r)=>{const a=r(-6,-1),b=r(1,12),x=r(2,8);return n(`For f(x) = ${linear(a,b)}, find f(${x}).`,a*x+b,[`Substitute ${x} for x: ${a}(${x}) + ${b}.`,`f(${x}) = ${a*x+b}.`],[a*x,a*x-b,b-a*x])},
 (r)=>{const a=r(2,7),b=r(-6,9),x1=r(1,4),x2=x1+r(2,5);return n(`A linear function satisfies f(${x1}) = ${a*x1+b} and f(${x2}) = ${a*x2+b}. What is f(0)?`,b,[`The slope is (${a*x2+b} − ${par(a*x1+b)})/(${x2} − ${x1}) = ${a}.`,`Then f(x) = ${a}x + b. Substitute the first pair: b = ${a*x1+b} − ${a*x1} = ${b}.`],[a,b+a,b-a],{diagram:lineGraph(x1,a*x1+b,x2,a*x2+b)})},
 (r)=>{const a=r(2,8),h=r(2,5),b=a*h+r(20,45);return n(`A reservoir initially holds ${b} liters. It loses ${a} liters every hour at a constant rate. The function V(t) represents the volume after t hours; another function W(t) = V(t + ${h}) models the shifted time. What is W(0)?`,b-a*h,[`Write V(t) = ${b} − ${a}t.`,`W(0) = V(${h}) = ${b} − ${a*h} = ${b-a*h}.`],[b,b+a*h,b-a])}
],
4:[
 (r)=>{const x=r(2,10),y=r(1,8);return n(`The system x + y = ${x+y} and x − y = ${x-y} has one solution. What is x?`,x,[`Add the equations: 2x = ${2*x}.`,`Divide by 2: x = ${x}.`],[y,x+y,x-y])},
 (r)=>{const a=r(2,6),b=a+r(1,4),x=r(-4,9),y=r(2,12),c=y-a*x,d=y-b*x;return n(`Find the y-coordinate of the intersection of y = ${linear(a,c)} and y = ${linear(b,d)}.`,y,[`Set the right sides equal: ${linear(a,c)} = ${linear(b,d)}.`,`Subtract ${a}x and ${d}: ${b-a}x = ${c-d}.`,`x = ${x}; substitute to obtain y = ${y}.`],[x,c,d])},
 (r)=>{const a=r(2,5),c=a+r(1,4),x=r(3,9),y=r(4,9),total=x+y,revenue=a*x+c*y;return n(`A museum sold ${total} tickets for a total of $${revenue}. Youth tickets cost $${a} and adult tickets cost $${c}. How many adult tickets were sold?`,y,[`Let u and v be youth and adult ticket counts. u + v = ${total}; ${a}u + ${c}v = ${revenue}.`,`Replace u with ${total} − v, giving ${c-a}v = ${revenue-a*total}.`,`v = ${y}.`],[x,total,revenue-a*total])}
],
5:[
 (r)=>{const a=r(2,8),b=r(2,11),x=r(-6,10);return m(`Which inequality is equivalent to −${a}x + ${b} > ${-a*x+b}?`,`x < ${x}`,[`Subtract ${b}: −${a}x > ${-a*x}.`,`Divide by a negative number; reverse the inequality: x < ${x}.`],[`x > ${x}`,`x ≤ ${x}`,`x < ${x+1}`])},
 (r)=>{const a=r(2,7),b=r(3,10),k=r(4,9),budget=b+a*k+r(1,a-1);return n(`A student has at most $${budget} to spend on a $${b} entry fee and notebooks at $${a} each. What is the greatest whole number of notebooks the student can buy?`,k,[`If n is the number of notebooks, ${b} + ${a}n ≤ ${budget}.`,`n ≤ (${budget} − ${b})/${a} = ${frac(budget-b,a)}.`,`The greatest allowable integer is ${k}.`],[k+1,k-1,budget-b])},
 (r)=>{const a=r(2,7),b=r(2,7),x=r(2,7),y=r(3,9),c=a*x+b*y;return m(`Which point satisfies both ${a}x + ${b}y ≤ ${c} and y ≥ ${y}?`,`(${x}, ${y})`,[`At (${x}, ${y}), the first left side is ${c}, and y meets the lower bound.`,`Increasing either coordinate from this point without reducing the other violates the first inequality; reducing y violates the second.`],[`(${x+1}, ${y})`,`(${x}, ${y+1})`,`(${x-1}, ${y-1})`])}
],
6:[
 (r)=>{const a=r(2,7),b=r(2,8),c=r(1,5),d=r(1,6);return m(`Which expression is equivalent to ${a}(x + ${b}) + ${c}x + ${d}?`,linear(a+c,a*b+d),[`Distribute ${a}: ${a}x + ${a*b} + ${c}x + ${d}.`,`Combine like terms: ${linear(a+c,a*b+d)}.`],[linear(a+c,b+d),linear(a,a*b+d),linear(a+c,a*b+c+d)])},
 (r)=>{const a=r(2,7),b=r(2,8);return m(`Which expression is equivalent to (x + ${a})(x − ${b})?`,poly(1,a-b,-a*b),[`Multiply each pair: x² − ${b}x + ${a}x − ${a*b}.`,`Combine the linear terms.`],[poly(1,a+b,a*b),poly(1,a+b,-a*b),poly(1,a-b,a*b)])},
 (r)=>{const a=r(2,9),b=r(2,6);const c=-a*(a+b);return m(`For x ≠ ${a}, which expression is equivalent to (${poly(1,b,c)}) / (x − ${a})?`,`x + ${a+b}`,[`Find two numbers with sum ${b} and product ${c}: −${a} and ${a+b}.`,`Factor the numerator as (x − ${a})(x + ${a+b}).`,`Cancel x − ${a} (nonzero because x ≠ ${a}): x + ${a+b}.`],[`x − ${a+b}`,`x + ${b}`,`x − ${a}`])}
],
7:[
 (r)=>{const a=r(2,12);return n(`What is the positive solution to x² = ${a*a}?`,a,[`Take square roots: x = ±${a}.`,`The positive solution is ${a}.`],[-a,2*a,a*a])},
 (r)=>{const a=r(-8,-1),b=r(2,12);return n(`What is the greater solution of ${poly(1,-(a+b),a*b)} = 0?`,b,[`Factor: ${rootFactor(a)}${rootFactor(b)} = 0.`,`The roots are ${a} and ${b}; the greater is ${b}.`],[a,-a,a+b])},
 (r)=>{const a=r(2,8),b=a+r(2,6),sum=a+b,c=-a*b;return n(`The equations y = x² and y = ${linear(sum,c)} define two intersections. What is the greater x-coordinate?`,b,[`Equate the expressions: x² = ${linear(sum,c)}.`,`Move all terms to one side: ${poly(1,-sum,-c)} = 0.`,`Factor as ${rootFactor(a)}${rootFactor(b)} = 0. The greater root is ${b}.`],[a,sum,c])}
],
8:[
 (r)=>{const a=r(1,5),h=r(-5,8),k=r(-8,9);return n(`The function f(x) = ${a}(x${plus(-h)})²${plus(k)} has a minimum value. What is that minimum?`,k,[`The squared term is never negative and reaches 0 when x = ${h}.`,`Since ${a} > 0, the minimum is f(${h}) = ${k}.`],[h,a+k,k-a])},
 (r)=>{const p=r(2,8),b=r(2,4),t=r(2,4);return n(`A population model is P(t) = ${p} · ${b}ᵗ. What is P(${t})?`,p*b**t,[`Replace t by ${t}: P(${t}) = ${p} · ${b}^${t}.`,`Evaluate the power and multiply: ${p*b**t}.`],[p*b*t,p*b**(t-1),p+t*b])},
 (r)=>{const a=r(1,5),h=r(-5,7),k=r(-9,9),d=r(2,6),y=a*d*d+k;return n(`A quadratic f(x) = ${a}(x${plus(-h)})²${plus(k)} has f(x) = ${y} at two x-values. What is the distance between those x-values?`,2*d,[`Subtract ${k} and divide by ${a}: (x${plus(-h)})² = ${d*d}.`,`The x-values are ${h-d} and ${h+d}.`,`Distance = ${h+d} − (${h-d}) = ${2*d}.`],[d,2*d+1,Math.abs(h)+d])}
],
9:[
 (r)=>{const x=r(2,7),a=r(2,5),b=r(2,8);return n(`A printer produces ${a*x} pages in ${a} minutes at a constant rate. How many pages does it print in ${b} minutes?`,b*x,[`Rate = ${a*x}/${a} = ${x} pages per minute.`,`Multiply by ${b}: ${b*x} pages.`],[a*x+b,b+x,b*x+a])},
 (r)=>{const a=r(2,7),b=r(2,7),k=r(2,9);return n(`A recipe mixes flour and water in the ratio ${a}:${b} by mass. The batch has a total mass of ${(a+b)*k} grams. How many grams of water are used?`,b*k,[`There are ${a+b} equal parts.`,`Each part is ${k} g, so the water mass is ${b*k} g.`],[a*k,(a+b)*k,k])},
 (r)=>{const h=r(2,4),m=r(1,5)*10,v=r(30,50);const t=60*h+m;return n(`A bus travels at a constant ${v} kilometers per hour for ${h} hours and ${m} minutes. How many kilometers does it travel?`,frac(v*t,60),[`Convert the time to hours: ${h} + ${m}/60 = ${frac(t,60)}.`,`Distance = rate × time = ${v} × ${frac(t,60)} = ${frac(v*t,60)} km.`],[v*h,v*(h+m),frac(v*t,100)])}
],
10:[
 (r)=>{const p=r(1,9)*10,x=r(2,20)*10;return n(`What is ${p}% of ${x}?`,x*p/100,[`Write the percentage as ${p}/100.`,`Multiply: ${x} × ${p}/100 = ${x*p/100}.`],[x-p,x*(100-p)/100,x+p])},
 (r)=>{const p=r(1,5)*10,x=r(5,20)*10,y=x*(100-p)/100;return n(`The price of an item after a ${p}% discount is $${y}. What was its original price, in dollars?`,x,[`The sale price is ${100-p}% of the original price P.`,`(${100-p}/100)P = ${y}.`,`P = ${x}.`],[y+p,y*(100+p)/100,y])},
 (r)=>{const p=r(1,4)*10,q=r(1,4)*10;const net=(100+p)*(100-q)/100-100;return n(`A price increases by ${p}% and then decreases by ${q}% of the increased price. What is the overall percent change? Enter a negative number for a decrease.`,net,[`The first multiplier is ${(100+p)/100}; the second is ${(100-q)/100}.`,`Total multiplier = ${(100+p)*(100-q)/10000}.`,`Subtract 1 and multiply by 100: ${net}%.`],[p-q,p+q,-net])}
],
11:[
 (r)=>{const a=r(2,10),b=r(1,5),items=[a,a+b,a+2*b,a+3*b,a+4*b];return n(`The data set is ${items.join(', ')}. What is its mean?`,a+2*b,[`Add the five values: ${5*(a+2*b)}.`,`Divide the sum by 5: ${a+2*b}.`],[a+b,a+3*b,5*(a+2*b)])},
 (r)=>{const a=r(2,8),b=r(1,6),c=r(1,4),values=[a,a+b,a+2*b,a+3*b,a+4*b];return n(`The data set ${values.join(', ')} gains one more value, ${a+4*b+c}. What is the new median?`,frac(2*a+5*b,2),[`There are now six values in increasing order.`,`Average values 3 and 4: (${a+2*b} + ${a+3*b})/2 = ${frac(2*a+5*b,2)}.`],[a+2*b,a+3*b,a+4*b])},
 (r)=>{const a=r(4,10),b=r(1,4);return m(`Data set A is ${[a-b,a,a,a+b].join(', ')}. Data set B is ${[a-2*b,a,a,a+2*b].join(', ')}. Which statement must be true?`, 'Same mean; B has larger standard deviation.',[`Both means are ${a} by symmetry.`,`The two nonzero deviations in B have twice the magnitude of those in A.`,`Therefore B has greater standard deviation.`],['Same mean; A has larger standard deviation.','A has a greater mean; standard deviations are equal.','B has a greater mean; standard deviations are equal.'])}
],
12:[
 (r)=>{const a=r(2,8),b=r(-5,15),x=r(3,12);return n(`A line of best fit is y = ${linear(a,b)}. What value of y does the line predict when x = ${x}?`,a*x+b,[`Substitute x = ${x} into the line of best fit.`,`y = ${a*x} ${b===0?'':plus(b)} = ${a*x+b}.`],[a*x,b+x,a+b])},
 (r)=>{const a=r(2,7),b=r(10,20),x=r(3,12),e=r(2,6),y=a*x+b+e;return n(`The model y = ${linear(a,b)} predicts a value at x = ${x}. An observed data point is (${x}, ${y}). What is its residual (observed minus predicted)?`,e,[`Predicted y = ${a*x+b}.`,`Residual = ${y} − ${a*x+b} = ${e}.`],[-e,y,a*x+b])},
 (r)=>{const a=r(2,6),b=r(2,5);return m(`A table has x-values 0, 1, 2, and 3 with y-values ${[0,1,2,3].map(x=>a*b**x).join(', ')}. Which model fits every point?`,`y = ${a} · ${b}ˣ`,[`When x increases by 1, every y-value is multiplied by ${b}.`,`The initial value is ${a}, so the exponential model is y = ${a} · ${b}ˣ.`],[`y = ${linear(b,a)}`,`y = ${b} · ${a+1}ˣ`,`y = ${a}x² + ${b}`])}
],
13:[
 (r)=>{const a=r(2,7),b=r(2,9),t=a+b;return n(`A bag contains ${a} blue and ${b} red counters. One counter is drawn uniformly at random. What is the probability it is blue?`,frac(a,t),[`There are ${t} equally likely counters and ${a} blue ones.`,`Probability = ${frac(a,t)}.`],[frac(b,t),frac(1,t),frac(a,t+1),frac(1,t+1),frac(a,t+2)])},
 (r)=>{const a=r(2,7),b=r(2,8),c=r(2,7),d=r(2,8);return n(`A survey table shows ${a} cyclists and ${b} non-cyclists among morning commuters, and ${c} cyclists and ${d} non-cyclists among evening commuters. Among morning commuters only, what fraction are cyclists?`,frac(a,a+b),[`Restrict to morning commuters: total = ${a+b}.`,`Of those, ${a} are cyclists. Probability = ${frac(a,a+b)}.`],[frac(a,a+b+c+d),frac(a+c,a+b+c+d),frac(b,a+b),frac(1,a+b+c+d),frac(a,a+b+1)])},
 (r)=>{const a=r(2,6),b=r(3,8),t=a+b;return n(`A box has ${a} green and ${b} yellow tokens. Two tokens are drawn uniformly without replacement. What is the probability both are green?`,frac(a*(a-1),t*(t-1)),[`The first draw is green with probability ${a}/${t}.`,`After that, ${a-1} of the remaining ${t-1} tokens are green.`,`Multiply the conditional probabilities: ${frac(a*(a-1),t*(t-1))}.`],[frac(a*a,t*t),frac(a,t),frac(a*(a-1),t*t),frac(1,t*t),frac(a-1,t)])}
],
14:[
 (r)=>{const p=r(35,70),e=r(3,11);return n(`A random sample estimates ${p}% support for a policy with a margin of error of ${e} percentage points. What is the lower endpoint of the reported interval, in percent?`,p-e,[`Margin of error extends equally in both directions.`,`Lower endpoint = ${p} − ${e} = ${p-e}%.`],[p+e,p,p-2*e])},
 (r)=>{const n0=r(3,8)*100,p=r(45,65),e=r(3,7);return m(`A random sample of ${n0} residents estimates that ${p}% prefer a new bus route, with a margin of error of ${e} percentage points. Which interpretation is justified?`,`A plausible population percentage is between ${p-e}% and ${p+e}%.`,[`The estimate concerns the population, not each individual or the exact sample value.`,`The interval is ${p}% ± ${e} percentage points.`],[`Exactly ${p}% of all residents prefer the route.`,`Every resident has a ${p}% chance of preferring the route.`,`The survey result proves that the route caused ${p}% support.`])},
 (r)=>{const n0=r(2,7)*100,e=r(2,5)*2;return m(`A random sample of ${n0} residents gives a margin of error of ${e} percentage points. All else equal, what would most likely happen if an independently selected random sample were four times as large?`,'The margin of error would decrease.',[`Larger unbiased random samples tend to produce less sampling variability.`,`With the same confidence level and similar population proportion, sampling uncertainty decreases as sample size increases.`],['The margin of error would increase.','The margin of error must be exactly zero.','The population proportion would necessarily quadruple.'])}
],
15:[
 (r)=>{const a=r(30,60),b=r(5,15);return m(`Researchers compare exam results of ${a} students who voluntarily attend a review session with ${a+b} students who do not. What is the strongest justified conclusion?`,'The groups can be compared for an association, but causation is not established.',[`Students chose their own group, so other differences may influence the result.`,`This is an observational comparison, not a randomized experiment.`],['The review session necessarily caused any score difference.','The students are a random sample of every student in the country.','No association between review and score can ever be examined.'])},
 (r)=>{const x=r(3,9)*100;return m(`A city wants to estimate the fraction of its ${x*100} households that use public transport. Which sampling method is least likely to bias the estimate?`,`Randomly select ${x} households from a complete citywide address list.`,[`A citywide probability sample includes households with different travel habits.`,`Sampling only at transport facilities or from volunteers risks selection bias.`],[`Survey ${x} people at a train station.`,`Survey ${x} members of a transit advocacy group.`,`Ask the first ${x} volunteers responding to a social media post.`])},
 (r)=>{const a=r(4,9)*10;return m(`Researchers recruit ${a} volunteers and randomly assign them to two different tutoring programs. Program A has higher average gains than program B. Which claim is best supported by the study design?`,'A causal comparison is possible for the study participants, but broad generalization requires a representative sample.',[`Random assignment balances potential confounding characteristics between treatment groups on average.`,`Volunteer recruitment is not random population sampling, so generalization is limited.`],['The result necessarily applies to every student worldwide.','The groups cannot be causally compared because the treatments differ.','Random assignment guarantees identical starting scores for every participant.'])}
],
16:[
 (r)=>{const a=r(3,13),b=r(2,9);return n(`A rectangle has length ${a} cm and width ${b} cm. What is its area in square centimeters?`,a*b,[`Area = length × width = ${a} × ${b} = ${a*b}.`],[2*(a+b),a+b,a*b/2])},
 (r)=>{const a=r(2,7),b=r(2,8),c=r(2,9),scale=r(2,4);return n(`A rectangular prism measures ${a} cm by ${b} cm by ${c} cm. A similar prism has every linear dimension multiplied by ${scale}. What is the volume of the larger prism, in cubic centimeters?`,a*b*c*scale**3,[`Original volume = ${a*b*c} cm³.`,`Volume scales by the cube of the linear factor: ${scale}³ = ${scale**3}.`,`New volume = ${a*b*c*scale**3} cm³.`],[a*b*c*scale,a*b*c*scale**2,a*b*c])},
 (r)=>{const radius=r(2,7),h=r(3,12);return n(`A cylinder has radius ${radius} cm and height ${h} cm. A cone has the same base radius and height. The difference in their volumes is kπ cm³. What is k?`,frac(2*radius*radius*h,3),[`Cylinder volume = πr²h = ${radius*radius*h}π.`,`Cone volume is one-third of the cylinder volume.`,`Difference = two-thirds of the cylinder volume, so k = ${frac(2*radius*radius*h,3)}.`],[frac(radius*radius*h,3),radius*radius*h,radius*h])}
],
17:[
 (r)=>{const a=r(25,70),b=r(35,75);return n(`Two interior angles of a triangle measure ${a}° and ${b}°. What is the measure of the third angle, in degrees?`,180-a-b,[`A triangle's interior angles sum to 180°.`,`Third angle = 180 − ${a} − ${b} = ${180-a-b}°.`],[a+b,90-a,180-a])},
 (r)=>{const a=r(3,9),b=r(4,10),c=r(2,5);return n(`Two similar triangles have corresponding side lengths ${a} and ${a*c}. A second side of the smaller triangle measures ${b}. What is the corresponding side of the larger triangle?`,b*c,[`Scale factor = ${a*c}/${a} = ${c}.`,`Multiply the corresponding smaller side by the scale factor: ${b*c}.`],[b+c,b*a,b])},
 (r)=>{const a=r(2,4),b=r(3,5),x=r(5,15),ext=(a+b)*x+10;return n(`An exterior angle of a triangle measures ${ext}°. Its two nonadjacent interior angles measure ${a}x° and (${b}x + 10)°. What is x?`,x,[`The exterior-angle theorem gives ${a}x + ${b}x + 10 = ${ext}.`,`Combine and subtract 10: ${a+b}x = ${ext-10}.`,`x = ${x}.`],[x+1,ext-10,x-1])}
],
18:[
 (r)=>{const k=r(1,7),tr=[[3,4,5],[5,12,13],[8,15,17]][r(0,2)],a=tr[0]*k,b=tr[1]*k,c=tr[2]*k;return n(`A right triangle has legs of lengths ${a} and ${b}. What is the length of its hypotenuse?`,c,[`Use the Pythagorean theorem: c² = ${a}² + ${b}² = ${c*c}.`,`Take the positive square root: c = ${c}.`],[a+b,b,a],{diagram:triangle(a,b)})},
 (r)=>{const k=r(1,5),tr=[[3,4,5],[5,12,13],[8,15,17]][r(0,2)],a=tr[0]*k,b=tr[1]*k,c=tr[2]*k;return n(`In a right triangle, the leg opposite acute angle θ has length ${a} and the adjacent leg has length ${b}. What is sin θ?`,frac(a,c),[`The hypotenuse is √(${a}² + ${b}²) = ${c}.`,`Sine is opposite/hypotenuse = ${frac(a,c)}.`],[frac(b,c),frac(a,b),frac(b,a)],{diagram:triangle(a,b)})},
 (r)=>{const k=r(1,6),a=3*k,b=4*k,c=5*k;const scale=r(2,5);return n(`A ramp forms a right triangle with horizontal run ${b} m and rise ${a} m. A similar ramp has a horizontal run of ${b*scale} m. What is the length of the longer ramp along its sloped surface?`,c*scale,[`The first ramp length = √(${b}² + ${a}²) = ${c} m.`,`The ramps are similar; their linear scale factor is ${b*scale}/${b} = ${scale}.`,`The longer ramp measures ${c*scale} m.`],[b*scale,a*scale,(a+b)*scale])}
],
19:[
 (r)=>{const r0=r(2,12);return n(`A circle has diameter ${2*r0}. Its circumference is kπ. What is k?`,2*r0,[`Circumference = π × diameter.`,`Therefore k = ${2*r0}.`],[r0,r0*r0,4*r0])},
 (r)=>{const x=r(-6,6),y=r(-6,6),a=r(2,10);return n(`A circle has equation (x${plus(-x)})² + (y${plus(-y)})² = ${a*a}. What is its radius?`,a,[`A circle with center (h, k) has equation (x − h)² + (y − k)² = r².`,`Here r² = ${a*a}. The positive radius is ${a}.`],[a*a,2*a,Math.abs(x)+Math.abs(y)])},
 (r)=>{const a=r(2,7),angle=[30,45,60,90,120,150][r(0,5)];return n(`A circle has radius ${a}. A sector has central angle ${angle}°. Its area is kπ. What is k?`,frac(angle*a*a,360),[`The whole circle has area ${a*a}π.`,`The sector occupies ${angle}/360 of the circle.`,`k = ${frac(angle*a*a,360)}.`],[frac(angle*a*a,180),frac(angle*a,360),a*a])}
]
};
export function generateQuestion(skillId,difficulty,seed){
  skillId=Number(skillId);difficulty=Number(difficulty);
  if(!Number.isInteger(skillId)||skillId<1||skillId>19||!Number.isInteger(difficulty)||difficulty<1||difficulty>3)throw RangeError('Invalid skill or difficulty');
  const random=rng(skillId+'|'+difficulty+'|'+String(seed)),r=(a,b)=>a+Math.floor(random()*(b-a+1));
  const q=templates[skillId][difficulty-1](r);
  // Student-produced responses use exact rational values. Qualitative/symbolic
  // templates are multiple-choice; numeric templates alternate forms by seed.
  const choices=q.numeric&&random()<0.45?null:choicesFor(q.answer,q.wrong,random,q.numeric);
  const result={id:'sat-v1-'+skillId+'-'+difficulty+'-'+encodeURIComponent(String(seed)),skillId,difficulty,seed,prompt:q.prompt,choices,answer:q.answer,solution:q.solution};
  if(q.diagram)result.diagram=q.diagram;
  if(!validateQuestion(result))throw Error('Invalid generated question: '+result.id);
  return result;
}
export function validateQuestion(q){
  if(!q||!q.id||!q.prompt||!q.answer||!q.solution?.length||q.solution.some(s=>typeof s!=='string'||!s.trim()))return false;
  if(q.choices!==null){if(!Array.isArray(q.choices)||q.choices.length!==4||new Set(q.choices.map(num)).size!==4||q.choices.filter(c=>checkAnswer(q,c)).length!==1)return false}
  else if(!parseRational(q.answer))return false;
  return ![q.prompt,q.answer,...q.solution,...(q.choices||[])].some(s=>/NaN|Infinity|undefined/.test(s));
}
