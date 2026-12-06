const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const state = { slides: [], index: 0, playing: false, timer: null, logo: '', logoX: 50, logoY: 50 };
const defaults = { duration: 4, enter: 'fade', during: 'kenburns', x: 50, y: 50 };
const image = $('#currentImage'), stage = $('#stage'), overlay = $('#brandOverlay');

function toast(message, milliseconds = 3200) {
  const node = $('#toast'); node.textContent = message; node.classList.add('show');
  clearTimeout(node._timer); node._timer = setTimeout(() => node.classList.remove('show'), milliseconds);
}
function selected() { return state.slides[state.index]; }
function labelFor(effect) { return ({ fade: 'Suave', 'slide-left': '← Entrada', 'slide-right': 'Entrada →', 'turn-right': 'Virar →', 'turn-left': '← Virar', 'turn-up': 'Virar ↑', 'turn-down': 'Virar ↓', zoom: 'Zoom', none: 'Sem efeito' })[effect] || effect; }
function loadImage(src) { return new Promise((resolve, reject) => { const picture = new Image(); picture.onload = () => resolve(picture); picture.onerror = reject; picture.src = src; }); }
function waitFrame() { return new Promise(requestAnimationFrame); }

function renderList() {
  const list = $('#slideList');
  if (!state.slides.length) { list.innerHTML = '<p>Adicione uma ou mais imagens.</p>'; return; }
  list.innerHTML = state.slides.map((slide, index) => `<div class="slide-row ${index === state.index ? 'active' : ''}" draggable="true" data-index="${index}"><img src="${slide.src}"><span>Imagem ${index + 1}</span><button data-remove="${index}" title="Excluir">×</button></div>`).join('');
  bindReorder('.slide-row');
  $$('.slide-row').forEach(row => row.onclick = event => { if (event.target.closest('[data-remove]')) return; state.index = +row.dataset.index; show(false); });
  $$('[data-remove]').forEach(button => button.onclick = () => { state.slides.splice(+button.dataset.remove, 1); state.index = Math.max(0, Math.min(state.index, state.slides.length - 1)); show(false); });
}
function renderTimeline() {
  const track = $('#timelineTrack');
  if (!state.slides.length) { track.innerHTML = '<p>As imagens aparecerão aqui na ordem em que você adicioná-las.</p>'; return; }
  const colors = ['#ff8e66', '#72c6d5', '#b991f1', '#f2ba5e', '#6acb9c'];
  track.innerHTML = state.slides.map((slide, index) => `<article class="timeline-card ${index === state.index ? 'active' : ''}" draggable="true" data-index="${index}" style="--card:${colors[index % colors.length]}"><img src="${slide.src}"><em>${slide.duration}s</em><small>${index + 1}. ${labelFor(slide.enter)}</small></article>`).join('');
  bindReorder('.timeline-card');
  $$('.timeline-card').forEach(card => card.onclick = () => { state.index = +card.dataset.index; show(false); });
}
function bindReorder(selector) {
  $$(selector).forEach(element => {
    element.ondragstart = () => { state.reorderFrom = +element.dataset.index; element.classList.add('dragging'); };
    element.ondragend = () => element.classList.remove('dragging');
    element.ondragover = event => event.preventDefault();
    element.ondrop = event => {
      event.preventDefault(); const target = +element.dataset.index, source = state.reorderFrom;
      if (source === undefined || source === target) return;
      const active = selected(), [moved] = state.slides.splice(source, 1); state.slides.splice(target, 0, moved);
      state.index = state.slides.indexOf(active); state.reorderFrom = undefined; show(false); toast('Ordem das imagens atualizada.');
    };
  });
}
function refreshControls() {
  const slide = selected(); if (!slide) return;
  $('#duration').value = slide.duration; $('#durationOut').textContent = `${slide.duration} s`;
  $('#enter').value = slide.enter; $('#during').value = slide.during;
}
function show(schedule = true) {
  clearTimeout(state.timer);
  if (!state.slides.length) { stage.classList.remove('show'); $('#counter').textContent = 'Sem imagens'; renderList(); renderTimeline(); return; }
  state.index = (state.index + state.slides.length) % state.slides.length;
  const slide = selected(); image.className = ''; void image.offsetWidth;
  image.src = slide.src; image.style.objectPosition = `${slide.x}% ${slide.y}%`; stage.classList.add('show');
  if (slide.enter !== 'none') image.classList.add(`anim-${slide.enter}`); if (slide.during === 'kenburns') image.classList.add('motion');
  $('#counter').textContent = `${state.index + 1} de ${state.slides.length} imagens`;
  renderList(); renderTimeline(); refreshControls();
  if (state.playing && schedule) state.timer = setTimeout(() => { state.index++; show(); }, slide.duration * 1000);
}
function moveLogo(x, y) { state.logoX = Math.max(3, Math.min(97, x)); state.logoY = Math.max(3, Math.min(97, y)); overlay.style.left = `${state.logoX}%`; overlay.style.top = `${state.logoY}%`; }
function updateBrand() {
  const text = $('#brandText').value.trim(); $('#logoOverlay').src = state.logo; $('#logoOverlay').classList.toggle('hidden', !state.logo);
  $('#textOverlay').textContent = state.logo ? '' : text; overlay.classList.toggle('hidden', !state.logo && !text);
  overlay.style.width = `${$('#logoSize').value}%`; $('#logoSizeOut').textContent = `${$('#logoSize').value}%`; moveLogo(state.logoX, state.logoY);
  if ($('#saveLogo').checked) localStorage.setItem('loop-brand', JSON.stringify({ logo: state.logo, text, size: $('#logoSize').value, x: state.logoX, y: state.logoY }));
}
function applyValue(key, value, scope) { if (!selected()) return; (scope === 'all' ? state.slides : [selected()]).forEach(slide => slide[key] = value); show(false); }
function toggle() {
  if (!state.slides.length) return toast('Adicione imagens antes de iniciar a prévia.');
  state.playing = !state.playing; const label = state.playing ? '❚❚ Pausar' : '▶ Reproduzir em loop'; $('#play').textContent = label; $('#previewBtn').textContent = label;
  if (state.playing) show(); else clearTimeout(state.timer);
}
function openPresentation() {
  if (!state.slides.length) return toast('Adicione imagens antes de apresentar.');
  let index = state.index;
  const screen = document.createElement('section'); screen.className = 'presentation-screen';
  screen.innerHTML = `<div class="presentation-bar"><strong>Loop Studio</strong><span class="presentation-count"></span><button class="presentation-exit">× Sair</button></div><div class="presentation-slide"><img alt="Apresentação"><div class="presentation-brand"></div></div><div class="presentation-help">← → para avançar ou voltar</div><button class="presentation-prev" aria-label="Anterior">‹</button><button class="presentation-next" aria-label="Próximo">›</button>`;
  const picture = screen.querySelector('.presentation-slide img'), counter = screen.querySelector('.presentation-count'), brand = screen.querySelector('.presentation-brand');
  const render = () => { const slide = state.slides[index]; picture.src = slide.src; picture.style.objectPosition = `${slide.x}% ${slide.y}%`; counter.textContent = `${index + 1} de ${state.slides.length}`; brand.innerHTML = ''; if (state.logo) { const logo = new Image(); logo.src = state.logo; brand.append(logo); } else brand.textContent = $('#brandText').value.trim(); brand.style.left = `${state.logoX}%`; brand.style.top = `${state.logoY}%`; brand.style.width = `${$('#logoSize').value}%`; };
  const move = direction => { index = (index + direction + state.slides.length) % state.slides.length; render(); };
  const close = () => { window.removeEventListener('keydown', keys); screen.remove(); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); };
  const keys = event => { if (event.key === 'ArrowRight' || event.key === 'PageDown' || event.key === ' ') { event.preventDefault(); move(1); } if (event.key === 'ArrowLeft' || event.key === 'PageUp') { event.preventDefault(); move(-1); } if (event.key === 'Escape') close(); };
  screen.querySelector('.presentation-next').onclick = () => move(1); screen.querySelector('.presentation-prev').onclick = () => move(-1); screen.querySelector('.presentation-exit').onclick = close;
  document.body.append(screen); render(); window.addEventListener('keydown', keys); screen.requestFullscreen?.().catch(() => {});
}
async function exportInteractivePresentation() {
  if (!state.slides.length) return toast('Adicione imagens antes de criar a apresentação interativa.');
  const options = await askFileName('Apresentação interativa', 'html'); if (!options) return;
  const data = JSON.stringify({ slides: state.slides.map(slide => ({ src: slide.src, x: slide.x, y: slide.y })), logo: state.logo, text: $('#brandText').value.trim(), logoX: state.logoX, logoY: state.logoY, logoSize: $('#logoSize').value }).replace(/</g, '\\u003c');
  const file = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Apresentação</title><style>*{box-sizing:border-box}body{margin:0;background:#090914;color:#fff;font-family:Arial,sans-serif;overflow:hidden}#slide{width:100vw;height:100vh;object-fit:contain;background:#111;display:block}#brand{position:fixed;transform:translate(-50%,-50%);z-index:2;max-width:46%;color:#fff;font-weight:bold;text-shadow:0 2px 6px #000;text-align:center}#brand img{width:100%;max-height:100%;object-fit:contain}.top{position:fixed;z-index:3;top:0;left:0;right:0;display:flex;justify-content:space-between;padding:14px 18px;background:linear-gradient(#12112de8,transparent);font-size:13px}.arrow{position:fixed;z-index:3;top:50%;transform:translateY(-50%);border:1px solid #ffffff55;border-radius:12px;background:#171631a8;color:#fff;font-size:42px;line-height:1;padding:7px 15px;cursor:pointer}.prev{left:16px}.next{right:16px}.help{position:fixed;z-index:3;bottom:14px;left:50%;transform:translateX(-50%);font-size:12px;color:#d8d4ec;background:#16152ca8;padding:7px 11px;border-radius:8px}@media(max-width:600px){.arrow{font-size:28px;padding:5px 10px}.prev{left:7px}.next{right:7px}}</style></head><body><div class="top"><strong>Apresentação</strong><span id="counter"></span></div><img id="slide" alt="Imagem da apresentação"><div id="brand"></div><button class="arrow prev" aria-label="Anterior">‹</button><button class="arrow next" aria-label="Próximo">›</button><div class="help">Use as setas ← →</div><script>const data=${data};let index=0;const image=document.getElementById('slide'),brand=document.getElementById('brand'),counter=document.getElementById('counter');function render(){const s=data.slides[index];image.src=s.src;image.style.objectPosition=s.x+'% '+s.y+'%';counter.textContent=(index+1)+' de '+data.slides.length;brand.innerHTML='';brand.style.left=data.logoX+'%';brand.style.top=data.logoY+'%';brand.style.width=data.logoSize+'%';if(data.logo){const pic=new Image();pic.src=data.logo;brand.append(pic)}else brand.textContent=data.text||''}function move(n){index=(index+n+data.slides.length)%data.slides.length;render()}document.querySelector('.next').onclick=()=>move(1);document.querySelector('.prev').onclick=()=>move(-1);window.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='PageDown'||e.key===' '){e.preventDefault();move(1)}if(e.key==='ArrowLeft'||e.key==='PageUp'){e.preventDefault();move(-1)}});render();</script></body></html>`;
  await download(new Blob([file], { type: 'text/html;charset=utf-8' }), options.fileName, options.handle);
  toast('Apresentação interativa criada. Envie como documento pelo WhatsApp.', 5200);
}

$('#images').onchange = event => {
  [...event.target.files].filter(file => file.type.startsWith('image/')).forEach(file => {
    const reader = new FileReader(); reader.onload = () => { state.slides.push({ src: reader.result, ...defaults }); if (state.slides.length === 1) show(false); else { renderList(); renderTimeline(); } }; reader.readAsDataURL(file);
  }); event.target.value = '';
};
$('#orientation').onclick = event => { const button = event.target.closest('button[data-ratio]'); if (!button) return; $$('#orientation button').forEach(item => item.classList.toggle('active', item === button)); stage.style.setProperty('--ratio', button.dataset.ratio); };
$('#frame').onchange = event => { const wrap = $('#frameWrap'); wrap.className = 'frame-wrap'; if (event.target.value !== 'none') wrap.classList.add(event.target.value); };
$('#logo').onchange = event => { const file = event.target.files[0]; if (!file) return; const reader = new FileReader(); reader.onload = () => { state.logo = reader.result; const keep = confirm('Deseja guardar esta logo neste aparelho para usar nas próximas apresentações?'); $('#saveLogo').checked = keep; updateBrand(); toast(keep ? 'Logo guardada neste aparelho.' : 'Logo adicionada a esta apresentação.'); }; reader.readAsDataURL(file); };
$('#brandText').oninput = updateBrand; $('#logoSize').oninput = updateBrand; $('#saveLogo').onchange = updateBrand;
$('#duration').oninput = event => { const duration = +event.target.value; $('#durationOut').textContent = `${duration} s`; applyValue('duration', duration, $('#durationScope').value); };
$('#enter').onchange = event => applyValue('enter', event.target.value, $('#transitionScope').value);
$('#during').onchange = event => applyValue('during', event.target.value, $('#transitionScope').value);
$('#play').onclick = toggle; $('#previewBtn').onclick = toggle; $('#next').onclick = () => { state.index++; show(false); }; $('#prev').onclick = () => { state.index--; show(false); };
$('#presentBtn').onclick = openPresentation;
$('#exportHtmlBtn').onclick = exportInteractivePresentation;

let logoDragging = false, imageDragging = false;
overlay.addEventListener('pointerdown', event => { logoDragging = true; overlay.setPointerCapture(event.pointerId); });
overlay.addEventListener('pointermove', event => { if (!logoDragging) return; const box = stage.getBoundingClientRect(); moveLogo((event.clientX - box.left) / box.width * 100, (event.clientY - box.top) / box.height * 100); if ($('#saveLogo').checked) updateBrand(); });
overlay.addEventListener('pointerup', () => logoDragging = false); overlay.addEventListener('pointercancel', () => logoDragging = false);
image.addEventListener('pointerdown', event => { if (!selected()) return; imageDragging = true; image.setPointerCapture(event.pointerId); toast('Arraste para posicionar a imagem sem cortar.'); });
image.addEventListener('pointermove', event => { if (!imageDragging || !selected()) return; const box = stage.getBoundingClientRect(); selected().x = Math.max(0, Math.min(100, (event.clientX - box.left) / box.width * 100)); selected().y = Math.max(0, Math.min(100, (event.clientY - box.top) / box.height * 100)); image.style.objectPosition = `${selected().x}% ${selected().y}%`; });
image.addEventListener('pointerup', () => imageDragging = false); image.addEventListener('pointercancel', () => imageDragging = false);

async function drawSlide(canvas, context, slide, logo) {
  const source = await loadImage(slide.src), width = canvas.width, height = canvas.height;
  context.fillStyle = '#151515'; context.fillRect(0, 0, width, height);
  const scale = Math.min(width / source.width, height / source.height), drawWidth = source.width * scale, drawHeight = source.height * scale;
  context.drawImage(source, (width - drawWidth) * (slide.x / 100), (height - drawHeight) * (slide.y / 100), drawWidth, drawHeight);
  if (logo) { const size = width * (+$('#logoSize').value / 100); context.drawImage(logo, width * state.logoX / 100 - size / 2, height * state.logoY / 100 - size / 2, size, size * logo.height / logo.width); }
  else if ($('#brandText').value.trim()) { context.font = `bold ${Math.max(18, width * .04)}px sans-serif`; context.fillStyle = 'white'; context.textAlign = 'center'; context.textBaseline = 'middle'; context.shadowColor = '#000'; context.shadowBlur = 5; context.fillText($('#brandText').value.trim(), width * state.logoX / 100, height * state.logoY / 100); context.shadowBlur = 0; }
}
function qualitySettings(level) {
  const settings = {
    leve: { landscape: [854, 480], portrait: [480, 854], bitrate: 5000000 },
    hd: { landscape: [1280, 720], portrait: [720, 1280], bitrate: 12000000 },
    maxima: { landscape: [1920, 1080], portrait: [1080, 1920], bitrate: 22000000 }
  }[level] || { landscape: [1280, 720], portrait: [720, 1280], bitrate: 12000000 };
  const portrait = getComputedStyle(stage).getPropertyValue('--ratio').trim() === '9 / 16', size = portrait ? settings.portrait : settings.landscape;
  return { width: size[0], height: size[1], bitrate: settings.bitrate };
}
function askExportOptions(kind, extension) {
  return new Promise(resolve => {
    const dialog = document.createElement('div'); dialog.className = 'quality-dialog';
    dialog.innerHTML = `<div class="quality-card"><button class="quality-close" aria-label="Fechar">×</button><span>ANTES DE SALVAR</span><h2>Salvar ${kind}</h2><label class="file-name-label">Nome do arquivo<input id="exportFileName" value="apresentacao-loop" maxlength="60"></label><p>Escolha a qualidade. Maior qualidade deixa o arquivo maior e a criação mais demorada.</p><div class="quality-options"><button data-quality="leve"><b>Leve</b><small>480p · arquivo menor</small></button><button data-quality="hd" class="chosen"><b>HD</b><small>720p · recomendado</small></button><button data-quality="maxima"><b>Máxima</b><small>1080p · mais nitidez</small></button></div></div>`;
    const close = value => { dialog.remove(); resolve(value); };
    dialog.querySelector('.quality-close').onclick = () => close(null);
    dialog.querySelectorAll('[data-quality]').forEach(button => button.onclick = async () => {
      const baseName = (dialog.querySelector('#exportFileName').value.trim() || 'apresentacao-loop').replace(/[\\/:*?"<>|]/g, '-');
      let handle = null;
      if (window.showSaveFilePicker) {
        try { handle = await window.showSaveFilePicker({ suggestedName: `${baseName}.${extension}`, types: [{ description: `${kind} ${extension.toUpperCase()}`, accept: { [extension === 'mp4' ? 'video/mp4' : 'image/gif']: [`.${extension}`] } }] }); }
        catch (error) { if (error.name === 'AbortError') return; }
      }
      close({ quality: button.dataset.quality, fileName: `${baseName}.${extension}`, handle });
    });
    dialog.onclick = event => { if (event.target === dialog) close(null); }; document.body.append(dialog);
  });
}
function askFileName(kind, extension) {
  return new Promise(resolve => {
    const dialog = document.createElement('div'); dialog.className = 'quality-dialog';
    dialog.innerHTML = `<div class="quality-card file-card"><button class="quality-close" aria-label="Fechar">×</button><span>CRIAR ARQUIVO</span><h2>${kind}</h2><p>Este arquivo abre no navegador, sem instalar programas.</p><label class="file-name-label">Título que aparecerá no link<input id="presentationTitle" value="Minha apresentação" maxlength="70"></label><label class="file-name-label">Nome do arquivo<input id="plainFileName" value="apresentacao-interativa" maxlength="60"></label><button class="save-file-button">Escolher pasta e salvar</button></div>`;
    const close = value => { dialog.remove(); resolve(value); };
    dialog.querySelector('.quality-close').onclick = () => close(null);
    dialog.querySelector('.save-file-button').onclick = async () => {
      const baseName = (dialog.querySelector('#plainFileName').value.trim() || 'apresentacao-interativa').replace(/[\\/:*?"<>|]/g, '-');
      let handle = null;
      if (window.showSaveFilePicker) {
        try { handle = await window.showSaveFilePicker({ suggestedName: `${baseName}.${extension}`, types: [{ description: 'Apresentação interativa', accept: { 'text/html': ['.html'] } }] }); }
        catch (error) { if (error.name === 'AbortError') return; }
      }
      close({ fileName: `${baseName}.${extension}`, coverFileName: `${baseName}-capa.png`, title: dialog.querySelector('#presentationTitle').value.trim() || 'Minha apresentação', handle });
    };
    dialog.onclick = event => { if (event.target === dialog) close(null); }; document.body.append(dialog);
  });
}
async function download(blob, name, handle) {
  if (handle) { const writable = await handle.createWritable(); await writable.write(blob); await writable.close(); return; }
  const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = name; link.click(); setTimeout(() => URL.revokeObjectURL(link.href), 8000);
}
function setBusy(button, text) { button.disabled = true; button.dataset.label = button.textContent; button.textContent = text; }
function clearBusy(button) { button.disabled = false; button.textContent = button.dataset.label || button.textContent; }
function pause(milliseconds) { return new Promise(resolve => setTimeout(resolve, milliseconds)); }

async function exportGifHD() {
  if (!state.slides.length) return toast('Adicione imagens antes de exportar.');
  const options = await askExportOptions('GIF', 'gif'); if (!options) return; const quality = options.quality;
  const button = $('#exportGifBtn'); setBusy(button, 'Preparando GIF HD…');
  try {
    const { GIFEncoder, quantize, applyPalette } = await import('https://cdn.jsdelivr.net/npm/gifenc@1.0.3/+esm');
    const { width, height } = qualitySettings(quality), canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
    const context = canvas.getContext('2d', { willReadFrequently: true }), encoder = GIFEncoder(), logo = state.logo ? await loadImage(state.logo) : null;
    for (let index = 0; index < state.slides.length; index++) {
      const slide = state.slides[index]; await drawSlide(canvas, context, slide, logo);
      const rgba = context.getImageData(0, 0, width, height).data, palette = quantize(rgba, 256, { format: 'rgb565' }), indexed = applyPalette(rgba, palette, 'rgb565');
      encoder.writeFrame(indexed, width, height, { palette, delay: slide.duration * 1000, repeat: index === 0 ? 0 : undefined });
      button.textContent = `GIF HD ${Math.round((index + 1) / state.slides.length * 100)}%`; await waitFrame();
    }
    encoder.finish(); await download(new Blob([encoder.bytes()], { type: 'image/gif' }), options.fileName, options.handle); toast('GIF pronto. Envie como mídia no WhatsApp, não como documento.', 5200);
  } catch (error) { console.error(error); toast('Não foi possível criar o GIF HD. Atualize a página e tente novamente.'); }
  finally { clearBusy(button); }
}

async function exportMp4Direct(button, quality, fileName, handle) {
  if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) return false;
  const types = ['video/mp4;codecs=avc1.42E01E', 'video/mp4'];
  const type = types.find(candidate => MediaRecorder.isTypeSupported(candidate));
  if (!type) return false;
  const { width, height, bitrate } = qualitySettings(quality), canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
  const stream = canvas.captureStream(30), chunks = [], recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: bitrate });
  const finished = new Promise((resolve, reject) => { recorder.onstop = () => resolve(); recorder.onerror = () => reject(new Error('O gravador de vídeo foi interrompido.')); });
  recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
  const context = canvas.getContext('2d'), logo = state.logo ? await loadImage(state.logo) : null;
  recorder.start(1000);
  for (let index = 0; index < state.slides.length; index++) {
    button.textContent = `Gravando vídeo ${index + 1} de ${state.slides.length}…`;
    await drawSlide(canvas, context, state.slides[index], logo);
    await pause(state.slides[index].duration * 1000);
  }
  recorder.stop(); await finished; stream.getTracks().forEach(track => track.stop());
  if (!chunks.length) throw new Error('O navegador não entregou o arquivo de vídeo.');
  await download(new Blob(chunks, { type: 'video/mp4' }), fileName, handle);
  toast('MP4 pronto. Envie pelo WhatsApp como vídeo para manter a qualidade.', 5200);
  return true;
}

async function exportMp4() {
  if (!state.slides.length) return toast('Adicione imagens antes de exportar.');
  const options = await askExportOptions('MP4', 'mp4'); if (!options) return; const quality = options.quality;
  const button = $('#exportMp4Btn'); setBusy(button, 'Preparando vídeo…');
  try {
    if (await exportMp4Direct(button, quality, options.fileName, options.handle)) return;
    button.textContent = 'Baixando conversor…';
    const [{ FFmpeg }, { toBlobURL, fetchFile }] = await Promise.all([
      import('https://cdn.jsdelivr.net/npm/@ffmpeg/ffmpeg@0.12.10/dist/esm/index.js'),
      import('https://cdn.jsdelivr.net/npm/@ffmpeg/util@0.12.1/dist/esm/index.js')
    ]);
    const ffmpeg = new FFmpeg(), base = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/umd';
    ffmpeg.on('progress', ({ progress }) => { if (progress > 0) button.textContent = `Criando MP4 ${Math.min(99, Math.round(progress * 100))}%`; });
    await ffmpeg.load({ coreURL: await toBlobURL(`${base}/ffmpeg-core.js`, 'text/javascript'), wasmURL: await toBlobURL(`${base}/ffmpeg-core.wasm`, 'application/wasm') });
    const { width, height } = qualitySettings(quality), canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
    const context = canvas.getContext('2d'), logo = state.logo ? await loadImage(state.logo) : null, entries = [];
    for (let index = 0; index < state.slides.length; index++) {
      button.textContent = `Preparando imagem ${index + 1} de ${state.slides.length}…`; await drawSlide(canvas, context, state.slides[index], logo);
      const file = `slide-${String(index).padStart(3, '0')}.png`; await ffmpeg.writeFile(file, await fetchFile(await new Promise(resolve => canvas.toBlob(resolve, 'image/png'))));
      entries.push(`file '${file}'`, `duration ${state.slides[index].duration}`); await waitFrame();
    }
    entries.push(`file 'slide-${String(state.slides.length - 1).padStart(3, '0')}.png'`);
    await ffmpeg.writeFile('lista.txt', entries.join('\n'));
    button.textContent = 'Criando MP4…'; await ffmpeg.exec(['-f', 'concat', '-safe', '0', '-i', 'lista.txt', '-vf', 'format=yuv420p', '-c:v', 'libx264', '-movflags', '+faststart', 'apresentacao-loop.mp4']);
    const data = await ffmpeg.readFile('apresentacao-loop.mp4'); await download(new Blob([data], { type: 'video/mp4' }), options.fileName, options.handle); ffmpeg.terminate();
    toast('MP4 pronto. Envie pelo WhatsApp como vídeo para manter a qualidade.', 5200);
  } catch (error) { console.error(error); toast(`Não foi possível criar o MP4: ${error.message || 'o navegador bloqueou a gravação.'}`, 6500); }
  finally { clearBusy(button); }
}
$('#exportGifBtn').onclick = exportGifHD; $('#exportMp4Btn').onclick = exportMp4;

function importProject(project) {
  if (!project || project.kind !== 'loop-studio-project' || !Array.isArray(project.slides)) throw new Error('Este não é um projeto do Loop Studio.');
  state.slides = project.slides.map(slide => ({ src: slide.src || slide.data, x: slide.x ?? 50, y: slide.y ?? 50, duration: +slide.duration || 4, enter: slide.enter || slide.transition || 'fade', during: slide.during || 'kenburns' }));
  state.index = 0; state.logo = project.logo || ''; state.logoX = project.logoX ?? 50; state.logoY = project.logoY ?? 50;
  $('#brandText').value = project.brandText || ''; $('#logoSize').value = project.logoSize || 16; updateBrand(); show(false); toast('Projeto importado. Agora você pode exportar GIF ou MP4.');
}
function askProjectName() { return new Promise(resolve => { const box = document.createElement('div'); box.className = 'quality-dialog'; box.innerHTML = `<div class="quality-card file-card"><button class="quality-close">×</button><span>EXPORTAR PROJETO</span><h2>Salvar imagens e ajustes</h2><p>Escolha o nome. A pasta será escolhida em seguida.</p><label class="file-name-label">Nome do projeto<input id="projectName" value="meu-projeto-loopstudio" maxlength="60"></label><button class="save-file-button">Escolher pasta e salvar</button></div>`; const done = value => { box.remove(); resolve(value); }; box.querySelector('.quality-close').onclick = () => done(null); box.querySelector('.save-file-button').onclick = () => done((box.querySelector('#projectName').value.trim() || 'meu-projeto-loopstudio').replace(/[\\/:*?"<>|]/g, '-')); document.body.append(box); }); }
$('#importProject').onchange = event => { const file = event.target.files[0]; if (!file) return; const reader = new FileReader(); reader.onload = () => { try { importProject(JSON.parse(reader.result)); } catch (error) { toast(error.message || 'Não foi possível abrir o projeto.'); } }; reader.readAsText(file); event.target.value = ''; };
$('#homeBtn').onclick = () => { location.href = 'home.html'; };
$('#toGoogleBtn').textContent = '⇩ Exportar projeto';
$('#toGoogleBtn').onclick = async () => {
  if (!state.slides.length) return toast('Adicione imagens antes de levar o projeto ao Google.');
  const fileTitle = await askProjectName(); if (!fileTitle) return;
  const project = { kind: 'loop-studio-project', version: 1, title: 'Minha apresentação', logo: state.logo, logoX: state.logoX, logoY: state.logoY, logoSize: $('#logoSize').value, brandText: $('#brandText').value.trim(), slides: state.slides.map(slide => ({ data: slide.src, x: slide.x, y: slide.y, duration: slide.duration, transition: slide.enter, enter: slide.enter, during: slide.during })) };
  const name = (fileTitle || 'meu-projeto-loopstudio').replace(/[\\/:*?"<>|]/g, '-'), blob = new Blob([JSON.stringify(project)], { type: 'application/json' });
  try { if (window.showSaveFilePicker) { const handle = await window.showSaveFilePicker({ suggestedName: `${name}.loopstudio`, types: [{ description: 'Projeto Loop Studio', accept: { 'application/json': ['.loopstudio'] } }] }); const writable = await handle.createWritable(); await writable.write(blob); await writable.close(); } else { const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = `${name}.loopstudio`; link.click(); setTimeout(() => URL.revokeObjectURL(link.href), 1000); } toast('Projeto exportado. Você poderá importar no outro modo.', 6000); } catch (error) { if (error.name !== 'AbortError') toast('Não foi possível salvar o projeto.'); }
};

try { const saved = JSON.parse(localStorage.getItem('loop-brand')); if (saved) { state.logo = saved.logo || ''; state.logoX = saved.x || 50; state.logoY = saved.y || 50; $('#brandText').value = saved.text || ''; $('#logoSize').value = saved.size || 16; $('#saveLogo').checked = true; updateBrand(); } } catch { localStorage.removeItem('loop-brand'); }
const styles = document.createElement('style');
styles.textContent = `body{padding-top:82px}header{position:fixed!important;top:0;left:0;right:0;z-index:50;height:82px;background:linear-gradient(112deg,#151527 0%,#26264d 52%,#34265d 100%);border-bottom:3px solid #ff7b52;box-shadow:0 8px 25px #211b4730;padding:0 44px;overflow:hidden}header:after{content:'';position:absolute;width:420px;height:180px;border-radius:50%;right:18%;top:-100px;background:#fe795044;filter:blur(12px)}.brand,.head-actions{z-index:1}.brand{color:#fff;font-size:20px;letter-spacing:.02em}.brand>b{width:43px;height:43px;background:linear-gradient(135deg,#ff9c5f,#f4514b);box-shadow:0 7px 14px #0004;font-size:18px}.brand small{color:#c7c6e2;font-size:11px}.head-actions button{background:#ffffff14;color:#fff;border-color:#ffffff55;backdrop-filter:blur(5px);font-weight:600;padding:11px 16px}.head-actions .accent{background:linear-gradient(135deg,#ff9a61,#fa5549);border-color:transparent;box-shadow:0 8px 18px #0004}.editor{top:82px!important;max-height:calc(100vh - 82px)!important;background:linear-gradient(180deg,#26254b 0%,#30245a 100%);border-right:0;box-shadow:10px 0 27px #29224d20;padding:20px 21px}.editor section{background:#ffffff12;border:1px solid #ffffff1e;border-radius:13px;padding:15px;margin-bottom:14px;box-shadow:inset 0 1px #ffffff12}.editor section:nth-child(2){border-left:4px solid #65d7e5}.editor section:nth-child(3){border-left:4px solid #f6bb61}.editor section:nth-child(4){border-left:4px solid #d88afd}.editor h2{color:#fff;letter-spacing:.12em;font-size:11px}.editor label,.editor .range-label{color:#e8e6ff}.editor .tip{color:#bbb8df}.editor .upload{background:#ff79521a;border-color:#ff9d83;color:#ffb69f}.editor select,.editor #brandText{border:1px solid #ffffff45;background:#ffffffeb;color:#302c40}.editor .segmented button{background:#17162f;border-color:#ffffff25;color:#dedcf5}.editor .segmented .active{background:linear-gradient(135deg,#ff865b,#fa5b61);border-color:transparent}.editor .slide-row{background:#ffffffed;border-color:transparent;box-shadow:0 3px 8px #0002;transition:.2s}.editor .slide-row.active{background:#fff2ec;border-color:#ff805f;box-shadow:0 6px 13px #0003}.editor .slide-row:hover{transform:translateX(3px);background:#fff}.editor input[type=range]{accent-color:#ff8a60}.check{color:#eeecff!important}#currentImage{cursor:grab;touch-action:none}#currentImage:active{cursor:grabbing}#toast{top:96px;bottom:auto;z-index:80;min-width:285px;max-width:min(550px,88vw);text-align:center;padding:13px 20px 13px 43px;border:1px solid #ffffff45;border-radius:14px;background:linear-gradient(110deg,#242449ee,#4a3479ee);box-shadow:0 16px 36px #17132b55;color:#fff;backdrop-filter:blur(10px);font-weight:600}#toast:before{content:'✦';position:absolute;left:15px;top:11px;color:#ffb56c;font-size:17px}.frame-wrap{transition:transform .28s ease,filter .28s ease}.frame-wrap:hover{transform:perspective(1100px) rotateX(1.2deg) rotateY(-1.2deg) translateY(-4px);filter:drop-shadow(0 28px 32px #82796c55)}.timeline-card{border-bottom-color:var(--card);transition:transform .2s,box-shadow .2s}.timeline-card:hover{transform:translateY(-5px) rotate(-1deg);box-shadow:0 10px 16px #756d6330}.dragging{opacity:.4}@media(max-width:800px){body{padding-top:72px}header{height:72px;padding:0 17px}.brand{font-size:17px}.brand>b{width:36px;height:36px}.editor{top:72px!important;max-height:none!important}.head-actions button{padding:9px 10px;font-size:11px}.head-actions #previewBtn{display:none}#toast{top:83px;font-size:11px;padding:11px 15px 11px 37px}}`;
document.head.append(styles);
styles.textContent += `.quality-dialog{position:fixed;inset:0;z-index:100;display:grid;place-items:center;padding:20px;background:#11102b9c;backdrop-filter:blur(7px);animation:fade .2s ease}.quality-card{width:min(560px,100%);position:relative;background:linear-gradient(145deg,#282650,#453173);border:1px solid #ffffff44;border-radius:22px;padding:28px;color:#fff;box-shadow:0 30px 70px #09071999;text-align:center}.quality-card>span{color:#ffbd77;font-size:10px;font-weight:700;letter-spacing:.16em}.quality-card h2{color:#fff;text-transform:none;font-size:23px;letter-spacing:0;margin:8px 0}.quality-card p{margin:0 0 20px;color:#ded9f1;font-size:13px}.quality-close{position:absolute;right:14px;top:11px;border:0;background:#ffffff19;color:#fff;border-radius:50%;font-size:22px;padding:0;width:31px;height:31px}.quality-options{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.quality-options button{min-height:104px;background:#ffffff12;border:1px solid #ffffff32;color:#fff;border-radius:13px;padding:12px 8px;transition:.18s}.quality-options button:hover,.quality-options .chosen{background:linear-gradient(145deg,#ff9660,#fa5a52);border-color:transparent;transform:translateY(-3px);box-shadow:0 9px 18px #160f3255}.quality-options b,.quality-options small{display:block}.quality-options b{font-size:15px;margin-bottom:7px}.quality-options small{font-size:10px;color:#eee9ff}@media(max-width:500px){.quality-card{padding:24px 15px}.quality-options{gap:6px}.quality-options button{min-height:90px}.quality-card h2{font-size:19px}}`;
styles.textContent += `.file-name-label{display:block;text-align:left;color:#ded9f1;font-size:12px;margin:0 0 14px}.file-name-label input{display:block;width:100%;margin-top:6px;border:1px solid #ffffff45;border-radius:9px;background:#ffffffec;color:#2b2543;padding:10px 11px}.presentation-screen{position:fixed;inset:0;z-index:120;background:#080814;display:grid;place-items:center;overflow:hidden}.presentation-slide{width:100%;height:100%;display:grid;place-items:center;padding:66px 42px 50px}.presentation-slide>img{width:100%;height:100%;object-fit:contain;background:#111}.presentation-brand{position:absolute;transform:translate(-50%,-50%);z-index:2;color:#fff;font:bold clamp(12px,2vw,28px) sans-serif;text-shadow:0 2px 6px #000;display:grid;place-items:center;max-width:46%;text-align:center}.presentation-brand img{width:100%;max-height:100%;object-fit:contain}.presentation-bar{position:absolute;z-index:3;top:0;left:0;right:0;height:52px;display:flex;align-items:center;gap:18px;padding:0 19px;background:#17162be8;color:#fff;border-bottom:2px solid #ff7b52}.presentation-bar span{margin-left:auto;color:#c9c5e9;font-size:13px}.presentation-bar button{background:#ffffff16;color:#fff;border-color:#ffffff44;padding:7px 11px}.presentation-help{position:absolute;z-index:3;bottom:13px;color:#d6d4e9;font-size:12px;background:#17162baa;padding:7px 11px;border-radius:9px}.presentation-prev,.presentation-next{position:absolute;z-index:3;top:50%;transform:translateY(-50%);background:#ffffff1d!important;color:#fff!important;border-radius:12px;font-size:38px!important;line-height:1;padding:7px 14px!important}.presentation-prev{left:14px}.presentation-next{right:14px}@media(max-width:600px){.presentation-slide{padding:55px 6px 42px}.presentation-prev,.presentation-next{font-size:25px!important;padding:5px 10px!important}.presentation-bar{height:45px}.presentation-help{font-size:10px}}`;
styles.textContent += `.header-import{display:inline-flex;align-items:center;border:1px solid #ffffff55;background:#ffffff14;color:#fff;border-radius:8px;padding:11px 14px;font-weight:600;cursor:pointer}.header-import input{display:none}@media(max-width:800px){.header-import{padding:9px 10px;font-size:11px}.head-actions #homeBtn{display:none}}`;
