// Where each scene sits in its file. `stay` keeps a mode on one scene until you pick another.
var SCENES = {
  "moving": {
    "src": "media/moving.mp4",
    "scenes": [
      {
        "name": "Milky Way over the Atacama",
        "credit": "ESO/B. Tafreshi",
        "start": 0.0,
        "end": 18.75,
        "glow": "#b3a6ff"
      },
      {
        "name": "Sunset over ALMA, Chile",
        "credit": "ALMA (ESO/NAOJ/NRAO)/C. Malin",
        "start": 18.75,
        "end": 38.75,
        "glow": "#ffc46b"
      },
      {
        "name": "Night sky over Paranal, Chile",
        "credit": "ESO/B. Tafreshi",
        "start": 38.75,
        "end": 58.542,
        "glow": "#9fb4ff"
      },
      {
        "name": "Last light over Paranal, Chile",
        "credit": "ESO/B. Tafreshi",
        "start": 58.542,
        "end": 79.375,
        "glow": "#ff9b3d"
      },
      {
        "name": "Stars rise over La Silla, Chile",
        "credit": "ESO/B. Tafreshi",
        "start": 79.375,
        "end": 100.042,
        "glow": "#a9b8ff"
      },
      {
        "name": "Southern stars over Paranal, Chile",
        "credit": "ESO/B. Tafreshi",
        "start": 100.042,
        "end": 109.417,
        "glow": "#c3a3e0"
      }
    ]
  },
  "drift": {
    "src": "media/drift.mp4",
    "scenes": [
      {
        "name": "Sunset at Sea Point, Cape Town",
        "credit": "Greg Zaal, Rico Cilliers, Poly Haven",
        "start": 0.0,
        "end": 24.0,
        "glow": "#ff7a45"
      },
      {
        "name": "Above the clouds, Cape Peninsula",
        "credit": "Greg Zaal, Rico Cilliers, Poly Haven",
        "start": 24.0,
        "end": 48.0,
        "glow": "#ffd27a"
      },
      {
        "name": "Dawn near Golden Gate, South Africa",
        "credit": "Greg Zaal, Poly Haven",
        "start": 48.0,
        "end": 72.0,
        "glow": "#ff8a5c"
      },
      {
        "name": "Sunrise at Umhlanga, South Africa",
        "credit": "Greg Zaal, Poly Haven",
        "start": 72.0,
        "end": 96.0,
        "glow": "#ffb04d"
      },
      {
        "name": "Lakeside sunrise, South Africa",
        "credit": "Greg Zaal, Jarod Guest, Poly Haven",
        "start": 96.0,
        "end": 120.0,
        "glow": "#ffb35c"
      },
      {
        "name": "Dusk at Qwantani, South Africa",
        "credit": "Greg Zaal, Jarod Guest, Poly Haven",
        "start": 120.0,
        "end": 144.0,
        "glow": "#f0907a"
      },
      {
        "name": "Mountain dawn, South Africa",
        "credit": "Greg Zaal, Poly Haven",
        "start": 144.0,
        "end": 168.0,
        "glow": "#f3a0b8"
      }
    ]
  },
  "black": {
    "src": "media/black.mp4",
    "scenes": [
      {
        "name": "",
        "credit": "",
        "start": 0.0,
        "end": 10.0,
        "glow": "#f4f1ec"
      }
    ],
    "stay": true
  }
};
