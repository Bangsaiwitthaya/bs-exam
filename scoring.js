function gradeItem(a,k,r){
 const n=r?.n||1,p=r?.p||1,m=r?.m||'exact';
 const hit=[...a].filter(c=>k.includes(c)).length;
 const over=a.length>n,ok=!over&&hit===n;
 const value=over?0:ok?p:m==='exact'?0:Math.max(0,hit-(m==='minus'?a.length-hit:0))*p/n;
 return {over,ok,value,p};
}
function paperScore(a,k,r=[]){return Math.round(100*a.reduce((s,x,i)=>s+gradeItem(x,k[i]||'',r[i]).value,0))/100}
function maxPoints(k,r=[]){return Array.isArray(k)?k.reduce((s,x,i)=>s+(Number(r?.[i]?.p)||1),0):0}
function validMarks(a,set){return new Set(a).size===a.length&&[...a].every(c=>set.includes(c))}
