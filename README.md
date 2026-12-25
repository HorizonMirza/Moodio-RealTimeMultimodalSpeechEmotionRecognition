# Real-Time Multimodal Speech Emotion Recognition

**Live:** [moodio-cs.vercel.app](https://moodio-cs.vercel.app)  
**Manual Book:** [Download PDF](https://raw.githubusercontent.com/HorizonMirza/Moodio-RealTimeMultimodalSpeechEmotionRecognition/main/documentation/Manual%20Book%20-%20Moodio.pdf)

<table>
  <tr>
    <td width="50%" align="center">
      <img src="documentation/screenshots/welcome.png" alt="Moodio Welcome Screen" width="100%" /><br />
      <sub><b>Welcome Screen</b></sub>
    </td>
    <td width="50%" align="center">
      <img src="documentation/screenshots/dashboard.png" alt="Moodio Live Dashboard" width="100%" /><br />
      <sub><b>Live Dashboard</b></sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="documentation/screenshots/notfound.png" alt="Moodio 404 Page" width="100%" /><br />
      <sub><b>404 Page</b></sub>
    </td>
    <td width="50%" align="center">
      <img src="documentation/screenshots/light.png" alt="Moodio Light Mode in Indonesian" width="100%" /><br />
      <sub><b>Light Mode in Indonesian</b></sub>
    </td>
  </tr>
</table>

## Results

Fusion model on IEMOCAP session 5, used for validation (1,241 samples):

| Class | Precision | Recall | F1-Score |
|---|---:|---:|---:|
| **All** | **0.743** | **0.752** | **0.746** |
| Angry | 0.776 | 0.776 | 0.776 |
| Happy | 0.822 | 0.733 | 0.775 |
| Sad | 0.690 | 0.792 | 0.738 |
| Neutral | 0.684 | 0.706 | 0.695 |

## Tech Stack

| Layer | Tools |
|---|---|
| **Frontend** | React 18, Vite 6, JavaScript, Tailwind CSS 3, ExcelJS |
| **AI & Speech** | PyTorch, WavLM, DistilBERT, OpenAI Whisper, Librosa, Parselmouth |
| **Backend API** | FastAPI, Uvicorn, WebSockets, WebRTC VAD |
| **Audio** | Web Audio API (Microphone Streaming & Button Sounds) |
| **Deployment** | Vercel (Frontend) & Docker VPS with Tailscale Funnel (Backend) |

## Project Structure

```text
Moodio-RealTimeMultimodalSpeechEmotionRecognition/
├── backend/                             # FastAPI + WebSocket inference server
│   ├── checkpoints/                     # Trained emotion model
│   ├── server.py                        # Health check & live audio stream (/ws/stream)
│   ├── service.py                       # Model loading & prediction
│   ├── speech_frames.py                 # Voice activity detection
│   ├── funnel_gateway.py                # Public gateway for the website
│   ├── dashboard_api.py                 # API for the local dashboard
│   ├── local_dashboard.py               # Starts the dashboard & model on Windows
│   ├── config.py                        # Server settings
│   └── requirements.txt                 # Server dependencies
├── frontend/                            # React + Vite web dashboard
│   ├── public/                          # Favicon & customer service video
│   ├── src/
│   │   ├── components/                  # Welcome, top bar, controls, results & dialogs
│   │   ├── context/AppContext.jsx       # Routing, theme & live session state
│   │   ├── data/                        # Emotion colors & theme palettes
│   │   ├── i18n/translations.js         # Complete EN / ID dictionary
│   │   ├── pages/                       # Welcome, dashboard & 404
│   │   ├── utils/                       # Audio streaming, transcript log, Excel & sounds
│   │   ├── App.jsx                      # Page switcher
│   │   ├── main.jsx                     # React entry point
│   │   └── index.css                    # Theme styles & transitions
│   ├── index.html                       # HTML entry page
│   ├── package.json                     # Dependencies & scripts
│   ├── *.config.js                      # Vite, Tailwind & PostCSS settings
│   └── vercel.json                      # SPA rewrite rules for Vercel
├── model/                              # Emotion model code
│   ├── config/                         # Training configurations (V1 & V2)
│   ├── inference/                      # Inference engine used by the backend
│   ├── notebooks/                      # IEMOCAP & customer call evaluation
│   ├── src/                            # Training code
│   │   ├── modules_v1/                 # First model version
│   │   ├── modules_v2/                 # Current model version
│   │   ├── preprocessing/              # Audio preparation, features & datasets
│   │   └── trainer.py                  # Training loop
│   ├── main.py                         # Training command
│   ├── benchmark.py                    # Speed benchmark
│   └── pyproject.toml                  # Python package & dependencies
├── deploy/                             # Files for running Moodio
│   ├── awan/                           # Docker image for the production VPS
│   ├── local-gpu/                      # Windows setup for NVIDIA GPUs
│   └── windows/                        # Double-click launchers
│       ├── Buka Moodio.cmd             # Local dashboard on the CPU
│       ├── Buka Moodio Publik.cmd      # Local model for the public website
│       └── Buka Moodio GPU Lokal.cmd   # Local dashboard on an NVIDIA GPU
├── documentation/                       # Project docs & visual guides
│   ├── Manual Book - Moodio.pdf         # User manual, 12 pages (Bahasa Indonesia)
│   ├── screenshots/                     # Images shown in this README
│   ├── DEPLOYMENT.md                    # Local & production deployment guide
│   └── EVALUATION.md                    # Training, accuracy & speed measurement
├── LICENSE                              # MIT License
└── README.md                            # Project overview
```

Model and training code from [MMADUs/Multimodal_SER](https://github.com/MMADUs/Multimodal_SER).

© Muhammad Nizwa, Nathan Valliant & Muhammad Mirza Wirya. [MIT License](LICENSE).
