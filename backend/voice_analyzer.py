import librosa
import numpy as np
import scipy.stats as stats
from scipy.signal import find_peaks
import webrtcvad
import soundfile as sf
from python_speech_features import mfcc
import os

class VoiceAnalyzer:
    def __init__(self):
        self.vad = webrtcvad.Vad(2)  # Aggressiveness level 0-3
        
    def analyze_audio(self, audio_path):
        """
        Main function to analyze audio file and return comprehensive feedback
        """
        try:
            # Load audio file
            audio, sr = librosa.load(audio_path, sr=16000)
            
            # Perform various analyses
            speed_analysis = self._analyze_speaking_speed(audio, sr)
            volume_analysis = self._analyze_volume(audio)
            clarity_analysis = self._analyze_clarity(audio, sr)
            confidence_analysis = self._analyze_confidence(audio, sr)
            
            # Generate overall feedback
            overall_score = self._calculate_overall_score(
                speed_analysis, volume_analysis, clarity_analysis, confidence_analysis
            )
            
            feedback = self._generate_feedback(
                speed_analysis, volume_analysis, clarity_analysis, 
                confidence_analysis, overall_score
            )
            
            return {
                'speed': speed_analysis,
                'volume': volume_analysis,
                'clarity': clarity_analysis,
                'confidence': confidence_analysis,
                'overall_score': overall_score,
                'feedback': feedback,
                'detailed_metrics': {
                    'duration': len(audio) / sr,
                    'average_amplitude': np.mean(np.abs(audio)),
                    'speech_rate': speed_analysis['words_per_minute']
                }
            }
            
        except Exception as e:
            return {'error': f'Analysis failed: {str(e)}'}
    
    def _analyze_speaking_speed(self, audio, sr):
        """Analyze speaking speed and pace"""
        # Detect speech segments
        speech_segments = self._detect_speech_segments(audio, sr)
        total_speech_time = sum([end - start for start, end in speech_segments])
        
        # Estimate syllables/words (rough estimation)
        # Using zero-crossing rate and energy to estimate speech units
        hop_length = 512
        zcr = librosa.feature.zero_crossing_rate(audio, hop_length=hop_length)[0]
        energy = librosa.feature.rms(audio, hop_length=hop_length)[0]
        
        # Estimate words based on speech segments and energy patterns
        estimated_words = len(speech_segments) * 1.5  # Rough estimation
        
        if total_speech_time > 0:
            words_per_minute = (estimated_words / total_speech_time) * 60
        else:
            words_per_minute = 0
        
        # Classify speed
        if words_per_minute < 120:
            speed_category = "Too Slow"
            speed_score = 60
        elif words_per_minute < 140:
            speed_category = "Slightly Slow"
            speed_score = 75
        elif words_per_minute <= 180:
            speed_category = "Good"
            speed_score = 95
        elif words_per_minute <= 200:
            speed_category = "Slightly Fast"
            speed_score = 80
        else:
            speed_category = "Too Fast"
            speed_score = 50
        
        return {
            'words_per_minute': round(words_per_minute, 1),
            'category': speed_category,
            'score': speed_score,
            'speech_segments': len(speech_segments),
            'total_speech_time': round(total_speech_time, 2)
        }
    
    def _analyze_volume(self, audio):
        """Analyze volume and loudness"""
        # Calculate RMS energy
        rms = librosa.feature.rms(audio)[0]
        avg_rms = np.mean(rms)
        
        # Convert to dB scale (approximate)
        db_level = 20 * np.log10(avg_rms + 1e-6)
        
        # Normalize to 0-100 scale for scoring
        # Typical speech is around -20 to -10 dB in this scale
        normalized_volume = min(100, max(0, (db_level + 40) * 2.5))
        
        # Classify volume
        if normalized_volume < 30:
            volume_category = "Too Quiet"
            volume_score = 60
        elif normalized_volume < 45:
            volume_category = "Slightly Quiet"
            volume_score = 75
        elif normalized_volume <= 75:
            volume_category = "Good"
            volume_score = 95
        elif normalized_volume <= 85:
            volume_category = "Slightly Loud"
            volume_score = 80
        else:
            volume_category = "Too Loud"
            volume_score = 50
        
        return {
            'average_volume': round(normalized_volume, 1),
            'db_level': round(db_level, 1),
            'category': volume_category,
            'score': volume_score
        }
    
    def _analyze_clarity(self, audio, sr):
        """Analyze speech clarity and articulation"""
        # Extract MFCC features for clarity analysis
        mfcc_features = mfcc(audio, sr, numcep=13, nfilt=26, nfft=2048)
        
        # Calculate spectral features
        spectral_centroids = librosa.feature.spectral_centroid(y=audio, sr=sr)[0]
        spectral_rolloff = librosa.feature.spectral_rolloff(y=audio, sr=sr)[0]
        spectral_contrast = librosa.feature.spectral_contrast(y=audio, sr=sr)
        
        # Analyze formant clarity (simplified)
        formant_clarity = np.mean(spectral_contrast)
        
        # High-frequency energy ratio (indicator of clarity)
        fft = np.fft.fft(audio)
        freqs = np.fft.fftfreq(len(fft), 1/sr)
        high_freq_energy = np.sum(np.abs(fft[freqs > 2000])) / np.sum(np.abs(fft))
        
        # Combine metrics for clarity score
        clarity_metrics = np.mean(spectral_centroids) / 1000 + formant_clarity + high_freq_energy * 10
        clarity_score = min(100, max(0, clarity_metrics * 15))
        
        if clarity_score >= 85:
            clarity_category = "Excellent"
        elif clarity_score >= 70:
            clarity_category = "Good"
        elif clarity_score >= 60:
            clarity_category = "Average"
        else:
            clarity_category = "Needs Improvement"
        
        return {
            'clarity_score': round(clarity_score, 1),
            'category': clarity_category,
            'high_freq_ratio': round(high_freq_energy, 3),
            'formant_clarity': round(formant_clarity, 3)
        }
    
    def _analyze_confidence(self, audio, sr):
        """Analyze confidence indicators in speech"""
        # Voice stability (pitch variation)
        pitches, magnitudes = librosa.piptrack(y=audio, sr=sr)
        pitch_values = []
        
        for t in range(pitches.shape[1]):
            index = magnitudes[:, t].argmax()
            pitch = pitches[index, t]
            if pitch > 0:
                pitch_values.append(pitch)
        
        if len(pitch_values) > 0:
            pitch_std = np.std(pitch_values)
            pitch_mean = np.mean(pitch_values)
            pitch_stability = 1 / (1 + pitch_std / pitch_mean) if pitch_mean > 0 else 0
        else:
            pitch_stability = 0.5
        
        # Pause analysis
        speech_segments = self._detect_speech_segments(audio, sr)
        if len(speech_segments) > 1:
            pauses = []
            for i in range(len(speech_segments) - 1):
                pause_duration = speech_segments[i+1][0] - speech_segments[i][1]
                pauses.append(pause_duration)
            
            avg_pause = np.mean(pauses) if pauses else 0
            pause_consistency = 1 / (1 + np.std(pauses)) if pauses and np.std(pauses) > 0 else 1
        else:
            avg_pause = 0
            pause_consistency = 1
        
        # Energy consistency
        rms = librosa.feature.rms(audio)[0]
        energy_consistency = 1 / (1 + np.std(rms) / np.mean(rms)) if np.mean(rms) > 0 else 0
        
        # Overall confidence score
        confidence_score = (pitch_stability * 40 + pause_consistency * 30 + energy_consistency * 30)
        
        if confidence_score >= 80:
            confidence_category = "Very Confident"
        elif confidence_score >= 65:
            confidence_category = "Confident"
        elif confidence_score >= 50:
            confidence_category = "Neutral"
        else:
            confidence_category = "Nervous"
        
        return {
            'confidence_score': round(confidence_score, 1),
            'category': confidence_category,
            'pitch_stability': round(pitch_stability, 3),
            'energy_consistency': round(energy_consistency, 3),
            'average_pause': round(avg_pause, 2)
        }
    
    def _detect_speech_segments(self, audio, sr, frame_duration=30):
        """Detect speech segments using VAD"""
        frame_size = int(sr * frame_duration / 1000)
        segments = []
        
        is_speech = False
        start_time = 0
        
        for i in range(0, len(audio) - frame_size, frame_size):
            frame = audio[i:i + frame_size]
            
            # Convert to 16-bit PCM for VAD
            frame_bytes = (frame * 32767).astype(np.int16).tobytes()
            
            try:
                speech_detected = self.vad.is_speech(frame_bytes, sr)
            except:
                # Fallback: energy-based detection
                energy = np.sum(frame ** 2)
                speech_detected = energy > np.mean(audio ** 2) * 0.1
            
            current_time = i / sr
            
            if speech_detected and not is_speech:
                start_time = current_time
                is_speech = True
            elif not speech_detected and is_speech:
                segments.append((start_time, current_time))
                is_speech = False
        
        # Handle case where speech continues to end
        if is_speech:
            segments.append((start_time, len(audio) / sr))
        
        return segments
    
    def _calculate_overall_score(self, speed, volume, clarity, confidence):
        """Calculate weighted overall score"""
        weights = {
            'speed': 0.25,
            'volume': 0.20,
            'clarity': 0.30,
            'confidence': 0.25
        }
        
        overall = (
            speed['score'] * weights['speed'] +
            volume['score'] * weights['volume'] +
            clarity['clarity_score'] * weights['clarity'] +
            confidence['confidence_score'] * weights['confidence']
        )
        
        return round(overall, 1)
    
    def _generate_feedback(self, speed, volume, clarity, confidence, overall_score):
        """Generate comprehensive feedback"""
        feedback = {
            'overall_rating': self._get_overall_rating(overall_score),
            'strengths': [],
            'improvements': [],
            'specific_tips': []
        }
        
        # Analyze each component
        if speed['score'] >= 85:
            feedback['strengths'].append(f"Excellent speaking pace ({speed['words_per_minute']} WPM)")
        elif speed['score'] < 70:
            feedback['improvements'].append(f"Speaking pace needs adjustment ({speed['category']})")
            if speed['words_per_minute'] < 140:
                feedback['specific_tips'].append("Try to speak a bit faster to maintain engagement")
            else:
                feedback['specific_tips'].append("Slow down your speech for better comprehension")
        
        if volume['score'] >= 85:
            feedback['strengths'].append("Good volume control")
        elif volume['score'] < 70:
            feedback['improvements'].append(f"Volume level needs adjustment ({volume['category']})")
            if volume['average_volume'] < 50:
                feedback['specific_tips'].append("Speak louder to project confidence")
            else:
                feedback['specific_tips'].append("Lower your voice slightly for better listening experience")
        
        if clarity['clarity_score'] >= 80:
            feedback['strengths'].append("Clear articulation and pronunciation")
        elif clarity['clarity_score'] < 65:
            feedback['improvements'].append("Speech clarity could be improved")
            feedback['specific_tips'].append("Focus on enunciating words clearly and avoid mumbling")
        
        if confidence['confidence_score'] >= 75:
            feedback['strengths'].append("Confident delivery")
        elif confidence['confidence_score'] < 60:
            feedback['improvements'].append("Work on speaking with more confidence")
            feedback['specific_tips'].append("Practice breathing exercises and maintain steady pace")
        
        return feedback
    
    def _get_overall_rating(self, score):
        """Convert score to rating"""
        if score >= 90:
            return "Excellent"
        elif score >= 80:
            return "Very Good"
        elif score >= 70:
            return "Good"
        elif score >= 60:
            return "Average"
        else:
            return "Needs Improvement"
