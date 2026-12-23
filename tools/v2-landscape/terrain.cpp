// 탈로스 지형 코어. 별의 높이장과 지형 메시 가공을 맡는다.
//
// 사당 자리·나무·채집 자리·저장 기록이 모두 이 높이장에서 나온다. 값이 조금만 달라져도
// 아이가 적어 둔 자리가 옮겨 간다. 그래서 삼각함수는 브라우저의 Math를 그대로 받아 쓰고
// 더하고 곱하는 순서도 바꾸지 않는다. tools/check-terrain-core.mjs가 이전 값과 비교한다.
using u8 = unsigned char; using u32 = unsigned; using u64 = unsigned long long; using i32 = int;
#define API extern "C" __attribute__((visibility("default"),used))
#define JS(name) extern "C" __attribute__((import_module("m"),import_name(#name))) double js_##name
JS(acos)(double); JS(asin)(double); JS(atan)(double); JS(atan2)(double, double);
JS(sin)(double); JS(cos)(double); JS(pow)(double, double);

extern "C" void* memset(void* p, int v, unsigned long n) { u8* b = (u8*)p; while (n--) *b++ = (u8)v; return p; }
extern "C" void* memcpy(void* to, const void* from, unsigned long n) {
  u8* a = (u8*)to; const u8* b = (const u8*)from;
  if (!(((u32)a | (u32)b) & 3)) while (n >= 4) { *(u32*)a = *(const u32*)b; a += 4; b += 4; n -= 4; }
  while (n--) *a++ = *b++;
  return to;
}

constexpr double PI = 3.141592653589793;
static double lo(double a, double b) { return a < b ? a : b; }
static double hi(double a, double b) { return a > b ? a : b; }
static double clamp(double v, double a, double b) { return hi(a, lo(b, v)); }
static double root(double v) { return __builtin_sqrt(v); }
// V8의 Math.hypot과 같은 순서로 더한다. 밖으로 나갔다 오지 않아 훨씬 빠르다.
static double hypot3(double x, double y, double z) {
  double v[3] = {__builtin_fabs(x), __builtin_fabs(y), __builtin_fabs(z)}, max = hi(v[0], hi(v[1], v[2])), sum = 0, lost = 0;
  if (!max) return 0;
  for (double a : v) { double n = a / max, term = n * n - lost, next = sum + term; lost = next - sum - term; sum = next; }
  return root(sum) * max;
}
static double hypot2(double x, double y) { return hypot3(x, y, 0); }
static double mix(double x, double y, double t) { return (1 - t) * x + t * y; }
static double smooth(double x, double a, double b) {
  if (x <= a) return 0;
  if (x >= b) return 1;
  x = (x - a) / (b - a);
  return x * x * (3 - 2 * x);
}
// Math.round과 같다. 음수의 .5는 위로 간다.
static double nearest(double v) { double r = __builtin_ceil(v); return r - .5 > v ? r - 1 : r; }

struct V {
  double x, y, z;
  double dot(const V& b) const { return x * b.x + y * b.y + z * b.z; }
  V cross(const V& b) const { return {y * b.z - z * b.y, z * b.x - x * b.z, x * b.y - y * b.x}; }
  V unit() const { double n = root(x * x + y * y + z * z), k = 1 / (n ? n : 1); return {x * k, y * k, z * k}; }
  V plus(const V& b, double k) const { return {x + b.x * k, y + b.y * k, z + b.z * k}; }
};
static V load(const float* p, u32 i) { return {p[i * 3], p[i * 3 + 1], p[i * 3 + 2]}; }
static void store(float* p, u32 i, const V& v) { p[i * 3] = v.x; p[i * 3 + 1] = v.y; p[i * 3 + 2] = v.z; }

// ── 메모리. 큰 작업 하나가 끝나면 JS가 release로 통째로 돌려준다 ──────────────
extern u8 __heap_base;
static u32 top = 0;
API u32 mark() { if (!top) top = ((u32)&__heap_base + 15) & ~15u; return top; }
API void release(u32 at) { top = at; }
API void* alloc(u32 bytes) {
  u32 at = mark(), end = (at + bytes + 15) & ~15u, have = __builtin_wasm_memory_size(0) * 65536u;
  if (end > have && __builtin_wasm_memory_grow(0, (end - have + 65535) / 65536) == (unsigned long)-1) __builtin_trap();
  top = end;
  return (void*)at;
}
template <class T> static T* room(u32 n) { return (T*)alloc(n * sizeof(T)); }

