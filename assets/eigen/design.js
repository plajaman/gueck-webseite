/* gueck.eu – Bewegung: Netzwerk-Animation im Titelbereich und sanftes Einblenden. */
(function(){
var ruhig=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
document.querySelectorAll('.cms-section:not(.hero) .container, .travel-card').forEach(function(el){el.classList.add('g-ein')});
if('IntersectionObserver' in window){var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('g-da');io.unobserve(e.target)}})},{rootMargin:'0px 0px -8% 0px'});document.querySelectorAll('.g-ein').forEach(function(el){io.observe(el)})}else document.querySelectorAll('.g-ein').forEach(function(el){el.classList.add('g-da')});
document.querySelectorAll('.travel-card').forEach(function(c,i){c.style.transitionDelay=(i%4*90)+'ms'});
if(ruhig)return;
var hero=document.querySelector('.hero');if(!hero)return;
var cv=document.createElement('canvas');cv.className='g-netz';hero.appendChild(cv);var cx=cv.getContext('2d');
var W,H,P=[],maus={x:-999,y:-999},dpr=Math.min(window.devicePixelRatio||1,2);
function groesse(){W=hero.clientWidth;H=hero.clientHeight;cv.width=W*dpr;cv.height=H*dpr;cx.setTransform(dpr,0,0,dpr,0,0);var n=Math.round(Math.min(90,W*H/14000));P=[];for(var i=0;i<n;i++)P.push({x:Math.random()*W,y:Math.random()*H,vx:(Math.random()-.5)*.35,vy:(Math.random()-.5)*.35})}
hero.addEventListener('mousemove',function(e){var r=hero.getBoundingClientRect();maus.x=e.clientX-r.left;maus.y=e.clientY-r.top});
hero.addEventListener('mouseleave',function(){maus.x=maus.y=-999});
function schritt(){cx.clearRect(0,0,W,H);for(var i=0;i<P.length;i++){var p=P[i];p.x+=p.vx;p.y+=p.vy;if(p.x<0||p.x>W)p.vx*=-1;if(p.y<0||p.y>H)p.vy*=-1;var dm=Math.hypot(p.x-maus.x,p.y-maus.y);if(dm<140){p.x+=(p.x-maus.x)/dm*.6;p.y+=(p.y-maus.y)/dm*.6}
for(var j=i+1;j<P.length;j++){var q=P[j],d=Math.hypot(p.x-q.x,p.y-q.y);if(d<130){cx.strokeStyle='rgba(120,190,255,'+(1-d/130)*.35+')';cx.lineWidth=1;cx.beginPath();cx.moveTo(p.x,p.y);cx.lineTo(q.x,q.y);cx.stroke()}}
cx.fillStyle=i%3?'rgba(34,211,238,.9)':'rgba(167,139,250,.9)';cx.beginPath();cx.arc(p.x,p.y,1.8,0,6.3);cx.fill()}requestAnimationFrame(schritt)}
groesse();window.addEventListener('resize',groesse);requestAnimationFrame(schritt);
})();
