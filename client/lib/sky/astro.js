// Céu sobre São João da Boa Vista. Só trigonometria: sem biblioteca, sem API.
export const CITY = { lat: -21.969, lon: -46.798 };
const RAD = Math.PI / 180;

const julian = (ms) => ms / 86400000 + 2440587.5;

// Hora sideral local em graus: quanto o céu já girou sobre a cidade.
export function siderealDeg(ms) {
  const d = julian(ms) - 2451545;
  return (((280.46061837 + 360.98564736629 * d + CITY.lon) % 360) + 360) % 360;
}

// Ascensão reta/declinação -> altitude/azimute (graus; azimute 0 = norte, 90 = leste).
export function altAz(raDeg, decDeg, lst) {
  const H = (lst - raDeg) * RAD;
  const dec = decDeg * RAD;
  const lat = CITY.lat * RAD;
  const sinAlt = Math.sin(dec) * Math.sin(lat) + Math.cos(dec) * Math.cos(lat) * Math.cos(H);
  const az = Math.atan2(-Math.cos(dec) * Math.sin(H), Math.sin(dec) * Math.cos(lat) - Math.cos(dec) * Math.sin(lat) * Math.cos(H));
  return { alt: Math.asin(sinAlt) / RAD, az: (az / RAD + 360) % 360 };
}

function sun(ms) {
  const d = julian(ms) - 2451545;
  const g = (357.529 + 0.98560028 * d) * RAD;
  const L = (280.459 + 0.98564736 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD;
  const e = 23.439 * RAD;
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)) / RAD;
  const dec = Math.asin(Math.sin(e) * Math.sin(L)) / RAD;
  return { ra, dec };
}

export function sunAlt(ms) {
  const { ra, dec } = sun(ms);
  return altAz(ra, dec, siderealDeg(ms)).alt;
}

// Lua com os três termos principais: erra cerca de 1 grau, sobra pra desenhar.
function moonEq(ms) {
  const d = julian(ms) - 2451545;
  const lon = (218.316 + 13.176396 * d + 6.289 * Math.sin((134.963 + 13.064993 * d) * RAD)) * RAD;
  const lat = 5.128 * Math.sin((93.272 + 13.22935 * d) * RAD) * RAD;
  const e = 23.439 * RAD;
  const ra = Math.atan2(Math.sin(lon) * Math.cos(e) - Math.tan(lat) * Math.sin(e), Math.cos(lon)) / RAD;
  const dec = Math.asin(Math.sin(lat) * Math.cos(e) + Math.cos(lat) * Math.sin(e) * Math.sin(lon)) / RAD;
  return { ra, dec };
}

// Altitude e ângulo horário (-180..180; negativo = ainda subindo) do Sol ou da Lua.
export function path(body, ms) {
  const { ra, dec } = body === "moon" ? moonEq(ms) : sun(ms);
  const lst = siderealDeg(ms);
  return { alt: altAz(ra, dec, lst).alt, hour: ((((lst - ra) % 360) + 540) % 360) - 180 };
}

// Em que ponto do horizonte o sol nasce nesse dia (junho ~65, dezembro ~115).
export function sunriseAz(ms) {
  return Math.acos(Math.sin(sun(ms).dec * RAD) / Math.cos(CITY.lat * RAD)) / RAD;
}

// phase: 0 nova, .5 cheia. No hemisfério sul a crescente acende do lado ESQUERDO.
export function moon(ms) {
  const phase = ((((julian(ms) - 2451550.1) / 29.530588853) % 1) + 1) % 1;
  return { phase, lit: (1 - Math.cos(phase * 2 * Math.PI)) / 2, side: phase < 0.5 ? -1 : 1 };
}

export const MOON_NAMES = [
  ["Lua nova", "New moon"], ["Lua crescente", "Waxing crescent"], ["Quarto crescente", "First quarter"], ["Crescente gibosa", "Waxing gibbous"],
  ["Lua cheia", "Full moon"], ["Minguante gibosa", "Waning gibbous"], ["Quarto minguante", "Last quarter"], ["Lua minguante", "Waning crescent"],
];
export const moonName = (phase) => MOON_NAMES[Math.round(phase * 8) % 8];

// Câmera parada olhando pro leste, onde a Serra fica e o sol nasce. Projeção
// estereográfica centrada no horizonte: a linha alt=0 vira reta, no pé da tela.
export const AZ0 = 100;
export function camera(w, h) {
  const top = w < h ? 82 : 74;
  const k = h / (2 * Math.tan((top / 2) * RAD));
  return (alt, az) => {
    const a = alt * RAD;
    const dz = (az - AZ0) * RAD;
    const c = 1 + Math.cos(a) * Math.cos(dz);
    if (c < 0.15) return null;
    const s = (2 * k) / c;
    return [w / 2 + s * Math.cos(a) * Math.sin(dz), h - s * Math.sin(a)];
  };
}