// ── 노이즈 ────────────────────────────────────────────────────────────────
static u8 perm[512];
API void seed(u32 t) {
  u8 p[256];
  for (u32 i = 0; i < 256; i++) p[i] = i;
  for (u32 i = 255; i > 0; i--) {
    t += 0x6D2B79F5u;
    u32 r = (t ^ (t >> 15)) * (1 | t);
    r ^= r + (r ^ (r >> 7)) * (61 | r);
    u32 j = (u32)((r ^ (r >> 14)) / 4294967296.0 * (i + 1));
    u8 k = p[i]; p[i] = p[j]; p[j] = k;
  }
  for (u32 i = 0; i < 512; i++) perm[i] = p[i & 255];
}
static const signed char slope3[16][3] = {
  {1,1,0},{-1,1,0},{1,-1,0},{-1,-1,0},{1,0,1},{-1,0,1},{1,0,-1},{-1,0,-1},
  {0,1,1},{0,-1,1},{0,1,-1},{0,-1,-1},{1,1,0},{0,-1,1},{-1,1,0},{0,-1,-1}};
static double grad(u8 h, double x, double y, double z) {
  const signed char* g = slope3[h & 15];
  return g[0] * x + g[1] * y + g[2] * z;
}
static double fade(double t) { return t * t * t * (t * (t * 6 - 15) + 10); }
static double blend(double a, double b, double t) { return a + (b - a) * t; }
API double noise3(double x, double y, double z) {
  double fx = __builtin_floor(x), fy = __builtin_floor(y), fz = __builtin_floor(z);
  u32 X = (i32)fx & 255, Y = (i32)fy & 255, Z = (i32)fz & 255;
  x -= fx; y -= fy; z -= fz;
  double u = fade(x), v = fade(y), w = fade(z);
  u32 A = perm[X] + Y, AA = perm[A] + Z, AB = perm[A + 1] + Z;
  u32 B = perm[X + 1] + Y, BA = perm[B] + Z, BB = perm[B + 1] + Z;
  return blend(
    blend(blend(grad(perm[AA], x, y, z), grad(perm[BA], x - 1, y, z), u),
          blend(grad(perm[AB], x, y - 1, z), grad(perm[BB], x - 1, y - 1, z), u), v),
    blend(blend(grad(perm[AA + 1], x, y, z - 1), grad(perm[BA + 1], x - 1, y, z - 1), u),
          blend(grad(perm[AB + 1], x, y - 1, z - 1), grad(perm[BB + 1], x - 1, y - 1, z - 1), u), v), w);
}
API double fbm(double x, double y, double z, i32 octaves, double lacunarity, double gain) {
  double sum = 0, amp = 1, freq = 1, norm = 0;
  for (i32 i = 0; i < octaves; i++) {
    sum += amp * noise3(x * freq, y * freq, z * freq);
    norm += amp; amp *= gain; freq *= lacunarity;
  }
  return norm > 0 ? sum / norm : 0;
}

// ── 설계표. JS의 data와 Planet이 채운다 ─────────────────────────────────────
struct Peak { V dir; double rad, height, sharp, cosR; };
struct Basin { V dir; double rad, depth, cosR; };
struct Ridge { V dir, east, north; double cosR, rad, height, sharp, ca, sa, phase, swell; };
struct Guard { V dir; double inner, outer, cosR; };
struct Site { V dir; double inner, outer, cosR, height; };
struct Dais { V dir; double inner, outer, height; };
struct Patch { double x, z, rx, rz; };
struct Relief { double aspect, cap, gully, terrace, limit, trailInner, trailOuter, trailCos; };
struct Bench { V centre, east, north; double cosR, inner, outer, minimum, step, faceStart, faceEnd, limit, trailInner, trailOuter, trailCos; };
static double R = 68, grain = .8;
template <class T, u32 N> struct Table { T rows[N]; u32 count = 0; };
static Table<Peak, 48> peaks; static Table<Basin, 8> basins; static Table<Ridge, 48> ridges;
static Table<Guard, 32> kept; static Table<Guard, 96> spared; static Table<Site, 48> sites;
static Table<Patch, 16> patches; static Table<V, 2048> trail; static Table<Dais, 1> dais;
static Table<Relief, 1> relief; static Table<Bench, 1> bench;
API void planet(double radius, double grainHeight) { R = radius; grain = grainHeight; }
// 표를 비우고 count줄을 쓸 자리를 돌려준다. 넘치면 0이다.
API double* table(u32 kind, u32 count) {
#define ROWS(id, t) case id: if (count > sizeof(t.rows) / sizeof(t.rows[0])) return 0; t.count = count; return (double*)t.rows;
  switch (kind) {
    ROWS(0, peaks) ROWS(1, basins) ROWS(2, ridges) ROWS(3, kept) ROWS(4, spared) ROWS(5, sites)
    ROWS(6, patches) ROWS(7, trail) ROWS(8, dais) ROWS(9, relief) ROWS(10, bench)
  }
  return 0;
}

