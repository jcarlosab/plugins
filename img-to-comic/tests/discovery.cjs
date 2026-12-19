const vm=require('node:vm'),assert=require('node:assert/strict');
 const mk=({src='',currentSrc=src,w=0,h=w,complete=true,dataset={}}={})=>({src,currentSrc,naturalWidth:w,naturalHeight:h,complete,dataset,getAttribute:n=>n==='src'?src:null});
const run=(code,images)=>Array.from(vm.runInNewContext(code,{URL,document:{baseURI:'https://example.test/comic/',images}}));
const images=[mk({src:'thumb.jpg',currentSrc:'full.jpg',w:800,dataset:{src:'stale.jpg'}}),mk({src:'pixel.gif',w:1,dataset:{lazySrc:'page2.png'}}),mk({src:'data:image/svg+xml,%3Csvg%3E',w:200,dataset:{original:'page3.png'}}),mk({src:'native.jpg',complete:false}),mk({src:'full.jpg',w:800}),mk({src:'icon.png',w:32}),mk(),mk({src:'javascript:alert(1)'})];
const expected=['full.jpg','page2.png','page3.png','native.jpg'].map(x=>'https://example.test/comic/'+x);
const {readFileSync}=require('node:fs')
const {join}=require('node:path')
const patched=readFileSync(join(__dirname,'..','content.js'),'utf8')
assert.deepEqual(run(patched,images),expected)
assert.deepEqual(run(patched,[mk({src:'page.png',w:600,dataset:{src:'   '}})]),['https://example.test/comic/page.png'])
console.log('PASS ImgToComic discovery fixtures')
