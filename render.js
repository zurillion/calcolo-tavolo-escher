const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),unit=a=>mul(a,1/Math.hypot(...a)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function ramp(p){
 let cl=[[25,73,125],[16,162,165],[231,190,75],[231,85,51],[159,24,64]];
 let v=Math.min(.99999,p)*4,i=Math.floor(v);return add(mul(cl[i],1-v+i),mul(cl[i+1],v-i))
}
function frame(ctx,w,h,geo,data,opt) {
 const {az,el,zoom,mode,step,bend,glass,ortho}=opt;
 const {X,seg,corners}=geo,N=X.length,rad=Math.PI/180;
 let r=[Math.cos(az*rad),Math.sin(az*rad),0],eye=[r[1]*Math.cos(el*rad),-r[0]*Math.cos(el*rad),Math.sin(el*rad)],up=cross(eye,r);
 const a=corners.map((j,i)=>unit(sub(X[corners[(i+1)%18]],X[j])));
 const Y=X.map((p,i)=>bend?add(p,data.D[i]):p),V=corners.map(i=>X[i]);
 const photo=az==30&&el==32&&!ortho,dist=ortho?1e6:photo?1434:2450;
 if(photo){r=[.846134,.528145,-.071559];up=[-.276396,.549627,.788363];eye=[.45570,-.64728,.611035]}
 
 function view(p){let t=sub(p,[310,580,175]),z=dist-dot(t,eye);return [dist*(dot(t,r)+(photo?120:0))/z,-dist*(dot(t,up)+(photo?172:0))/z,dist/z]}
 const lim=V.map(view);let [xmin,ymin]=[0,1].map(i=>Math.min(...lim.map(p=>p[i]))),[xmax,ymax]=[0,1].map(i=>Math.max(...lim.map(p=>p[i])));
 const sc=Math.min(w/(xmax-xmin+200),h/(ymax-ymin+180))*zoom;
 function proj(p){let [x,y,z]=view(p);return [w/2+sc*(x-(xmin+xmax)/2),h*.51+sc*(y-(ymin+ymax)/2),z]}
 const span=Math.max(.65,w/1470);
 ctx.clearRect(0,0,w,h);
 function line(pts,col,width,fill=false){
  ctx.beginPath();for(let p of pts){let q=proj(p);ctx.lineTo(q[0],q[1])}if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill()}ctx.strokeStyle=col;ctx.lineWidth=width;ctx.stroke()
 }
 if(el>3&&opt.shadow!==false){
  ctx.save();ctx.lineCap="round";
  for(let i=0;i<18;i++){
   let p=V[i],q=V[(i+1)%18],z=(p[2]+q[2])*.5;
   if(z>100)continue
   ctx.filter='blur('+Math.max(1,sc*(z*.25+10))+'px)';
   line([p,q].map(([x,y])=>[x-5-z*.18,y+6,-20]),'rgba(21,46,61,'+(z<2?.21:.11)+')',sc*(45+z*.26))
  }
  ctx.restore()
 }
 const img=ctx.getImageData(0,0,w,h),pix=img.data,Z=new Float64Array(w*h);
 function tri(A,B,C,color){
  let [x,y,z]=A,dx=B[0]-x,dy=B[1]-y,ex=C[0]-x,ey=C[1]-y,det=dx*ey-dy*ex;
  if(Math.abs(det)<.00001)return;
  let xmin=Math.max(0,Math.ceil(Math.min(x,B[0],C[0]))),xmax=Math.min(w-1,Math.floor(Math.max(x,B[0],C[0]))),ymin=Math.max(0,Math.ceil(Math.min(y,B[1],C[1]))),ymax=Math.min(h-1,Math.floor(Math.max(y,B[1],C[1])));
  for(let v=ymin;v<=ymax;v++)for(let u=xmin;u<=xmax;u++){
   let s=((u-x)*ey-(v-y)*ex)/det,t=((v-y)*dx-(u-x)*dy)/det;
   if(s< -1e-6||t< -1e-6||s+t>1.000001)continue;
   let dep=z+s*(B[2]-z)+t*(C[2]-z),index=v*w+u;if(dep<Z[index])continue;
   Z[index]=dep;let off=index*4;pix[off]=color[0];pix[off+1]=color[1];pix[off+2]=color[2];pix[off+3]=255;
  }
 }
 let maxS=Math.max(...data.S)
 for(let i=0;i<18;i++){
  const t=a[i],prev=a[(i+17)%18],next=a[(i+1)%18],b=t[2]?[1,0,0]:[0,0,1],c=cross(t,b);
  const pts=[],nrm=[];
  for(let [s,k] of [[1,1],[-1,1],[-1,-1],[1,-1]]){
   pts.push(add(mul(b,20*s),mul(c,18.3*k)),add(mul(b,18.3*s),mul(c,20*k)))
  }
  for(let j=0;j<8;j++)nrm.push(unit(add(pts[j],pts[(j+1)%8])))
  let start=corners[i],end=corners[i+1]||N;
  function ring(j){
   return pts.map(q=>proj(add(Y[j%N],sub(q,mul(t,j==start?dot(prev,q):j==end?dot(next,q):0)))))
  }
  let L=ring(start)
  for(let j=start;j<end;j++){
   let R=ring(j+1),mid=mul(add(Y[j],Y[(j+1)%N]),.5)
   for(let f=0;f<8;f++){
    let g=(f+1)%8,n=nrm[f],front=dot(n,sub(mul(eye,dist),sub(mid,[310,580,175])));
    if(front<0)continue;
    let light=.62+.46*n[2]-.19*n[0]-.07*n[1]+.08*Math.cos(mid[1]/205+mid[0]/235)+.045*Math.sin(mid[2]/65);
    let col;
    if(mode==2)col=mul(ramp(data.S[j]/maxS),.66+light*.4)
    else if(mode==1)col=mul(i==step?[255,111,52]:i<step?[35,154,157]:[177,190,196],.42+.59*light)
    else col=mul([160,179,192],light+.04)
    if(f%2==0)col=add(mul(col,.74),[66,68,67]);
    if(mode!=2)col=mul(col,.86+.14*Math.min(1,mid[2]/110))
    tri(L[f],L[g],R[g],col);tri(R[g],R[f],L[f],col)
   }
   L=R;
  }
 }
 ctx.putImageData(img,0,0)
 if(glass){
  let plate=(x,y)=>[x,y,380+(bend&&data.plate?data.plate[0]+data.plate[1]*(x-280)/620+data.plate[2]*(y-610)/1160:0)];
  let P=[plate(-20,40),plate(580,40),plate(580,1180),plate(-20,1180)];
  let B=P.map(p=>add(p,[0,0,-10]));
  for(let i=0;i<4;i++){let j=(i+1)%4;line([B[i],P[i],P[j],B[j]],'#287c8355',span,'#50a2a14a')}
  line(P,'#3b9499',1.4*span,'#72c6cd35')
  let center=plate(280,610),p=proj(center),e=proj(add(center,[0,0,150]));
  if(el<80&&el>0){
   ctx.strokeStyle='#c95326';ctx.lineWidth=4*span;ctx.beginPath();ctx.moveTo(p[0],e[1]);ctx.lineTo(...p.slice(0,2));ctx.stroke();
   ctx.fillStyle='#c95326';ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(p[0]-10*span,p[1]-21*span);ctx.lineTo(p[0]+10*span,p[1]-21*span);ctx.fill();
   ctx.font='bold '+Math.round(22*span)+'px sans-serif';ctx.fillText(data.p+' N',p[0]+13*span,e[1]+15*span)
  }
 }
 if(mode==2&&data.plate&&el>0){
  for(let [i,m] of data.contacts){
   const [x,y]=proj(add(Y[i],[0,0,20]));ctx.fillStyle='#fcfcf8';ctx.beginPath();ctx.arc(x,y,span*(4+13*Math.sqrt(m/data.p)),0,7);ctx.fill();ctx.strokeStyle='#15484b';ctx.lineWidth=2*span;ctx.stroke()
  }
 }
}