// ── 높이장 ────────────────────────────────────────────────────────────────
// 길에서 6도 넘게 떨어진 곳은 -1로 본다. 부르는 쪽의 문턱은 모두 3도 안쪽이다.
static V trailCentre; static double trailCos = 2;
API void trail_ready() {
  V sum{0, 0, 0}; for (u32 i = 0; i < trail.count; i++) sum = sum.plus(trail.rows[i], 1);
  trailCentre = sum.unit(); double far = 1;
  for (u32 i = 0; i < trail.count; i++) far = lo(far, trailCentre.dot(trail.rows[i]));
  trailCos = js_cos(js_acos(clamp(far, -1, 1)) + .1);
}
static double trailDot(const V& d) {
  double best = -1;
  if (d.dot(trailCentre) < trailCos) return best;
  for (u32 i = 0; i < trail.count; i++) { double k = d.dot(trail.rows[i]); if (k > best) best = k; }
  return best;
}
static double baseHeight(const V& d) {
  double h = 0;
  for (u32 i = 0; i < peaks.count; i++) {
    const Peak& p = peaks.rows[i];
    double c = d.dot(p.dir); if (c <= p.cosR) continue;
    double angle = js_acos(lo(1, c)); if (angle >= p.rad) continue;
    h += p.height * js_pow(1 - angle / p.rad, p.sharp);
  }
  for (u32 i = 0; i < basins.count; i++) {
    const Basin& b = basins.rows[i];
    double c = d.dot(b.dir); if (c <= b.cosR) continue;
    double angle = js_acos(lo(1, c)); if (angle >= b.rad) continue;
    double t = 1 - angle / b.rad;
    h -= b.depth * t * t;
  }
  return h + fbm(d.x * 9, d.y * 9, d.z * 9, 3, 2, .5) * grain;
}
static double keepOut(const V& d) {
  double amount = 0;
  for (u32 i = 0; i < kept.count; i++) {
    const Guard& p = kept.rows[i];
    double dot = d.dot(p.dir);
    if (dot > p.cosR) { amount = hi(amount, 1 - smooth(js_acos(lo(1, dot)) * R, p.inner, p.outer)); if (amount == 1) return 1; }
  }
  const Relief& s = relief.rows[0];
  if (s.trailCos < 1) {
    double best = trailDot(d);
    if (best > s.trailCos) amount = hi(amount, 1 - smooth(js_acos(lo(1, best)) * R, s.trailInner, s.trailOuter));
  }
  return amount;
}
static double reliefHeight(const V& d) {
  double protect = keepOut(d); if (protect >= 1) return 0;
  const Relief& s = relief.rows[0];
  double change = 0;
  for (u32 i = 0; i < ridges.count; i++) {
    const Ridge& p = ridges.rows[i];
    double dot = d.dot(p.dir); if (dot <= p.cosR) continue;
    double angle = js_acos(lo(1, dot)), old = angle < p.rad ? p.height * js_pow(1 - angle / p.rad, p.sharp) : 0;
    double u = js_atan2(d.dot(p.east), dot) / p.rad, v = js_atan2(d.dot(p.north), dot) / p.rad;
    double x = u * p.ca - v * p.sa, z = u * p.sa + v * p.ca;
    double q = hypot2(x / s.aspect, z * p.swell);
    double shape = hi(0, 1 - q);
    shape = lo(1, js_pow(shape, .83) / (1 - s.cap));
    shape += .11 * js_sin(x * 3.4 + p.phase) * hi(0, 1 - q) * hi(0, 1 - q);
    double gully = js_pow(.5 + .5 * js_sin(js_atan2(z, x) * 7 + p.phase + q * 2.1), 8);
    shape -= gully * s.gully * smooth(q, .14, .8);
    double authored = p.height * hi(0, shape);
    authored += js_sin(authored * .94 + x * 2.7 + p.phase) * s.terrace * smooth(q, .10, .45) * hi(0, 1 - q);
    change += authored - old;
  }
  return clamp(change, -s.limit, s.limit) * (1 - protect);
}
static double outcrop(const V& d) {
  const Bench& b = bench.rows[0];
  double dot = d.dot(b.centre), x = js_atan2(d.dot(b.east), dot) * R, z = js_atan2(d.dot(b.north), dot) * R, mask = 0;
  double edge = .78 + .11 * js_sin(x * .67 + z * .43) + .055 * js_sin(x * 1.3 - z * .79);
  for (u32 i = 0; i < patches.count; i++) {
    const Patch& p = patches.rows[i];
    mask = hi(mask, 1 - smooth(hypot2((x - p.x) / p.rx, (z - p.z) / p.rz), edge, edge + .45));
  }
  return mask;
}
static double benchWeight(const V& d) {
  const Bench& b = bench.rows[0];
  double dot = b.centre.dot(d); if (dot <= b.cosR) return 0;
  double weight = 1 - smooth(js_acos(lo(1, dot)) * R, b.inner, b.outer);
  for (u32 i = 0; i < spared.count; i++) {
    const Guard& p = spared.rows[i];
    double k = p.dir.dot(d);
    if (k > p.cosR) { weight *= smooth(js_acos(lo(1, k)) * R, p.inner, p.outer); if (!weight) return 0; }
  }
  double best = trailDot(d);
  if (best > b.trailCos) weight *= smooth(js_acos(lo(1, best)) * R, b.trailInner, b.trailOuter);
  return weight * outcrop(d);
}
static double benchHeight(const V& d, double height, bool reference) {
  const Bench& b = bench.rows[0];
  if (height < b.minimum || d.dot(b.centre) <= b.cosR) return 0;
  double weight = benchWeight(d) * smooth(height, b.minimum, b.minimum + .9); if (!weight) return 0;
  double stepped;
  if (reference) {
    double offset = .11 * js_sin(d.x * 34 + d.z * 53) + .065 * js_sin(d.y * 61 - d.z * 29);
    double level = height / b.step + offset, whole = __builtin_floor(level);
    stepped = (whole + smooth(level - whole, b.faceStart, b.faceEnd) - offset) * b.step;
  } else {
    double denominator = d.dot(b.centre) + .07 * d.dot(b.east) - .035 * d.dot(b.north);
    double level = ((R + height) * denominator - R) / b.step + .13, whole = __builtin_floor(level);
    stepped = (R + (whole + clamp((level - whole - b.faceStart) / (b.faceEnd - b.faceStart), 0, 1) - .13) * b.step) / denominator - R;
  }
  return clamp(stepped - height, -b.limit, b.limit) * weight;
}
static double daisHeight(const V& d) {
  if (!dais.count) return 0;
  const Dais& p = dais.rows[0];
  double dot = d.dot(p.dir);
  return dot > js_cos(p.outer / R) ? p.height * (1 - smooth(js_acos(lo(1, dot)) * R, p.inner, p.outer)) : 0;
}
static double heightOf(const V& d, bool reference) {
  double h = baseHeight(d);
  if (relief.count) h += reliefHeight(d);
  if (bench.count) h += benchHeight(d, h, reference);
  for (u32 i = 0; i < sites.count; i++) {
    const Site& s = sites.rows[i];
    double dot = clamp(d.dot(s.dir), -1, 1); if (dot <= s.cosR) continue;
    double amount = 1 - smooth(js_acos(dot) * R, s.inner, s.outer);
    h = mix(h, (R + s.height) / dot - R, amount);
  }
  return h + daisHeight(d);
}
static V eastOf(const V& up) { return (__builtin_fabs(up.y) > .99 ? V{1, 0, 0} : V{0, 1, 0}).cross(up).unit(); }
static double slopeOf(const V& d) {
  V up = d.unit(), e = eastOf(up), n = up.cross(e).unit();
  double k = .6 / R, h0 = heightOf(up, false);
  double he = heightOf(up.plus(e, k).unit(), false), hn = heightOf(up.plus(n, k).unit(), false);
  return js_atan(hypot2(he - h0, hn - h0) / .6) * 180 / PI;
}
API double height(double x, double y, double z) { return heightOf({x, y, z}, false); }
API double slope(double x, double y, double z) { return slopeOf({x, y, z}); }
API double influence(double x, double y, double z) { return benchWeight({x, y, z}); }
API double trail_dot(double x, double y, double z) { return trailDot({x, y, z}); }

