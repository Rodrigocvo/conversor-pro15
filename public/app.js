
const TARGETS=["USD","EUR","BTC","ETH","SOL","MATIC","BNB"]; 
const FIAT_OPEN_API="https://open.er-api.com/v6/latest"; 
const BINANCE_TICKER="https://api.binance.com/api/v3/ticker/price"; 
const $=q=>document.querySelector(q);
const updatedTxt=$("#updatedTxt");
const baseSel=$("#baseCode");
const baseInp=$("#baseAmount");

function fmt(v){return (v==null||isNaN(v))?'—':new Intl.NumberFormat('pt-BR',{maximumFractionDigits:6}).format(v)}

async function fetchFiat(){
  try{
    const [u,e]=await Promise.all([
      fetch(`${FIAT_OPEN_API}/USD`).then(r=>r.json()),
      fetch(`${FIAT_OPEN_API}/EUR`).then(r=>r.json())
    ]);
    return {USD:u?.rates?.BRL,EUR:e?.rates?.BRL};
  }catch{ return {}; }
}

async function binancePrice(symbol){
  const r=await fetch(`${BINANCE_TICKER}?symbol=${symbol}`);
  if(!r.ok) throw new Error('binance');
  const d=await r.json();
  return parseFloat(d.price);
}

async function fetchCryptoBRL(){
  const pairs={BTC:'BTCUSDT',ETH:'ETHUSDT',SOL:'SOLUSDT',MATIC:'MATICUSDT',BNB:'BNBUSDT'};
  const out={};
  let usdtbrl;
  try{ usdtbrl=await binancePrice('USDTBRL'); }
  catch{ const inv=await binancePrice('BRLUSDT'); usdtbrl=1/inv; }
  for(const [k,sym] of Object.entries(pairs)){
    const p=await binancePrice(sym);
    out[k]=p*usdtbrl;
  }
  return out;
}

async function refresh(){
  const base=baseSel.value; const amt=parseFloat(baseInp.value.replace(',','.'))||0; updatedTxt.textContent='Atualizando...';
  const [fiat,crypto]=await Promise.all([fetchFiat(),fetchCryptoBRL()]);
  const ratesBRL={...fiat,...crypto,BRL:1};
  TARGETS.forEach(code=>{
    const toBRL=ratesBRL[code]; const fromBRL=ratesBRL[base]??1; const val=amt*(toBRL/fromBRL); 
    const el=document.getElementById(`val-${code}`); if(el) el.textContent=fmt(val);
  });
  updatedTxt.textContent='Atualizado: '+ new Date().toLocaleString();
}

// keypad lógica
const map={C:'C',R:'R',OP:'OP',B:'B',',':','};
function applyKey(k){
  let v=baseInp.value;
  if(k==='C'){ baseInp.value=''; refresh(); return; }
  if(k==='B'){ baseInp.value=v.slice(0,-1); refresh(); return; }
  if(k===','){ if(!v.includes(',')) baseInp.value=v+(v? ',':'0,'); refresh(); return; }
  if(k==='R'){ // inverter base com USD
    if(baseSel.value!=='BRL') baseSel.value='BRL'; else baseSel.value='USD';
    refresh(); return;
  }
  if(k==='OP'){ /* placeholder: no-op visual */ return; }
  // números
  baseInp.value = v + k;
  refresh();
}

document.querySelectorAll('.keypad button').forEach(b=>{
  b.addEventListener('click',()=>applyKey(b.dataset.k || b.textContent.trim()));
});

baseSel.addEventListener('change', refresh); baseInp.addEventListener('input', refresh);
setInterval(refresh,15000); refresh();
