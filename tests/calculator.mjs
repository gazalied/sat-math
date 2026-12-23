import assert from 'node:assert/strict';
import {evaluateExpression, calculate} from '../dist/calculator.mjs';
let checks=0;
function exact(expr,value,options={}){
 const n=evaluateExpression(expr,options);
 assert.equal(n,value,expr);checks++;
}
function near(expr,value,options={}){
 const n=evaluateExpression(expr,options);
 assert.ok(Math.abs(n-value)<=1e-11*Math.max(1,Math.abs(value)),expr+' got '+n+' expected '+value);checks++;
}
function fraction(expr,value,options={}){const r=calculate(expr,options);assert.equal(r.insert,value,expr);checks++}
function bad(expr){assert.throws(()=>evaluateExpression(expr),Error,expr);checks++}
exact('2+3*4',14);exact('(2+3)*4',20);exact('10/2+7',12);exact('10−3−2',5);exact('16÷4×3',12);
exact('-2^2',-4);exact('(-2)^2',4);exact('2^-3',.125);exact('2^3^2',512);exact('2^(-2^2)',.0625);
exact('--3',3);exact('2+-3',-1);exact('2(3+4)',14);exact('(2+3)(4-1)',15);exact('3sqrt(16)',12);
exact('3√4',6);exact('√(81/16)',2.25);exact('sqrt(0)',0);exact('2²+3³',31);
exact('3!',6);exact('0!',1);exact('3!^2',36);exact('5%*240',12);exact('abs(-8)',8);
exact('floor(-3.3)',-4);exact('ceil(-3.3)',-3);exact('round(3.8)',4);exact('cbrt(27)',3);
exact('(-8)^(1/3)',-2);exact('(-8)^(2/3)',4);exact('0.5e2+1e-2',50.01);exact('.5+1.',1.5);
fraction('1/2+1/3','5/6');fraction('0.1+0.2','3/10');fraction('1.25/3.75','1/3');fraction('(-2/3)^3','-8/27');
fraction('sqrt(9/16)','3/4');fraction('25^(1/2)','5');fraction('(2/3)^-3','27/8');fraction('Ans+1/6','1/2',{ans:'1/3'});
fraction('Ans*3','1',{ans:calculate('1/3')});fraction('12345678901234567890+1','12345678901234567891');
fraction('exp(ln(0.000000001))','0.000000001');
near('sin(30)',0.5);near('cos(60)',0.5);near('tan(45)',1);near('asin(.5)',30);near('acos(.5)',60);near('atan(1)',45);
near('sin(pi/2)',1,{degrees:false});near('cos(π)',-1,{degrees:false});near('atan(1)',Math.PI/4,{degrees:false});
near('sec(60)',2);near('csc(30)',2);near('cot(45)',1);near('ln(e)',1);near('log(1000)',3);near('log10(1000)',3);
near('2π',2*Math.PI);near('exp(2)',Math.exp(2));near('sinh(1)',Math.sinh(1));near('cosh(1)',Math.cosh(1));near('tanh(1)',Math.tanh(1));
near('sqrt(2)',Math.SQRT2);near('3.2e-3*2',.0064);near('2e',2*Math.E);
for(const expr of ['','..3','1..2','4 5','2/0','0/0','0^0','0^-2','sqrt(-1)','ln(0)','log(-2)','asin(2)','acos(-2)','tan(90)','sec(90)','csc(0)','cot(180)','(-2)^(1/2)','171!','(-3)!','2.5!','2^1024','1e999','3+','(3+4','3+4)','sin','sin30','window.alert(1)','constructor(1)','Math.sin(1)','2;3','1,000','undefined','NaN','Infinity','fetch("x")','1 + {}', '('.repeat(100)+'1'+')'.repeat(100), '1'.repeat(501)])bad(expr);
for(let a=-15;a<=15;a++)for(let b=1;b<=17;b++){
 // Exact rational calculations and independent integer identity.
 const result=calculate('('+a+'/'+b+')*'+b+'-('+a+')');
 assert.equal(result.insert,'0');checks++;
 near('sqrt('+b*b+')+'+a,b+a);
 near('('+a+'+'+b+')^2',Math.pow(a+b,2));
 near('sin('+a*b+')',Math.sin((a*b%360)*Math.PI/180));
}
console.log('PASS calculator: '+checks+' parser, exact rational, arithmetic, scientific/trig, domain and injection guard checks');