// ── 메시 가공 ──────────────────────────────────────────────────────────────
static u32 stir(u32 a, u32 b, u32 c) { u32 h = a * 73856093u ^ b * 19349663u ^ c * 83492791u; h ^= h >> 15; h *= 0x85ebca6bu; return h ^ (h >> 13); }
static u32 tableSize(u32 count) { u32 n = 2; while (n < count * 2) n *= 2; return n; }

// 0.1mm로 묶은 자리마다 번호를 붙인다. 번호는 처음 나온 순서다.
static u32 group(const double* p, u32 count, u32* id) {
  u32 size = tableSize(count), at = mark(), used = 0;
  u32* slots = room<u32>(size); memset(slots, 0, size * 4);
  i32* keys = room<i32>(count * 3);
  for (u32 i = 0; i < count; i++) {
    i32 k[3]; for (u32 a = 0; a < 3; a++) k[a] = (i32)nearest(p[i * 3 + a] * 1e4);
    u32 h = stir(k[0], k[1], k[2]) & (size - 1);
    for (; slots[h]; h = (h + 1) & (size - 1)) {
      const i32* o = keys + (slots[h] - 1) * 3;
      if (o[0] == k[0] && o[1] == k[1] && o[2] == k[2]) break;
    }
    if (!slots[h]) { for (u32 a = 0; a < 3; a++) keys[used * 3 + a] = k[a]; slots[h] = ++used; }
    id[i] = slots[h] - 1;
  }
  release(at);
  return used;
}

