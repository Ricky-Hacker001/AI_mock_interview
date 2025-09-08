// --- DOM Elements ---
const allPages = document.querySelectorAll('.page-container');
const nameInput = document.getElementById('name');
const ageInput = document.getElementById('age');
const interviewTypeSelect = document.getElementById('interviewType');
const emailInput = document.getElementById('email');
const videoElement = document.getElementById('video');
const questionElement = document.getElementById('question');
const transcriptElement = document.getElementById('transcript');
const progressBar = document.getElementById('progressBar');
const progressText = document.getElementById('progressText');
const answerBtn = document.getElementById('answerBtn');
const nextQuestionBtn = document.getElementById('nextQuestionBtn');
const exportBtn = document.getElementById('exportBtn');
const detailsNotificationContainer = document.getElementById('detailsNotification');
const loginNotificationContainer = document.getElementById('loginNotification');
const warningMessageContainer = document.getElementById('warningMessageContainer');
const robotIcon = document.getElementById('robotIconContainer');
const interviewProgressTitle = document.getElementById('interviewProgressTitle');

// --- State Variables ---
let userData = {};
let currentQuestionIndex = 0;
let answers = [];
let currentQuestionsList = [];
let videoStream, faceDetectionInterval, speechRecognition;
let isListening = false;
let isLoggedInState = false;

// --- Voice Analysis Variables ---
let mediaRecorder;
let audioChunks = [];
let isRecordingForAnalysis = false;

// --- DATASET FROM EXCEL ---
const DATABASE = [
  { "Company": "Google", "Interview Type": "HR", "Question": "Tell us about yourself.", "Difficulty": "Easy", "Tags": "Introduction, Self-Awareness, Communication" },
  { "Company": "Google", "Interview Type": "HR", "Question": "Why do you want to work at Google?", "Difficulty": "Medium", "Tags": "Motivation, Company Knowledge, Motivation" },
  { "Company": "Google", "Interview Type": "HR", "Question": "What are your strengths?", "Difficulty": "Medium", "Tags": "Self-Awareness, Soft Skills, Growth Mindset" },
  { "Company": "Google", "Interview Type": "HR", "Question": "What is your biggest weakness?", "Difficulty": "Medium", "Tags": "Self-Awareness, Soft Skills, Growth Mindset" },
  { "Company": "Google", "Interview Type": "HR", "Question": "Tell me about a time you failed.", "Difficulty": "Hard", "Tags": "Resilience, Learning from Mistakes, Experience" },
  { "Company": "Google", "Interview Type": "HR", "Question": "How do you handle stress or pressure?", "Difficulty": "Medium", "Tags": "Stress Management, Time Management" },
  { "Company": "Google", "Interview Type": "HR", "Question": "What is your greatest achievement?", "Difficulty": "Medium", "Tags": "Accomplishment, Time Management" },
  { "Company": "Google", "Interview Type": "HR", "Question": "Where do you see yourself in five years?", "Difficulty": "Medium", "Tags": "Career Goals, Planning, Ambition" },
  { "Company": "Google", "Interview Type": "HR", "Question": "Are you planning for higher studies?", "Difficulty": "Easy", "Tags": "Future Plans, Self-Awareness, Communication" },
  { "Company": "Google", "Interview Type": "HR", "Question": "What do you know about our company?", "Difficulty": "Medium", "Tags": "Company Knowledge, Research, Cultural Fit" },
  { "Company": "Google", "Interview Type": "HR", "Question": "Describe a situation where you disagreed with a coworker.", "Difficulty": "Hard", "Tags": "Teamwork, Conflict Resolution" },
  { "Company": "Google", "Interview Type": "HR", "Question": "How do you stay updated with the latest technology trends?", "Difficulty": "Medium", "Tags": "Industry Awareness, Proactiveness" },
  { "Company": "Google", "Interview Type": "HR", "Question": "Are you comfortable relocating?", "Difficulty": "Easy", "Tags": "Flexibility, Mobility" },
  { "Company": "Google", "Interview Type": "Technical", "Question": "Explain the concept of Big O notation and why it's important.", "Difficulty": "Medium", "Tags": "Algorithms, Data Structures, CS Fundamentals" },
  { "Company": "Google", "Interview Type": "Technical", "Question": "What is the difference between a process and a thread?", "Difficulty": "Medium", "Tags": "Operating Systems, Concurrency, CS Fundamentals" },
  { "Company": "Google", "Interview Type": "Behavioral", "Question": "Describe a time you had to work with a difficult team member. How did you handle it?", "Difficulty": "Hard", "Tags": "Teamwork, Conflict Resolution, Soft Skills" }
];

