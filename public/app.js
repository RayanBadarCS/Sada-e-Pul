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

let recognition;
let listening = false;
let lastFinalText = '';

function setListeningState(value) {
  listening = value;
  micButton.classList.toggle('listening', value);
  micLabel.textContent = value ? 'Stop listening' : 'Start listening';
  listeningLabel.textContent = value ? '● ON' : '● OFF';
  listeningLabel.classList.toggle('on', value);
  statusText.textContent = value ? 'Listening in Pashto' : 'Ready to listen';
  statusDot.classList.toggle('active', value);
}

function addCaption(source, target) {
  const sourceLine = document.createElement('p');
  sourceLine.textContent = source;
  const targetLine = document.createElement('p');
  targetLine.textContent = target;
  sourceHistory.prepend(sourceLine);
  translationHistory.prepend(targetLine);
}

async function translate(text) {
  translationText.textContent = 'ترجمہ ہو رہا ہے…';
  try {
    const response = await fetch('/api/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Translation failed.');
    translationText.textContent = data.translatedText;
    addCaption(text, data.translatedText);
  } catch (error) {
    translationText.textContent = 'ترجمہ دستیاب نہیں ہے۔';
    errorText.textContent = error.message;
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
  instance.onend = () => { if (listening) instance.start(); };
  instance.onerror = (event) => {
    if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
      setListeningState(false);
      errorText.textContent = 'Microphone permission was denied. Allow microphone access and try again.';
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
    errorText.textContent = 'This browser does not support speech recognition. Use the latest Chrome or Edge.';
    return;
  }
  if (listening) {
    setListeningState(false);
    recognition.stop();
  } else {
    lastFinalText = '';
    recognition.start();
  }
}

micButton.addEventListener('click', toggleListening);
clearButton.addEventListener('click', () => {
  interimText.textContent = 'Your Pashto speech will appear here…';
  translationText.textContent = 'آپ کی اردو ترجمانی یہاں ظاہر ہوگی۔';
  sourceHistory.innerHTML = '';
  translationHistory.innerHTML = '';
  errorText.textContent = '';
  lastFinalText = '';
});

recognition = createRecognition();