// 부지 가까운 모서리만 나눈다. 이웃 면이 같은 중점을 쓰므로 틈이 생기지 않는다.
// 결과는 out에서 시작하는 double 좌표이고 반환값은 꼭짓점 수다.
struct Zone { V dir; double cosR, rounds; };
API double* refine(const float* source, u32 count, const Zone* zones, u32 zoneCount, i32 rounds, u32* total) {
  double* p = room<double>(count * 3);
  for (u32 i = 0; i < count * 3; i++) p[i] = source[i];
  for (i32 round = 0; round < rounds; round++) {
    u32* id = room<u32>(count); group(p, count, id);
    u32 size = tableSize(count);
    u32* slots = room<u32>(size); memset(slots, 0, size * 4);
    u64* keys = room<u64>(count); V* mids = room<V>(count);
    u32* cut = room<u32>(count); u32 edges = 0, corners = 0;
    // 1) 나눌 모서리를 모은다. 2) 모든 모서리에서 찾아본다.
    for (u32 pass = 0; pass < 2; pass++) for (u32 i = 0; i < count; i++) {
      u32 j = i % 3 == 2 ? i - 2 : i + 1, a = id[i], b = id[j];
      u64 key = a < b ? (u64)a << 32 | b : (u64)b << 32 | a;
      V x{p[i * 3], p[i * 3 + 1], p[i * 3 + 2]}, mid;
      if (!pass) {
        mid = V{x.x + p[j * 3], x.y + p[j * 3 + 1], x.z + p[j * 3 + 2]}.unit();
        bool near = false;
        for (u32 s = 0; s < zoneCount && !near; s++) near = round < zones[s].rounds && mid.dot(zones[s].dir) > zones[s].cosR;
        if (!near) continue;
      }
      u32 h = stir((u32)key, (u32)(key >> 32), 1) & (size - 1);
      while (slots[h] && keys[slots[h] - 1] != key) h = (h + 1) & (size - 1);
      if (pass) cut[i] = slots[h];
      else if (!slots[h]) { keys[edges] = key; mids[edges] = {mid.x * R, mid.y * R, mid.z * R}; slots[h] = ++edges; }
    }
    for (u32 i = 0; i < count; i += 3) { u32 n = (cut[i] > 0) + (cut[i + 1] > 0) + (cut[i + 2] > 0); corners += n ? (3 + n) * 3 : 3; }
    double *next = room<double>(corners * 3), *q = next;
    auto push = [&](const V& v) { q[0] = v.x; q[1] = v.y; q[2] = v.z; q += 3; };
    for (u32 i = 0; i < count; i += 3) {
      V ring[6]; u32 n = 0;
      for (u32 k = 0; k < 3; k++) { const double* c = p + (i + k) * 3; ring[n++] = {c[0], c[1], c[2]}; if (cut[i + k]) ring[n++] = mids[cut[i + k] - 1]; }
      if (n == 3) { push(ring[0]); push(ring[1]); push(ring[2]); continue; }
      const double *a = p + i * 3, *b = a + 3, *c = a + 6;
      V u = V{a[0] + b[0] + c[0], a[1] + b[1] + c[1], a[2] + b[2] + c[2]}.unit(), centre{u.x * R, u.y * R, u.z * R};
      for (u32 k = 0; k < n; k++) { push(centre); push(ring[k]); push(ring[(k + 1) % n]); }
    }
    p = next; count = corners;
  }
  *total = count;
  return p;
}