// --- Core App Logic ---
function showPage(pageId) {
  allPages.forEach(p => { p.hidden = p.id !== pageId; });
}

function displayNotification(container, message, type = 'error') {
    const icon = type === 'error' ? '🚫' : (type === 'warning' ? '⚠️' : '✅');
    container.innerHTML = `<div class="notification ${type}"><span class="notification-icon">${icon}</span> ${message}</div>`;
}

function setButtonLoadingState(button, isLoading, text) {
  button.classList.toggle('is-loading', isLoading);
  button.disabled = isLoading;
  if (text) {
      button.querySelector('.btn-text').innerHTML = text;
  }
}

function login() {
  const loginBtn = document.getElementById('loginBtn');
  setButtonLoadingState(loginBtn, true);
  setTimeout(() => {
      if (document.getElementById('userId').value === 'fiego' && document.getElementById('password').value === '12345') {
          isLoggedInState = true;
          document.getElementById('authBtn').textContent = 'Sign Out';
          showPage('detailsPage');
      } else {
          displayNotification(loginNotificationContainer, 'Invalid credentials. Please try again.', 'error');
      }
      setButtonLoadingState(loginBtn, false);
  }, 500);
}

async function submitDetails() {
  const startBtn = document.getElementById('startInterviewBtn');
  setButtonLoadingState(startBtn, true);
  userData = { name: nameInput.value.trim(), age: ageInput.value.trim(), type: interviewTypeSelect.value, email: emailInput.value.trim() };
  detailsNotificationContainer.innerHTML = '';

  if (!userData.name || !userData.age || !/^\S+@\S+\.\S+$/.test(userData.email)) {
      displayNotification(detailsNotificationContainer, 'Please fill all fields correctly.', 'error');
      setButtonLoadingState(startBtn, false);
      return;
  }

  currentQuestionsList = DATABASE.filter(q => q.Company === document.getElementById('company').value && q["Interview Type"] === userData.type).map(q => q.Question);

  if (currentQuestionsList.length === 0) {
      displayNotification(detailsNotificationContainer, `No questions found for this combination. Please select another.`, 'warning');
      setButtonLoadingState(startBtn, false);
      return;
  }
  
  showPage('loaderPage');
  try {
      await startCamera();
      await loadModels();
      startFaceDetection();
      currentQuestionIndex = 0;
      answers = [];
      updateProgressBar();
      setTimeout(() => { showPage('interviewPage'); askQuestion(); }, 2000);
  } catch (error) {
      showPage('detailsPage');
      displayNotification(detailsNotificationContainer, `Initialization Failed: ${error.message}`, 'error');
  } finally {
      setButtonLoadingState(startBtn, false);
  }
}

function speak(text, callback) {
  robotIcon.classList.add("talking");
  if (!('speechSynthesis' in window)) {
      console.warn("Speech synthesis not supported.");
      robotIcon.classList.remove("talking");
      if (callback) callback();
      return;
  }
  const utter = new SpeechSynthesisUtterance(text);
  utter.onend = () => {
      robotIcon.classList.remove("talking");
      if (callback) callback();
  };
  speechSynthesis.speak(utter);
}

