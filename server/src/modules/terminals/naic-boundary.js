const fs = require('node:fs');
const path = require('node:path');

const boundary = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../../../../database/research/naic-boundary.geojson'), 'utf8'));
const polygons = boundary.geometry.type === 'Polygon'
  ? [boundary.geometry.coordinates]
  : boundary.geometry.coordinates;
const wkt = `MULTIPOLYGON(${polygons.map((rings) => `(${rings.map((ring) =>
  `(${ring.map(([longitude, latitude]) => `${longitude} ${latitude}`).join(',')})`).join(',')})`).join(',')})`;

function inRing(x, y, ring) {
  let inside = false;
  for (let i = 1; i < ring.length; i++) {
    const [ax, ay] = ring[i - 1];
    const [bx, by] = ring[i];
    if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) inside = !inside;
  }
  return inside;
}

function isInNaic(latitude, longitude) {
  return polygons.some(([shell, ...holes]) => inRing(Number(longitude), Number(latitude), shell)
    && !holes.some((hole) => inRing(Number(longitude), Number(latitude), hole)));
}

function naicBoundarySql(alias) {
  if (!/^[a-z]+$/.test(alias)) throw new Error('Invalid SQL alias');
  return `ST_Contains(ST_GeomFromText('${wkt}'), POINT(${alias}.longitude, ${alias}.latitude)) = 1`;
}

module.exports = { boundary, isInNaic, naicBoundarySql };
