// Independent original supplemental templates: skill 6–8. Integers only for
// generation; exact rational arithmetic for numerical solutions.
const gcd=(a,b)=>b?gcd(b,a%b):Math.abs(a);
const f=(a,b=1)=>{if(b<0){a=-a;b=-b}const g=gcd(a,b)||1;return b/g===1?String(a/g):a/g+'/'+b/g;};
const n=(prompt,answer,solution,wrong,extra={})=>({prompt,answer:String(answer),solution,wrong:wrong.map(String),numeric:true,...extra});
const m=(prompt,answer,solution,wrong,extra={})=>({prompt,answer,solution,wrong,numeric:false,...extra});
const T=(id,difficulty,make)=>({id,difficulty,make});
export const templates={
6:[
T('adv6-power-quotient',1,r=>{const a=r(2,5),b=r(2,4),c=r(1,b-1),e=a*b-c;
return m(`For x ≠ 0, which expression is equivalent to (x^${a})^${b}/x^${c}?`,`x^${e}`,[`Multiply exponents in the numerator: x^${a*b}.`,`A quotient of powers with the same nonzero base subtracts exponents: ${a*b} − ${c} = ${e}.`],[...new Set([`x^${a*b+c}`,`x^${a+b+c}`,`x^${e+1}`,`x^${e+2}`,`x^${e+3}`])].filter(v=>v!==`x^${e}`).slice(0,3));}),
T('adv6-perfect-square',1,r=>{const a=r(2,9);
return m(`Which expression is equivalent to x² − ${2*a}x + ${a*a}?`,`(x − ${a})²`,[`The constant ${a*a} is ${a}², while the middle term is −2(${a})x.`,`Use the identity (x − a)² = x² − 2ax + a².`],[`(x + ${a})²`,`(x − ${2*a})²`,`x² − ${a*a}`]);}),
T('adv6-radical-structure',2,r=>{const a=r(2,7),b=[2,3,5,7][r(0,3)],c=r(2,5);
return n(`For positive x, √(${a*a*b}x^${2*c}) = k·x^${c}√${b}. What is k?`,a,[`Separate the radicand into a perfect square and a remaining factor: (${a}x^${c})²·${b}.`,`Because x > 0, its square root is ${a}x^${c}√${b}. Therefore k = ${a}.`],[a*a,a+1,a*a+a+b]);}),
T('adv6-denominator-add',2,r=>{const a=r(2,7),b=r(2,8),d=a+b,c=r(2,d-1);
return m(`For x ≠ 0, which expression is equivalent to ${a}/x + ${b}/x + ${c}/x²?`,`(${d}x + ${c})/x²`,[`A common denominator is x². Rewrite the first two numerators as ${a}x and ${b}x.`,`Combine numerators: ${d}x + ${c}.`],[`(${d+c}x)/x²`,`(${d} + ${c}x)/x²`,`(${d}x + ${c})/x³`]);}),
T('adv6-coefficient-identity',3,r=>{const a=r(2,8),b=r(3,9),c=r(2,7);
return n(`The expressions (x + ${a})(x + ${c}) + ${b}x and x² + px + ${a*c} are identical for every real x. What is p?`,a+c+b,[`Expand (x + ${a})(x + ${c}) to x² + ${a+c}x + ${a*c}.`,`Adding ${b}x gives the x coefficient ${a+c+b}.`,`An identity has matching coefficients, so p = ${a+c+b}.`],[a*c+b,a+c,a+c-b].map(v=>v===a+c+b?a+c+b+1:v));}),
T('adv6-hidden-factor',3,r=>{const a=r(2,7),b=r(2,8),c=r(2,5);
return n(`The polynomial x³ + ${b}x² − ${a*a}x − ${a*a*b} can be expressed as (x − ${a})(x + ${a})(x + k). What is the value of k?`,b,[`Group: x²(x + ${b}) − ${a*a}(x + ${b}).`,`Factor the shared (x + ${b}), then factor the difference of squares.`,`The result is (x − ${a})(x + ${a})(x + ${b}), so k = ${b}.`],[a+b,b+1,-b]);}),
T('adv6-square-shift-identity',3,r=>{const a=r(2,7),h=r(2,8),k=r(2,8),b=2*a*h,c=a*h*h+k;
return n(`The expression ${a}x² − ${b}x + ${c} is equivalent to ${a}(x − h)² + k for all x. What is the value of h + k?`,h+k,[`Expand the proposed form: ${a}x² − 2·${a}hx + ${a}h² + k.`,`Match the x coefficient: 2·${a}h = ${b}, so h = ${h}.`,`Match constants: k = ${c} − ${a}·${h}² = ${k}. Therefore h + k = ${h+k}.`],[h+k+1,h+k-1,h*k+h+k]);})
],
7:[
T('adv7-absolute-distance',1,r=>{const a=r(2,9),b=r(2,8);
return n(`What is the sum of the two real solutions to |x − ${a}| = ${b}?`,2*a,[`The two solutions are ${a} + ${b} and ${a} − ${b}.`,`Their sum is 2·${a} = ${2*a}.`],[a,2*a+b,2*a+b+1]);}),
T('adv7-square-root',1,r=>{const a=r(2,9),b=r(2,10);
return n(`If √(x + ${b}) = ${a}, what is x?`,a*a-b,[`Square both sides: x + ${b} = ${a*a}.`,`Subtract ${b}: x = ${a*a-b}. This gives a nonnegative radicand and satisfies the original equation.`],[a*a+b,a-b,a*a-b+1]);}),
T('adv7-extraneous-radical',2,r=>{const a=r(2,6),b=a+r(1,4),k=b-a,c=a*b;
return n(`How many real solutions does √(${k}x + ${c}) = x have?`,1,[`The right side must be nonnegative. Square both sides: x² − ${k}x − ${c} = 0.`,`Factor as (x + ${a})(x − ${b}).`,`The root −${a} cannot equal a nonnegative square root. The root ${b} satisfies the original equation, so there is exactly one real solution.`],[0,2,3]);}),
T('adv7-rational-exclusion',2,r=>{const a=r(2,8),b=a+r(2,5),c=a+b;
return n(`For real x ≠ ${a}, solve (x² − ${c}x + ${a*b})/(x − ${a}) = 0. What is x?`,b,[`Factor the numerator: (x − ${a})(x − ${b}).`,`Because x ≠ ${a}, cancel x − ${a}. The resulting equation is x − ${b} = 0.`,`x = ${b}; the excluded value ${a} is not a solution.`],[a,c,-b]);}),
T('adv7-tangent-discriminant',3,r=>{const a=r(2,9),b=r(2,8);
return n(`For what value of k does x² − ${2*a}x + k = ${b} have exactly one distinct real solution?`,a*a+b,[`Write x² − ${2*a}x + (k − ${b}) = 0.`,`Exactly one real solution requires discriminant zero: (${2*a})² − 4(k − ${b}) = 0.`,`k = ${a*a} + ${b} = ${a*a+b}.`],[a*a,a*a-b,a*a+b+1]);}),
T('adv7-root-sum-product',3,r=>{const a=r(2,8),b=r(2,9),c=a+b;
return n(`The quadratic equation x² − ${c}x + ${a*b} = 0 has roots u and v. What is u² + v²?`,a*a+b*b,[`Vieta’s relations give u + v = ${c} and uv = ${a*b}.`,`Square the sum: (u + v)² = u² + 2uv + v².`,`u² + v² = ${c*c} − ${2*a*b} = ${a*a+b*b}.`],[c*c,a*b,a*a+b*b+1]);}),
T('adv7-line-parabola-intersections',3,r=>{const a=r(2,7),b=r(2,9);
return n(`The line y = ${2*a}x + k intersects the parabola y = x² + ${b} at exactly one point, whose y-coordinate is q. What is k + q?`,2*b,[`Set x² + ${b} = ${2*a}x + k. Exactly one intersection means (x − ${a})² = 0 after rearranging.`,`Thus k = ${b} − ${a*a} = ${b-a*a}. The intersection occurs at x = ${a}.`,`q = ${a*a} + ${b} = ${a*a+b}, so k + q = ${2*b}.`],[2*b+1,b-a*a,2*b+2]);})
],
8:[
T('adv8-decay-interpret',1,r=>{const a=r(2,8)*100,b=r(1,7)*10;
return n(`A battery’s stored energy is modeled by E(t) = ${a}·(${f(100-b,100)})^t, where t is measured in hours. By what percent does the modeled energy decrease each hour?`,b,[`The hourly multiplier is ${100-b}/100.`,`The decrease is 1 − ${100-b}/100 = ${b}/100, or ${b}%.`],[100-b===b?b+1:100-b,a,b+10]);}),
T('adv8-vertex-shift',1,r=>{const a=r(2,6),h=r(2,7),k=r(2,8);
return m(`The graph of f(x) = ${a}x² is translated ${h} units right and ${k} units down. Which function represents the translated graph?`,`g(x) = ${a}(x − ${h})² − ${k}`,[`A translation right replaces x with x − ${h}.`,`A translation down subtracts ${k} from the entire function.`],[`g(x) = ${a}(x + ${h})² − ${k}`,`g(x) = ${a}(x − ${h})² + ${k}`,`g(x) = ${a}x² − ${h} − ${k}`]);}),
T('adv8-table-quadratic',2,r=>{const a=r(2,7),b=r(2,7),c=r(2,9),q=x=>a*x*x+b*x+c;
return n('A quadratic function f is given by the table below. What is the coefficient of x² in f(x)?',a,[`First differences: ${q(1)-q(0)}, ${q(2)-q(1)}, ${q(3)-q(2)}.`,`Each second difference is ${2*a}.`,`For equally spaced integer inputs, the second difference is twice the coefficient of x², so a = ${a}.`],[2*a,2*a+1,2*a+2],{table:{headers:['x','f(x)'],rows:[0,1,2,3].map(x=>[String(x),String(q(x))])}});}),
T('adv8-exponential-from-table',2,r=>{const a=r(2,6),b=r(2,5);
return n('The exponential function g has the values shown in the table. What is g(0)?',a,[`For each increase of 1 in x, the output is multiplied by ${b}.`,`At x = 1, g(1) = ${a*b}. Divide by ${b} to go back one unit: g(0) = ${a}.`],[a*b,a*b*b,a+1],{table:{headers:['x','g(x)'],rows:[1,2,3].map(x=>[String(x),String(a*b**x)])}});}),
T('adv8-quadratic-vertex-recover',3,r=>{const a=r(2,5),h=r(2,6),k=r(2,8),d=r(2,4),x=h+d,y=a*d*d+k;
return n(`A quadratic function f has its minimum value ${k} at x = ${h}. The graph passes through (${x}, ${y}). What is f(0)?`,a*h*h+k,[`Vertex form is f(x) = A(x − ${h})² + ${k}.`,`Substitute the given point: ${y} = A·${d*d} + ${k}, giving A = ${a}.`,`Then f(0) = ${a}·${h*h} + ${k} = ${a*h*h+k}.`],[a*h*h,a*h*h+k+1,a*h*h+k+2]);}),
T('adv8-difference-quotient',3,r=>{const a=r(2,8),b=r(1,8),c=r(2,6),x=r(2,7),h=r(2,5),ans=a*(2*x+h)+b;
return n(`For f(x) = ${a}x² + ${b}x + ${c}, what is the average rate of change of f from x = ${x} to x = ${x+h}?`,ans,[`Compute [f(${x+h}) − f(${x})]/${h}.`,`Using the difference of squares gives ${a}·(${x+h} + ${x}) + ${b}.`,`The rate is ${ans}.`],[ans*h,ans-b,ans+1]);}),
T('adv8-exponential-reframe',3,r=>{const a=r(2,8),b=r(2,5),y=r(2,4),k=b**y;
return n(`A quantity is modeled by P(t) = ${a}·${k}^t, with t measured in periods of ${y} months. The equivalent monthly model is P(m) = ${a}·B^m, where m is months. What is B?`,b,[`One period contains ${y} months, so m = ${y}t.`,`Equating the models gives B^${y} = ${k}.`,`The positive monthly multiplier is ${b}, because ${b}^${y} = ${k}.`],[k,b+1,k+1]);})
]};