function askQuestion() {
  updateProgressBar();
  warningMessageContainer.innerHTML = '';
  
  // Clear any existing voice feedback
  const existingFeedback = document.querySelector('.voice-feedback');
  if (existingFeedback) {
      existingFeedback.remove();
  }
  
  if (currentQuestionIndex >= currentQuestionsList.length) {
      speak("Fantastic! You've completed the interview. You can now export your report.", () => {
          interviewProgressTitle.textContent = "Interview Complete!";
          questionElement.textContent = "Well done! Click below to save your report.";
          robotIcon.style.display = 'none';
          answerBtn.hidden = true;
          nextQuestionBtn.hidden = true;
          exportBtn.hidden = false;
          if (videoStream) videoStream.getTracks().forEach(track => track.stop());
          if (faceDetectionInterval) clearInterval(faceDetectionInterval);
      });
      return;
  }
  const q = currentQuestionsList[currentQuestionIndex];
  questionElement.textContent = q;
  transcriptElement.textContent = "Click 'Answer Now' when you're ready to speak.";
  speak(q, () => {
      answerBtn.hidden = false;
      nextQuestionBtn.hidden = false;
      exportBtn.hidden = true;
  });
}

// --- Enhanced Voice Recording and Analysis Functions ---
async function startVoiceRecording() {
  try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
          audio: {
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: true,
              sampleRate: 16000
          } 
      });
      
      mediaRecorder = new MediaRecorder(stream, {
          mimeType: 'audio/webm;codecs=opus'
      });
      
      audioChunks = [];
      isRecordingForAnalysis = true;

      mediaRecorder.ondataavailable = (event) => {
          if (event.data.size > 0) {
              audioChunks.push(event.data);
          }
      };

      mediaRecorder.start(1000); // Collect data every second
      console.log('Voice recording started for analysis');
  } catch (error) {
      console.error('Error starting voice recording:', error);
      displayNotification(warningMessageContainer, 'Could not start voice analysis recording', 'warning');
  }
}

async function stopVoiceRecording() {
  return new Promise((resolve) => {
      if (!mediaRecorder || !isRecordingForAnalysis) {
          console.log('No recording to stop');
          resolve(null);
          return;
      }

      mediaRecorder.onstop = async () => {
          try {
              const audioBlob = new Blob(audioChunks, { type: 'audio/webm' });
              console.log('Audio blob created, size:', audioBlob.size);
              
              // Convert to WAV format for better compatibility
              const wavBlob = await convertToWav(audioBlob);
              
              // Convert to base64 for sending to server
              const base64Audio = await blobToBase64(wavBlob);
              
              console.log('Sending audio for analysis...');
              
              // Send to Python backend for analysis
              const response = await fetch('http://localhost:5000/analyze_voice', {
                  method: 'POST',
                  headers: {
                      'Content-Type': 'application/json',
                  },
                  body: JSON.stringify({
                      audio_data: base64Audio.split(',')[1] // Remove data:audio/wav;base64, prefix
                  }),
                  timeout: 10000 // 10 second timeout
              });

              if (!response.ok) {
                  throw new Error(`Server responded with ${response.status}`);
              }

              const analysisResult = await response.json();
              console.log('Voice analysis received:', analysisResult);
              resolve(analysisResult);
              
          } catch (error) {
              console.error('Voice analysis error:', error);
              resolve({
                  error: 'Voice analysis temporarily unavailable',
                  feedback: {
                      overall_rating: 'Not analyzed',
                      strengths: ['Response recorded successfully'],
                      improvements: ['Voice analysis service unavailable'],
                      specific_tips: ['Try again later for voice feedback']
                  },
                  overall_score: 0,
                  speed: { category: 'Not analyzed', score: 0 },
                  volume: { category: 'Not analyzed', score: 0 },
                  clarity: { category: 'Not analyzed', clarity_score: 0 },
                  confidence: { category: 'Not analyzed', confidence_score: 0 }
              });
          }

          isRecordingForAnalysis = false;
      };

      mediaRecorder.stop();
      mediaRecorder.stream.getTracks().forEach(track => track.stop());
  });
}

