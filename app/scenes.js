// Where each scene sits in the one video they all share. `stay` keeps a mode on one scene until you pick another. `pictures` are stills that
// drift, over the plain black part at the end, which keeps the TV in HDR.
var SCENES = {
  "moving": {
    "src": "media/scenes.mp4",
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
    "src": "media/scenes.mp4",
    "scenes": [
      {
        "name": "Sunset at Sea Point, Cape Town",
        "credit": "Greg Zaal, Rico Cilliers, Poly Haven",
        "start": 109.417,
        "end": 133.417,
        "glow": "#ff7a45"
      },
      {
        "name": "Above the clouds, Cape Peninsula",
        "credit": "Greg Zaal, Rico Cilliers, Poly Haven",
        "start": 133.417,
        "end": 157.417,
        "glow": "#ffd27a"
      },
      {
        "name": "Dawn near Golden Gate, South Africa",
        "credit": "Greg Zaal, Poly Haven",
        "start": 157.417,
        "end": 181.417,
        "glow": "#ff8a5c"
      },
      {
        "name": "Sunrise at Umhlanga, South Africa",
        "credit": "Greg Zaal, Poly Haven",
        "start": 181.417,
        "end": 205.417,
        "glow": "#ffb04d"
      },
      {
        "name": "Lakeside sunrise, South Africa",
        "credit": "Greg Zaal, Jarod Guest, Poly Haven",
        "start": 205.417,
        "end": 229.417,
        "glow": "#ffb35c"
      },
      {
        "name": "Dusk at Qwantani, South Africa",
        "credit": "Greg Zaal, Jarod Guest, Poly Haven",
        "start": 229.417,
        "end": 253.417,
        "glow": "#f0907a"
      },
      {
        "name": "Mountain dawn, South Africa",
        "credit": "Greg Zaal, Poly Haven",
        "start": 253.417,
        "end": 277.417,
        "glow": "#f3a0b8"
      }
    ]
  },
  "space": {
    "src": "media/scenes.mp4",
    "pictures": true,
    "scenes": [
      {
        "name": "Cosmic Cliffs, Carina Nebula",
        "credit": "NASA, ESA, CSA, STScI",
        "img": "media/space/cliffs.jpg",
        "glow": "#e9a187"
      },
      {
        "name": "Earth setting behind the Moon, Artemis II",
        "credit": "NASA",
        "img": "media/space/earthset.jpg",
        "glow": "#dba695"
      },
      {
        "name": "Pillars of Creation",
        "credit": "NASA, ESA, CSA, STScI; J. DePasquale, A. Koekemoer, A. Pagan (STScI)",
        "img": "media/space/pillars.jpg",
        "glow": "#86a5e9"
      },
      {
        "name": "The Milky Way",
        "credit": "ESO/S. Brunier",
        "img": "media/space/milkyway.jpg",
        "glow": "#da95a7"
      },
      {
        "name": "Whirlpool Galaxy",
        "credit": "ESA/Webb, NASA & CSA, A. Adamo (Stockholm University) and the FEAST JWST team",
        "img": "media/space/whirlpool.jpg",
        "glow": "#e5988a"
      },
      {
        "name": "Saturn, lit from behind",
        "credit": "NASA/JPL-Caltech/Space Science Institute",
        "img": "media/space/saturn.jpg",
        "glow": "#e5d48a"
      },
      {
        "name": "Tarantula Nebula",
        "credit": "NASA, ESA, CSA, STScI",
        "img": "media/space/tarantula.jpg",
        "glow": "#e5a18a"
      },
      {
        "name": "Sunrise from the Space Station",
        "credit": "NASA",
        "img": "media/space/sunrise.jpg",
        "glow": "#f8ac77"
      },
      {
        "name": "Orion Nebula",
        "credit": "ESO/G. Beccari",
        "img": "media/space/orion.jpg",
        "glow": "#e19b8e"
      },
      {
        "name": "Rho Ophiuchi",
        "credit": "NASA, ESA, CSA, STScI, K. Pontoppidan (STScI), A. Pagan (STScI)",
        "img": "media/space/rho.jpg",
        "glow": "#e7a688"
      },
      {
        "name": "Star cluster NGC 602",
        "credit": "ESA/Webb, NASA & CSA, P. Zeidler, E. Sabbi, A. Nota, M. Zamani (ESA/Webb)",
        "img": "media/space/ngc602.jpg",
        "glow": "#e38ca2"
      },
      {
        "name": "Carina Nebula",
        "credit": "ESO/T. Preibisch",
        "img": "media/space/carina.jpg",
        "glow": "#88a6e7"
      },
      {
        "name": "Cartwheel Galaxy",
        "credit": "NASA, ESA, CSA, STScI",
        "img": "media/space/cartwheel.jpg",
        "glow": "#e58a9b"
      }
    ]
  },
  "art": {
    "src": "media/scenes.mp4",
    "pictures": true,
    "scenes": [
      {
        "name": "The Great Wave, Hokusai",
        "credit": "Art Institute of Chicago",
        "img": "media/art/wave.jpg",
        "glow": "#e4c18b"
      },
      {
        "name": "Water Lilies, Monet",
        "credit": "Art Institute of Chicago",
        "img": "media/art/waterlilies.jpg",
        "glow": "#8bc5e4"
      },
      {
        "name": "Wheat Field with Cypresses, Van Gogh",
        "credit": "The Met",
        "img": "media/art/cypresses.jpg",
        "glow": "#e9d086"
      },
      {
        "name": "South Wind, Clear Sky, Hokusai",
        "credit": "Cleveland Museum of Art",
        "img": "media/art/redfuji.jpg",
        "glow": "#e5a78a"
      },
      {
        "name": "Twilight in the Wilderness, Church",
        "credit": "Cleveland Museum of Art",
        "img": "media/art/twilight.jpg",
        "glow": "#e7a488"
      },
      {
        "name": "A Sunday on La Grande Jatte, Seurat",
        "credit": "Art Institute of Chicago",
        "img": "media/art/jatte.jpg",
        "glow": "#decc91"
      },
      {
        "name": "Nocturne: Blue and Gold, Whistler",
        "credit": "Art Institute of Chicago",
        "img": "media/art/nocturne.jpg",
        "glow": "#c8da95"
      },
      {
        "name": "Water Lilies (Agapanthus), Monet",
        "credit": "Cleveland Museum of Art",
        "img": "media/art/agapanthus.jpg",
        "glow": "#a393dc"
      },
      {
        "name": "The Burning of the Houses of Lords and Commons, Turner",
        "credit": "Cleveland Museum of Art",
        "img": "media/art/parliament.jpg",
        "glow": "#e6c489"
      },
      {
        "name": "The Harvesters, Bruegel",
        "credit": "The Met",
        "img": "media/art/harvesters.jpg",
        "glow": "#ecbf83"
      },
      {
        "name": "The Bedroom, Van Gogh",
        "credit": "Art Institute of Chicago",
        "img": "media/art/bedroom.jpg",
        "glow": "#f2d17d"
      },
      {
        "name": "High Tide on the Marshes, Heade",
        "credit": "Cleveland Museum of Art",
        "img": "media/art/storm.jpg",
        "glow": "#e2bc8d"
      },
      {
        "name": "Paris Street; Rainy Day, Caillebotte",
        "credit": "Art Institute of Chicago",
        "img": "media/art/rainyday.jpg",
        "glow": "#91c3de"
      },
      {
        "name": "Heart of the Andes, Church",
        "credit": "The Met",
        "img": "media/art/andes.jpg",
        "glow": "#f1cd7e"
      },
      {
        "name": "Stacks of Wheat, Monet",
        "credit": "Art Institute of Chicago",
        "img": "media/art/stacks.jpg",
        "glow": "#e0c590"
      },
      {
        "name": "Driving Rain at Shōno, Hiroshige",
        "credit": "Cleveland Museum of Art",
        "img": "media/art/shono.jpg",
        "glow": "#dfbe90"
      },
      {
        "name": "The Rocky Mountains, Lander’s Peak, Bierstadt",
        "credit": "The Met",
        "img": "media/art/rockies.jpg",
        "glow": "#e7cc89"
      },
      {
        "name": "The Bay of Marseille, Cézanne",
        "credit": "Art Institute of Chicago",
        "img": "media/art/marseille.jpg",
        "glow": "#8dc5e2"
      },
      {
        "name": "Eight Views of Kanazawa at Night, Hiroshige",
        "credit": "Cleveland Museum of Art",
        "img": "media/art/kanazawa.jpg",
        "glow": "#e0c58f"
      },
      {
        "name": "The Oxbow, Cole",
        "credit": "The Met",
        "img": "media/art/oxbow.jpg",
        "glow": "#e6c789"
      },
      {
        "name": "Cliff Walk at Pourville, Monet",
        "credit": "Art Institute of Chicago",
        "img": "media/art/pourville.jpg",
        "glow": "#8cade3"
      },
      {
        "name": "Venice, from the Porch of Madonna della Salute, Turner",
        "credit": "The Met",
        "img": "media/art/venice.jpg",
        "glow": "#e4c68b"
      },
      {
        "name": "The Gulf Stream, Homer",
        "credit": "The Met",
        "img": "media/art/gulfstream.jpg",
        "glow": "#e0c590"
      },
      {
        "name": "The Home of the Heron, Inness",
        "credit": "Art Institute of Chicago",
        "img": "media/art/heron.jpg",
        "glow": "#f6b279"
      },
      {
        "name": "At Sea off Kazusa, Hokusai",
        "credit": "The Met",
        "img": "media/art/kazusa.jpg",
        "glow": "#efc880"
      },
      {
        "name": "Mount Starr King, Yosemite, Bierstadt",
        "credit": "Cleveland Museum of Art",
        "img": "media/art/starrking.jpg",
        "glow": "#dfc990"
      },
      {
        "name": "Arrival of the Normandy Train, Monet",
        "credit": "Art Institute of Chicago",
        "img": "media/art/normandy.jpg",
        "glow": "#91c7de"
      },
      {
        "name": "Low Tide at Pourville, Monet",
        "credit": "Cleveland Museum of Art",
        "img": "media/art/lowtide.jpg",
        "glow": "#8dc7e2"
      },
      {
        "name": "Early Morning After a Storm at Sea, Homer",
        "credit": "Cleveland Museum of Art",
        "img": "media/art/seastorm.jpg",
        "glow": "#daab95"
      },
      {
        "name": "The Poet’s Garden, Van Gogh",
        "credit": "Art Institute of Chicago",
        "img": "media/art/garden.jpg",
        "glow": "#e8dc87"
      }
    ]
  },
  "black": {
    "src": "media/scenes.mp4",
    "scenes": [
      {
        "name": "",
        "credit": "",
        "start": 277.417,
        "end": 396.917,
        "glow": "#f4f1ec"
      }
    ],
    "stay": true
  }
};
