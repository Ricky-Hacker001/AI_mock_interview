# 💡 AI Interview Ace

An intelligent mock interview platform designed to help users practice and improve their interview skills through real-time, AI-powered feedback on their vocal performance and on-screen presence.

![AI Interview Ace user interface showing the interview profile setup screen.](https://storage.googleapis.com/agent-tools-public-v2-prod/images/05f299f1-ac61-4541-ad6b-734ed25c7f89_256.png)

---

## 📋 Table of Contents

- [About The Project](#about-the-project)
- [Key Features](#-key-features)
- [Technology Stack](#-technology-stack)
- [Getting Started](#-getting-started)
  - [Prerequisites](#prerequisites)
  - [Installation](#installation)
- [Usage](#-usage)
- [Project Structure](#-project-structure)
- [Acknowledgements](#-acknowledgements)

---

## 🚀 About The Project

[cite_start]AI Interview Ace is a web application that simulates a real interview experience to help students and professionals bridge the gap between academic knowledge and practical interview performance[cite: 45]. The system presents questions based on the user's chosen company and interview focus (e.g., HR, Technical).

The core of the application lies in its ability to provide instant, data-driven feedback. It records a user's response, transcribes it to text, and simultaneously analyzes the audio for critical vocal metrics like speaking speed, volume, clarity, and confidence. [cite_start]It also uses the webcam to monitor the user's presence, ensuring they remain in the frame for a professional simulation[cite: 97, 98]. [cite_start]At the end of the session, the user can export a detailed CSV report to track their progress over time[cite: 101].

![AI Interview Ace application during an interview question.](https://storage.googleapis.com/agent-tools-public-v2-prod/images/03ac0ec2-8176-47b2-938b-90c427c10b25_256.png)

---

## ✨ Key Features

* **Interactive Interview Simulation**: A clean, modern interface that guides the user through a structured interview.
* **Dynamic Question Database**: Selects relevant questions based on the target company and interview type (HR, Technical, Behavioral).
* [cite_start]**Real-time Face Detection**: Uses `face-api.js` to ensure the candidate remains in the frame, promoting good presentation habits[cite: 97, 98].
* [cite_start]**Advanced Voice Analysis**: The Python backend leverages libraries like **Librosa** to analyze[cite: 126]:
    * [cite_start]🗣️ **Speaking Speed**: Measures words per minute to identify if the pace is too fast or slow[cite: 94].
    * 🔊 **Volume & Loudness**: Assesses if the user is speaking too quietly or loudly.
    * 🎯 **Clarity & Articulation**: Analyzes spectral features to score pronunciation clarity.
    * [cite_start]💪 **Confidence**: Measures pitch stability, pause patterns, and energy consistency to gauge confidence[cite: 94].
* [cite_start]**Instant Feedback**: Provides an immediate summary of vocal performance after each question[cite: 99].
* **Speech-to-Text Transcription**: Captures the user's answer for review.
* [cite_start]**Exportable CSV Reports**: Generates a comprehensive report detailing each question, the user's answer, and all voice analysis metrics for progress tracking[cite: 101].

---

## 🛠️ Technology Stack

This project is built with a combination of modern web technologies and powerful backend data processing libraries.

### Frontend
* [cite_start]**HTML5** [cite: 64]
* **CSS3**
* [cite_start]**JavaScript (ES6+)**: Handles all client-side logic, DOM manipulation, and API communication[cite: 63, 81].
* **face-api.js**: A JavaScript API for face detection in the browser.

### Backend
* [cite_start]**Python**: The core language for the server and analysis engine[cite: 62].
* [cite_start]**Flask**: A lightweight WSGI web application framework used to create the REST API[cite: 54, 66, 126].
* [cite_start]**Flask-CORS**: Handles Cross-Origin Resource Sharing for the API[cite: 126].

### Key Python Libraries
* [cite_start]**Librosa**: For advanced audio and music analysis[cite: 53, 68, 126].
* [cite_start]**NumPy & SciPy**: For fundamental scientific computing and signal processing[cite: 53, 69, 126].
* [cite_start]**webrtcvad**: For Voice Activity Detection (VAD) to identify speech segments[cite: 126].
* [cite_start]**soundfile**: For reading and writing audio files[cite: 53, 126].
* [cite_start]**OpenCV**: For face monitoring and detection[cite: 56, 70, 83].

---

## ⚙️ Getting Started

Follow these instructions to get a local copy up and running for development and testing purposes.

### Prerequisites
* **Python 3.8+** and **pip**
* A modern web browser (like Chrome or Firefox) that supports the Web Speech API.
* A code editor like **VS Code** with the **Live Server** extension is recommended for running the frontend.

### Installation

1.  **Clone the repository:**
    ```sh
    git clone [https://github.com/Ricky-Hacker001/AI_mock_interview.git](https://github.com/Ricky-Hacker001/AI_mock_interview.git)
    cd AI_mock_interview
    ```

2.  **Set up the Backend:**
    ```sh
    # Navigate to the backend directory
    cd backend

    # Create and activate a virtual environment
    python -m venv venv
    # On Windows:
    venv\Scripts\activate
    # On macOS/Linux:
    source venv/bin/activate

    # Install the required Python packages
    pip install -r requirements.txt

    # Run the Flask server
    python app.py
    ```
    The backend server will now be running on `http://localhost:5000`.

3.  **Set up the Frontend:**
    ```sh
    # Navigate to the frontend directory from the root folder
    cd frontend
    ```
    * **Using VS Code Live Server**: Right-click the `index.html` file and select "Open with Live Server".
    * **Using Python's HTTP Server**: If you don't have Live Server, you can run a simple server from the `frontend` directory.
        ```sh
        python -m http.server
        ```
        Then, open your browser and go to `http://localhost:8000`.

---

## 🧑‍💻 Usage

1.  Open the frontend URL in your web browser.
2.  Log in using the demo credentials:
    * **User ID**: `fiego`
    * **Password**: `12345`
3.  Fill in your interview profile details (name, company, interview type, etc.).
4.  Click **"Start Interview"**.
5.  Your browser will ask for **camera and microphone permissions**. Please **allow** them.
6.  The interview session will begin. A question will be displayed and read out.
7.  Click the **"Answer Now"** button and begin speaking. The application will record and analyze your voice while transcribing your answer.
8.  After you finish speaking, feedback on your vocal performance will appear.
9.  The next question will be presented automatically. You can also use the **"Skip Question"** button.
10. Once all questions are complete, click the **"Export Report & Exit"** button to download your performance summary as a CSV file.

![JavaScript code snippet for face detection](https://storage.googleapis.com/agent-tools-public-v2-prod/images/452fd0d7-7ccf-45a8-8e6d-6213791448b5_256.png)

---

## 📂 Project Structure
* AI_mock_interview/
* ├── backend/
* │   ├── app.py              # Flask main application, API endpoints
* │   ├── voice_analyzer.py   # Core logic for audio analysis
* │   └── requirements.txt    # Python dependencies
* └── frontend/
* ├── index.html          # HTML structure for all pages
* ├── script.js           # All frontend JavaScript logic
* └── style.css           # Styling for the application

---

