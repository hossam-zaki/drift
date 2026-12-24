// Everything you are likely to change lives here.
var CONFIG = {
  // The row of names along the bottom, left to right. `id` is LG's own id for the app; "hdmi" opens a console or box.
  apps: [
    {name: 'YouTube', id: 'youtube.leanback.v4'},
    {name: 'Apple TV', id: 'com.apple.appletv'},
    {name: 'Netflix', id: 'netflix'},
    {name: 'Prime Video', id: 'amazon'},
    {name: 'Spotify', id: 'spotify'},         // plays here on the home screen
    {name: 'PlayStation 5', id: 'hdmi'}      // asks which HDMI port the first time you open it
  ],
  // Weather, from open-meteo.com. setup.py asks for your city and keeps it in my-settings.js, which git ignores.
  weather: null,
  idle: 25,       // seconds before the names fade and only the picture and a small clock are left
  sleep: 10       // minutes before the picture goes too, leaving a black screen and the small moving clock
};
