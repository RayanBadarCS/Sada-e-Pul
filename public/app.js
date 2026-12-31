const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const micButton = document.querySelector('#micButton');
const micLabel = document.querySelector('#micLabel');
const interimText = document.querySelector('#interimText');
const translationText = document.querySelector('#translationText');
const sourceHistory = document.querySelector('#sourceHistory');
const translationHistory = document.querySelector('#translationHistory');
const errorText = document.querySelector('#errorText');
const statusText = document.querySelector('#statusText');
const statusDot = document.querySelector('#statusDot');
const listeningLabel = document.querySelector('#listeningLabel');
const clearButton = document.querySelector('#clearButton');
const copyButton = document.querySelector('#copyButton');
const downloadButton = document.querySelector('#downloadButton');
const typedPashto = document.querySelector('#typedPashto');
const translateButton = document.querySelector('#translateButton');
const serviceStatus = document.querySelector('#serviceStatus');

let recognition;
let listening = false;
let lastFinalText = '';
let lastSubmittedText = '';
let translationInFlight = false;
let transcript = [];

function setListeningState(value) {
  listening = value;
  micButton.classList.toggle('listening', value);
  micLabel.textContent = value ? 'Stop listening' : 'Start listening';
  listeningLabel.textContent = value ? '● ON' : '● OFF';
  listeningLabel.classList.toggle('on', value);
  statusText.textContent = value ? 'Listening in Pashto' : 'Ready to listen';
  statusDot.classList.toggle('active', value);
}

function setServiceStatus(state, label) {
  serviceStatus.className = 'service-status ' + state;
  serviceStatus.lastChild.textContent = ' ' + label;
}

function addCaption(source, target) {
  const sourceLine = document.createElement('p');
  sourceLine.textContent = source;
  const targetLine = document.createElement('p');
  targetLine.textContent = target;
  sourceHistory.prepend(sourceLine);
  translationHistory.prepend(targetLine);
  transcript.unshift({ source, target });
}

async function checkServiceHealth() {
  try {
    const response = await fetch('/api/health', { cache: 'no-store' });
    if (!response.ok) throw new Error('Health check failed');
    setServiceStatus('online', 'Translation service online');
  } catch (_) {
    setServiceStatus('offline', 'Service check unavailable');
  }
}

async function translate(text) {
  const clean = text.trim().replace(/\s+/g, ' ');
  if (!clean || translationInFlight || clean === lastSubmittedText) return;

  translationInFlight = true;
  lastSubmittedText = clean;
  translationText.textContent = 'ترجمہ ہو رہا ہے…';
  errorText.textContent = '';
  translateButton.disabled = true;

  try {
    const response = await fetch('/api/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: clean })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Translation failed.');
    translationText.textContent = data.translatedText;
    addCaption(clean, data.translatedText);
    setServiceStatus('online', data.provider ? 'Using ' + data.provider : 'Translation service online');
  } catch (error) {
    translationText.textContent = 'ترجمہ دستیاب نہیں ہے۔';
    errorText.textContent = error.message || 'Translation service is unavailable.';
    setServiceStatus('offline', 'Translation service unavailable');
  } finally {
    translationInFlight = false;
    translateButton.disabled = false;
  }
}

function createRecognition() {
  if (!SpeechRecognition) return null;

  const instance = new SpeechRecognition();
  instance.lang = 'ps-AF';
  instance.continuous = true;
  instance.interimResults = true;
  instance.maxAlternatives = 1;
  instance.onstart = () => setListeningState(true);
  instance.onend = () => {
    if (listening) {
      try { instance.start(); }
      catch (_) { setListeningState(false); errorText.textContent = 'Listening stopped. Press Start listening to try again.'; }
    }
  };
  instance.onerror = (event) => {
    if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
      setListeningState(false);
      errorText.textContent = 'Microphone permission was denied. Allow access and try again.';
    } else if (event.error === 'audio-capture') {
      setListeningState(false);
      errorText.textContent = 'No microphone was detected. You can type Pashto below instead.';
    } else if (event.error !== 'aborted' && event.error !== 'no-speech') {
      errorText.textContent = 'Speech recognition error: ' + event.error;
    }
  };
  instance.onresult = (event) => {
    let interim = '';
    let finalText = '';
    for (let index = event.resultIndex; index < event.results.length; index += 1) {
      const result = event.results[index];
      if (result.isFinal) finalText += result[0].transcript;
      else interim += result[0].transcript;
    }
    if (interim) interimText.textContent = interim;
    if (finalText.trim() && finalText.trim() !== lastFinalText) {
      lastFinalText = finalText.trim();
      interimText.textContent = lastFinalText;
      translate(lastFinalText);
    }
  };
  return instance;
}

function toggleListening() {
  errorText.textContent = '';
  if (!recognition) {
    errorText.textContent = 'Speech recognition is not available here. Use the Pashto text box below instead.';
    typedPashto.focus();
    return;
  }
  if (listening) {
    setListeningState(false);
    recognition.stop();
    return;
  }
  lastFinalText = '';
  lastSubmittedText = '';
  try { recognition.start(); }
  catch (_) { errorText.textContent = 'The microphone is already starting. Please try again.'; }
}

async function copyUrdu() {
  const text = translationText.textContent.trim();
  if (!text || text.includes('یہاں ظاہر') || text.includes('دستیاب')) {
    errorText.textContent = 'Translate a sentence first, then copy the Urdu result.';
    return;
  }
  try {
    await navigator.clipboard.writeText(text);
    copyButton.textContent = 'Copied ✓';
    copyButton.classList.add('copied');
    setTimeout(() => { copyButton.textContent = 'Copy Urdu'; copyButton.classList.remove('copied'); }, 1600);
  } catch (_) {
    errorText.textContent = 'Copy is unavailable in this browser. Select the Urdu text manually.';
  }
}

function downloadTranscript() {
  if (!transcript.length) {
    errorText.textContent = 'Translate at least one sentence before downloading a transcript.';
    return;
  }
  const lines = [
    'Sada-e-Pul — Pashto to Urdu Conversation Transcript',
    'Exported: ' + new Date().toLocaleString(),
    '',
    ...transcript.slice().reverse().flatMap((item, index) => [
      (index + 1) + '. Pashto: ' + item.source,
      '   Urdu: ' + item.target,
      ''
    ])
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'sada-e-pul-transcript.txt';
  link.click();
  URL.revokeObjectURL(url);
}

micButton.addEventListener('click', toggleListening);
copyButton.addEventListener('click', copyUrdu);
downloadButton.addEventListener('click', downloadTranscript);

clearButton.addEventListener('click', () => {
  interimText.textContent = 'Your Pashto speech will appear here…';
  translationText.textContent = 'آپ کی اردو ترجمانی یہاں ظاہر ہوگی۔';
  sourceHistory.innerHTML = '';
  translationHistory.innerHTML = '';
  errorText.textContent = '';
  lastFinalText = '';
  lastSubmittedText = '';
  transcript = [];
});

translateButton.addEventListener('click', () => translate(typedPashto.value));
typedPashto.addEventListener('keydown', (event) => { if (event.key === 'Enter') translate(typedPashto.value); });

recognition = createRecognition();
if (!recognition) {
  micLabel.textContent = 'Speech unavailable';
  statusText.textContent = 'Use the Pashto text box below';
}
checkServiceHealth();