// 마지막 비트까지 같은 줄을 묶는다. index에는 묶음 번호, first에는 처음 나온 줄이 남는다.
API u32 weld(const u8* rows, u32 stride, u32 count, u32* index, u32* first) {
  u32 size = tableSize(count), at = mark(), used = 0, words = stride / 4;
  u32* slots = room<u32>(size); memset(slots, 0, size * 4);
  for (u32 i = 0; i < count; i++) {
    const u32* row = (const u32*)(rows + i * stride);
    u32 h = 2166136261u;
    for (u32 k = 0; k < words; k++) { h = (h ^ row[k]) * 0x9e3779b1u; h ^= h >> 15; }
    h &= size - 1;
    for (; slots[h]; h = (h + 1) & (size - 1)) {
      const u32* o = (const u32*)(rows + first[slots[h] - 1] * stride);
      u32 k = 0; while (k < words && o[k] == row[k]) k++;
      if (k == words) break;
    }
    if (!slots[h]) { first[used] = i; slots[h] = ++used; }
    index[i] = slots[h] - 1;
  }
  release(at);
  return used;
}
// 줄 안의 한 속성을 채우거나 꺼낸다. order가 있으면 그 순서로 고른다.
API void spread(const u8* from, u32 fromStride, u8* to, u32 toStride, u32 bytes, u32 count, const u32* order) {
  for (u32 i = 0; i < count; i++) {
    const u8* a = from + (order ? order[i] : i) * fromStride; u8* b = to + i * toStride;
    if (((u32)a | (u32)b | bytes) & 3) for (u32 k = 0; k < bytes; k++) b[k] = a[k];
    else for (u32 k = 0; k < bytes; k += 4) *(u32*)(b + k) = *(const u32*)(a + k);
  }
}

