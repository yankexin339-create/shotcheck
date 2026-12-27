(function(root,factory){
  const api=factory();
  if(typeof module==='object' && module.exports) module.exports=api;
  else root.ShotCheck=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
  const obj=v=>v!==null && typeof v==='object' && !Array.isArray(v);
  const isText=v=>typeof v==='string'&&v.trim().length>0;
  const num=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0;
  const EPS=0.001;
  function inspect(data){
    const issues=[]; const seen=new Set();
    function add(level,code,index,detail){issues.push({level,code,index,detail});}
    if(!obj(data)||!Array.isArray(data.shots)){
      add('error','FORMAT',null,'需要包含 shots 数组的 JSON 对象');return issues;
    }
    if(data.shots.length===0){add('warning','EMPTY',null,'没有镜头可检查');return issues;}
    let prev=null;
    data.shots.forEach((s,i)=>{
      if(!obj(s)){add('error','SHOT_TYPE',i,'镜头须为对象');prev=null;return;}
      const id=isText(s.id)?s.id.trim():'';
      if(!id) add('error','ID_MISSING',i,'缺少镜头编号');
      else if(seen.has(id))add('error','ID_DUPLICATE',i,'重复镜头编号：'+id);
      else seen.add(id);
      if(!isText(s.scene))add('error','SCENE_MISSING',i,'缺少场景编号');
      const validTime=num(s.start)&&num(s.end)&&s.end>s.start;
      if(!validTime)add('error','TIME_INVALID',i,'开始/结束需为非负秒数，结束必须晚于开始');
      if(!['continue','cut','reset'].includes(s.transition)){
        add('error','TRANSITION_INVALID',i,'衔接类型需为 continue、cut、reset');
      }
      if(i>0&&['cut','reset'].includes(s.transition)&&!isText(s.reason))
        add('warning','REASON_MISSING',i,'断开连续性时说明时间跳跃、换景或轴线调整原因');
      for(const k of ['actors','props']){
        if(!obj(s[k])){add('error','STATE_FORMAT',i,k+' 必须为对象');continue;}
        Object.entries(s[k]).forEach(([name,v])=>{
          if(!isText(name)||!isText(v))add('error','STATE_VALUE',i,k+' 需要非空名称和状态');
        });
      }
      if(prev){
        if(validTime&&num(prev.start)&&num(prev.end)&&prev.end>prev.start){
          const delta=s.start-prev.end;
          if(delta < -EPS)add('error','TIME_OVERLAP',i,'与前一镜头重叠 '+(-delta).toFixed(3)+' 秒');
          if(delta > EPS)add('warning','TIME_GAP',i,'与前一镜头相隔 '+delta.toFixed(3)+' 秒，请确认留白');
        }
        if(s.transition==='continue'){
          if(isText(s.scene)&&isText(prev.scene)&&s.scene.trim()!==prev.scene.trim())
            add('warning','SCENE_CHANGE',i,'标为连续衔接却更换场景，请确认');
          for(const [k,code,label] of [['actors','ACTOR_CHANGE','人物位置'],['props','PROP_CHANGE','道具状态']]){
            if(!obj(prev[k])||!obj(s[k]))continue;
            for(const name of Object.keys(prev[k])){
              if(own(s[k],name)&&isText(prev[k][name])&&isText(s[k][name])&&prev[k][name].trim()!==s[k][name].trim()){
                add('warning',code,i,label+'改变：'+name+'（'+prev[k][name]+' → '+s[k][name]+'）'+(isText(s.reason)?'；说明：'+s.reason+'（需人工确认）':'；请说明过渡动作'));
              }
            }
            const missing=Object.keys(prev[k]).filter(n=>!own(s[k],n));
            if(missing.length)add('info','STATE_UNDECLARED',i,label+'未在当前镜头声明：'+missing.join('、')+'；不自动判定消失');
          }
        }
      }
      prev=s;
    });
    return issues;
  }
  function report(data){return {version:'0.1.0',shotCount:Array.isArray(data?.shots)?data.shots.length:0,issues:inspect(data)};}
  return {inspect,report};
});
