// Compact devices only need a half-size light map. Inflate into strips so
// they never need a full 88.6 MB image beside the 22.2 MB downsample. Keep
// the vertex records independent of the image's buffer for timely cleanup.
export function inflated(data){
 let compressed
 if(Uint8Array.fromBase64)compressed=Uint8Array.fromBase64(data)
 else{
    const bytes=atob(data)
    compressed=new Uint8Array(bytes.length)
    for(let i=0;i<bytes.length;i++)compressed[i]=bytes.charCodeAt(i)
 }
 return new Blob([compressed]).stream().pipeThrough(new DecompressionStream('deflate'))
}

function blockReader(stream){
 const reader=stream.getReader()
 let chunk,at=0
 return async function take(out){
   let filled=0
   while(filled<out.length){
     if(!chunk||at===chunk.length){
       const entry=await reader.read()
       if(entry.done)throw Error('Incomplete light map')
       chunk=entry.value;at=0
     }
     const n=Math.min(chunk.length-at,out.length-filled)
     out.set(chunk.subarray(at,at+n),filled)
     at+=n;filled+=n
   }
   return out
 }
}

// One two-channel box filter for both compact streaming and the fallback
// for drivers whose maximum 2D texture is less than half the atlas edge.
export function reduceStrip(source,width,target,offset){
 const stride=width*2
 for(let start=0;start<source.length;start+=stride*2){
   for(let k=start;k<start+stride;k+=4){
     const b=k+stride
     target[offset++]=(source[k]+source[k+2]+source[b]+source[b+2]+2)>>2
     target[offset++]=(source[k+1]+source[k+3]+source[b+1]+source[b+3]+2)>>2
   }
 }
}

export async function unpack(packed,limit){
 const take=blockReader(inflated(packed))
 const header=await take(new Uint8Array(12))
 const read=new DataView(header.buffer)
 if(read.getUint32(0,true)!==0x43554e41)throw Error('Unknown light map')
 const width=read.getUint32(4,true),entries=read.getUint32(8,true)
 const record=new Uint8Array(16),info=new DataView(record.buffer)
 const models=new Map()
 for(let i=0;i<entries;i++){
   await take(record)
   const id=info.getUint32(0,true),n=info.getUint32(4,true)
   const m=info.getUint32(8,true),count=info.getUint32(12,true)
   const start=n*2+(n%2)*2
   const block=await take(new Uint8Array(start+count*16))
   const colors=block.subarray(0,n*2)
   const faces=new Uint16Array(block.buffer,start,count*8)
   models.set(id,{n,m,colors,faces})
 }
 let size=width
 while(size>limit&&size%2===0&&width/size<32)size/=2
 const pixels=new Uint8Array(size*size*2)
 if(size<width){
   const strip=new Uint8Array(width*32*2)
   for(let y=0;y<width;y+=32){
      let part=y+32>width?strip.subarray(0,(width-y)*width*2):strip
      await take(part)
      // On a 2048-limited GPU, do the first halving in-place within
      // the strip. Each write is behind the pair of rows being read.
      let w=width
      while(w>size*2){
         reduceStrip(part,w,part,0)
         part=part.subarray(0,part.length/4)
         w/=2
      }
      reduceStrip(part,w,pixels,y*size*(size*2/width))
   }
 }else await take(pixels)
 return {size,models,pixels}
}
