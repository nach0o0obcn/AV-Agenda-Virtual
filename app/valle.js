'use strict';
// Paisaje vectorial propio de AV. La misma geometría sirve de día y de noche.
function vistaDelValle(){
  let seed=3814;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const pine=(x,y,h,color)=>`<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(h/100).toFixed(3)})"><path d="M-2 0v-24h4V0" fill="#573e45"/><path fill="${color}" d="M0-100L-13-61L-8-64L-18-43L-11-46L-23-21L-15-23L-26-8H25L15-24L23-21L11-45L17-42L7-63L13-60Z"/><path d="M0-98L-13-60L-7-64L-18-43L-11-45L-23-21L-16-23L-26-9H0Z" fill="#fff" opacity=".14"/></g>`;
  const peak=(x,y,w,h,body,shade,snow)=>`<g transform="translate(${x} ${y}) scale(${w/200} ${h/190})"><path d="M-120 190L-88 132L-66 108L-49 61L-34 51L-18 25L-12 22L0 0L34 45L40 63L56 77L91 138L130 190Z" fill="${body}"/><path d="M0 0L34 45L40 63L56 77L91 138L130 190L-3 190L23 142L4 94L12 78L-8 39Z" fill="${shade}"/><path d="M-62 96L-49 61L-34 51L-18 25L-12 22L0 0L34 45L40 63L56 77L66 95L30 69L32 80L-1 35L-17 64L-24 58Z" fill="${snow}"/><path d="M0 0L34 45L40 63L56 77L66 95L30 69L32 80L-1 35L-8 39Z" fill="#9297b8" opacity=".47"/></g>`;
  return `<svg class="avValley" viewBox="0 0 1240 320" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs>
   <linearGradient id="avSky" x2="0" y2="1"><stop stop-color="var(--sky)"/><stop offset=".62" stop-color="var(--horizon)"/><stop offset="1" stop-color="var(--mist)"/></linearGradient>
   <linearGradient id="avLake" x2=".2" y2="1"><stop stop-color="var(--mist)"/><stop offset="1" stop-color="var(--water)"/></linearGradient>
   <linearGradient id="avFade"><stop stop-color="var(--veil)" stop-opacity=".98"/><stop offset=".27" stop-color="var(--veil)" stop-opacity=".86"/><stop offset=".56" stop-color="var(--veil)" stop-opacity="0"/></linearGradient>
   <radialGradient id="avHalo"><stop stop-color="#fff5c3" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="1240" height="320" fill="url(#avSky)"/>
  <g class="nightStars" fill="white">${repeat(90,()=>`<circle cx="${Math.round(rand()*1240)}" cy="${Math.round(rand()*139)}" r="${(rand()*1.45).toFixed(1)}"/>`)}</g>
  <circle cx="847" cy="93" r="152" fill="url(#avHalo)" opacity=".6"/><circle cx="847" cy="93" r="42" fill="#fffadf"/>
  <g fill="#fffafa" opacity=".45" class="avClouds"><path d="M451 83q20-16 60-10q40-39 79-6q39-8 52 16Z"/><path d="M935 56q16-10 34-10q27-30 65-10q28-1 46 20Z"/></g>
  <path fill="var(--far)" d="M0 168L327 87L411 147L532 106L648 164L750 90L842 168L920 117L969 138L1100 61L1240 122V255H0Z"/>
  ${peak(538,98,250,151,'var(--rock)','var(--far)','var(--ice)')}
  ${peak(720,51,286,187,'var(--far)','var(--shadowrock)','var(--ice)')}
  ${peak(628,78,224,175,'var(--rock)','var(--shadowrock)','var(--ice)')}
  ${peak(985,93,298,148,'var(--rock)','var(--shadowrock)','var(--ice)')}
  ${peak(1130,35,282,209,'var(--far)','var(--shadowrock)','var(--ice)')}
  <path d="M0 170Q370 127 622 192T948 182T1240 142V232H0Z" fill="var(--ridge)"/>
  <path fill="var(--forest)" opacity=".65" d="M0 228Q498 134 697 213Q836 235 995 193L1240 146V243H0Z"/>
  ${repeat(88,()=>{const x=395+rand()*890;return pine(x,230-0.00029*(x-792)**2,8+rand()*31,'var(--forest)')})}
  <path fill="url(#avLake)" d="M0 228H1240V320H0Z"/>
  <g fill="white" opacity=".45">${repeat(52,()=>`<rect x="${Math.round(494+rand()*525)}" y="${Math.round(230+rand()*88)}" width="${Math.ceil(3+rand()*51)}" height="1.5" rx=".7"/>`)}</g>
  <path fill="var(--grass)" d="M0 213Q330 170 606 240L749 255L648 265L785 320H0ZM1240 168L830 248L966 255L890 267L1240 286Z"/>
  <path fill="var(--meadow)" d="M1240 195Q1120 220 959 251L1056 260L893 288L836 320H1240Z"/>
  ${repeat(13,()=>{const x=882+rand()*158;return pine(x,242-(x-880)*.15,27+rand()*44,'var(--pine)')})}
  <g transform="translate(1018 190)"><path d="M12 5V-12H22V9" fill="#6a4451"/><path d="M0 18H52L75-5L102 18V51H0Z" fill="#905142"/><path d="M52 18L75-5L102 18V51H52Z" fill="#c68051"/><path d="M-7 21L18-8H78L54 21Z" fill="#613749"/><path d="M-7 20L18-8H78L105 20M51 20L77-8" stroke="var(--ice)" stroke-width="5" fill="none" stroke-linejoin="round"/><path d="M61 51V27H75V51" fill="#633e41"/><path d="M9 29H21V40H9ZM31 29H43V40H31ZM82 28H93V39H82Z" fill="#ffe696"/></g>
  ${[454,503,547,610,920,990,1155,1196,1235].map((x,i)=>pine(x,[252,245,268,246,246,258,244,237,254][i],[101,68,124,56,40,86,143,120,190][i],'var(--pine)')).join('')}
  <path fill="var(--pine)" d="M0 278Q394 247 675 320H0ZM1240 252Q1124 248 976 320H1240Z"/>
  <path stroke="var(--forest)" stroke-width="2.4" fill="none" stroke-linecap="round" d="M773 59q8-2 12 6q0-6 10-10M801 40q5-1 8 4q2-6 8-7"/>
  <rect width="1240" height="320" fill="url(#avFade)"/></svg>`;
}
