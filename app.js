// Tonight: Monday 2026-12-07, 24:00 in Asia/Shanghai.
// Deliberately never rolls over to a fresh night after the deadline.
const DEADLINE = Date.parse('2026-12-08T00:00:00+08:00');
const DAY_START = DEADLINE - 86400000;
function getCountdown(now) {
  const elapsed = now >= DEADLINE;
  const total = Math.floor(Math.abs(DEADLINE - now) / 1000);
  return {elapsed, days:Math.floor(total/86400),hours:Math.floor(total/3600)%24,minutes:Math.floor(total/60)%60,seconds:total%60,progress:Math.max(0,Math.min(100,(now-DAY_START)/(DEADLINE-DAY_START)*100))};
}
function render() {
  const value = getCountdown(Date.now());
  for (const key of ['days','hours','minutes','seconds']) document.getElementById(key).textContent=String(value[key]).padStart(2,'0');
  document.getElementById('heading').innerHTML=value.elapsed?'今晚约定已超时<span class="dots">……</span>':'今晚结束还有<span class="dots">……</span>';
  document.getElementById('deadline-label').textContent=value.elapsed?'约定已过':'今晚截止';
  document.getElementById('status').textContent=value.elapsed?'仍在等':'等稳定版';
  document.getElementById('progress').style.width=value.progress+'%';
  document.getElementById('progress-text').textContent=value.progress.toFixed(1)+'%';
}
render();setInterval(render,1000);

const coffeeButton = document.getElementById('coffee');
const totalElement = document.getElementById('coffee-total');
const syncElement = document.getElementById('coffee-sync');
const comboElement = document.getElementById('coffee-combo');
const particles = document.getElementById('coffee-particles');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let personalCoffees = 0, lastClick = 0, combo = 0, comboTimeout, lastRenderedTotal = null;
const thoughts = ['AA：alpha 发了，Windows 今晚。', 't4：还在打包。', '猫猫翻了个身。', 'AA：再等等。'];
function bump(element, className = 'bump') {
  element.classList.remove(className);
  void element.offsetWidth;
  element.classList.add(className);
}
function showCoffeeState({total, pending, failed}) {
  totalElement.textContent = total === null ? '—' : total.toLocaleString('zh-CN');
  if (total !== null && lastRenderedTotal !== null && total > lastRenderedTotal) bump(totalElement.parentElement);
  lastRenderedTotal = total;
  document.querySelectorAll('.cup-shelf svg').forEach((cup, index) => cup.classList.toggle('filled', total !== null && total > index));
  syncElement.dataset.state = failed ? 'error' : 'ok';
  syncElement.textContent = failed
    ? (pending ? `${pending} 杯待送达` : '稍后重试')
    : pending ? `${pending} 杯送达中`
    : total === null ? '连接中…' : '';
}
const coffeeStore = new SharedCoffeeStore(window.COFFEE_CONFIG, showCoffeeState);
coffeeStore.start();

function floatCoffee() {
  // Honour motion preferences while retaining the count and button feedback.
  if (reducedMotion.matches || document.documentElement.dataset.motion === 'paused' || !Element.prototype.animate) return;
  while (particles.childElementCount >= 24) particles.firstElementChild.remove();
  const rect = coffeeButton.getBoundingClientRect();
  const x = rect.left + rect.width * (.3 + Math.random() * .4) - 26;
  const y = rect.top - 22;
  const drift = (Math.random() - .5) * 150;
  const tilt = (Math.random() - .5) * 35;
  const cup = document.createElement('span');
  cup.className = 'coffee-particle';
  cup.style.left = `${x}px`; cup.style.top = `${y}px`;
  cup.style.setProperty('--cup-color', ['#a7c8df','#e8b4ae','#e5cf94'][personalCoffees % 3]);
  cup.innerHTML = '<svg viewBox="0 0 100 110"><use href="#coffee-cup"/></svg><b>+1</b>';
  particles.append(cup);
  const flight = cup.animate([
    {transform:`translate(0,8px) rotate(${tilt}deg) scale(.6)`,opacity:0},
    {transform:`translate(${drift * .15}px,-30px) rotate(${-tilt}deg) scale(1.05)`,opacity:1,offset:.15},
    {transform:`translate(${drift * .6}px,-130px) rotate(${tilt}deg) scale(1)`,opacity:1,offset:.6},
    {transform:`translate(${drift}px,-245px) rotate(${-tilt}deg) scale(.75)`,opacity:0}
  ], {duration:1600 + Math.random()*400,easing:'ease-out'});
  flight.onfinish = () => cup.remove();
}
coffeeButton.addEventListener('click', () => {
  personalCoffees++;
  const now = performance.now();
  combo = now - lastClick < 1400 ? combo + 1 : 1;
  lastClick = now;
  document.getElementById('personal-coffee').textContent = `你递了 ${personalCoffees} 杯`;
  document.getElementById('thought').textContent = thoughts[(personalCoffees-1) % thoughts.length];
  document.getElementById('speech').textContent = personalCoffees % 2 ? '收到。' : '今晚之前。';
  comboElement.textContent = combo > 1 ? `心意 × ${combo}` : '+1 杯心意';
  comboElement.classList.add('visible'); bump(comboElement);
  clearTimeout(comboTimeout); comboTimeout = setTimeout(() => comboElement.classList.remove('visible'), 1400);
  floatCoffee();
  coffeeStore.add();
});
