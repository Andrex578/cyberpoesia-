let audioCtx = null;
let beatTocando = false;
let beatInterval = null;
let step = 0;

function iniciarAudioContext() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

// Disparo único ao clicar na palavra "tiros"
function tocarDisparoUnico(e) {
  iniciarAudioContext();
  const agora = audioCtx.currentTime;

  // Estouro da pólvora (ruído branco filtrado)
  const bufferSize = audioCtx.sampleRate * 0.45;
  const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (audioCtx.sampleRate * 0.08));
  }

  const noise = audioCtx.createBufferSource();
  noise.buffer = buffer;

  const filter = audioCtx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1800, agora);
  filter.frequency.exponentialRampToValueAtTime(120, agora + 0.4);

  const gainNoise = audioCtx.createGain();
  gainNoise.gain.setValueAtTime(1.2, agora);
  gainNoise.gain.exponentialRampToValueAtTime(0.01, agora + 0.45);

  noise.connect(filter);
  filter.connect(gainNoise);
  gainNoise.connect(audioCtx.destination);
  noise.start(agora);

  // Impacto grave do disparo
  const osc = audioCtx.createOscillator();
  const gainOsc = audioCtx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(180, agora);
  osc.frequency.exponentialRampToValueAtTime(30, agora + 0.15);

  gainOsc.gain.setValueAtTime(1.0, agora);
  gainOsc.gain.exponentialRampToValueAtTime(0.01, agora + 0.15);

  osc.connect(gainOsc);
  gainOsc.connect(audioCtx.destination);
  osc.start(agora);
  osc.stop(agora + 0.16);

  // Efeitos visuais na tela (flash, tremor e marca)
  const flash = document.getElementById('flash');
  flash.style.opacity = '1';
  setTimeout(() => {
    flash.style.opacity = '0';
  }, 70);

  const muro = document.getElementById('muro');
  muro.classList.remove('tremor-ativo');
  void muro.offsetWidth;
  muro.classList.add('tremor-ativo');

  if (e && e.clientX) {
    const marca = document.createElement('div');
    marca.classList.add('marca-tiro');
    marca.style.left = (e.clientX - 10) + 'px';
    marca.style.top = (e.clientY - 10) + 'px';
    document.body.appendChild(marca);
  }
}

// Instrumentos do Breakbeat
function tocarKick(time) {
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.frequency.setValueAtTime(135, time);
  osc.frequency.exponentialRampToValueAtTime(38, time + 0.12);
  gain.gain.setValueAtTime(0.8, time);
  gain.gain.exponentialRampToValueAtTime(0.01, time + 0.25);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(time);
  osc.stop(time + 0.25);
}

function tocarSnare(time) {
  const bufferSize = audioCtx.sampleRate * 0.18;
  const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (audioCtx.sampleRate * 0.05));
  }
  const noise = audioCtx.createBufferSource();
  noise.buffer = buffer;

  const filter = audioCtx.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.value = 700;

  const gain = audioCtx.createGain();
  gain.gain.setValueAtTime(0.55, time);
  gain.gain.exponentialRampToValueAtTime(0.01, time + 0.18);

  noise.connect(filter);
  filter.connect(gain);
  gain.connect(audioCtx.destination);
  noise.start(time);
}

function tocarHiHat(time, aberto) {
  const dur = aberto ? 0.15 : 0.04;
  const bufferSize = audioCtx.sampleRate * dur;
  const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (audioCtx.sampleRate * (aberto ? 0.05 : 0.012)));
  }
  const noise = audioCtx.createBufferSource();
  noise.buffer = buffer;

  const filter = audioCtx.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.value = 6500;

  const gain = audioCtx.createGain();
  gain.gain.setValueAtTime(0.22, time);
  gain.gain.exponentialRampToValueAtTime(0.01, time + dur);

  noise.connect(filter);
  filter.connect(gain);
  gain.connect(audioCtx.destination);
  noise.start(time);
}

// Controle da batida Breakbeat
function toggleBreakbeat() {
  iniciarAudioContext();
  const btnTexto = document.getElementById('beat-texto');
  const pulso = document.getElementById('pulso-led');

  if (!beatTocando) {
    beatTocando = true;
    btnTexto.innerText = '❚❚ PAUSAR BEAT';
    pulso.classList.add('tocando');
    step = 0;

    // Tempos da batida Breakbeat (16 passos)
    const temposKick = new Set([0, 3, 6, 10]);
    const temposSnare = new Set([4, 12, 15]);

    beatInterval = setInterval(() => {
      const agora = audioCtx.currentTime;
      if (temposKick.has(step)) tocarKick(agora);
      if (temposSnare.has(step)) tocarSnare(agora);
      if (step % 2 === 0) tocarHiHat(agora, step === 14);

      step = (step + 1) % 16;
    }, 158);
  } else {
    beatTocando = false;
    clearInterval(beatInterval);
    btnTexto.innerText = '▶ LIGAR BREAKBEAT';
    pulso.classList.remove('tocando');
  }
}

// Escolha do final do poema
function revelarFinal(escolha) {
  const caixa = document.getElementById('resultado-final');
  if (escolha === 'flores') {
    caixa.innerHTML = '<span class="texto-flores">✿ FLORES: A arte da quebrada vence o concreto e escreve a própria história.</span>';
  } else {
    caixa.innerHTML = '...e não dez 10 <span class="palavra-tiro" onclick="tocarDisparoUnico(event)">tiros</span> cravejados na sua cara.';
  }
}