// Convert audio blob to WAV format
async function convertToWav(blob) {
  return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = function() {
          const arrayBuffer = reader.result;
          const audioContext = new (window.AudioContext || window.webkitAudioContext)();
          
          audioContext.decodeAudioData(arrayBuffer).then(audioBuffer => {
              const wavBuffer = audioBufferToWav(audioBuffer);
              const wavBlob = new Blob([wavBuffer], { type: 'audio/wav' });
              resolve(wavBlob);
          }).catch(() => {
              // Fallback: return original blob
              resolve(blob);
          });
      };
      reader.readAsArrayBuffer(blob);
  });
}

// Convert AudioBuffer to WAV format
function audioBufferToWav(buffer) {
  const numOfChan = buffer.numberOfChannels;
  const length = buffer.length * numOfChan * 2 + 44;
  const arrayBuffer = new ArrayBuffer(length);
  const view = new DataView(arrayBuffer);
  const channels = [];
  let sample;
  let offset = 0;
  let pos = 0;

  // Write WAV header
  setUint32(0x46464952); // "RIFF"
  setUint32(length - 8); // file length - 8
  setUint32(0x45564157); // "WAVE"
  setUint32(0x20746d66); // "fmt " chunk
  setUint32(16); // length = 16
  setUint16(1); // PCM (uncompressed)
  setUint16(numOfChan);
  setUint32(buffer.sampleRate);
  setUint32(buffer.sampleRate * 2 * numOfChan); // avg. bytes/sec
  setUint16(numOfChan * 2); // block-align
  setUint16(16); // 16-bit (hardcoded in this demo)
  setUint32(0x61746164); // "data" - chunk
  setUint32(length - pos - 4); // chunk length

  // Write interleaved data
  for (let i = 0; i < buffer.numberOfChannels; i++)
      channels.push(buffer.getChannelData(i));

  while (pos < length) {
      for (let i = 0; i < numOfChan; i++) {
          sample = Math.max(-1, Math.min(1, channels[i][offset]));
          sample = (0.5 + sample < 0 ? sample * 32768 : sample * 32767) | 0;
          view.setInt16(pos, sample, true);
          pos += 2;
      }
      offset++;
  }

  function setUint16(data) {
      view.setUint16(pos, data, true);
      pos += 2;
  }

  function setUint32(data) {
      view.setUint32(pos, data, true);
      pos += 4;
  }

  return arrayBuffer;
}

function blobToBase64(blob) {
  return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result);
      reader.readAsDataURL(blob);
  });
}

