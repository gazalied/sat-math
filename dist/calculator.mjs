// Local scientific calculator. No eval, new Function, network, or dependencies.
const MAX_INPUT=500, MAX_TOKENS=400, MAX_DEPTH=64, MAX_DIGITS=220;
const ABS=n=>n<0n?-n:n;
function gcd(a,b){a=ABS(a);b=ABS(b);while(b){const t=a%b;a=b;b=t}return a||1n}
function rational(n,d=1n){
 if(d===0n)throw Error('Division by zero');
 if(d<0n){n=-n;d=-d}
 const g=gcd(n,d);n/=g;d/=g;
 return ABS(n).toString().length<=MAX_DIGITS&&d.toString().length<=MAX_DIGITS?{n,d}:null;
}
function finite(v){if(!Number.isFinite(v))throw Error('Result is not a finite real number');return Object.is(v,-0)?0:v}
function scalar(v,r=null){return {v:finite(r?Number(r.n)/Number(r.d):v),r}}
function literal(s){
 const v=Number(s);
 if(!Number.isFinite(v))throw Error('Number is out of range');
 if(v===0&&/[1-9]/.test(s.split(/[eE]/)[0]))throw Error('Number is too small');
 const m=s.match(/^([+-]?)(\d*)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/);
 if(!m)return scalar(v);
 const dec=m[3]||'',digits=(m[2]||'')+dec,ex=Number(m[4]||0)-dec.length;
 if(!digits||digits.length>MAX_DIGITS||Math.abs(ex)>MAX_DIGITS)return scalar(v);
 let n=BigInt(digits)*(m[1]==='-'?-1n:1n),d=1n;
 if(ex>=0)n*=10n**BigInt(ex);else d=10n**BigInt(-ex);
 return scalar(v,rational(n,d));
}
const ZERO=()=>scalar(0,rational(0n));
const ONE=()=>scalar(1,rational(1n));
function answerScalar(a){
 if(a&&typeof a==='object'&&Number.isFinite(a.value)){
  if(typeof a.fraction==='string'&&a.fraction.length<=120&&/^-?\d+\/\d+$/.test(a.fraction)){
   const [n,d]=a.fraction.split('/').map(BigInt);return scalar(a.value,rational(n,d));
  }
  return literal(String(a.value));
 }
 if(typeof a==='string'&&a.length<=120&&/^-?\d+\/\d+$/.test(a)){
  const [n,d]=a.split('/').map(BigInt);return scalar(Number(n)/Number(d),rational(n,d));
 }
 try{return literal(String(a??0))}catch{return ZERO()}
}
function integerSqrt(n){if(n<0n)return null;if(n<2n)return n;let x=1n<<BigInt(Math.ceil(n.toString(2).length/2));while(true){const y=(x+n/x)/2n;if(y>=x)return x;x=y}}
function exactNthRoot(n,k){
 if(n<0n){if(k%2n===0n)return null;const r=exactNthRoot(-n,k);return r===null?null:-r}
 if(n<2n||k===1n)return n;
 const bits=BigInt(n.toString(2).length);
 if(k>bits)return null;
 let lo=1n,hi=1n<<((bits+k-1n)/k);
 while(lo<=hi){const mid=(lo+hi)/2n,p=mid**k;if(p===n)return mid;if(p<n)lo=mid+1n;else hi=mid-1n}
 return null;
}
function sqrt(a){
 if(a.v<0)throw Error('Square root requires a nonnegative value');
 let r=null;if(a.r){const n=integerSqrt(a.r.n),d=integerSqrt(a.r.d);if(n!==null&&n*n===a.r.n&&d*d===a.r.d)r=rational(n,d)}
 return scalar(Math.sqrt(a.v),r);
}
function binary(op,a,b){
 let v,r=null;
 if(op==='+'){v=a.v+b.v;if(a.r&&b.r)r=rational(a.r.n*b.r.d+b.r.n*a.r.d,a.r.d*b.r.d)}
 else if(op==='-'){v=a.v-b.v;if(a.r&&b.r)r=rational(a.r.n*b.r.d-b.r.n*a.r.d,a.r.d*b.r.d)}
 else if(op==='*'){v=a.v*b.v;if(a.r&&b.r)r=rational(a.r.n*b.r.n,a.r.d*b.r.d)}
 else if(op==='/'){if(b.v===0)throw Error('Division by zero');v=a.v/b.v;if(a.r&&b.r)r=rational(a.r.n*b.r.d,a.r.d*b.r.n)}
 else if(op==='^'){
  if(a.v===0&&b.v<=0)throw Error('Zero cannot have a nonpositive exponent');
  // A negative base is real for an odd-denominator rational exponent.
  if(a.v<0&&!Number.isInteger(b.v)&&b.r&&b.r.d%2n===1n){v=Math.pow(-a.v,b.v)*(ABS(b.r.n)%2n===1n?-1:1)}
  else v=Math.pow(a.v,b.v);
  if(a.r&&b.r&&b.r.d<=32n&&ABS(b.r.n)<=220n){
   const rootN=exactNthRoot(a.r.n,b.r.d),rootD=exactNthRoot(a.r.d,b.r.d);
   if(rootN!==null&&rootD!==null){
    const k=ABS(b.r.n),max=BigInt(Math.max(ABS(rootN).toString().length,rootD.toString().length));
    if(k*max<=BigInt(MAX_DIGITS*2)){
     const n=rootN**k,d=rootD**k;r=b.r.n<0n?rational(d,n):rational(n,d);
    }
   }
  }
 }else throw Error('Unsupported operator');
 // If an exact rational is available, it supersedes rounding introduced by JS doubles.
 return scalar(v,r);
}
function negate(a){return scalar(-a.v,a.r?rational(-a.r.n,a.r.d):null)}
function factorial(a){
 if(!Number.isInteger(a.v)||a.v<0||a.v>170)throw Error('Factorial requires an integer from 0 to 170');
 let n=1n;for(let i=2n;i<=BigInt(a.v);i++)n*=i;
 return scalar(Number(n),rational(n));
}
const FUNCTION_NAMES=new Set(['sqrt','sin','cos','tan','asin','acos','atan','sinh','cosh','tanh','log','ln','log10','exp','abs','floor','ceil','round','cbrt','sec','csc','cot']);
function scientific(name,a,degrees){
 const n=a.v,angle=degrees?(n%360)*Math.PI/180:n;
 const halfTurns=degrees?n/180:n/Math.PI;
 const sin=Number.isInteger(halfTurns)?0:Math.sin(angle);
 const cos=Number.isInteger(halfTurns-.5)?0:Math.cos(angle);
 const inverse=v=>degrees?v*180/Math.PI:v;
 let v;
 switch(name){
  case 'sqrt':return sqrt(a);
  case 'abs':return scalar(Math.abs(n),a.r?rational(ABS(a.r.n),a.r.d):null);
  case 'sin':v=sin;break;
  case 'cos':v=cos;break;
  case 'tan':if(cos===0)throw Error('Tangent is undefined here');v=sin/cos;break;
  case 'sec':if(cos===0)throw Error('Secant is undefined here');v=1/cos;break;
  case 'csc':if(sin===0)throw Error('Cosecant is undefined here');v=1/sin;break;
  case 'cot':if(sin===0)throw Error('Cotangent is undefined here');v=cos/sin;break;
  case 'asin':case 'acos':if(n<-1||n>1)throw Error(name+' requires a value from −1 to 1');v=inverse(Math[name](n));break;
  case 'atan':v=inverse(Math.atan(n));break;
  case 'sinh':case 'cosh':case 'tanh':v=Math[name](n);break;
  case 'ln':case 'log':case 'log10':if(n<=0)throw Error('Logarithm requires a positive value');v=name==='ln'?Math.log(n):Math.log10(n);break;
  case 'exp':v=Math.exp(n);break;
  case 'cbrt':v=Math.cbrt(n);break;
  case 'floor':case 'ceil':case 'round':return literal(String(Math[name](n)));
  default:throw Error('Unknown function '+name);
 }
 return scalar(v);
}
function tokenize(source){
 if(typeof source!=='string'||source.length>MAX_INPUT)throw Error('Expression is too long');
 const s=source.trim().replace(/[−–]/g,'-').replace(/[×·⋅]/g,'*').replace(/[÷⁄]/g,'/').replace(/π/g,' pi ').replace(/√/g,' sqrt ').replace(/²/g,'^2').replace(/³/g,'^3').replace(/⁻¹/g,'^-1');
 if(!s)throw Error('Enter an expression');
 const out=[];let i=0;
 while(i<s.length){
  if(/\s/.test(s[i])){i++;continue}
  if(/[0-9.]/.test(s[i])){
   const m=s.slice(i).match(/^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/);
   if(!m)throw Error('Invalid number');
   out.push({type:'num',s:m[0]});i+=m[0].length;
  }else if(/[a-zA-Z]/.test(s[i])){
   // Longer known names before shorter variants. "2pi" and "2sin(30)"
   // naturally become implicit multiplication.
   const m=s.slice(i).match(/^(?:log10|[a-z]+)/i);
   out.push({type:'id',s:m[0].toLowerCase()});i+=m[0].length;
  }else if('+-*/^()!%'.includes(s[i])){
   out.push({type:s[i],s:s[i]});i++;
  }else throw Error('Unsupported symbol: '+s[i]);
  if(out.length>MAX_TOKENS)throw Error('Too many terms');
 }
 // Disallow accidentally juxtaposed numbers (including malformed decimals).
 for(let k=1;k<out.length;k++)if(out[k-1].type==='num'&&out[k].type==='num')throw Error('Missing operator between numbers');
 out.push({type:'end',s:''});return out;
}
function parse(expression,options){
 const tokens=tokenize(expression);let p=0,depth=0;
 const degrees=options.degrees!==false;
 const peek=()=>tokens[p].type;
 const take=type=>{if(peek()!==type)return false;p++;return true};
 const required=type=>{if(!take(type))throw Error('Expected '+(type===')'?'closing parenthesis':type))};
 const guard=fn=>{if(++depth>MAX_DEPTH)throw Error('Expression is nested too deeply');try{return fn()}finally{depth--}};
 function primary(){
  if(take('(')){const a=guard(sum);required(')');return a}
  if(peek()==='num')return literal(tokens[p++].s);
  if(peek()==='id'){
   const id=tokens[p++].s;
   if(id==='pi')return scalar(Math.PI);
   if(id==='e')return scalar(Math.E);
   if(id==='ans')return answerScalar(options.ans);
   if(!FUNCTION_NAMES.has(id))throw Error('Unknown name: '+id);
   let arg;
   if(take('(')){arg=guard(sum);required(')')}
   else if(id==='sqrt'||id==='cbrt')arg=guard(primary);
   else throw Error(id+' needs parentheses');
   return scientific(id,arg,degrees);
  }
  throw Error('Expected a number or expression');
 }
 function postfix(){let a=primary();while(true){if(take('!'))a=factorial(a);else if(take('%'))a=binary('/',a,literal('100'));else return a}}
 function power(){const a=postfix();return take('^')?binary('^',a,guard(unary)):a}
 function unary(){if(take('+'))return guard(unary);if(take('-'))return negate(guard(unary));return power()}
 function product(){
  let a=unary();
  while(true){
   if(take('*'))a=binary('*',a,unary());
   else if(take('/'))a=binary('/',a,unary());
   else if(peek()==='('||peek()==='id'||peek()==='num')a=binary('*',a,unary());
   else return a;
  }
 }
 function sum(){let a=product();while(true){if(take('+'))a=binary('+',a,product());else if(take('-'))a=binary('-',a,product());else return a}}
 const a=guard(sum);if(peek()!=='end')throw Error('Unexpected symbol: '+tokens[p].s);return a;
}
export function evaluateExpression(expression,options={}){return parse(expression,options).v}
function decimalText(n){
 // 15 significant figures avoids common binary rounding noise while retaining
 // substantially more digits than SAT student-produced answer fields need.
 if(n===0)return '0';
 const s=Number(n.toPrecision(15)).toString();
 return s;
}
function plainDecimal(s){
 const m=s.match(/^(-?)(\d+)(?:\.(\d+))?e([+-]?\d+)$/);
 if(!m)return s;
 const sign=m[1],whole=m[2],fraction=m[3]||'',digits=whole+fraction,pos=whole.length+Number(m[4]);
 const out=sign+(pos<=0?'0.'+'0'.repeat(-pos)+digits:pos>=digits.length?digits+'0'.repeat(pos-digits.length):digits.slice(0,pos)+'.'+digits.slice(pos));
 return out.length<=120?out:s;
}
export function calculate(expression,options={}){
 const a=parse(expression,options),text=decimalText(a.v);
 let fraction=null,exact=null;
 if(a.r){const s=String(a.r.n)+(a.r.d!==1n?'/'+String(a.r.d):'');if(s.length<=120){exact=s;if(a.r.d!==1n)fraction=s}}
 // Preserve exact rational/integer arithmetic on answer insertion; use a plain
 // decimal for scientific results when it fits the calculator input bound.
 return {value:a.v,text,fraction,insert:exact||plainDecimal(text)};
}