// 꼭짓점을 높이장으로 밀어낸다. 지면은 도착대 아래에 남긴다.
API void displace(float* p, u32 count, float* heights) {
  u32 at = mark(), *id = room<u32>(count), *first = room<u32>(count);
  weld((const u8*)p, 12, count, id, first);
  for (u32 i = 0; i < count; i++) {
    u32 j = first[id[i]];
    if (j != i) { heights[i] = heights[j]; for (u32 k = 0; k < 3; k++) p[i * 3 + k] = p[j * 3 + k]; continue; }
    V d = load(p, i).unit();
    double h = heightOf(d, false) - daisHeight(d), r = R + h;
    heights[i] = h; store(p, i, {d.x * r, d.y * r, d.z * r});
  }
  release(at);
}
// 면마다 [위 x y z, 평균 높이, 경사, 바위가 드러난 정도]
API void faces(const float* p, const float* heights, u32 count, double* out) {
  for (u32 f = 0; f < count; f += 3, out += 6) {
    V a = load(p, f), b = load(p, f + 1), c = load(p, f + 2);
    V normal = b.plus(a, -1).cross(c.plus(a, -1)).unit(), up = V{a.x + b.x + c.x, a.y + b.y + c.y, a.z + b.z + c.z}.unit();
    out[0] = up.x; out[1] = up.y; out[2] = up.z;
    out[3] = ((double)heights[f] + heights[f + 1] + heights[f + 2]) / 3;
    out[4] = js_acos(lo(1, hi(-1, __builtin_fabs(normal.dot(up))))) * 180 / PI;
    out[5] = bench.count ? benchWeight(up) : 0;
  }
}
// 겹치는 꼭짓점의 색과 법선을 잇는다. 드러난 바위의 25도 모서리는 색을 섞지 않는다.
struct Soft { u32 sharpGroups, sharpCorners, rejected, members; };
API void soften(const float* p, float* n, float* c, const u8* rock, u8* surface, u32 count, double crease, Soft* stats) {
  u32 at = mark(), *id = room<u32>(count);
  for (u32 f = 0; f < count; f += 3) {
    V a = load(p, f), b = load(p, f + 1), d = load(p, f + 2);
    V normal = d.plus(b, -1).cross(a.plus(b, -1));
    float k[3] = {(float)normal.x, (float)normal.y, (float)normal.z};
    V unit = V{k[0], k[1], k[2]}.unit();
    for (u32 i = 0; i < 3; i++) store(n, f + i, unit);
  }
  double* wide = room<double>(count * 3);
  for (u32 i = 0; i < count * 3; i++) wide[i] = p[i];
  u32 groups = group(wide, count, id);
  u32 *start = room<u32>(groups + 1), *list = room<u32>(count);
  memset(start, 0, (groups + 1) * 4);
  for (u32 i = 0; i < count; i++) start[id[i] + 1]++;
  for (u32 g = 0; g < groups; g++) start[g + 1] += start[g];
  for (u32 i = 0; i < count; i++) list[start[id[i]]++] = i;
  for (u32 g = groups; g > 0; g--) start[g] = start[g - 1];
  start[0] = 0;
  double cosine = js_cos(crease * PI / 180), probe = .34;
  *stats = {0, 0, 0, 0};
  for (u32 g = 0; g < groups; g++) {
    const u32* m = list + start[g]; u32 size = start[g + 1] - start[g];
    if (size > stats->members) stats->members = size;
    u32 exposed = 0;
    for (u32 k = 0; k < size; k++) exposed += rock[m[k] / 3] != 0;
    if (!exposed) {
      V normal{0, 0, 0}, colour{0, 0, 0};
      for (u32 k = 0; k < size; k++) { normal = normal.plus(load(n, m[k]), 1); colour = colour.plus(load(c, m[k]), 1); }
      double length = hypot3(normal.x, normal.y, normal.z); if (!length) length = 1;
      for (u32 k = 0; k < size; k++) {
        store(n, m[k], {normal.x / length, normal.y / length, normal.z / length});
        store(c, m[k], {colour.x / size, colour.y / size, colour.z / size});
      }
      continue;
    }
    V ink{0, 0, 0};
    for (u32 k = 0; k < size; k++) if (rock[m[k] / 3]) ink = ink.plus(load(c, m[k]), 1);
    double scale = 255.0 / size, coverage = nearest(255.0 * exposed / size);
    u8 paint[4] = {(u8)lo(coverage, nearest(ink.x * scale)), (u8)lo(coverage, nearest(ink.y * scale)), (u8)lo(coverage, nearest(ink.z * scale)), (u8)coverage};
    for (u32 k = 0; k < size; k++) for (u32 a = 0; a < 4; a++) surface[m[k] * 4 + a] = paint[a];
    stats->sharpGroups++; stats->sharpCorners += size;
    u32 scratchAt = mark(); V* scratch = room<V>(size);
    for (u32 k = 0; k < size; k++) {
      V own = load(n, m[k]), sum{0, 0, 0}; u32 same = 0;
      for (u32 j = 0; j < size; j++) {
        if (own.dot(load(n, m[j])) < cosine) { stats->rejected++; continue; }
        sum = sum.plus(load(c, m[j]), 1); same++;
      }
      scratch[k] = same ? V{sum.x / same, sum.y / same, sum.z / same} : load(c, m[k]);
    }
    // 얇게 나뉜 삼각형의 법선은 자르는 방식에 따라 흔들린다. 높이장에서 바로 잰다.
    V up = load(p, m[0]);
    double step = probe / root(up.x * up.x + up.y * up.y + up.z * up.z);
    up = up.unit();
    V east = eastOf(up), north = up.cross(east);
    double eastRise = heightOf(up.plus(east, step).unit(), false) - heightOf(up.plus(east, -step).unit(), false);
    double northRise = heightOf(up.plus(north, step).unit(), false) - heightOf(up.plus(north, -step).unit(), false);
    V normal = up.plus(east, -eastRise / (2 * probe)).plus(north, -northRise / (2 * probe)).unit();
    for (u32 k = 0; k < size; k++) { store(n, m[k], normal); store(c, m[k], scratch[k]); }
    release(scratchAt);
  }
  release(at);
}
// 들판 그림의 위경도 좌표. 극점과 날짜변경선에 걸친 면은 따로 표시한다.
API i32 meadow_uv(const float* p, u32 count, float* out) {
  for (u32 f = 0; f < count; f += 3) {
    double u[3], v[3], low = 1e300, high = -1e300; bool pole[3];
    for (u32 k = 0; k < 3; k++) {
      V d = load(p, f + k);
      double latitude = clamp(d.y / hypot3(d.x, d.y, d.z), -1, 1);
      u[k] = js_atan2(d.z, d.x) / (PI * 2) + .5; v[k] = js_asin(latitude) / PI + .5;
      pole[k] = __builtin_fabs(latitude) > 1 - 1e-10;
      if (!pole[k]) { low = lo(low, u[k]); high = hi(high, u[k]); }
    }
    if (high - low > .5) for (u32 k = 0; k < 3; k++) if (u[k] < .5) u[k] += 1;
    for (u32 k = 0; k < 3; k++) if (pole[k]) {
      double sum = 0; u32 n = 0;
      for (u32 j = 0; j < 3; j++) if (!pole[j]) { sum += u[j]; n++; }
      if (!n) return 0;
      u[k] = sum / n;
    }
    double polar = hi(u[0], hi(u[1], u[2])) - lo(u[0], lo(u[1], u[2])) > .5;
    for (u32 k = 0; k < 3; k++) store(out, f + k, {u[k], v[k], polar});
  }
  return 1;
}