function displayVoiceAnalysisFeedback(analysis) 
{
  if (!analysis) {
      console.log('No voice analysis data available');
      return;
  }

  const feedback = analysis.feedback || {};
  const hasError = analysis.error;
  
  let feedbackHtml = `
      <div class="voice-feedback" style="margin: 15px 0; padding: 15px; background: var(--bg-color-light); border-radius: 8px; border-left: 4px solid ${hasError ? 'var(--warning-color)' : 'var(--accent-primary)'};">
          <h4 style="margin: 0 0 10px 0; color: ${hasError ? 'var(--warning-color)' : 'var(--accent-primary)'};">
              🎤 Voice Analysis ${hasError ? '- Service Unavailable' : `- ${feedback.overall_rating || 'Analyzed'} (${analysis.overall_score || 0}%)`}
          </h4>
  `;

  if (hasError) {
      feedbackHtml += `<p style="margin: 5px 0; color: var(--warning-color);"><strong>⚠️ Status:</strong> ${analysis.error}</p>`;
  } else {
      // Show detailed metrics
      if (analysis.speed) {
          feedbackHtml += `<p style="margin: 5px 0; color: var(--text-secondary);"><strong>⏱️ Speaking Speed:</strong> ${analysis.speed.category} (${analysis.speed.words_per_minute || 'N/A'} WPM)</p>`;
      }
      
      if (analysis.volume) {
          feedbackHtml += `<p style="margin: 5px 0; color: var(--text-secondary);"><strong>🔊 Volume:</strong> ${analysis.volume.category}</p>`;
      }
      
      if (analysis.clarity) {
          feedbackHtml += `<p style="margin: 5px 0; color: var(--text-secondary);"><strong>🎯 Clarity:</strong> ${analysis.clarity.category} (${analysis.clarity.clarity_score || 0}%)</p>`;
      }
      
      if (analysis.confidence) {
          feedbackHtml += `<p style="margin: 5px 0; color: var(--text-secondary);"><strong>💪 Confidence:</strong> ${analysis.confidence.category}</p>`;
      }

      if (feedback.strengths && feedback.strengths.length > 0) {
          feedbackHtml += `<p style="margin: 5px 0; color: var(--success-color);"><strong>✅ Strengths:</strong> ${feedback.strengths.join(', ')}</p>`;
      }

      if (feedback.improvements && feedback.improvements.length > 0) {
          feedbackHtml += `<p style="margin: 5px 0; color: var(--warning-color);"><strong>⚠️ Areas to improve:</strong> ${feedback.improvements.join(', ')}</p>`;
      }

      if (feedback.specific_tips && feedback.specific_tips.length > 0) {
          feedbackHtml += `<p style="margin: 5px 0; color: var(--text-secondary);"><strong>💡 Tips:</strong> ${feedback.specific_tips.join('. ')}</p>`;
      }
  }

  feedbackHtml += `</div>`;

  // Insert feedback after transcript
  const transcriptContainer = transcriptElement.parentNode;
  const existingFeedback = transcriptContainer.querySelector('.voice-feedback');
  if (existingFeedback) {
      existingFeedback.remove();
  }
  transcriptElement.insertAdjacentHTML('afterend', feedbackHtml);
}

