// Ocho portales. Six eighths may group as three pairs for the guitar
// or two threes for the choir melody. In the park the bass can carry the
// old pasillo lilt across the change of grouping. All site-specific parts
// use a common conductor so they agree in pitch at doors and crossings.
import luz from './score.json' with {type:'json'}

export function sequence(seed){
  return (low=0,high=1)=>{
    seed = (Math.imul(seed,1664525)+1013904223)>>>0
    return low+(high-low)*seed/4294967296
  }
}
const strings=[38,45,50,57,62,69,74], flutes=[62,67,72,77,81], pipes=[45,53,60]
export function fingering(voice,note){
  const roots=voice==='g'?strings:voice==='q'?flutes:pipes
  let root=roots[0]
  for(const k of roots)if(Math.abs(note-k)<Math.abs(note-root))root=k
  return [voice+root,Math.pow(2,(note-root)/12)]
}
const original=luz.bars.map(b=>[b.bass,b.harmony,b.line.map(([idx,d])=>[luz.midi[idx],d])])
const arcades=[
  [38,[50,57,60,65],[[69,2],[65,1],[64,3]]],
  [36,[48,55,60,64],[[67,3],[64,1],[60,2]]],
  [34,[46,53,62,65],[[62,2],[65,1],[69,2],[65,1]]],
  [33,[45,52,57,61],[[64,5],[0,1]]],
  [43,[50,55,58,62],[[67,2],[69,1],[70,3]]],
  [41,[48,53,57,60],[[69,2],[72,1],[76,2],[77,1]]],
  [36,[48,55,60,64],[[79,2],[76,1],[72,2],[67,1]]],
  [38,[50,57,62,65],[[69,6]]]
]
const garden=[
  [41,[48,53,57,60],[[72,2],[69,1],[65,2],[67,1]]],
  [36,[48,55,60,64],[[67,2],[64,2],[67,1],[69,1]]],
  [38,[50,57,62,65],[[74,2],[69,1],[65,2],[62,1]]],
  [34,[46,53,58,62],[[65,3],[62,2],[0,1]]],
  [43,[50,55,58,62],[[67,1],[70,2],[74,2],[70,1]]],
  [38,[50,57,60,65],[[69,2],[65,1],[64,2],[62,1]]],
  [33,[45,52,57,61],[[61,2],[64,1],[69,2],[67,1]]],
  [38,[50,57,62,65],[[65,3],[62,3]]]
]
const echo=original.slice(8)
const rest=(count)=>Array(count).fill([0,[],[]])
const a=original.slice(0,8)
const programs={
  home:[
    [arcades,.68,1.72,'solo'],[a,1,1.674,'song'],[echo,1,1.652,'refrain'],
    [garden,.92,1.657,'course'],[arcades,.63,1.81,'answer'],[rest(2),0,1.72,''],
    [garden,.87,1.68,'song'],[a,.95,1.653,'course'],[echo,.77,1.714,'answer'],
    [rest(3),0,1.88,'']
  ],
  walk:[
    [original,.79,2,'book'],[rest(4),0,2,''],[arcades,.84,1.734,'solo'],
    [garden,1,1.63,'song'],[echo,.96,1.633,'refrain'],[rest(5),0,2,''],
    [garden,.65,1.85,'answer'],[rest(2),0,2,''],[a,.9,1.68,'song'],
    [arcades,1,1.652,'course'],[garden,.79,1.72,'answer'],[rest(6),0,2,'']
  ]
}
const cache={}
export function arrangement(mode){
  if(cache[mode])return cache[mode]
  const random=sequence(mode==='home'?470:1448)
  const notes=[]
  let start=.08
  const home=mode==='home'
  for(const [bars,power,period,style] of programs[mode]){
    const choir=style==='book'
    const solo=style==='solo'||style==='answer'
    const strong=style==='refrain'||style==='course'
    for(let j=0;j<bars.length;j++){
      const [bass,chord,melody]=bars[j]
      const cadence=j===bars.length-1
      const sec=period*(choir?1:cadence?1.088:j%4===3?1.023:1)
      const unit=sec/6
      if(!bass){start+=sec;continue}
      const accent=power*(cadence?.79:[1.03,.88,.96,.89,.95,1.01,1.042,.96][j%8])
      // Slightly lag the second of the short pairs, leaving the melody free.
      const place=k=>start+.032+k*unit+((k===1||k===5)&&!choir?.012:0)
      function add(part,key,rate,time,level,pan,length){
        notes.push({part,key,rate,time,level:level*accent,pan,length})
      }
      function pitch(part,kind,n,k,level,pan,length,late=0){
        const [key,rate]=fingering(kind,n)
        add(part,key,rate,place(k)+late+random(-.006,.006),level*random(.955,1.045),pan,length)
      }
      const first=j===0||j%4===0
      const weight=solo?.79:strong?1:.86
      pitch('strings','g',bass,0,.045*weight,-.073,sec*1.07)
      if(!solo&&!cadence)pitch('strings','g',chord[0],3,.024,.083,unit*3.5)
      if(!choir&&strong&&!cadence){
        pitch('strings','g',bass+7,5,.016,-.09,unit)
      }
      if(solo||choir){
        const cell=j%2?[0,2,1,3,1,2]:[0,1,2,1,3,2]
        for(let k=0;k<6;k++){
          if(cadence&&k>2||!home&&choir&&k%2===1&&j<4)continue
          pitch('strings','g',chord[cell[k]],k,(k===0||k===3?.02:.015),-.411,unit*4.8)
        }
      }else{
        // Bass then two lightly brushed offbeats, with nail noise and
        // alternating direction in the companion course. No quantized
        // stack of all notes of a chord at once.
        for(const k of [1,3,5]){
          if(cadence&&k>2||j%4===3&&k===5)continue
          const reverse=k===3
          for(let r=0;r<(k===5?2:3);r++){
            const n=chord[reverse?3-r:1+r]
            pitch('strings','g',n,k,(k===5?.0097:.0125)*(1-r*.136),-.4,
                  unit*(k===5?.68:1.19),r*.013)
          }
        }
        if(strong&&!cadence){
          for(const k of [0,2,4]){
            const n=chord[k===4?0:2]+12
            pitch('strings','g',n,k,.011,.41,unit*2.16,.018)
            pitch('strings','g',n-.082,k,.0072,.62,unit*2.16,.029)
          }
        }
      }
      if(home||!solo){
        if(!cadence&&!solo){
          add('rhythm','bombo',1,place(0),.027*weight,.016,.63)
          add('rhythm','bombo',1.17,place(3)+.012,.015,-.045,.48)
          if(first||j%2===1)add('rhythm','tap',random(.93,1.03),place(1),.009,.37,.24)
          if(j%4===1)add('rhythm','tap',.87,place(5),.007,.25,.21)
          for(let k=0;k<6;k++){
            if(!strong&&k%2===0)continue
            add('rhythm','seeds',random(.88,1.17),place(k)+random(-.043,-.016),
                (k%3===0?.0047:.0031)*weight,.49-k*.036,.22)
          }
        }
      }
      let k=0
      for(const [n,duration] of melody){
        if(n){
          const level=k===0||k===3?1:.87
          const len=duration*unit
          const sing=style==='song'||style==='refrain'||choir&&j>=4
          const notesOn=style!=='answer'||j%2===0
          if(notesOn){
            pitch('leader','g',n,k,.032*level,.158,Math.min(2,len*1.41+.091))
            if(!solo){
              pitch('leader','g',n+.047,k,.013*level,.391,len*1.27+.082,.011)
              if(strong&&n<76&&duration>1)pitch('leader','g',n+12,k,.007,-.27,len*.96,.017)
            }
          }
          if(sing&&n>=62){
            if(first&&j>0)pitch('leader','q',n-2,k,.012*level,-.09,.075,-.081)
            pitch('leader','q',n,k,.019*level,-.143,Math.min(1.7,len*1.024),-.043)
          }
          if(!home){
            pitch('choir','o',n-12,k,.019*level,-.16,len*1.07+.046,-.052)
            if(duration>1)pitch('choir','q',n,k,.0086,.19,len*.92,-.037)
          }
        }
        k+=duration
      }
      if(!home){
        for(let v=0;v<3;v++){
          pitch('vault','o',chord[v],0,.0165-v*.0032,(v-1)*.58,sec+.32,.018*v)
        }
      }
      start+=sec
    }
  }
  notes.sort((a,b)=>a.time-b.time)
  return cache[mode]={notes,duration:start}
}
