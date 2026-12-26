// The 3D models travel packed (pack.mjs, run by build.mjs): the corners of the triangles in the order
// they are first used, each number as its difference from the one before, low and high bytes apart.
// gzip, which every host applies, then makes them less than half as heavy. unpack() gives back the
// plain file (home/room/showroom.bin or a .glb) in memory. A file that is not packed passes as it is.
//
// Layout: "HCP1", length of the list, the list (JSON), padding to 4 bytes, the data of its entries in order.
// Entry: [kind, place in the plain file, count, numbers per corner, bytes from corner to corner, lo, span]
export function unpack(buffer){
 const head=new DataView(buffer)
 if(buffer.byteLength<8||head.getUint32(0,true)!==0x31504348)return buffer
 const length=head.getUint32(4,true),list=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,8,length)))
 const out=new ArrayBuffer(list.size),src=new Uint8Array(buffer),bytes=new Uint8Array(out),words=new Uint16Array(out,0,list.size>>1),longs=new Uint32Array(out,0,list.size>>2),floats=new Float32Array(out,0,list.size>>2)
 let at=8+length+3&~3
 for(const [kind,to,count,numbers,stride,lo,span] of list.parts){
  if(kind==='raw'){bytes.set(src.subarray(at,at+count),to);at+=count;continue}
  if(kind==='ix16'||kind==='ix32'){                     // corners: distance below the highest one so far + 1
   const wide=kind==='ix32',put=wide?longs:words,first=to>>(wide?2:1);let next=0
   for(let i=0;i<count;i++){
    const v=next-(src[at+i]|src[at+count+i]<<8|(wide?src[at+2*count+i]<<16:0))
    put[first+i]=v;if(v===next)next++
   }
   at+=count*(wide?3:2);continue
  }
  for(let k=0;k<numbers;k++){
   let v=0
   if(kind==='b8'){for(let i=0,p=to+k;i<count;i++,p+=stride){const q=src[at+i];v=v+((q>>1)^-(q&1))&255;bytes[p]=v}at+=count;continue}
   const high=at+count
   if(kind==='b16')for(let i=0,p=(to>>1)+k,s=stride>>1;i<count;i++,p+=s){const q=src[at+i]|src[high+i]<<8;v=v+((q>>1)^-(q&1))&65535;words[p]=v}
   else for(let i=0,p=(to>>2)+k,s=stride>>2,a=lo[k],b=span[k]/65535;i<count;i++,p+=s){const q=src[at+i]|src[high+i]<<8;v=v+((q>>1)^-(q&1))&65535;floats[p]=a+v*b}      // 'f16': a 16-bit step between lo and lo + span
   at+=2*count
  }
 }
 return out
}
// free(): waited for before the unpacking, which holds the page up for a moment.
export async function load(url,free){const r=await fetch(url);if(!r.ok)throw new Error(url+' '+r.status);const b=await r.arrayBuffer();await free?.();return unpack(b)}
