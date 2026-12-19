const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(process.argv[2]||__dirname+'/../content.js','utf8');
function node(){return {style:{},append(){}, remove(){}, setAttribute(){}, cloneNode(){return node()}, firstElementChild:{setAttribute(){}}}}
function css(selectorText){
 let color='rgb(0, 130, 70)', priority='important';
 return {selectorText,style:{cssText:'color:rgb(0, 130, 70)',*[Symbol.iterator](){yield 'color'}, getPropertyValue:()=>color,getPropertyPriority:()=>priority,setProperty(prop,v,p){assert.equal(prop,'color');color=v;priority=p;}}};
}
const ordinary=css('.ordinary'), favorite=css('.v-slot-favorites .v-icon'), header=css('.header .untouched');
const key='https://example.test/.magnolia/admincentral';
let trigger, warnings=[];
const style=node(), document={createElement:()=>style,createElementNS:node,querySelectorAll:()=>[],querySelector:()=>true,body:node(),head:node(),addEventListener(){},styleSheets:[{href:key+'/VAADIN/themes/resurface/styles.css',cssRules:[ordinary,favorite,header]}]};
vm.runInNewContext(source,{document,location:{origin:'https://example.test',pathname:'/.magnolia/admincentral'},crypto:{getRandomValues:()=>[42]},chrome:{storage:{local:{get:async()=>({}),onChanged:{addListener:fn=>trigger=fn}}},runtime:{onMessage:{addListener(){}}}},console:{warn:(...x)=>warnings.push(x)}});
const color=r=>r.style.getPropertyValue('color');
trigger({[key]:{newValue:{color:'#394dca',dark:false}}});
assert.notEqual(color(ordinary),'rgb(0, 130, 70)');
assert.equal(color(header),'rgb(0, 130, 70)');
assert.equal(color(favorite),'rgb(0, 130, 70)'); // favorites use scoped overrides, not a header rewrite
assert.match(style.textContent,/\.popupContent \.favourite-config \{background-color:/);
assert.match(style.textContent,/slot-favorites[^\n]+:focus-visible/);
assert.match(style.textContent,/favourite-config-container[^\n]+\.selected/);
const light=style.textContent;
trigger({[key]:{newValue:{color:'#394dca',dark:true}}});
assert.notEqual(style.textContent,light);
trigger({[key]:{newValue:null}});
assert.equal(color(ordinary),'rgb(0, 130, 70)');
assert.equal(ordinary.style.getPropertyPriority('color'),'important');
assert.deepEqual(warnings,[]);
console.log('PASS: recolor/reset, priority, untouched header, scoped light/dark Favorites CSS');