// UI independent of practice state. All text uses textContent (including history).
const STORAGE_KEY='sat-math-scientific-calculator-v1',HISTORY_LIMIT=30;
function loadState(){
 const defaults={expression:'',degrees:true,history:[],ans:0};
 try{
  const parsed=JSON.parse(localStorage.getItem(STORAGE_KEY)||'null');
  if(!parsed||typeof parsed!=='object')return defaults;
  const history=Array.isArray(parsed.history)?parsed.history.filter(h=>h&&typeof h.expression==='string'&&h.expression.length<=MAX_INPUT&&h.result&&typeof h.result.insert==='string'&&h.result.insert.length<=120&&typeof h.result.text==='string'&&h.result.text.length<=120&&Number.isFinite(h.result.value)).slice(0,HISTORY_LIMIT):[];
  const savedAns=parsed.ans&&Number.isFinite(parsed.ans.value)&&typeof parsed.ans.insert==='string'&&parsed.ans.insert.length<=120?parsed.ans:history[0]?.result||0;
  return {expression:typeof parsed.expression==='string'?parsed.expression.slice(0,MAX_INPUT):'',degrees:parsed.degrees!==false,history,ans:savedAns};
 }catch{return defaults}
}
function make(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e}
export function createCalculator({container,onInsert=()=>{},onClose=()=>{},notify=()=>{}}={}){
 if(!container)throw Error('Calculator requires a container');
 const state=loadState();
 let last=null,lastExpression=null,open=false,sci=false,showHistory=false;
 const panel=make('section','sat-calc');panel.hidden=true;panel.setAttribute('aria-label','Scientific calculator');
 const top=make('div','sat-calc-head');
 const heading=make('h3','','calculator'),actions=make('div','sat-calc-head-actions');
 const mode=make('button','sat-calc-mini',state.degrees?'deg':'rad');mode.type='button';mode.setAttribute('aria-label','Switch angle mode');mode.title='Trigonometry angle units';
 const closeBtn=make('button','sat-calc-mini','×');closeBtn.type='button';closeBtn.setAttribute('aria-label','Close calculator');
 actions.append(mode,closeBtn);top.append(heading,actions);
 const input=make('input','sat-calc-input');input.type='text';input.autocomplete='off';input.spellcheck=false;input.maxLength=MAX_INPUT;input.placeholder='Enter a calculation';input.setAttribute('aria-label','Calculator expression');input.value=state.expression;try{input.setSelectionRange(input.value.length,input.value.length)}catch{}
 const output=make('div','sat-calc-output');output.setAttribute('aria-live','polite');output.setAttribute('role','status');
 const resultText=make('strong','','—'),fractionText=make('span','sat-calc-fraction');output.append(resultText,fractionText);
 const utility=make('div','sat-calc-utility');
 const sciToggle=make('button','sat-calc-mini','scientific');sciToggle.type='button';sciToggle.setAttribute('aria-expanded','false');
 const historyToggle=make('button','sat-calc-mini','history');historyToggle.type='button';historyToggle.setAttribute('aria-expanded','false');
 const insertBtn=make('button','sat-calc-insert','use answer');insertBtn.type='button';insertBtn.title='Insert result into numeric answer';insertBtn.disabled=true;
 utility.append(sciToggle,historyToggle,insertBtn);
 const sciPad=make('div','sat-calc-grid sat-calc-scientific');sciPad.hidden=true;
 const keypad=make('div','sat-calc-grid');
 const historyView=make('div','sat-calc-history');historyView.hidden=true;
 panel.append(top,input,output,utility,sciPad,keypad,historyView);container.append(panel);
 function save(){try{localStorage.setItem(STORAGE_KEY,JSON.stringify(state))}catch{}}
 function setResult(res){
  last=res;lastExpression=state.expression;resultText.textContent=res.text;fractionText.textContent=res.fraction?'exact: '+res.fraction:'';
  output.classList.remove('is-error');insertBtn.disabled=false;
 }
 function clearResult(){last=null;lastExpression=null;resultText.textContent='—';fractionText.textContent='';output.classList.remove('is-error');insertBtn.disabled=true}
 function fail(err){last=null;lastExpression=null;resultText.textContent=err?.message||'Invalid expression';fractionText.textContent='';output.classList.add('is-error');insertBtn.disabled=true}
 function renderHistory(){
  historyView.replaceChildren();
  if(!state.history.length){historyView.append(make('p','sat-calc-empty','No calculations yet.'));return}
  const clear=make('button','sat-calc-mini sat-calc-history-clear','clear history');clear.type='button';clear.addEventListener('click',()=>{state.history=[];save();renderHistory()});historyView.append(clear);
  state.history.forEach(h=>{
   const row=make('button','sat-calc-history-row');row.type='button';
   row.append(make('span','sat-calc-history-expr',h.expression),make('strong','',h.result.fraction||h.result.text));
   row.title='Recall calculation';row.addEventListener('click',()=>{
    state.expression=h.expression;input.value=h.expression;try{input.setSelectionRange(input.value.length,input.value.length)}catch{}state.degrees=h.degrees!==false;mode.textContent=state.degrees?'deg':'rad';setResult(h.result);save();
   });historyView.append(row);
  });
 }
 function calculateNow(){
  state.expression=input.value;
  try{
   const res=calculate(state.expression,{degrees:state.degrees,ans:state.ans});
   const newest=state.history[0];
   if(!newest||newest.expression!==state.expression||newest.degrees!==state.degrees||newest.result.insert!==res.insert){
    state.history.unshift({expression:state.expression,degrees:state.degrees,result:res});state.history=state.history.slice(0,HISTORY_LIMIT);
   }
   state.ans=res;setResult(res);save();if(showHistory)renderHistory();return res;
  }catch(err){fail(err);save();return null}
 }
 function changeExpression(newValue,pos){
  input.value=newValue.slice(0,MAX_INPUT);state.expression=input.value;
  try{input.setSelectionRange(pos,pos)}catch{}
  clearResult();save();
 }
 function put(s){
  const start=input.selectionStart??input.value.length,end=input.selectionEnd??start;
  changeExpression(input.value.slice(0,start)+s+input.value.slice(end),start+s.length);
 }
 function keyAction(key){
  if(key==='AC'){changeExpression('',0);return}
  if(key==='DEL'){
   const start=input.selectionStart??input.value.length,end=input.selectionEnd??start;
   const from=start===end?Math.max(0,start-1):start;
   changeExpression(input.value.slice(0,from)+input.value.slice(end),from);return;
  }
  if(key==='='){calculateNow();return}
  if(key==='RECIP'){
   if(input.value.trim())changeExpression('1/('+input.value+')',input.value.length+4);
   else put('1/(');return;
  }
  put(key)
 }
 function addKeys(target,keys){
  keys.forEach(([label,key,aria,style])=>{
   const b=make('button','sat-calc-key'+(style?' '+style:''),label);b.type='button';
   if(aria)b.setAttribute('aria-label',aria);
   // Keep the expression cursor when tapping keys; never steal focus from a
   // physical keyboard user. Prevent touch/pointer bubbling into pivot gestures.
   b.addEventListener('mousedown',e=>e.preventDefault());
   b.addEventListener('click',()=>keyAction(key));target.append(b);
  });
 }
 addKeys(keypad,[
  ['AC','AC','Clear expression','is-control'],['⌫','DEL','Backspace','is-control'],['(','(','Open parenthesis','is-op'],[')',')','Close parenthesis','is-op'],['÷','÷','Divide','is-op'],
  ['7','7'],['8','8'],['9','9'],['×','×','Multiply','is-op'],['xʸ','^','Power','is-op'],
  ['4','4'],['5','5'],['6','6'],['−','−','Minus','is-op'],['√','sqrt(','Square root','is-op'],
  ['1','1'],['2','2'],['3','3'],['+','+','Plus','is-op'],['π','π','Pi','is-op'],
  ['0','0'],['.','.','Decimal point'],['Ans','Ans','Previous answer'],['=','=','Calculate','is-equals'],['e','e','Euler number','is-op']
 ]);
 addKeys(sciPad,[
  ['sin','sin('],['cos','cos('],['tan','tan('],['log','log('],['ln','ln('],
  ['asin','asin('],['acos','acos('],['atan','atan('],['abs','abs('],['exp','exp('],
  ['x!','!','Factorial'],['x²','^2','Square'],['∛','cbrt(','Cube root'],['1/x','RECIP','Reciprocal'],['%','%','Percent']
 ]);
 mode.addEventListener('click',()=>{state.degrees=!state.degrees;mode.textContent=state.degrees?'deg':'rad';clearResult();save()});
 closeBtn.addEventListener('click',()=>close());
 sciToggle.addEventListener('click',()=>{sci=!sci;sciPad.hidden=!sci;sciToggle.setAttribute('aria-expanded',String(sci))});
 historyToggle.addEventListener('click',()=>{showHistory=!showHistory;historyView.hidden=!showHistory;historyToggle.setAttribute('aria-expanded',String(showHistory));if(showHistory)renderHistory()});
 input.addEventListener('input',()=>{state.expression=input.value;clearResult();save()});
 panel.addEventListener('keydown',e=>{
  e.stopPropagation();
  if(e.key==='Escape'){e.preventDefault();close()}
  else if(e.key==='Enter'&&e.target===input){e.preventDefault();calculateNow()}
 });
 for(const name of ['touchstart','touchmove','touchend','pointerdown','pointermove','pointerup'])panel.addEventListener(name,e=>e.stopPropagation(),{passive:true});
 insertBtn.addEventListener('click',()=>{
  const res=lastExpression===input.value?last:calculateNow();
  if(!res)return;
  if(onInsert(res.insert)===false){notify('Use a numeric-answer question to insert this result.');return}notify('Calculator result inserted');close();
 });
 function openPanel(){if(open)return;open=true;panel.hidden=false;if(input.value!==state.expression){input.value=state.expression;try{input.setSelectionRange(input.value.length,input.value.length)}catch{}}if(last)setResult(last);else if(state.history[0]?.expression===state.expression&&state.history[0]?.degrees===state.degrees)setResult(state.history[0].result)}
 function close(){if(!open)return;open=false;panel.hidden=true;save();onClose()}
 return {open:openPanel,close,isOpen:()=>open,destroy(){open=false;save();panel.remove()},calculate:calculateNow,getState:()=>({...state,history:[...state.history]})};
}
