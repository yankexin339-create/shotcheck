'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const api=require('../checker.js');
class Element {
 constructor(tag){this.tagName=tag;this.children=[];this.parent=null;this.dataset={};this.value='';this._text='';this.events={};}
 get textContent(){return this._text+this.children.map(c=>c.textContent).join('');}
 set textContent(v){this._text=String(v);this.children=[];}
 append(...items){for(const item of items){const e=typeof item==='string'?Object.assign(new Element('#text'),{textContent:item}):item;e.parent=this;this.children.push(e);}}
 replaceChildren(){this._text='';this.children=[];}
 setAttribute(){}
 addEventListener(k,f){this.events[k]=f;}
 remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this);}
 querySelector(q){const m=/\[data-key="([^"]+)"\]/.exec(q);if(m&&this.dataset.key===m[1])return this;for(const c of this.children){const x=c.querySelector(q);if(x)return x;}return null;}
 click(){return this.onclick?.();}
}
function boot(){
 const ids=Object.fromEntries(['rows','summary','issues','status','example','add','check','report','export','import','upload'].map(id=>[id,new Element(id)]));
 const blobs=[];const downloads=[];
 const document={getElementById:id=>ids[id],createElement(tag){const e=new Element(tag);if(tag==='a')e.onclick=()=>downloads.push({name:e.download,url:e.href});return e;},createTextNode:t=>Object.assign(new Element('#text'),{textContent:t}),body:new Element('body')};
 const ctx=vm.createContext({ShotCheck:api,document,Blob,URL:{createObjectURL(b){blobs.push(b);return 'blob:'+blobs.length;},revokeObjectURL(){}},confirm:()=>true,setTimeout:f=>f()});
 vm.runInContext(readFileSync(path.join(__dirname,'../app.js'),'utf8'),ctx);
 const set=(i,k,v)=>{const el=ids.rows.children[i].querySelector('[data-key="'+k+'"]');el.value=v;el.events.input();};
 return{ids,set,downloads,blobs};
}
test('UI simulation displays seeded warnings and clears results on edit',()=>{
 const {ids,set}=boot();assert.equal(ids.rows.children.length,4);assert.equal(ids.issues.children.length,3);assert.match(ids.issues.textContent,/TIME_OVERLAP/);
 set(1,'actors','阿禾=画左');set(1,'props','信封=未拆');set(2,'actors','阿禾=画左');set(2,'props','信封=未拆');set(2,'start','8');
 ids.check.click();assert.match(ids.issues.textContent,/未发现/);
});
test('UI simulation can export both files and preserve edits',async()=>{
 const {ids,downloads,blobs,set}=boot();set(2,'start','8');ids.export.click();ids.report.click();
 assert.deepEqual(downloads.map(x=>x.name),['shots.json','shotcheck-report.json']);
 assert.equal(JSON.parse(await blobs[0].text()).shots[2].start,8);
 assert.equal(JSON.parse(await blobs[1].text()).issues.length,2);
});
test('UI simulation import clean example, add and remove a row',async()=>{
 const {ids}=boot();const src=readFileSync(path.join(__dirname,'../examples/resolved.json'),'utf8');
 await ids.upload.onchange({target:{files:[{size:src.length,text:async()=>src}],value:'x'}});
 assert.match(ids.issues.textContent,/未发现/);ids.add.click();assert.equal(ids.rows.children.length,5);ids.rows.children[4].children.at(-1).children[0].click();assert.equal(ids.rows.children.length,4);
});
test('UI simulation rejects malformed state and leaves previous data on invalid import',async()=>{
 const {ids,set}=boot();set(1,'actors','broken');ids.check.click();assert.match(ids.status.textContent,/第 2 行/);
 await ids.upload.onchange({target:{files:[{size:1,text:async()=>'{'}],value:'x'}});
 assert.match(ids.status.textContent,/导入失败/);assert.equal(ids.rows.children.length,4);
});
