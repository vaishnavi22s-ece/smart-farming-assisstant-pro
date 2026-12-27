const $ = id => document.getElementById(id);

const questions = [
  { key: 'soil', icon: '', text: 'What is your soil type?', options: [['Black','black'], ['Red','red'], ['Sandy','sandy'], ['Clay','clay']] },
  { key: 'state', icon: '', text: 'Where is your farm?', options: ['Andhra Pradesh','Telangana','Tamil Nadu','Karnataka','Kerala'].map(s => [s, s]) },
  { key: 'ph', icon: '', text: 'What is your soil pH?', options: [['Below 6','acidic'], ['6 to 7.5','neutral'], ['Above 7.5','alkaline'], ["I don't know",'unknown']] },
  { key: 'water', icon: '', text: 'How much water do you have?', options: [['Very little','low'], ['Some','medium'], ['Plenty','high']] }
];

const soilColors = { black: '#2b2622', red: '#a4432a', sandy: '#d9b877', clay: '#8a5a3c' };

const crops = {
  black: { low: 'Sorghum (Jowar)', medium: 'Cotton', high: 'Sugarcane' },
  red:   { low: 'Ragi', medium: 'Groundnut', high: 'Rice' },
  sandy: { low: 'Bajra', medium: 'Watermelon', high: 'Maize' },
  clay:  { low: 'Chickpea', medium: 'Wheat', high: 'Rice' }
};
const need = { low: 'Low', medium: 'Medium', high: 'High' };

let step = 0, answers = {}, lastScreen = 'home';

function show(id) {
  ['home','choice','quiz','result','health','help'].forEach(s => $(s).hidden = s !== id);
}

function ask() {
  const q = questions[step];
  $('progress').value = step + 1;
  $('icon').textContent = q.icon;
  $('question').textContent = q.text;
  $('options').innerHTML = '';
  q.options.forEach(([label, value]) => {
    const b = document.createElement('button');
    b.textContent = label;
    if (q.key === 'soil') {
      const dot = document.createElement('span');
      dot.style.cssText = 'display:inline-block;width:22px;height:22px;border-radius:50%;margin-right:10px;vertical-align:middle;background:' + soilColors[value];
      b.prepend(dot);
    }
    b.onclick = () => {
      answers[q.key] = value;
      step++;
      step < questions.length ? ask() : finish();
    };
    $('options').appendChild(b);
  });
  show('quiz');
}

function finish() {
  $('crop').textContent = 'Suggested crop: ' + crops[answers.soil][answers.water];
  $('water').textContent = '💧 Water available: ' + need[answers.water];
  const tips = [];
  if (answers.water === 'low') tips.push('⚠️ Water is limited, so avoid thirsty crops.');
  if (answers.ph === 'acidic') tips.push('Your soil is acidic. Lime can help.');
  if (answers.ph === 'alkaline') tips.push('Your soil is alkaline. Gypsum or compost can help.');
  if (answers.ph === 'unknown') tips.push('Get your soil tested to know its pH.');
  tips.push('Please confirm with your local KVK before sowing.');
  $('advice').textContent = tips.join(' ');
  show('result');
}

function start() { step = 0; answers = {}; ask(); }

$('startBtn').onclick = () => show('choice');
$('suggestBtn').onclick = start;
$('watchBtn').onclick = openMonitor;
$('choiceBack').onclick = () => show('home');
$('againBtn').onclick = start;
$('backBtn').onclick = () => { if (step === 0) show('home'); else { step--; ask(); } };
$('helpBtn').onclick = () => {
  const open = ['home','choice','quiz','result','health'].find(s => !$(s).hidden);
  if (open) lastScreen = open;
  show('help');
};
$('closeBtn').onclick = () => show(lastScreen);

// Exit button: clears answers and returns to the first page
const exitBtn = document.createElement('button');
exitBtn.textContent = 'Exit';
const group = document.createElement('div');
group.style.cssText = 'display:flex;gap:8px';
group.append($('helpBtn'), exitBtn);
document.querySelector('header').append(group);
exitBtn.onclick = () => { step = 0; answers = {}; lastScreen = 'home'; show('home'); };


// ---------- CROP HEALTH (sensor monitoring) ----------
// Later, the sensor board writes readings to a database (for example Firebase)
// under each kit's device ID. Put that fetch() inside getReading().
// Expected shape: { moisture: 35, ph: 6.8 }
const DEMO_READING = { moisture: 35, ph: 6.8 };

async function getReading(deviceId) {
  // const r = await fetch('https://YOUR-PROJECT.firebaseio.com/devices/' + deviceId + '.json');
  // return await r.json();
  return DEMO_READING;
}

function assess(moisture, ph) {
  const problems = [];
  let level = 'good';
  if (moisture < 20)      { level = 'bad';  problems.push('Soil is very dry. Water your crop today.'); }
  else if (moisture < 30) { if (level !== 'bad') level = 'warn'; problems.push('Soil is getting dry. Plan to water soon.'); }
  else if (moisture > 80) { if (level !== 'bad') level = 'warn'; problems.push('Soil is waterlogged. Stop watering and drain the field.'); }
  if (ph < 5.5)      { level = 'bad';  problems.push('Soil is too acidic. Lime can help.'); }
  else if (ph < 6)   { if (level !== 'bad') level = 'warn'; problems.push('Soil is slightly acidic.'); }
  else if (ph > 8)   { level = 'bad';  problems.push('Soil is too alkaline. Gypsum or compost can help.'); }
  else if (ph > 7.5) { if (level !== 'bad') level = 'warn'; problems.push('Soil is slightly alkaline.'); }
  if (!problems.length) problems.push('Your crop conditions look good. Keep going.');
  const title = { good: 'Healthy', warn: 'Needs attention', bad: 'Danger' }[level];
  return { level, title, advice: problems.join(' ') };
}

async function checkCrop(id) {
  $('healthMsg').textContent = 'Reading sensor...';
  try {
    const r = await getReading(id);
    const a = assess(r.moisture, r.ph);
    $('statusBox').textContent = a.title;
    $('statusBox').className = 'statusbox ' + a.level;
    $('mVal').textContent = r.moisture + '%';
    $('pVal').textContent = r.ph;
    $('hAdvice').textContent = a.advice;
    $('readings').hidden = false;
    $('healthMsg').textContent = '';
  } catch (e) {
    $('healthMsg').textContent = 'Could not read the sensor. Check the device ID and try again.';
  }
}

function openMonitor() {
  $('readings').hidden = true;
  $('statusBox').textContent = 'No reading yet';
  $('statusBox').className = 'statusbox';
  $('healthMsg').textContent = '';
  show('health');
}
$('monitorBtn').onclick = openMonitor;
$('readBtn').onclick = () => {
  const id = $('deviceId').value.trim();
  if (!id) { $('healthMsg').textContent = 'Please enter your device ID.'; return; }
  checkCrop(id);
};
$('demoBtn').onclick = () => checkCrop('demo');
$('healthBack').onclick = () => show('choice');