// --- Enhanced Speech Recognition with Voice Analysis ---
function listenToAnswer() {
  if (isListening) return;
  
  const SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognitionAPI) {
      displayNotification(warningMessageContainer, 'Speech recognition is not supported in this browser.', 'error');
      return;
  }

  // Start audio recording for voice analysis
  startVoiceRecording();

  speechRecognition = new SpeechRecognitionAPI();
  speechRecognition.lang = 'en-US';
  speechRecognition.interimResults = false;
  speechRecognition.maxAlternatives = 1;

  speechRecognition.onstart = () => {
      isListening = true;
      setButtonLoadingState(answerBtn, true, '🔴 Recording...');
      transcriptElement.textContent = "🎤 Listening... (Voice analysis active)";
      robotIcon.classList.add('talking');
      nextQuestionBtn.hidden = true;
  };

  speechRecognition.onresult = async (event) => {
      const response = event.results[0][0].transcript;
      transcriptElement.textContent = `Your response: "${response}"`;
      
      // Show analysis loading state
      setButtonLoadingState(answerBtn, true, '🔄 Analyzing Voice...');
      
      try {
          // Stop voice recording and analyze
          const analysisResult = await stopVoiceRecording();
          
          // Store both response and voice analysis
          answers.push({ 
              question: currentQuestionsList[currentQuestionIndex], 
              answer: response,
              voiceAnalysis: analysisResult,
              timestamp: new Date().toISOString()
          });
          
          // Display voice feedback
          displayVoiceAnalysisFeedback(analysisResult);
          
          // Provide audio feedback about the analysis
          let feedbackMessage = "Response captured.";
          if (analysisResult && !analysisResult.error) {
              feedbackMessage += ` Voice analysis complete - ${analysisResult.feedback?.overall_rating || 'analyzed'}.`;
          } else {
              feedbackMessage += " Voice analysis was unavailable this time.";
          }
          
          speak(feedbackMessage, () => {
              setTimeout(() => {
                  currentQuestionIndex++;
                  askQuestion();
              }, 1000); // Brief pause to let user read feedback
          });
          
      } catch (error) {
          console.error('Error during voice analysis:', error);
          
          // Store response without analysis
          answers.push({ 
              question: currentQuestionsList[currentQuestionIndex], 
              answer: response,
              voiceAnalysis: { error: 'Analysis failed' },
              timestamp: new Date().toISOString()
          });
          
          speak("Response captured. Voice analysis encountered an issue.", () => {
              currentQuestionIndex++;
              askQuestion();
          });
      }
  };

  speechRecognition.onerror = (event) => {
    stopVoiceRecording(); // Stop recording on error
    let message = '';
    let shouldRetry = false;

    switch(event.error) {
        case 'network':
            message = "Network error occurred. Please check your internet connection and try again.";
            shouldRetry = true;
            break;
        case 'no-speech':
            message = "No speech was detected. Please ensure your microphone is working and speak clearly.";
            shouldRetry = true;
            break;
        case 'audio-capture':
            message = "Microphone problem. Please check your system settings and permissions.";
            break;
        case 'not-allowed':
            message = "Permission to use microphone was denied. Please enable it in browser settings.";
            break;
        case 'service-not-allowed':
            message = "Speech recognition service is not allowed. Please check browser settings.";
            break;
        case 'bad-grammar':
            message = "Speech recognition grammar error. Trying again...";
            shouldRetry = true;
            break;
        case 'language-not-supported':
            message = "Language not supported. Switching to default settings...";
            shouldRetry = true;
            break;
        default:
            message = `Speech recognition error: ${event.error}. Please try again.`;
            shouldRetry = true;
    }
    
    displayNotification(warningMessageContainer, message, 'warning');
    
    // Auto-retry for network errors
    if (shouldRetry && event.error === 'network') {
        setTimeout(() => {
            displayNotification(warningMessageContainer, 'Retrying speech recognition...', 'warning');
            // Clear the notification after a delay
            setTimeout(() => {
                warningMessageContainer.innerHTML = '';
            }, 2000);
        }, 3000);
    }
    
    speak(message.split('.')[0]);
};


  speechRecognition.onend = () => {
      isListening = false;
      setButtonLoadingState(answerBtn, false, '🎙️ Answer Now');
      robotIcon.classList.remove('talking');
      if (currentQuestionIndex < currentQuestionsList.length) {
          nextQuestionBtn.hidden = false;
      }
  };

  speechRecognition.start();
}

function nextQuestionManual() {
  if (isListening) {
      speechRecognition.stop();
  }
  if (isRecordingForAnalysis) {
      stopVoiceRecording();
  }
  
  answers.push({ 
      question: currentQuestionsList[currentQuestionIndex], 
      answer: "SKIPPED_BY_USER",
      voiceAnalysis: { skipped: true },
      timestamp: new Date().toISOString()
  });
  currentQuestionIndex++;
  askQuestion();
}

