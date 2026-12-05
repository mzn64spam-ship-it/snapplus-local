(function(){
  var c=document.getElementById('bgCanvas'),ctx=c.getContext('2d');
  var W,H,mx=-9999,my=-9999;
  var particles=[];
  var colors=['rgba(255,252,0,','rgba(255,230,50,','rgba(200,200,0,','rgba(255,240,100,'];
  function resize(){W=c.width=innerWidth;H=c.height=innerHeight;}
  resize();addEventListener('resize',resize);
  document.addEventListener('mousemove',function(e){mx=e.clientX;my=e.clientY;});
  function Particle(){this.x=Math.random()*W;this.y=Math.random()*H;this.z=Math.random()*2+.5;this.r=Math.random()*1.5+.4;this.vx=(Math.random()-.5)*.3;this.vy=(Math.random()-.5)*.3;this.color=colors[Math.floor(Math.random()*colors.length)];}
  for(var i=0;i<80;i++)particles.push(new Particle());
  function draw(){
    ctx.clearRect(0,0,W,H);
    var g1=ctx.createRadialGradient(W*.2,H*.3,0,W*.2,H*.3,W*.5);
    g1.addColorStop(0,'rgba(255,252,0,.02)');g1.addColorStop(1,'transparent');
    ctx.fillStyle=g1;ctx.fillRect(0,0,W,H);
    var g2=ctx.createRadialGradient(W*.8,H*.7,0,W*.8,H*.7,W*.4);
    g2.addColorStop(0,'rgba(200,200,0,.015)');g2.addColorStop(1,'transparent');
    ctx.fillStyle=g2;ctx.fillRect(0,0,W,H);
    for(var i=0;i<particles.length;i++){
      var p=particles[i];
      var dx=p.x-mx,dy=p.y-my,dist=Math.sqrt(dx*dx+dy*dy);
      if(dist<200){var f=(200-dist)/200*.8;p.vx+=dx/dist*f*.15;p.vy+=dy/dist*f*.15;}
      p.x+=p.vx*p.z;p.y+=p.vy*p.z;p.vx*=.985;p.vy*=.985;
      if(p.x<0)p.x=W;if(p.x>W)p.x=0;if(p.y<0)p.y=H;if(p.y>H)p.y=0;
      ctx.beginPath();ctx.arc(p.x,p.y,p.r*p.z,0,Math.PI*2);
      ctx.fillStyle=p.color+(.12+p.z*.12)+')';ctx.fill();
      for(var j=i+1;j<particles.length;j++){
        var q=particles[j],d=Math.hypot(p.x-q.x,p.y-q.y);
        if(d<120){ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.strokeStyle='rgba(255,252,0,'+(.06*(1-d/120))+')';ctx.lineWidth=.5;ctx.stroke();}
      }
    }
    requestAnimationFrame(draw);
  }
  draw();
})();
