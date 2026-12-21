const {abs,min,max,ceil,floor}=Math

// For opaque triangles whose edges survive projection, store a conservative
// lower bound on reciprocal depth at each covered sample. For a real fragment
// near a snapped edge, every point used by the barycentric interpolant can
// differ from the projected vertices by at most 'pad' in either coordinate.
// Erode edge planes by the L1 bound, then bias away from the camera.
// 0.00018 in reciprocal units exceeds 70 LSBs of a 24-bit depth buffer with
// the game's .025 m near plane. It keeps coplanar trims and overlapping signs.
function raster(ax,ay,az,bx,by,bz,cx,cy,cz,area,pad,depth,width,height) {
 const low=max(0,ceil(min(ay,by,cy)+pad)),high=min(height-1,floor(max(ay,by,cy)-pad))
 if(high<low)return
 const left=max(0,ceil(min(ax,bx,cx)+pad)),right=min(width-1,floor(max(ax,bx,cx)-pad))
 if(right<left)return
 const dx=bx-ax,dy=by-ay,ex=cx-bx,ey=cy-by,fx=ax-cx,fy=ay-cy
 const ra=1/az,rb=1/bz,rc=1/cz
 const sx=(-(rb-ra)*fy-(rc-ra)*dy)/area
 const sy=(dx*(rc-ra)+fx*(rb-ra))/area
 const offset=ra+(low-ay)*sy-ax*sx-(abs(sx)+abs(sy))*pad
 let origin=offset-.00018-max(ra,rb,rc)*.003
 let A=(low-ay)*dx+ax*dy-pad*(abs(dx)+abs(dy))
 let B=(low-by)*ex+bx*ey-pad*(abs(ex)+abs(ey))
 let C=(low-cy)*fx+cx*fy-pad*(abs(fx)+abs(fy))
 const da=1/dy,db=1/ey,dc=1/fy
 for(let y=low;y<=high;y++,A+=dx,B+=ex,C+=fx,origin+=sy){
   let l=left,r=right
   if(dy>0)r=min(r,floor(A*da))
   else if(dy<0)l=max(l,ceil(A*da))
   else if(A<0)continue
   if(ey>0)r=min(r,floor(B*db))
   else if(ey<0)l=max(l,ceil(B*db))
   else if(B<0)continue
   if(fy>0)r=min(r,floor(C*dc))
   else if(fy<0)l=max(l,ceil(C*dc))
   else if(C<0)continue
   if(l>r)continue
   const end=y*width+r
   let z=origin+l*sx
   for(let p=y*width+l;p<=end;p++,z+=sx)if(z>depth[p])depth[p]=z
 }
}

export function occlude(ax,ay,az,bx,by,bz,cx,cy,cz,area,pad,depth,width,height) {
 if(area>0)raster(ax,ay,az,bx,by,bz,cx,cy,cz,area,pad,depth,width,height)
 else raster(ax,ay,az,cx,cy,cz,bx,by,bz,-area,pad,depth,width,height)
}

