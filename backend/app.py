from flask import Flask, request, jsonify
from flask_cors import CORS
import random

app = Flask(__name__)
CORS(app, origins=["*"])

@app.route('/analyze_voice', methods=['POST', 'OPTIONS'])
def analyze_voice():
    if request.method == 'OPTIONS':
        return '', 200
    
    try:
        print("Received voice analysis request")  # Debug log
        
        # Mock analysis results (replace with real analysis later)
        mock_results = {
            'speed': {
                'words_per_minute': round(random.uniform(120, 180), 1),
                'category': random.choice(['Good', 'Slightly Fast', 'Slightly Slow']),
                'score': random.randint(75, 95)
            },
            'volume': {
                'average_volume': round(random.uniform(45, 75), 1),
                'category': random.choice(['Good', 'Slightly Quiet', 'Slightly Loud']),
                'score': random.randint(80, 95)
            },
            'clarity': {
                'clarity_score': round(random.uniform(70, 90), 1),
                'category': random.choice(['Good', 'Excellent', 'Average'])
            },
            'confidence': {
                'confidence_score': round(random.uniform(60, 85), 1),
                'category': random.choice(['Confident', 'Very Confident', 'Neutral'])
            },
            'overall_score': round(random.uniform(70, 90), 1),
            'feedback': {
                'overall_rating': random.choice(['Good', 'Very Good', 'Excellent']),
                'strengths': ['Clear articulation', 'Good pacing'],
                'improvements': ['Minor volume adjustments needed'],
                'specific_tips': ['Maintain consistent energy throughout your response']
            }
        }
        
        print("Sending mock analysis results")  # Debug log
        return jsonify(mock_results)
        
    except Exception as e:
        print(f"Error: {str(e)}")  # Debug log
        return jsonify({'error': str(e)}), 500

@app.route('/health', methods=['GET'])
def health_check():
    return jsonify({'status': 'healthy'})

if __name__ == '__main__':
    print("Starting Flask server on port 5000...")
    app.run(debug=True, host='0.0.0.0', port=5000)
