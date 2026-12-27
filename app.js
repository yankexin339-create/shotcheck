'use strict';
const $=id=>document.getElementById(id);
const sample={shots:[
 {id:'S01',scene:'A01',start:0,end:4,transition:'reset',actors:{阿禾:'画左'},props:{信封:'未拆'},reason:'开场'},
 {id:'S02',scene:'A01',start:4,end:8,transition:'continue',actors:{阿禾:'画右'},props:{信封:'已拆'},reason:''},
 {id:'S03',scene:'A01',start:7.5,end:11,transition:'continue',actors:{阿禾:'画右'},props:{信封:'已拆'},reason:''},
 {id:'S04',scene:'A02',start:11,end:15,transition:'cut',actors:{阿禾:'画中'},props:{信封:'已拆'},reason:'切换到屋外'}
]};
function msg(s){$('status').textContent=s;}
function value(v){return typeof v==='string'?v:typeof v==='number'?String(v):'';}
function mapText(o){return o&&typeof o==='object'&&!Array.isArray(o)?Object.entries(o).map(([k,v])=>k+'='+v).join('\n'):'';}
function parseMap(text){
 const out=Object.create(null);
 for(const raw of text.split('\n')){
  if(!raw.trim())continue;const n=raw.indexOf('=');
  if(n<1||!raw.slice(n+1).trim())throw Error('人物/道具每行需填写“名称=状态”');
  const name=raw.slice(0,n).trim();if(!name||Object.hasOwn(out,name))throw Error('人物/道具名称不能为空或重复：'+name);
  out[name]=raw.slice(n+1).trim();
 }return out;
}
let dirty=false;
function invalidated(){dirty=true;$('summary').textContent='';$('issues').textContent='镜头表已修改，请重新运行检查。';}
function input(type,v,key,label){
 const el=document.createElement(type==='select'?'select':type==='textarea'?'textarea':'input');
 if(type==='select')for(const [val,title] of [['continue','连续'],['cut','剪切/场景跳转'],['reset','重置连续性']]){const op=document.createElement('option');op.value=val;op.textContent=title;el.append(op);}
 else if(type!=='textarea'){el.type=type;if(type==='number'){el.step='0.001';el.min='0';}}
 el.dataset.key=key;el.setAttribute('aria-label',label);el.value=value(v);
 el.addEventListener('input',invalidated);return el;
}
function row(s={}){
 const tr=document.createElement('tr');
 const list=[['text',s.id,'id','镜头编号'],['text',s.scene,'scene','场景编号'],['number',s.start,'start','开始秒数'],['number',s.end,'end','结束秒数'],['select',s.transition||'continue','transition','衔接类型'],['textarea',mapText(s.actors),'actors','人物位置'],['textarea',mapText(s.props),'props','道具状态'],['textarea',s.reason,'reason','变更理由']];
 for(const args of list){const td=document.createElement('td');td.append(input(...args));tr.append(td);}
 const td=document.createElement('td');const b=document.createElement('button');b.textContent='删除';b.type='button';
 b.onclick=()=>{tr.remove();invalidated();};td.append(b);tr.append(td);$('rows').append(tr);
}
function load(data){
 const problems=ShotCheck.inspect(data).filter(x=>x.level==='error'&&['FORMAT','SHOT_TYPE','STATE_FORMAT','STATE_VALUE','TRANSITION_INVALID'].includes(x.code));
 if(problems.length)throw Error('不支持的镜头格式：'+problems[0].detail);
 if(data.shots.length>1000)throw Error('首版最多1000个镜头');
 if(data.shots.some(s=>[...Object.entries(s.actors),...Object.entries(s.props)].some(([k,v])=>/[=\r\n]/.test(k)||/[\r\n]/.test(v))))throw Error('状态名称不能包含等号或换行，状态值不能包含换行');
 $('rows').replaceChildren();data.shots.forEach(row);dirty=false;msg('已载入 '+data.shots.length+' 个镜头');run();
}
function collect(){
 return{shots:[...$('rows').children].map((tr,i)=>{
  const get=k=>tr.querySelector('[data-key="'+k+'"]').value;
  const time=k=>get(k).trim()===''?null:Number(get(k));
  try{return {id:get('id'),scene:get('scene'),start:time('start'),end:time('end'),transition:get('transition'),actors:parseMap(get('actors')),props:parseMap(get('props')),reason:get('reason')};}
  catch(e){throw Error('第 '+(i+1)+' 行：'+e.message);}
 })};
}
function run(){
 let data;try{data=collect();}catch(e){msg(e.message);$('summary').textContent='';$('issues').textContent='请修复镜头表格式后重新检查。';return null;}
 const r=ShotCheck.report(data);$('summary').replaceChildren();$('issues').replaceChildren();
 const groups=[['镜头',r.shotCount,''],['错误',r.issues.filter(a=>a.level==='error').length,'error'],['警告',r.issues.filter(a=>a.level==='warning').length,'warning'],['提示',r.issues.filter(a=>a.level==='info').length,'info']];
 for(const [label,count,sty] of groups){const e=document.createElement('span');e.className='badge '+sty;e.textContent=label+' · '+count;$('summary').append(e);}
 if(!r.issues.length){$('issues').textContent='未发现已声明的结构化问题；仍需要导演审片。';}
 for(const a of r.issues){const e=document.createElement('div');e.className='issue';const h=document.createElement('strong');h.className=a.level;h.textContent=(a.index===null?'全表':'第 '+(a.index+1)+' 镜')+' · '+a.code;e.append(h,document.createTextNode(a.detail));$('issues').append(e);}
 msg('检查完成。警告需结合剧情人工判断。');return r;
}
function download(file,data){
 try{const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=file;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch(e){msg('导出失败：'+e.message);}
}
$('example').onclick=()=>{if(!dirty||confirm('载入示例将替换尚未导出的编辑，是否继续？'))load(sample);};
$('add').onclick=()=>{row({transition:'continue',actors:{},props:{}});invalidated();};
$('check').onclick=run;
$('export').onclick=()=>{try{download('shots.json',collect());dirty=false;}catch(e){msg(e.message);}};
$('report').onclick=()=>{const r=run();if(r)download('shotcheck-report.json',r);};
$('import').onclick=()=>$('upload').click();
$('upload').onchange=async e=>{
 const f=e.target.files?.[0];if(!f)return;
 if(dirty&&!confirm('导入将替换当前镜头表，是否继续？')){e.target.value='';return;}
 try{if(f.size>2000000)throw Error('文件超过2MB');load(JSON.parse(await f.text()));}catch(err){msg('导入失败：'+err.message);}
 finally{e.target.value='';}
};
load(sample);
