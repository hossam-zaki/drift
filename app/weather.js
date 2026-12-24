// The few words beside the temperature. Usually what it's like now ("Overcast"), but when something worth knowing is
// coming in the next 12 hours, that instead ("Rain at 4 PM"). From an ordinary forecast: not a source of warnings.
var Weather = (function () {
  var NOW = {0: 'Clear', 1: 'Mostly clear', 2: 'Partly cloudy', 3: 'Overcast', 45: 'Fog', 48: 'Fog', 51: 'Drizzle', 53: 'Drizzle', 55: 'Drizzle', 56: 'Freezing drizzle', 57: 'Freezing drizzle', 61: 'Light rain', 63: 'Rain', 65: 'Heavy rain', 66: 'Freezing rain', 67: 'Freezing rain', 71: 'Light snow', 73: 'Snow', 75: 'Heavy snow', 77: 'Snow', 80: 'Showers', 81: 'Showers', 82: 'Heavy showers', 85: 'Snow showers', 86: 'Snow showers', 95: 'Thunderstorms', 96: 'Thunderstorms', 99: 'Thunderstorms'};
  // Worst last. Drizzle counts as rain.
  function kind(code) {
    return code >= 95 ? 4 : code === 56 || code === 57 || code === 66 || code === 67 ? 3 : (code >= 71 && code <= 77) || code === 85 || code === 86 ? 2 : code >= 51 && code <= 82 ? 1 : 0;
  }
  var NAME = ['', 'Rain', 'Snow', 'Freezing rain', 'Thunderstorms'];
  function clock(iso) { var h = +iso.slice(11, 13); return h === 0 ? 'midnight' : h === 12 ? 'noon' : (h % 12) + (h < 12 ? ' AM' : ' PM'); }

  function url(w) {
    return 'https://api.open-meteo.com/v1/forecast?latitude=' + w.lat + '&longitude=' + w.lon + '&temperature_unit=' + w.unit +
      '&current=temperature_2m,weather_code&hourly=temperature_2m,precipitation_probability,weather_code,wind_gusts_10m&forecast_hours=13&timezone=auto';
  }
  /** What's worth knowing in the next 12 hours, or ''. */
  function soon(f, unit) {
    var h = f.hourly, now = f.current, F = unit === 'fahrenheit', wet = kind(now.weather_code), t = now.temperature_2m, i, k, first = 0, worst = 0, low = -1, high = -1, wind = -1;
    if (!h || !h.time) return '';
    function at(n) { return h.precipitation_probability[n] >= 50 ? kind(h.weather_code[n]) : 0; }
    for (i = 1; i < h.time.length; i++) {        // hour 0 is the one we're in
      k = at(i);
      if (k && !first) first = i;
      if (k > wet && k > 1 && k > (worst ? at(worst) : 0)) worst = i;
      if (low < 0 && h.temperature_2m[i] !== null && h.temperature_2m[i] <= (F ? 32 : 0)) low = i;
      if (h.temperature_2m[i] >= (F ? 95 : 35) && (high < 0 || h.temperature_2m[i] > h.temperature_2m[high])) high = i;
      if (wind < 0 && h.wind_gusts_10m[i] >= 72) wind = i;       // km/h, about 45 mph
    }
    if (worst) return NAME[at(worst)] + ' at ' + clock(h.time[worst]);
    if (wet) {                                    // it's falling now: say when it stops, or eases to something milder, for two hours or more
      for (i = 1; i < h.time.length - 1; i++) if (kind(h.weather_code[i]) < wet && kind(h.weather_code[i + 1]) < wet) return NAME[wet] + ' until ' + clock(h.time[i]);
    } else if (first) return NAME[at(first)] + ' at ' + clock(h.time[first]);
    if (wind > 0) return 'Strong wind at ' + clock(h.time[wind]);
    if (low > 0 && t >= (F ? 36 : 2)) return 'Freezing by ' + clock(h.time[low]);
    if (high > 0 && t < h.temperature_2m[high] - (F ? 4 : 2)) return Math.round(h.temperature_2m[high]) + '\u00b0 by ' + clock(h.time[high]);
    return '';
  }
  function words(f, unit) {
    var more = '';
    try { more = soon(f, unit); } catch (e) {}
    return Math.round(f.current.temperature_2m) + '\u00b0  ' + (more || NOW[f.current.weather_code] || '');
  }
  return {url: url, words: words};
})();