// ── 광선 검사용 삼각형 나무 ─────────────────────────────────────────────────
// 노드 한 칸은 [상자 6, from, to, left, right]. 왼쪽 자식이 0이면 잎이다.
struct Node { float box[6]; u32 from, to, left, right; };
static float *centres, *boxes; static u32 *ids, *spare; static Node* nodes; static u32 nodeCount;
static void sortIds(u32 from, u32 to, u32 axis) {
  for (u32 width = 1, n = to - from; width < n; width *= 2) {
    for (u32 a = from; a < to; a += width * 2) {
      u32 mid = a + width < to ? a + width : to, end = a + width * 2 < to ? a + width * 2 : to, i = a, j = mid;
      for (u32 k = a; k < end; k++)
        spare[k] = i < mid && (j >= end || centres[ids[i] * 3 + axis] <= centres[ids[j] * 3 + axis]) ? ids[i++] : ids[j++];
    }
    for (u32 k = from; k < to; k++) ids[k] = spare[k];
  }
}
static u32 plant(u32 from, u32 to) {
  constexpr float INF = __builtin_inff();
  u32 at = nodeCount++;
  float b[6] = {INF, INF, INF, -INF, -INF, -INF}, c[6] = {INF, INF, INF, -INF, -INF, -INF};
  for (u32 k = from; k < to; k++) for (u32 a = 0; a < 3; a++) {
    const float *t = boxes + ids[k] * 6, m = centres[ids[k] * 3 + a];
    if (t[a] < b[a]) b[a] = t[a];
    if (t[a + 3] > b[a + 3]) b[a + 3] = t[a + 3];
    if (m < c[a]) c[a] = m;
    if (m > c[a + 3]) c[a + 3] = m;
  }
  Node& n = nodes[at]; memcpy(n.box, b, 24); n.from = from; n.to = to; n.left = n.right = 0;
  if (to - from <= 12) return at;
  double x = (double)c[3] - c[0], y = (double)c[4] - c[1], z = (double)c[5] - c[2];
  u32 axis = x >= y && x >= z ? 0 : y >= z ? 1 : 2;
  if ((axis == 0 ? x : axis == 1 ? y : z) < 1e-8) return at;
  sortIds(from, to, axis);
  u32 middle = (from + to) >> 1, left = plant(from, middle), right = plant(middle, to);
  nodes[at].left = left; nodes[at].right = right;
  return at;
}
// order는 삼각형 번호, 반환값은 노드 수. 결과는 tree_nodes()에서 읽는다.
API u32 tree(const float* p, const u32* index, u32 triangles, u32* order) {
  boxes = room<float>(triangles * 6); centres = room<float>(triangles * 3);
  ids = order; spare = room<u32>(triangles); nodes = room<Node>(triangles * 2 + 1); nodeCount = 0;
  for (u32 t = 0; t < triangles; t++) {
    ids[t] = t; float* b = boxes + t * 6;
    for (u32 k = 0; k < 3; k++) {
      const float* v = p + (index ? index[t * 3 + k] : t * 3 + k) * 3;
      for (u32 a = 0; a < 3; a++) { if (!k || v[a] < b[a]) b[a] = v[a]; if (!k || v[a] > b[a + 3]) b[a + 3] = v[a]; }
    }
    for (u32 a = 0; a < 3; a++) centres[t * 3 + a] = ((double)b[a] + b[a + 3]) * .5;
  }
  if (triangles) plant(0, triangles);
  return nodeCount;
}
API const Node* tree_nodes() { return nodes; }