// A deliberately tiny DOM double verifies the local UI state machine without
// pretending to prove physical browser touch behavior.
const {createCalculator}=await import('../dist/calculator.mjs');
class Element {
 constructor(tag){this.tagName=tag;this.children=[];this.listeners=new Map();this.attrs=new Map();this.hidden=false;this.disabled=false;this.textContent='';this.value='';this.selectionStart=0;this.selectionEnd=0;this.className='';this.classList={add:()=>{},remove:()=>{}}}
 append(...nodes){this.children.push(...nodes)}
 replaceChildren(...nodes){this.children=nodes}
 setAttribute(name,value){this.attrs.set(name,value)}
 setSelectionRange(a,b){this.selectionStart=a;this.selectionEnd=b}
 addEventListener(type,func){const arr=this.listeners.get(type)||[];arr.push(func);this.listeners.set(type,arr)}
 fire(type,extra={}){for(const fn of this.listeners.get(type)||[])fn({target:this,key:'',stopPropagation(){},preventDefault(){},...extra})}
 remove(){this.removed=true}
}
const memory=new Map();
globalThis.document={createElement:t=>new Element(t)};
globalThis.localStorage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)};
const find=(n,p)=>p(n)?n:n.children.map(c=>find(c,p)).find(Boolean);
const byLabel=(n,s)=>find(n,e=>e.textContent===s&&e.tagName==='button');
const container=new Element('div');
let inserted=[],closeCount=0,msg=[];
const ctl=createCalculator({container,onInsert:r=>inserted.push(r),onClose:()=>closeCount++,notify:m=>msg.push(m)});
assert.equal(ctl.isOpen(),false);
ctl.open();
const panel=container.children[0],input=find(panel,e=>e.tagName==='input');
assert.equal(panel.hidden,false);
for(const k of ['1','÷','3','='])byLabel(panel,k).fire('click');
assert.equal(ctl.getState().ans.insert,'1/3');
assert.equal(byLabel(panel,'use answer').disabled,false);
ctl.close();assert.equal(closeCount,1);
ctl.open();assert.equal(input.value,'1÷3');
assert.equal(byLabel(panel,'use answer').disabled,false);
byLabel(panel,'use answer').fire('click');
assert.deepEqual(inserted,['1/3']);
assert.equal(ctl.isOpen(),false);
ctl.destroy();
const another=new Element('div'),ctl2=createCalculator({container:another,onInsert:()=>false,notify:m=>msg.push(m)});
ctl2.open();const panel2=another.children[0];
assert.equal(ctl2.getState().expression,'1÷3');
assert.equal(ctl2.getState().history[0].result.insert,'1/3');
byLabel(panel2,'use answer').fire('click');
assert.equal(ctl2.isOpen(),true);
assert.match(msg.at(-1),/numeric-answer/);
byLabel(panel2,'AC').fire('click');
assert.equal(ctl2.getState().expression,'');
byLabel(panel2,'scientific').fire('click');
assert.equal(find(panel2,e=>e.className.includes('sat-calc-scientific')).hidden,false);
byLabel(panel2,'history').fire('click');
assert.equal(find(panel2,e=>e.className==='sat-calc-history').hidden,false);
assert.equal(byLabel(panel2,'clear history')!==undefined,true);
byLabel(panel2,'clear history').fire('click');
assert.equal(ctl2.getState().history.length,0);
console.log('PASS calculator UI state: keyboard-ready keypad sequence, history, close/open, load persistence, answer insertion/rejection, scientific controls');
