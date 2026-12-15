// Torre do relógio: pedra, mostrador com ponteiros, engrenagens girando,
// sino de horários e a pauta de tarefas pregada na porta da torre.
export const PAGINA_HTML = `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>ARA 605 — Agendador Universal</title>
<style>
*{box-sizing:border-box}body{margin:0;background:linear-gradient(#2e3d55,#171f2e 70%);font-family:Georgia,serif;color:#efe6d0;min-height:100vh}
.cena{max-width:1020px;margin:0 auto;padding:30px 22px 44px;display:grid;grid-template-columns:340px 1fr;gap:34px}
@media(max-width:760px){.cena{grid-template-columns:1fr}}
.torre{background:linear-gradient(90deg,#6b5a44,#8a7558 45%,#5d4c38);border:3px solid #2b2116;border-radius:10px 10px 4px 4px;
padding:0 22px 26px;text-align:center;box-shadow:0 26px 50px #000a;position:relative}
.telhado{width:0;height:0;margin:-58px auto 6px;border-left:120px solid transparent;border-right:120px solid transparent;border-bottom:86px solid #37455c}
.sino{font-size:15px;color:#e8d9b0;font-style:italic;margin:2px 0 10px}
.mostrador{width:230px;height:230px;border-radius:50%;margin:8px auto;background:radial-gradient(circle,#f7efdb 62%,#e2d2ac);
border:12px solid #3a2a16;position:relative;box-shadow:inset 0 0 24px #8a6a3f88}
.numero{position:absolute;font-weight:bold;color:#3a2a16;font-size:19px;transform:translate(-50%,-50%)}
.ponteiro{position:absolute;left:50%;bottom:50%;transform-origin:50% 100%;background:#2b2116;border-radius:4px}
#hora{width:9px;height:58px}#minuto{width:6px;height:88px;background:#7a4a16}
.eixo{position:absolute;left:50%;top:50%;width:16px;height:16px;border-radius:50%;background:#b9822e;transform:translate(-50%,-50%);border:2px solid #3a2a16}
.engrenagens{display:flex;justify-content:center;gap:14px;margin:16px 0 4px}
.eng{width:64px;height:64px;border-radius:50%;border:9px dashed #b9822e;animation:gira 14s linear infinite}
.eng.menor{width:44px;height:44px;border-width:7px;border-color:#8a9a7a;animation-direction:reverse;animation-duration:9s;margin-top:12px}
@keyframes gira{to{transform:rotate(360deg)}}
.torre h1{margin:14px 0 4px;font-size:27px;letter-spacing:2px;font-variant:small-caps;color:#f7efdb}
.torre p{margin:0;color:#e8d9b0;font-style:italic;font-size:15px}
.pauta{background:#f6ecd4;color:#3a2a16;border-radius:4px;padding:24px 28px;box-shadow:0 18px 40px #0009;
background-image:repeating-linear-gradient(#f6ecd4,#f6ecd4 29px,#e3d3ae 30px)}
.pauta h2{margin:0 0 4px;font-variant:small-caps;letter-spacing:2px}
.pauta .base{color:#6b543a;font-style:italic;margin:0 0 14px}
.tarefa{border-bottom:1px dotted #b49b6d;padding:10px 0}
.tarefa b{font-size:18px}.tarefa code{background:#3a2a16;color:#ffcf5e;padding:1px 8px;border-radius:4px;font-size:14px}
.tarefa small{display:block;color:#6b543a;margin-top:3px}
.consulta{margin-top:22px;background:#2b2116;color:#efe6d0;border-radius:8px;padding:18px 20px}
.consulta label{font-variant:small-caps;letter-spacing:1px}
.consulta input{width:100%;margin:8px 0;padding:10px;font-size:17px;font-family:monospace;border-radius:5px;border:2px solid #b9822e;background:#171f2e;color:#ffcf5e}
.consulta button{background:#b9822e;color:#21150c;border:0;padding:10px 22px;font-size:16px;font-family:Georgia,serif;border-radius:5px;cursor:pointer;font-weight:bold}
#resultado{white-space:pre-wrap;font-family:monospace;font-size:14px;margin:12px 0 0;color:#d9e6c8}
</style></head><body>
<div class="cena">
 <div class="torre">
  <div class="telhado"></div><div class="sino">— o sino toca nas horas marcadas —</div>
  <div class="mostrador" id="mostrador">
    <div class="ponteiro" id="hora"></div><div class="ponteiro" id="minuto"></div><div class="eixo"></div>
  </div>
  <div class="engrenagens"><div class="eng menor"></div><div class="eng"></div><div class="eng menor"></div></div>
  <h1>Agendador Universal</h1><p>ARA 605 · tarefas programadas, simuladas localmente</p>
 </div>
 <div>
  <div class="pauta"><h2>Pauta da torre</h2><p class="base" id="base"></p><div id="tarefas"></div>
  <p id="resumo"></p></div>
  <div class="consulta"><label for="cron">Consultar uma expressão cron</label>
   <input id="cron" value="30 6 * * 1-5" spellcheck="false">
   <button id="consultar">Ver próximas badaladas</button>
   <p id="resultado"></p></div>
 </div>
</div>
<script>
const mostrador=document.getElementById('mostrador');
for(let n=1;n<=12;n++){const a=(n/12)*2*Math.PI;const s=document.createElement('span');
 s.className='numero';s.textContent=n;
 s.style.left=(50+40*Math.sin(a))+'%';s.style.top=(50-40*Math.cos(a))+'%';mostrador.appendChild(s);}
function ponteiros(h,m){
 document.getElementById('hora').style.transform='translateX(-50%) rotate('+((h%12)*30+m/2)+'deg)';
 document.getElementById('minuto').style.transform='translateX(-50%) rotate('+(m*6)+'deg)';}
async function carregar(){
 const r=await fetch('/api/demo');const d=await r.json();
 document.getElementById('base').textContent='Base da simulação: '+d.base+' · janela de 7 dias · nada é executado de verdade';
 const cx=document.getElementById('tarefas');cx.innerHTML='';
 d.tarefas.forEach(t=>{const div=document.createElement('div');div.className='tarefa';
  div.innerHTML='<b>'+t.nome+'</b> <code>'+t.cron+'</code> — '+t.descricao+
   '<small>próxima: '+t.proximas[0]+' · '+t.execucoes7Dias+'x em 7 dias · comando: '+t.comandoMascarado+'</small>';
  cx.appendChild(div);});
 document.getElementById('resumo').textContent='Total simulado: '+d.totalExecucoes7Dias+
  ' execuções em 7 dias, com '+d.conflitos7Dias+' conflito(s) de horário para revisar.';
 const prox=d.tarefas[0].proximas[0];ponteiros(Number(prox.slice(11,13)),Number(prox.slice(14,16)));
}
document.getElementById('consultar').onclick=async()=>{
 const cron=document.getElementById('cron').value;
 const r=await fetch('/api/proxima',{method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify({cron:cron,quantidade:5})});
 const d=await r.json();const out=document.getElementById('resultado');
 if(!r.ok){out.textContent='Erro: '+d.erro;return;}
 out.textContent=d.descricao+'\\n'+d.proximas.join('\\n');
 const p=d.proximas[0];ponteiros(Number(p.slice(11,13)),Number(p.slice(14,16)));
};
carregar();
</script></body></html>`;
