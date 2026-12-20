'use strict';
function keyEditor(e){
 const host=$('keyInputs'),count=e.numQuestions;
 host.style.display='block';
 function fields(i,r={}){
  return `<label>เลือก<select id="n${i}">${[1,2,3].map(n=>`<option ${n===r.n?'selected':''}>${n}</option>`).join('')}</select></label>
  <label>เต็ม<input type="number" min="1" max="100" id="p${i}" value="${Number(r.p)||1}" style="width:76px"></label>
  <label>เกณฑ์<select id="m${i}">${Object.entries({exact:'ถูกครบ',partial:'แบ่งคะแนน',minus:'ผิดหักถูก',any:'เลือก 1 จากหลายเฉลย'}).map(([v,t])=>`<option value="${v}" ${r.m===v?'selected':''}>${t}</option>`).join('')}</select></label>`;
 }
 host.innerHTML=`<p>ตั้งช่วงก่อนเลือกเฉลย • เลือก 1 จากหลายเฉลย ให้กำหนดจำนวนที่เลือกเป็น 1 • กาเกินได้ 0</p>
 <div class="row range5"><label>ข้อแรก<input type="number" id="start5" value="1"></label><label>ถึง<input type="number" id="end5" value="${count}"></label>${fields('All')}<button type="button" id="range5">ใช้กับช่วงนี้</button></div>`+
 Array.from({length:count},(_,i)=>`<div class="row rule5"><b>ข้อ ${i+1}</b>${fields(i,e.rules?.[i])}<div class="marks5">${[...e.choiceSet].map(c=>`<label><input type="checkbox" value="${esc(c)}" ${e.answerKey[i]?.includes(c)?'checked':''}>${esc(c)}</label>`).join('')}</div></div>`).join('');
 $('range5').onclick=()=>attempt(()=>{
  const a=+$('start5').value,b=+$('end5').value;
  if(!Number.isInteger(a)||!Number.isInteger(b)||a<1||b>count||a>b)throw Error('ตรวจช่วงข้ออีกครั้ง');
  for(let i=a-1;i<b;i++)for(const k of ['n','p','m'])$(k+i).value=$(k+'All').value;
 });
 host.querySelectorAll('.rule5').forEach((row,i)=>row.onchange=ev=>{
  if(ev.target.checked&&$('n'+i).value==='1'&&$('m'+i).value!=='any')row.querySelectorAll('input:checked').forEach(el=>el.checked=el===ev.target);
 });
}
function keyValues(){
 const rules=[],key=[];
 $('keyInputs').querySelectorAll('.rule5').forEach((row,i)=>{
  const n=+$('n'+i).value,p=+$('p'+i).value,m=$('m'+i).value;
  const a=Array.from(row.querySelectorAll('input:checked'),x=>x.value).join('');
  if(!Number.isInteger(p)||p<1||p>100||!a||(m==='any'?n!==1:a.length!==n))throw Error('ตรวจจำนวนเฉลยและคะแนนข้อ '+(i+1));
  rules.push({n,p,m});key.push(a);
 });
 return {rules,key};
}
function markSets(choices){
 return choices.reduce((sets,c)=>sets.concat(sets.map(x=>x+c)),['']).slice(1).sort((a,b)=>a.length-b.length);
}
function drawGrade(ctx,answers,key,choices,rules=[],pending=new Set()){
 const l=OMRLayout.forCount(answers.length),stats=[0,0,0,0,0];
 answers.forEach((a,i)=>{
  const k=key[i]||'',g=gradeItem(a,k,rules[i]),warn=pending.has(i+1);
  const cat=warn?4:!a?3:g.over?2:g.ok?0:1;
  stats[cat]++;
  const color=['#008043','#d5102e','#ed7000','#075dd5','#9227ba'][cat];
  ctx.lineWidth=2.6;ctx.strokeStyle=color;
  const pos=l.position(i,0);
  if(!a||warn)ctx.strokeRect((pos.x-4)*4,pos.y*4-11,(8+(choices.length-1)*l.choicePitch)*4,22);
  choices.forEach((c,j)=>{
   if(!a.includes(c)&&!k.includes(c))return;
   const pt=l.position(i,j);
   ctx.beginPath();ctx.arc(pt.x*4,pt.y*4,10.6,0,Math.PI*2);
   ctx.strokeStyle=a.includes(c)?(!k&&!warn?'#075dd5':color):'#008043';
   ctx.setLineDash(a.includes(c)?[]:[4,3]);ctx.stroke();ctx.setLineDash([]);
  });
  if(k&&!warn){ctx.fillStyle=color;ctx.font='bold 15px sans-serif';ctx.fillText(['✓','×','!','–'][cat],(pos.x-5.9)*4,pos.y*4+5)}
 });
 return stats;
}
async function paperWindow(rows,r,raw=false){
 const list=rows.filter(x=>x.hasImage&&(raw||x.status==='OK'));
 if(!list.length)throw Error('ไม่พบภาพที่พร้อมเปิด');
 let card=$('viewCode5').value.replace(/[\s-]/g,'');
 if(!/^\d{13}$/.test(card))throw Error('กรุณากรอกเลขบัตรประชาชนของครู 13 หลัก');
 const w=window.open('','_blank');if(!w)throw Error('กรุณาอนุญาตป๊อปอัป');
 const d=w.document,exam=S.exam;
 d.write('<!doctype html><meta charset="utf-8"><title>กระดาษคำตอบ</title><style>@page{size:A4;margin:0}body{margin:0;text-align:center;background:#ddd}img{display:block;margin:auto;width:210mm;height:296mm;break-after:page}img:last-child{break-after:auto}header{padding:15px;background:white;position:sticky;top:0}button{padding:10px}@media print{header{display:none}}</style><header>กำลังอ่านภาพ...</header><main></main>');d.close();
 const h=d.querySelector('header');
 try{
 $('viewCode5').value='';
 h.textContent='กำลังตรวจสอบสิทธิ์เปิดภาพ';
 const {ticket}=await api('unlockPapers',{examId:exam.examId,card});
 card='';
 for(const [i,s] of list.entries()){
  if(w.closed)return;
  h.textContent='กำลังเปิดภาพ '+(i+1)+' / '+list.length;
  const {image}=await api('scanImage',{examId:exam.examId,studentId:s.studentId,revision:s.revision,version:r.version,ticket});
  const im=new Image();im.src=image;await im.decode();
  const out=d.createElement('img');
  if(raw)out.src=image;
  else{
   const c=document.createElement('canvas');c.width=840;c.height=1188;
   const ctx=c.getContext('2d');ctx.drawImage(im,0,0,840,1188);
   const [ok,bad,over,blank]=drawGrade(ctx,s.answers,r.key,[...exam.choiceSet],r.rules);
   ctx.fillStyle='white';ctx.fillRect(185,216,296,118);
   ctx.fillStyle='#bd1027';ctx.font='bold 34px sans-serif';ctx.fillText(s.score+' / '+maxPoints(r.key,r.rules),192,253,280);
   ctx.font='bold 16px sans-serif';ctx.fillText('คะแนนปรนัย • ถูกครบ '+ok+'   ผิด/บางส่วน '+bad,192,280,285);
   ctx.fillStyle='#193859';ctx.fillText('กาเกิน '+over+'   เว้นว่าง '+blank,192,304);
   ctx.font='14px sans-serif';ctx.fillText('วงเขียวเส้นประ = เฉลยที่ไม่ได้เลือก',192,327,280);
   out.src=c.toDataURL('image/jpeg',.93);
  }
  d.querySelector('main').appendChild(out);await out.decode();
 }
 h.textContent='พร้อม '+list.length+' หน้า • ข้าม '+(rows.length-list.length)+' รายการที่ไม่มีภาพหรือรอเฉลย ';
 const b=d.createElement('button');b.textContent='พิมพ์ / บันทึก PDF';b.onclick=()=>w.print();h.appendChild(b);
 }catch(e){if(!w.closed)h.textContent='โหลดไม่ครบ • '+e.message;throw e}
}
function attachPapers(r){
 const panel=document.createElement('section');
 panel.innerHTML='<h3>ภาพกระดาษคำตอบ</h3><p>เขียว = ถูกครบ • แดง = ผิดหรือได้บางส่วน • ส้ม = กาเกิน • น้ำเงิน = เว้นว่าง • ม่วง = รอตรวจทาน</p><div class="row"><input type="password" id="viewCode5" autocomplete="off" inputmode="numeric" maxlength="17" aria-label="เลขบัตรประชาชนของครู" placeholder="เลขบัตรครู 13 หลัก"><button id="all5">พิมพ์ภาพตรวจแล้วตามรายงานนี้ / PDF</button></div>';
 $('omrScores').prepend(panel);
 $('all5').onclick=()=>attempt(()=>paperWindow(r.students,r));
 $('omrScores').querySelectorAll('tbody tr').forEach((tr,i)=>{
  const s=r.students[i],td=tr.lastElementChild;
  if(!s.hasImage){if(s.status==='OK')td.append(' • ไม่มีภาพเดิม');return}
  for(const raw of [true,false]){
   if(!raw&&s.status!=='OK')continue;
   const b=document.createElement('button');b.textContent=raw?'ภาพสแกน':'ภาพตรวจแล้ว';b.onclick=()=>attempt(()=>paperWindow([s],r,raw));td.append(b);
  }
 });
}
