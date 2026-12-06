// Fixed promise: Sunday 2026-12-06, 24:00 in Asia/Shanghai.
// Deliberately never rolls over to a fresh week after the deadline.
const DEADLINE = Date.parse('2026-12-07T00:00:00+08:00');
const WEEK_START = DEADLINE - 7 * 86400000;
function getCountdown(now) {
  const elapsed = now >= DEADLINE;
  const total = Math.floor(Math.abs(DEADLINE - now) / 1000);
  return {elapsed, days:Math.floor(total/86400),hours:Math.floor(total/3600)%24,minutes:Math.floor(total/60)%60,seconds:total%60,progress:Math.max(0,Math.min(100,(now-WEEK_START)/(DEADLINE-WEEK_START)*100))};
}
function render() {
  const value = getCountdown(Date.now());
  for (const key of ['days','hours','minutes','seconds']) document.getElementById(key).textContent=String(value[key]).padStart(2,'0');
  document.getElementById('heading').innerHTML=value.elapsed?'这周结束已经<span class="dots">……</span>':'这周结束还有<span class="dots">……</span>';
  document.getElementById('deadline-label').textContent=value.elapsed?'约定已超时':'约定截止';
  document.getElementById('status').textContent=value.elapsed?'已过约定时间':'尚未发布';
  document.getElementById('progress').style.width=value.progress+'%';
  document.getElementById('progress-text').textContent=value.progress.toFixed(1)+'%';
}
render();setInterval(render,1000);
let coffees=0,toastTimeout;
const thoughts=['收到！这杯喝完就……再改一个 bug。','AA：我不急，你先别把键盘敲坏。','猫猫翻了个身。开发继续。','咖啡已到账，灵感正在连接中……'];
document.getElementById('coffee').addEventListener('click',()=>{
  coffees++;
  document.getElementById('thought').textContent=thoughts[(coffees-1)%thoughts.length];
  document.getElementById('speech').textContent=coffees%2?'再改一个 bug 就好！':'我……我真的在写了！';
  const toast=document.getElementById('toast');toast.textContent=`已递出第 ${coffees} 杯虚拟咖啡，t4 说谢谢！`;toast.classList.add('show');
  clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>toast.classList.remove('show'),2500);
  const art=document.querySelector('.art');art.classList.remove('caffeinated');void art.offsetWidth;art.classList.add('caffeinated');
});
