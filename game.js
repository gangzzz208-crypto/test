(() => {
"use strict";
const canvas=document.getElementById("game"),ctx=canvas.getContext("2d");
const $=id=>document.getElementById(id);
const W=1280,H=760,LANES=20,TOP=68,ROW=30,FINISH=2000;
const symbols=["🦊","🐺","🐯","🐲","🦁","🐻","🦄","🐼","🦅","🐸","🐱","🐵","🦖","🐙","🐹","🦇","🐰","🐢","🐨","🐧"];
const names=["Hỏa Hồ","Phong Lang","Bạch Hổ","Thần Long","Sư Vương","Chiến Hùng","Kỳ Lân","Trúc Hiệp","Thiên Ưng","Thanh Oa","Miêu Vương","Linh Hầu","Khủng Long","Hải Thần","Thần Thử","Dạ Dực","Ngọc Thỏ","Huyền Vũ","Mộc Linh","Băng Điểu"];
const colors=["#ffad5f","#a9c7fa","#f4cc6d","#f78b87","#ffe28b","#9cd4be","#d9b1ff","#f1f1e6","#d5b68e","#73e5ad","#f6b6dc","#edb488","#9de398","#c2a5f0","#f0d7a5","#a5b3ea","#ffccd7","#9ac9ad","#cdb7a2","#b1e7f5"];
const skills=[
{id:"dragon",icon:"🐉",label:"Thần Long",cool:12,color:"#ffbd60",key:"1"},
{id:"freeze",icon:"🧊",label:"Đóng băng",cool:8,color:"#8eeeff",key:"2"},
{id:"lightning",icon:"⚡",label:"Thiên lôi",cool:7,color:"#fff17d",key:"3"},
{id:"knock",icon:"💥",label:"Đánh ngã",cool:6,color:"#ff8d80",key:"4"},
{id:"phoenix",icon:"🔥",label:"Phượng hoàng",cool:13,color:"#ff9d62",key:"5"},
{id:"shield",icon:"🛡️",label:"Hộ thuẫn",cool:10,color:"#b3a7ff",key:"6"},
{id:"boost",icon:"🚀",label:"Tăng tốc",cool:9,color:"#72f1b3",key:"7"}];
let racers=[],particles=[],floating=[],time=0,elapsed=0,last=0,mode="ready",selected=0,camera=0,shake=0,announcementUntil=0;
const cooldown={},board=$("leaderboard"),bar=$("skillbar");
const rand=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const ranks=()=>racers.slice().sort((a,b)=>b.distance-a.distance);
function init(){
racers=names.map((name,i)=>({id:i,name,icon:symbols[i],color:colors[i],distance:rand(0,12),lane:i,speed:rand(13,18),frozen:0,stunned:0,down:0,shield:0,boost:0,finished:false,place:0,aiClock:rand(5,12),stride:rand(0,6)}));
racers.forEach(r=>r.distance=0);
particles=[];floating=[];time=0;elapsed=0;selected=0;camera=0;shake=0;mode="ready";announcementUntil=0;
skills.forEach(s=>cooldown[s.id]=0);
$("start").disabled=false;$("start").textContent="▶ Bắt đầu cuộc đua";$("pause").disabled=true;$("pause").textContent="⏸ Tạm dừng";
updateUI();draw(); 
}
function announce(message){$("announcement").textContent=message;$("announcement").classList.add("show");announcementUntil=time+2.25;}
function start(){if(mode==="ended")init();mode="running";$("start").disabled=true;$("pause").disabled=false;announce("🏁 CUỘC ĐUA BẮT ĐẦU!");updateUI();}
function pause(){if(mode==="running"){mode="paused";$("pause").textContent="▶ Tiếp tục";}else if(mode==="paused"){mode="running";$("pause").textContent="⏸ Tạm dừng";}updateUI();}
function burst(x,y,color,count=20,power=90){
for(let j=0;j<count;j++){const ang=rand(0,Math.PI*2),s=rand(power*.15,power);particles.push({x,y,vx:Math.cos(ang)*s,vy:Math.sin(ang)*s-25,age:0,life:rand(.4,1.15),size:rand(2,6),color});}
}
function msg(r,text,color){floating.push({id:r.id,text,color,age:0});}
function affect(r,type,duration,attacker){
if(r.shield>0){msg(r,"CHẶN!","#b7aaff");return false;}
if(type==="freeze")r.frozen=Math.max(r.frozen,duration);
if(type==="stun")r.stunned=Math.max(r.stunned,duration);
if(type==="down"){r.down=Math.max(r.down,duration);r.distance=Math.max(0,r.distance-22);}
msg(r,type==="freeze"?"ĐÓNG BĂNG":type==="down"?"ĐÁNH NGÃ":"CHOÁNG",type==="freeze"?"#a6f5ff":"#ffe994");
return true;
}
function candidates(caster,num=1){
return racers.filter(r=>r!==caster&&!r.finished).sort((a,b)=>Math.abs(b.distance-caster.distance)-Math.abs(a.distance-caster.distance)).reverse().slice(0,num);
}
function effectAt(r,color,count=24){
const x=project(r.distance),y=laneY(r.lane);
burst(x,y,color,count);
}
function cast(id,caster=racers[selected],isBot=false){
if(!caster||mode!=="running"||caster.finished)return;
if(!isBot){if(cooldown[id]>0)return;const skill=skills.find(s=>s.id===id);cooldown[id]=skill.cool;}
const targets=candidates(caster,id==="phoenix"?4:id==="dragon"?3:1);
if(id==="shield"){caster.shield=4.7;effectAt(caster,"#b2a5ff",30);msg(caster,"HỘ THUẪN","#cabdff");}
if(id==="boost"){caster.boost=4.4;effectAt(caster,"#70ffc0",35);msg(caster,"TĂNG TỐC","#70ffc0");}
if(id==="freeze"){targets.forEach(t=>{if(affect(t,"freeze",3,caster))effectAt(t,"#a0eafd",35);});}
if(id==="lightning"){targets.forEach(t=>{if(affect(t,"stun",2.2,caster))effectAt(t,"#fff08c",38);});}
if(id==="knock"){targets.forEach(t=>{if(affect(t,"down",2.3,caster))effectAt(t,"#ff8475",35);});shake=7;}
if(id==="dragon"){targets.forEach(t=>{if(affect(t,"down",2.2,caster))effectAt(t,"#ffbe56",48);});shake=12;}
if(id==="phoenix"){targets.forEach(t=>{if(affect(t,"stun",2.9,caster))effectAt(t,"#ff8159",35);});shake=9;}
if(!isBot){const s=skills.find(s=>s.id===id);announce(s.icon+" "+s.label.toUpperCase()+"!");}
updateSkills();
}
function project(distance){return 190+(distance-camera)*1.1;}
function laneY(lane){return TOP+lane*ROW+ROW*.5;}
function rounded(x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r);}
function update(dt){
time+=dt;elapsed+=dt;
for(const id in cooldown)cooldown[id]=Math.max(0,cooldown[id]-dt);
let nextPlace=racers.reduce((n,r)=>Math.max(n,r.place),0)+1;
for(const r of racers){
r.frozen=Math.max(0,r.frozen-dt);r.stunned=Math.max(0,r.stunned-dt);r.down=Math.max(0,r.down-dt);r.shield=Math.max(0,r.shield-dt);r.boost=Math.max(0,r.boost-dt);
r.stride+=dt*(r.boost?19:12);
if(r.finished)continue;
const blocked=r.frozen>0||r.stunned>0||r.down>0;
const variation=1+Math.sin(time*1.3+r.id*4.8)*.12;
r.distance+=dt*(blocked?0:r.speed*(r.boost>0?2.1:1)*variation);
if(r.distance>=FINISH){r.distance=FINISH;r.finished=true;r.place=nextPlace++;effectAt(r,"#ffe5a2",60);if(r.id===selected)announce("🏆 VỀ ĐÍCH HẠNG "+r.place+"!");}
r.aiClock-=dt;
if(r.aiClock<=0&&!r.finished){
r.aiClock=rand(8,16);
if(Math.random()<.52)cast(["freeze","lightning","knock","boost","shield"][Math.floor(rand(0,5))],r,true);
}
}
const follow=racers[selected];
camera+=(clamp(follow.distance-250,0,FINISH-500)-camera)*Math.min(1,dt*2.3);
shake=Math.max(0,shake-dt*21);
particles=particles.filter(p=>{p.age+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=100*dt;return p.age<p.life;});
floating=floating.filter(p=>(p.age+=dt)<1.6);
if(time>announcementUntil)$("announcement").classList.remove("show");
if(racers.every(r=>r.finished)){mode="ended";$("pause").disabled=true;$("start").disabled=false;$("start").textContent="▶ Chơi ván mới";announce("🏆 CUỘC ĐUA KẾT THÚC!");}
updateUI();
}
function drawBackdrop(){
ctx.fillStyle="#0c241d";ctx.fillRect(0,0,W,H);
for(let i=0;i<35;i++){
const x=((i*157-camera*.32)%1500+1500)%1500-90,y=(i*61)%H;
ctx.fillStyle=i%2?"#1b493b":"#245d43";
ctx.beginPath();ctx.arc(x,y,14+i%4*6,0,Math.PI*2);ctx.fill();
ctx.fillStyle="#397e54";ctx.beginPath();ctx.arc(x-6,y-8,7+i%3*3,0,Math.PI*2);ctx.fill();
}
ctx.fillStyle="#1c3b30";ctx.fillRect(0,TOP-8,W,LANES*ROW+16);
for(let i=0;i<LANES;i++){
const y=TOP+i*ROW;ctx.fillStyle=i%2?"#865c40":"#966d4b";ctx.fillRect(0,y,W,ROW);
ctx.fillStyle="rgba(255,237,189,.09)";ctx.fillRect(0,y, W,2);
ctx.setLineDash([18,12]);ctx.strokeStyle="rgba(255,236,189,.22)";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(0,y+ROW);ctx.lineTo(W,y+ROW);ctx.stroke();ctx.setLineDash([]);
}
for(let m=0;m<=FINISH;m+=100){
const x=project(m);if(x<0||x>W)continue;
ctx.fillStyle="rgba(255,255,220,.20)";ctx.fillRect(x,TOP,1,LANES*ROW);
ctx.fillStyle="#e7d9b6";ctx.font="bold 11px system-ui";ctx.fillText(m+"m",x+4,TOP-13);
}
const finish=project(FINISH);
if(finish>-40&&finish<W+40){
ctx.fillStyle="#fff";ctx.fillRect(finish,TOP-10,22,LANES*ROW+20);
for(let row=0;row<(LANES*ROW+20)/12;row++)for(let col=0;col<2;col++){if((row+col)%2===0){ctx.fillStyle="#111";ctx.fillRect(finish+col*11,TOP-10+row*12,11,12);}}
ctx.fillStyle="#ffde83";ctx.font="900 20px system-ui";ctx.fillText("🏁 ĐÍCH",finish-35,TOP-27);
}
ctx.fillStyle="#d2eccc";ctx.font="bold 13px system-ui";ctx.fillText("KHU RỪNG THẦN THÚ",18,28);
}
function drawRacer(r){
const x=project(r.distance),y=laneY(r.lane);
if(x< -50||x>W+70)return;
const active=r.id===selected;
if(active){ctx.fillStyle="rgba(255,213,99,.18)";ctx.fillRect(0,y-ROW/2,W,ROW);ctx.strokeStyle="#ffd77c";ctx.lineWidth=2;ctx.strokeRect(1,y-ROW/2+1,W-2,ROW-2);}
ctx.fillStyle="#0006";ctx.beginPath();ctx.ellipse(x,y+10,17,4,0,0,Math.PI*2);ctx.fill();
if(r.boost>0){ctx.strokeStyle="#8dfac6";ctx.lineWidth=3;for(let i=0;i<3;i++){ctx.beginPath();ctx.moveTo(x-14-i*8,y+rand(-7,7));ctx.lineTo(x-40-i*8,y+rand(-7,7));ctx.stroke();}}
if(r.frozen>0){ctx.fillStyle="#9cecf4a8";rounded(x-19,y-19,38,36,6);ctx.fill();ctx.strokeStyle="#ddffff";ctx.lineWidth=2;ctx.stroke();}
if(r.shield>0){ctx.strokeStyle="#b1a2ff";ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(x,y,24,19,0,0,Math.PI*2);ctx.stroke();}
if(r.stunned>0){ctx.font="16px system-ui";ctx.fillText("✨",x-11,y-18);}
if(r.down>0){ctx.save();ctx.translate(x,y);ctx.rotate(Math.PI*.45);ctx.font="23px serif";ctx.textAlign="center";ctx.fillText(r.icon,0,7);ctx.restore();}
else {const bob=r.frozen>0?0:Math.sin(r.stride)*2;ctx.font="23px serif";ctx.textAlign="center";ctx.fillText(r.icon,x,y+8+bob);}
ctx.fillStyle=active?"#ffe7a1":"#e8eff8";ctx.font="bold 10px system-ui";ctx.textAlign="center";ctx.fillText((r.id+1).toString().padStart(2,"0"),x,y-19);
ctx.textAlign="left";
}
function draw(){
ctx.save();ctx.clearRect(0,0,W,H);
if(shake>0)ctx.translate(rand(-shake,shake),rand(-shake,shake));
drawBackdrop();
for(const r of racers)drawRacer(r);
for(const p of particles){ctx.globalAlpha=clamp(1-p.age/p.life,0,1);ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,p.size*(1-p.age/p.life*.6),0,Math.PI*2);ctx.fill();}
ctx.globalAlpha=1;
for(const p of floating){const r=racers[p.id],x=project(r.distance),y=laneY(r.lane)-30-p.age*23;ctx.fillStyle=p.color;ctx.globalAlpha=1-p.age/1.6;ctx.font="900 15px system-ui";ctx.textAlign="center";ctx.fillText(p.text,x,y);}
ctx.globalAlpha=1;
if(mode==="ready"||mode==="paused"||mode==="ended"){
ctx.fillStyle="#061120a6";ctx.fillRect(0,0,W,H);ctx.textAlign="center";ctx.fillStyle="#ffe29d";ctx.font="900 46px system-ui";ctx.fillText(mode==="ready"?"🐉 BEAST RACE ARENA":mode==="paused"?"⏸ TẠM DỪNG":"🏆 ĐÃ VỀ ĐÍCH",W/2,H/2-15);
ctx.font="21px system-ui";ctx.fillStyle="#e0e8fa";ctx.fillText(mode==="ready"?"Bấm BẮT ĐẦU để cho 20 linh thú chạy đua":mode==="paused"?"Nhấn Space hoặc Tiếp tục":("Nhất: "+ranks()[0].name+" • Chơi lại để đua tiếp"),W/2,H/2+27);
}
ctx.restore();
}
function updateSkills(){
for(const s of skills){
const button=$("skill-"+s.id);if(!button)continue;
const cd=cooldown[s.id];button.disabled=mode!=="running"||cd>0;
button.classList.toggle("ready",mode==="running"&&cd<=0);
button.querySelector(".cd-text").textContent=cd>0?cd.toFixed(1)+"s":"";
button.querySelector(".cool").style.width=(100*cd/s.cool)+"%";
}
}
function updateUI(){
$("status").textContent={ready:"SẴN SÀNG",running:"ĐANG ĐUA",paused:"TẠM DỪNG",ended:"KẾT THÚC"}[mode];
const m=Math.floor(elapsed/60),s=Math.floor(elapsed%60);$("clock").textContent=String(m).padStart(2,"0")+":"+String(s).padStart(2,"0");
$("hero").textContent=racers[selected].name;
$("rank").textContent=(ranks().findIndex(r=>r.id===selected)+1)+" / 20";
$("progress").textContent=Math.round(racers[selected].distance/FINISH*100)+"%";
const ordered=ranks();board.innerHTML=ordered.map((r,i)=>'<div class="entry '+(r.id===selected?'active':'')+'" data-id="'+r.id+'"><span class="place">'+(i+1).toString().padStart(2,"0")+'</span><div><div class="racer-name">'+r.icon+' '+r.name+(r.frozen>0?' 🧊':r.down>0?' 💫':r.shield>0?' 🛡️':'')+'</div><div class="meter"><i style="width:'+r.distance/FINISH*100+'%"></i></div></div><span class="dist">'+Math.floor(r.distance)+'m</span></div>').join("");
updateSkills();
}
for(const s of skills){
const btn=document.createElement("button");btn.className="skill";btn.id="skill-"+s.id;
btn.innerHTML='<span class="cd-text"></span><span class="emoji">'+s.icon+'</span><span class="name">'+s.label+'</span><span class="key">Phím '+s.key+'</span><span class="cool"></span>';
btn.onclick=()=>cast(s.id);bar.appendChild(btn);
}
board.addEventListener("click",e=>{const row=e.target.closest(".entry");if(!row)return;selected=+row.dataset.id;updateUI();});
canvas.addEventListener("click",e=>{const rect=canvas.getBoundingClientRect();const x=(e.clientX-rect.left)*W/rect.width,y=(e.clientY-rect.top)*H/rect.height;const lane=Math.floor((y-TOP)/ROW);if(lane<0||lane>=LANES)return;const r=racers[lane];if(Math.abs(project(r.distance)-x)<80){selected=lane;updateUI();}});
$("start").onclick=start;$("pause").onclick=pause;$("reset").onclick=init;
document.addEventListener("keydown",e=>{if(e.target instanceof HTMLInputElement)return;if(e.code==="Space"){e.preventDefault();if(mode==="ready"||mode==="ended")start();else pause();}const s=skills.find(s=>s.key===e.key);if(s)cast(s.id);});
function frame(ts){
if(!last)last=ts;let dt=Math.min((ts-last)/1000,.05);last=ts;
if(mode==="running")update(dt);draw();requestAnimationFrame(frame);
}
init();requestAnimationFrame(frame);
})();