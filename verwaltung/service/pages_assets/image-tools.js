/* Non-destructive color processing; alpha and the source canvas are preserved. */
(()=>{'use strict';function defaults(){return{brightness:100,contrast:100,saturation:100,warmth:0,monochrome:0};}
 function pixels(data,tone){const t={...defaults(),...tone},brightness=t.brightness/100,contrast=t.contrast/100,saturation=t.saturation/100,warmth=t.warmth*.55,mono=t.monochrome/100;
  if(brightness===1&&contrast===1&&saturation===1&&warmth===0&&mono===0)return data;
  for(let i=0;i<data.length;i+=4){let r=((data[i]-128)*contrast+128)*brightness+warmth,g=((data[i+1]-128)*contrast+128)*brightness,b=((data[i+2]-128)*contrast+128)*brightness-warmth;const light=.2126*r+.7152*g+.0722*b;r=light+(r-light)*saturation;g=light+(g-light)*saturation;b=light+(b-light)*saturation;const gray=.2126*r+.7152*g+.0722*b;data[i]=r*(1-mono)+gray*mono;data[i+1]=g*(1-mono)+gray*mono;data[i+2]=b*(1-mono)+gray*mono;}return data;
 }
 function apply(canvas,tone){if(!tone||JSON.stringify(tone)===JSON.stringify(defaults()))return;const ctx=canvas.getContext('2d'),image=ctx.getImageData(0,0,canvas.width,canvas.height);pixels(image.data,tone);ctx.putImageData(image,0,0);}
 window.GoettenImageTone={defaults,pixels,apply};
})();

/* Shared geometry: bound all crop handles to source pixels, preserve chosen ratio. */
(()=>{'use strict';
 function fitRatio(width,height,ratio){let w=width,h=height;if(ratio>0){if(w/h>ratio)w=h*ratio;else h=w/ratio;}return{x:(width-w)/2,y:(height-h)/2,w,h};}
 function dragRect(anchor,point,width,height,ratio){const dx=point.x-anchor.x,dy=point.y-anchor.y;const sx=dx<0||(dx===0&&anchor.x>=width)?-1:1,sy=dy<0||(dy===0&&anchor.y>=height)?-1:1,maxW=sx<0?anchor.x:width-anchor.x,maxH=sy<0?anchor.y:height-anchor.y;let w=Math.min(maxW,Math.max(1,Math.abs(dx))),h=Math.min(maxH,Math.max(1,Math.abs(dy)));
  if(ratio>0){if(w/h>ratio)h=w/ratio;else w=h*ratio;const scale=Math.min(1,maxW/w,maxH/h);w*=scale;h*=scale;}return{x:sx<0?anchor.x-w:anchor.x,y:sy<0?anchor.y-h:anchor.y,w,h};
 }
 function outputSize(width,height,edge){const scale=Math.min(1,edge/Math.max(width,height));return{width:Math.max(1,Math.round(width*scale)),height:Math.max(1,Math.round(height*scale))};}
 window.GoettenImageGeometry={fitRatio,dragRect,outputSize};
})();