// --- Enhanced Export Function with Voice Analysis ---
function exportAnswers() {
  let csvContent = "Question,Candidate's Response,Speaking Speed,Volume Level,Clarity Score,Confidence Level,Overall Voice Score,Voice Feedback,Timestamp\n";
  
  answers.forEach((a, index) => {
      const question = `"${a.question.replace(/"/g, '""')}"`;
      const answer = `"${a.answer.replace(/"/g, '""')}"`;
      const timestamp = `"${a.timestamp || 'N/A'}"`;
      
      if (a.voiceAnalysis && !a.voiceAnalysis.error && !a.voiceAnalysis.skipped) {
          const va = a.voiceAnalysis;
          const speed = `"${va.speed?.category || 'N/A'} (${va.speed?.words_per_minute || 'N/A'} WPM)"`;
          const volume = `"${va.volume?.category || 'N/A'}"`;
          const clarity = `"${va.clarity?.clarity_score || 'N/A'}%"`;
          const confidence = `"${va.confidence?.category || 'N/A'}"`;
          const overall = `"${va.overall_score || 'N/A'}%"`;
          const feedback = `"${va.feedback?.overall_rating || 'N/A'}"`;
          
          csvContent += `${question},${answer},${speed},${volume},${clarity},${confidence},${overall},${feedback},${timestamp}\n`;
      } else if (a.voiceAnalysis?.skipped) {
          csvContent += `${question},${answer},"Skipped","Skipped","Skipped","Skipped","Skipped","Question skipped",${timestamp}\n`;
      } else {
          const errorMsg = a.voiceAnalysis?.error || 'Analysis unavailable';
          csvContent += `${question},${answer},"Not analyzed","Not analyzed","Not analyzed","Not analyzed","Not analyzed","${errorMsg}",${timestamp}\n`;
      }
  });
  
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `Interview_Report_with_Voice_Analysis_${userData.name.replace(/\s/g, '_')}_${new Date().toISOString().split('T')[0]}.csv`;
  link.click();
  URL.revokeObjectURL(link.href);
  
  // Show completion message
  speak("Your complete interview report with voice analysis has been downloaded successfully.");
}

// --- Utility Functions ---
function updateProgressBar() {
  const total = currentQuestionsList.length;
  const progress = total > 0 ? ((currentQuestionIndex) / total) * 100 : 0;
  progressBar.style.width = `${progress}%`;
  if (total > 0) {
      interviewProgressTitle.textContent = `Question ${currentQuestionIndex + 1}`;
      progressText.textContent = `Question ${currentQuestionIndex + 1} of ${total}`;
  }
  if (currentQuestionIndex >= total && total > 0) {
      interviewProgressTitle.textContent = `Interview Complete`;
      progressText.textContent = `Completed ${total} of ${total} questions`;
      progressBar.style.width = `100%`;
  }
}

async function startCamera() {
    try {
        videoStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        videoElement.srcObject = videoStream;
        await videoElement.play();
    } catch (err) { 
        throw new Error("Camera access is required. Please grant permission."); 
    }
}

async function loadModels() {
    if (typeof faceapi === 'undefined') throw new Error("AI library (face-api) failed to load.");
    await faceapi.nets.tinyFaceDetector.loadFromUri('https://justadudewhohacks.github.io/face-api.js/models');
}

function startFaceDetection() {
    faceDetectionInterval = setInterval(async () => {
        if (!videoStream || videoElement.paused) return;
        const detections = await faceapi.detectAllFaces(videoElement, new faceapi.TinyFaceDetectorOptions());
        if (detections.length === 0 && document.getElementById('interviewPage').hidden === false) {
           displayNotification(warningMessageContainer, 'Face not detected. Please stay in frame.', 'warning');
        } else if (detections.length > 0 && warningMessageContainer.innerHTML.includes('Face not detected')) {
           warningMessageContainer.innerHTML = '';
        }
    }, 2500);
}

function handleAuthAction() {
  if (isLoggedInState) {
      window.location.reload();
  } else {
      showPage('loginPage');
  }
}

// --- Event Listeners and Initialization ---
document.addEventListener('DOMContentLoaded', () => { 
    showPage('loginPage'); 
    
    // Check if voice analysis backend is available
    fetch('http://localhost:5000/health')
        .then(response => response.json())
        .then(data => {
            console.log('Voice analysis backend is available:', data);
        })
        .catch(error => {
            console.warn('Voice analysis backend not available:', error);
            console.log('Voice analysis features will show "unavailable" status');
        });
});

// Cleanup function for when page is closed/refreshed
window.addEventListener('beforeunload', () => {
    if (mediaRecorder && isRecordingForAnalysis) {
        mediaRecorder.stop();
        mediaRecorder.stream.getTracks().forEach(track => track.stop());
    }
    if (videoStream) {
        videoStream.getTracks().forEach(track => track.stop());
    }
    if (faceDetectionInterval) {
        clearInterval(faceDetectionInterval);
    }
});
