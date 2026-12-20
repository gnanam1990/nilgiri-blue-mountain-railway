// Headless film renderer. Input is the binary Three.js scene and 60 Hz
// camera, railway, rolling stock, steam and lighting samples from export.ts.
#include <bits/stdc++.h>
#include <immintrin.h>
#include <omp.h>
using namespace std;
// Output size. Geometry, sky and depth are rasterised on a 2 x 2 supersampled
// grid (RW x RH) and box-filtered down to W x H before grading.
constexpr int W = 1920, H = 1080, N = W * H;
constexpr int SS = 2, RW = W * SS, RH = H * SS, RN = RW * RH;
using u32 = uint32_t;
using rgba = float __attribute__((vector_size(16)));
using px = unsigned char __attribute__((vector_size(4)));
inline rgba mix4(rgba a, rgba b, float t) { return a + (b - a) * t; }
inline float sat(float x) { return min(1.f, max(0.f, x)); }
inline float sm(float x) {
  x = sat(x);
  return x * x * (3 - 2 * x);
}
inline rgba unpack(u32 x) { return __builtin_convertvector((px)x, rgba); }
inline u32 pack(rgba a) {
  __m128i v = _mm_cvtps_epi32(a);
  v = _mm_packs_epi32(v, v);
  return _mm_cvtsi128_si32(_mm_packus_epi16(v, v));
}
struct V {
  float x, y, z;
  V operator+(V b) const { return {x + b.x, y + b.y, z + b.z}; }
  V operator-(V b) const { return {x - b.x, y - b.y, z - b.z}; }
  V operator*(float t) const { return {x * t, y * t, z * t}; }
  V operator*(V t) const { return {x * t.x, y * t.y, z * t.z}; }
  float dot(V a) const { return x * a.x + y * a.y + z * a.z; }
  float len() const { return sqrtf(dot(*this)); }
  V norm() const { return *this * (1.f / max(.00001f, len())); }
};
struct M {
  V x;
  float a;
  V y;
  float b;
  V z;
  float c;
  V t;
  float d;
  V rot(V v) const { return x * v.x + y * v.y + z * v.z; }
  V rev(V v) const { return {x.dot(v), y.dot(v), z.dot(v)}; }
  V mul(V v) const { return t + rot(v); }
  M operator*(M m) const {
    return {rot(m.x), 0, rot(m.y), 0, rot(m.z), 0, mul(m.t), 1};
  }
};
// Undo premultiplication so callers see straight colour and alpha (0..255).
inline rgba straight(rgba c) {
  if (c[3] > .5f && c[3] < 254.5f) {
    const float k = 255.f / c[3];
    c = rgba{c[0] * k, c[1] * k, c[2] * k, c[3]};
  }
  return c;
}
// Texels are stored premultiplied by alpha, so filtering never pulls the
// colour of transparent texels into cut-out and translucent edges.
struct Image {
  int w, h;
  vector<u32> p;
  // Bilinear filter with repeat addressing. Returns premultiplied colour.
  inline rgba bilinear(float u, float v) const {
    float x = (u - floorf(u)) * w - .5f, y = (v - floorf(v)) * h - .5f;
    const float fx = floorf(x), fy = floorf(y), tx = x - fx, ty = y - fy;
    int x0 = (int)fx, y0 = (int)fy;
    if (x0 < 0)
      x0 += w;
    if (y0 < 0)
      y0 += h;
    x0 = min(x0, w - 1);
    y0 = min(y0, h - 1);
    const int x1 = x0 + 1 == w ? 0 : x0 + 1, y1 = y0 + 1 == h ? 0 : y0 + 1;
    const u32 *r0 = p.data() + y0 * w, *r1 = p.data() + y1 * w;
    const rgba top = mix4(unpack(r0[x0]), unpack(r0[x1]), tx),
               bottom = mix4(unpack(r1[x0]), unpack(r1[x1]), tx);
    return mix4(top, bottom, ty);
  }
  // Magnified lookups (sky plates, ridges) use the base level directly.
  inline rgba sample(float u, float v) const {
    return straight(bilinear(u, v));
  }
};
// Fast log2 for mip selection: exponent plus a quadratic mantissa fit,
// accurate to about 0.005 and monotonic, which keeps trilinear blends smooth.
inline float fastLog2(float x) {
  const u32 bits = bit_cast<u32>(x);
  const float e = float(int(bits >> 23) - 127);
  const float m = bit_cast<float>((bits & 0x007fffffu) | 0x3f800000u) - 1.f;
  return e + m * (1.3465557f - .34655574f * m);
}
struct Texture {
  vector<Image> lod;
  // Trilinear lookup. lod2 is log2 of the squared texel footprint at mip 0.
  inline rgba trilinear(float u, float v, float lod2) const {
    const float level = clamp(lod2 * .5f, 0.f, float(lod.size() - 1));
    const int i = (int)level;
    const float t = level - i;
    rgba c = lod[i].bilinear(u, v);
    if (t > .004f && i + 1 < (int)lod.size())
      c = mix4(c, lod[i + 1].bilinear(u, v), t);
    return straight(c);
  }
  void read(int id) {
    ifstream f("work/film/texture" + to_string(id), ios::binary);
    float s[2];
    f.read((char *)s, 8);
    assert(f);
    int w = s[0], h = s[1];
    Image img{w, h, vector<u32>(w * h)};
    f.read((char *)img.p.data(), w * h * 4);
    assert(f);
    for (auto &texel : img.p) {
      const rgba c = unpack(texel);
      const float a = c[3] / 255.f;
      texel = pack(rgba{c[0] * a, c[1] * a, c[2] * a, c[3]});
    }
    lod.push_back(move(img));
    while (w > 1 || h > 1) {
      const int pw = w, ph = h;
      w = max(1, w / 2);
      h = max(1, h / 2);
      Image mip{w, h, vector<u32>(w * h)};
      auto &prev = lod.back();
      for (int y = 0; y < h; y++)
        for (int x = 0; x < w; x++) {
          const int x0 = min(2 * x, pw - 1), x1 = min(2 * x + 1, pw - 1),
                    y0 = min(2 * y, ph - 1), y1 = min(2 * y + 1, ph - 1);
          const u32 *p = prev.p.data();
          mip.p[y * w + x] =
              pack((unpack(p[y0 * pw + x0]) + unpack(p[y0 * pw + x1]) +
                    unpack(p[y1 * pw + x0]) + unpack(p[y1 * pw + x1])) *
                   .25f);
        }
      lod.push_back(move(mip));
    }
  }
  // Alpha-tested cut-outs (foliage, tea bushes, portraits) thin out as plain
  // box mips average their alpha. Rescale each level's alpha so the share of
  // texels passing the 96/255 test matches the base level.
  void keepCoverage() {
    constexpr float cut = 96.f;
    auto passing = [](const Image &im, float scale) {
      size_t n = 0;
      for (u32 t : im.p)
        n += float(t >> 24) * scale >= cut;
      return double(n) / im.p.size();
    };
    const double target = passing(lod[0], 1.f);
    if (target <= 0 || target >= 1)
      return;
    for (size_t i = 1; i < lod.size(); i++) {
      auto &im = lod[i];
      float lo = .25f, hi = 4.f;
      for (int k = 0; k < 14; k++) {
        const float mid = sqrtf(lo * hi);
        (passing(im, mid) < target ? lo : hi) = mid;
      }
      const float scale = sqrtf(lo * hi);
      for (auto &t : im.p) {
        const rgba c = unpack(t);
        const float a = min(255.f, c[3] * scale), k = a / max(1.f, c[3]);
        t = pack(rgba{c[0] * k, c[1] * k, c[2] * k, a});
      }
    }
  }
};
struct Vertex {
  V p, n;
  float u, v;
  V rgb;
};
struct Geo {
  vector<Vertex> v;
  vector<u32> idx;
  V center;
  float radius;
};
struct Item {
  M m;
  V color;
};
struct Batch {
  float gid, tex, flag, dyn, sector, metal, rough, opacity, side, emissive,
      count;
  vector<Item> items;
};
struct Anim {
  M m;
  float opacity;
};
struct Frame {
  float s, v, t, camera, fov, fd;
  V fog, sun;
  float sunPower, pad[3];
  M view;
};
vector<Geo> geo;
vector<Batch> batches;
vector<Texture> textures;
int stride;
void init() {
  ifstream f("work/film/scene", ios::binary);
  auto number = [&]() {
    float x;
    f.read((char *)&x, 4);
    return (int)x;
  };
  textures.resize(number());
  geo.resize(number());
  batches.resize(number());
  stride = sizeof(Frame) + sizeof(Anim) * number();
  for (auto &g : geo) {
    g.v.resize(number());
    g.idx.resize(number());
    f.read((char *)g.v.data(), 44 * g.v.size());
    f.read((char *)g.idx.data(), 4 * g.idx.size());
    V lo{1e9, 1e9, 1e9}, hi = lo * -1;
    for (auto v : g.v) {
      auto p = v.p;
      lo = {min(lo.x, p.x), min(lo.y, p.y), min(lo.z, p.z)};
      hi = {max(hi.x, p.x), max(hi.y, p.y), max(hi.z, p.z)};
    }
    g.center = (lo + hi) * .5;
    g.radius = (hi - lo).len() * .5;
  }
  for (auto &b : batches) {
    f.read((char *)&b, 44);
    if (geo[b.gid].v.size() == 98 && b.tex < 0)
      b.flag = 11;
    b.items.resize(b.count);
    f.read((char *)b.items.data(), 76 * b.items.size());
    assert(f);
  }
  // Textures drawn only through the alpha test keep their coverage in mips.
  vector<char> tested(textures.size(), 0), blended(textures.size(), 0);
  for (auto &b : batches)
    if (b.tex >= 0)
      (b.flag == 4 || b.opacity < .995f ? blended : tested)[(int)b.tex] = 1;
#pragma omp parallel for num_threads(8)
  for (int i = 0; i < (int)textures.size(); i++) {
    textures[i].read(i);
    if (tested[i] && !blended[i])
      textures[i].keepCoverage();
  }
}
struct PV {
  V p;
  float u, v;
  rgba clr;
  float x, y, q;
  int mask;
  PV lerp(const PV &b, float t) const {
    return {p + (b.p - p) * t, u + (b.u - u) * t, v + (b.v - v) * t,
            mix4(clr, b.clr, t)};
  }
};
// Darkens the pale hedge-card tint toward the bush vertex colours.
constexpr V kHedgeTint{.62f, .62f, .62f};
struct Draw {
  M m;
  float depth, alpha;
  const Batch *batch;
  V color;
  float cut = 96; // alpha-test threshold, 0..255
};
struct Camera {
  const Frame *f;
  const Anim *anim;
  M view;
  V eye;
  float focal;
  vector<float> depth; // RW x RH, 1 / view depth
  vector<u32> rgb;     // RW x RH supersampled colour
  vector<u32> out;     // W x H resolved, graded film frame
  vector<PV> v;
  vector<Draw> lists[3];
  rgba fogColor;
  // A 480 x 270 object-ID pass shares the film depth test. It counts visible
  // pixels, not bounding boxes. Water, terrain and the featured subjects are
  // scene content. Foreground props, architecture, foliage and posts are
  // audited.
  vector<unsigned short> owners;
  unsigned short tag = 0;
  float cut = 96;
  float coverage = 0;
  int worst = -1;
  vector<Draw *> audit;
  Camera() : depth(RN), rgb(RN), out(N), owners(N / 16) {}
  void measure() {
    vector<int> pixels(audit.size() + 1);
    for (int id : owners)
      if (id)
        ++pixels[id];
    for (int i = 1; i < (int)pixels.size(); i++) {
      float area = pixels[i] * 1600.f / N;
      if (area > coverage) {
        coverage = area;
        worst = i - 1;
      }
    }
  }
  void project(PV &a) {
    a.q = 1.f / -a.p.z;
    a.x = a.p.x * focal * a.q + RW * .5f;
    a.y = -a.p.y * focal * a.q + RH * .5f;
    a.mask = a.p.z > -.06f
                 ? 16
                 : (a.x < 0) + (a.y < 0) * 2 + (a.x > RW) * 4 + (a.y > RH) * 8;
  }
  template <bool MAP, bool ALPHA>
  inline void tri(const PV &a, const PV &b, const PV &c, const Batch &batch,
                  float opacity) {
    float bx = b.x - a.x, by = b.y - a.y, cx = c.x - a.x, cy = c.y - a.y,
          det = bx * cy - cx * by;
    if ((det > 0 && batch.side == 0) || fabsf(det) < .11f)
      return;
    float inv = 1.f / det;
    float ux = cy * inv, uy = -cx * inv, vx = -by * inv, vy = bx * inv;
    int y0 = max(0, (int)ceilf(min(a.y, min(b.y, c.y)))),
        y1 = min(RH - 1, (int)floorf(max(a.y, max(b.y, c.y))));
    if (y1 < y0)
      return;
    const Texture *tex = nullptr;
    float tw = 0, th = 0;
    if constexpr (MAP) {
      tex = &textures[(int)batch.tex];
      tw = tex->lod[0].w;
      th = tex->lod[0].h;
    }
    const float db = b.q - a.q, dc = c.q - a.q, dq = db * ux + dc * vx;
    const float ua = a.u * a.q, va = a.v * a.q, ub = b.u * b.q - ua,
                uc = c.u * c.q - ua, vb = b.v * b.q - va, vc = c.v * c.q - va;
    const float du = ub * ux + uc * vx, dv = vb * ux + vc * vx;
    // Screen-y gradients of the perspective numerators, for per-pixel LOD.
    const float dqy = db * uy + dc * vy, duy = ub * uy + uc * vy,
                dvy = vb * uy + vc * vy;
    rgba bc = b.clr - a.clr, cc = c.clr - a.clr, dx = bc * ux + cc * vx;
    const PV *p = &a, *q = &b, *r = &c;
    if (p->y > q->y)
      swap(p, q);
    if (q->y > r->y)
      swap(q, r);
    if (p->y > q->y)
      swap(p, q);
    float sl = (r->x - p->x) / max(.00001f, r->y - p->y),
          sa = (q->x - p->x) / max(.00001f, q->y - p->y),
          sb = (r->x - q->x) / max(.00001f, r->y - q->y);
    for (int y = y0; y <= y1; y++) {
      float left = p->x + (y - p->y) * sl,
            right = y < q->y ? p->x + (y - p->y) * sa : q->x + (y - q->y) * sb;
      int start = max(0, (int)ceilf(min(left, right) - .0003f)),
          end = min(RW - 1, (int)floorf(max(left, right) + .0003f));
      if (start > end)
        continue;
      float wb = (start - a.x) * ux + (y - a.y) * uy,
            wc = (start - a.x) * vx + (y - a.y) * vy;
      float z = a.q + db * wb + dc * wc, tu = ua + ub * wb + uc * wc,
            tv = va + vb * wb + vc * wc;
      rgba col = a.clr + bc * wb + cc * wc;
      for (int x = start; x <= end;
           x++, z += dq, tu += du, tv += dv, col += dx) {
        const int index = y * RW + x, sx = x, sy = y;
        if (z <= depth[index])
          continue;
        rgba color = col * 255.f;
        float alpha = opacity;
        if constexpr (MAP) {
          const float dist = 1.f / z, su = tu * dist, sv = tv * dist;
          // d(u/q)/dx = (du - u dq) / q, in texels of the base level. The
          // larger axis picks the level, so grazing rows never under-filter.
          const float ux_ = (du - su * dq) * dist * tw,
                      vx_ = (dv - sv * dq) * dist * th,
                      uy_ = (duy - su * dqy) * dist * tw,
                      vy_ = (dvy - sv * dqy) * dist * th;
          const float rho2 = max(ux_ * ux_ + vx_ * vx_, uy_ * uy_ + vy_ * vy_);
          rgba albedo = tex->trilinear(su, sv, fastLog2(rho2 + 1e-12f));
          if constexpr (ALPHA)
            alpha *= albedo[3] / 255.f;
          else if (albedo[3] < cut)
            continue;
          if (batch.flag == 5)
            albedo = mix4(albedo, rgba{1, 1, 1, 1} * albedo[1], .86f) * 1.38f;
          color = col * albedo;
        }
        float haze = col[3];
        if (f->t >= 148 && batch.flag != 11) {
          color = color * rgba{1.09f, 1.004f, .895f, 1.f} + rgba{6, 2, 0, 0};
        }
        if (batch.flag == 11) {
          // Ripple and glint patterns are defined in output-pixel units.
          const float x = float(sx) * (1.f / SS), y = float(sy) * (1.f / SS);
          float water = sat((1.f / z - 24.f) * .0036f);
          float ripples = sin(y * .39f + sin(x * .018f + f->t * .53f) * 1.7f +
                              f->t * 1.7f) *
                              3.6f +
                          sin(x * .022f + y * 2.9f) * 2.f;
          color = mix4(rgba{65, 106, 109, 0}, rgba{185, 184, 153, 0}, water) +
                  ripples;
          const float flicker =
              .5f + .5f * sin(x * .086f + sin(y * .91f + f->t) * 8.f +
                              y * .58f + f->t * .64f);
          const float sparkle = (float(x) / W - .69f) +
                                .075f * (flicker - .5f) +
                                .043f * sin(y * .59f + f->t * .56f);
          const float gold = 1.f / (1.f + 68.f * sparkle * sparkle);
          color = mix4(color, rgba{254.f, 193.f, 106.f, 0},
                       (.24f + .4f * flicker) * gold + .07f);
          color +=
              rgba{102.f, 79.f, 41.f, 0} * gold * gold * sat(flicker * 4 - 3);
          if (f->s >= 4100) {
            color = mix4(color, rgba{97, 110, 75, 0}, sm(col[0]) * .75f);
            color += rgba{.95f, 1.f, .78f, 0} *
                     (sin(col[1] * 3.7f + col[2] * 1.6f + f->t * .59f) * 3.4f);
          }
          haze *= .49f;
        }
        color = mix4(color, fogColor, haze);
        if constexpr (ALPHA) {
          if (alpha < .004f)
            continue;
          color = mix4(unpack(rgb[index]), color, alpha);
        } else {
          depth[index] = z;
          // One owner sample per 4 x 4 output pixels (480 x 270).
          if (!((x | y) & (4 * SS - 1)))
            owners[(y / (4 * SS)) * (W / 4) + x / (4 * SS)] = tag;
        }
        rgb[index] = pack(color);
      }
    }
  }
  void triangle(const PV &a, const PV &b, const PV &c, const Batch &m,
                float op) {
    if (a.mask & b.mask & c.mask)
      return;
    if ((a.mask | b.mask | c.mask) & 16) {
      const PV *pts[] = {&a, &b, &c, &a};
      PV out[5];
      int n = 0;
      for (int j = 0; j < 3; j++) {
        auto &p = *pts[j], &q = *pts[j + 1];
        bool x = p.mask & 16, y = q.mask & 16;
        if (!x)
          out[n++] = p;
        if (x != y) {
          auto &v = out[n++];
          v = p.lerp(q, (-.06001f - p.p.z) / (q.p.z - p.p.z));
          v.p.z = -.06001f;
          project(v);
        }
      }
      for (int j = 2; j < n; j++)
        triangle(out[0], out[j - 1], out[j], m, op);
      return;
    }
    if (m.tex < 0)
      tri<false, false>(a, b, c, m, op);
    else if (m.flag == 4 || op < .995f ||
             m.flag == 8 && m.tex >= 0 && m.opacity < 1)
      tri<true, true>(a, b, c, m, op);
    else
      tri<true, false>(a, b, c, m, op);
  }
  void draw(const Draw &cmd) {
    auto &m = cmd.m;
    auto &b = *cmd.batch;
    auto &g = geo[b.gid];
    M mv = view * m;
    V sun = f->sun;
    V tint = cmd.color;
    float power = f->sunPower * .244f;
    float light = .44f + .56f * power;
    float shadow = 1;
    if (b.dyn < 0 && cmd.depth < 90) {
      float sw = sin(m.t.x * .34f + m.t.z * .51f + f->t * .09f) +
                 .55f * cos(m.t.z * .99f + m.t.x * .77f);
      shadow = .7f + .3f * sm(sw + .52f);
    }
    V albedo{sqrtf(tint.x), sqrtf(tint.y), sqrtf(tint.z)};
    // Tea hedge cards (the only small foliage planes) stand a few centimetres
    // proud of the bush tops. Lit as bright foliage they drew pale streaks
    // along every row, so shade them as the top of the bush they belong to.
    const bool hedge = b.flag == 2 && g.v.size() == 4 && m.y.len() < 2.5f;
    if (hedge)
      albedo = albedo * kHedgeTint;
    M normal = m;
    normal.x = m.x * (1.f / max(.0000001f, m.x.dot(m.x)));
    normal.y = m.y * (1.f / max(.0000001f, m.y.dot(m.y)));
    normal.z = m.z * (1.f / max(.0000001f, m.z.dot(m.z)));
    auto count = g.v.size();
    v.resize(count);
    const bool foliage = b.flag == 2 && !hedge,
               flat = b.flag == 3 || b.flag == 9;
    float wind = foliage ? .009f * sinf(f->t * 1.52f + m.t.z + m.t.x * .7f) : 0;
    int mask = 31;
    for (size_t j = 0; j < count; j++) {
      auto &q = g.v[j];
      PV &a = v[j];
      V p = q.p;
      p.x += wind * q.v * q.v;
      a.p = mv.mul(p);
      project(a);
      mask &= a.mask;
      a.u = q.u;
      a.v = q.v;
      V n = hedge ? V{0, 1, 0} : normal.rot(q.n).norm();
      float d = n.dot(sun);
      float lit = sat(d) * shadow, amb = .64f + n.y * .11f;
      if (foliage) {
        amb = .71f;
        lit = (.26f + .42f * abs(d)) * shadow;
      }
      if (flat) {
        amb = .79f;
        lit = .36f;
      }
      float dist = max(0.f, -a.p.z);
      float cone = sat(1.12f - (fabsf(a.p.x) + fabsf(a.p.y)) * .85f /
                                   (1.f + dist * .38f));
      float beam = (1 - power) * cone / (1 + .0018f * dist * dist);
      float sky = amb * light + .27f * beam;
      V l = {sky + lit * power * .81f + beam * .34f,
             sky * 1.04f + lit * power * .6f, sky * 1.08f + lit * power * .32f};
      if (b.metal > 0) {
        float spec = powf(sat(n.dot((sun + (eye - m.t).norm()).norm())), 18.f);
        l = l + V{1, .89, .66} * (power * spec * 1.73f * b.metal);
      }
      if (b.flag == 4 || b.flag == 8)
        l = {1, 1, 1};
      if (b.flag == 5)
        l = l * 1.2f;
      if (b.flag == 13) {
        // The canopy already casts a baked penumbra on the terrain mesh.
        const float direct = .39f * power * sat(d);
        l = V{.865f + direct, .85f + direct * .86f, .87f + direct * .67f} *
            light;
      }
      if (b.flag == 7)
        l = l * 1.19f;
      if (foliage)
        l = l * 1.16f;
      if (b.dyn >= 0 && b.dyn < 5 && g.v.size() == 24 && m.y.len() > .35 &&
          q.v < .2f)
        l = l * .81f;
      if (b.flag == 0 && b.tex >= 0 && g.v.size() > 10000)
        l = l * 1.16f;
      if (b.emissive > .25f)
        l = {1.65f, 1.42f, 1.13f};
      V co = albedo * l;
      a.clr = rgba{co.x * sqrtf(q.rgb.x), co.y * sqrtf(q.rgb.y),
                   co.z * sqrtf(q.rgb.z), 0};
      if (b.flag == 11 && f->s > 4100) {
        // The lake vertex palette interpolates soil depth from shore to pool.
        const float shallow = sat((q.rgb.x - .063f) * 5.5f);
        a.clr = rgba{shallow, q.p.x * .17f, q.p.z * .23f, 0.f};
      }
      float fd = dist * f->fd;
      a.clr[3] = min(.94f, (fd * fd) / (1.f + fd * fd));
      if (f->s > 4160)
        a.clr[3] = max(a.clr[3], .99f * sm((dist - 146.f) / 116.f));
    }
    if (mask)
      return;
    for (size_t i = 0; i < g.idx.size(); i += 3)
      triangle(v[g.idx[i]], v[g.idx[i + 1]], v[g.idx[i + 2]], b, cmd.alpha);
  }
  void submit() {
    audit.clear();
    coverage = 0;
    worst = -1;
    fill(owners.begin(), owners.end(), 0);
    for (auto &list : lists)
      list.clear();
    float hf = RW * .5f / focal, vf = RH * .5f / focal;
    for (auto &b : batches) {
      if (b.sector > -9000 && abs(b.sector - f->s) > (f->s >= 4160 ? 310 : 202))
        continue;
      auto &g = geo[b.gid];
      int dy = b.dyn;
      if (dy >= 0 && anim[dy].opacity <= .002f)
        continue;

      for (auto &inst : b.items) {
        M m = inst.m;
        float alpha = b.opacity;
        if (dy >= 0) {
          m = anim[dy].m * inst.m;
          if (b.flag == 4) {
            alpha = anim[dy].opacity;
            m.x = view.rev({m.x.len(), 0, 0});
            m.y = view.rev({0, m.y.len(), 0});
            m.z = view.rev({0, 0, 1});
          }
        }
        V p = view.mul(m.mul(g.center));
        float z = -p.z;
        float r =
            g.radius * sqrtf(max({m.x.dot(m.x), m.y.dot(m.y), m.z.dot(m.z)}));
        if (z + r < .06f || abs(p.x) > hf * z + 1.7f * r ||
            abs(p.y) > vf * z + 1.4f * r ||
            z > (f->s >= 4160 ? 300 : 205) + r || r * focal < z * 1.22f * SS)
          continue;
        if (b.flag != 11 && g.v.size() > 500 && g.v.size() < 4000 && z > 26)
          continue;
        if (b.flag == 2 &&
            z > (f->s >= 4160 ? 215 : (f->s > 2130 && f->s < 2471 ? 202 : 148)))
          continue;
        if (b.flag == 3 && p.len() < .5)
          continue;
        // Camera clearance on exterior tracking shots. Screen the closest trees
        // and line equipment before they can pass between camera and consist.
        const bool outside = f->camera >= 2;
        // Reserve a clear corridor on the near bank for the whole tracking
        // pass. Per-frame culling alone let tree crowns pop over the engine.
        if (outside && f->t >= 30 && f->t < 60 &&
            (b.flag == 2 || b.flag == 6)) {
          const bool crest = abs(m.t.z + 447.5f) < 2 && abs(m.t.x + 38.f) < 2;
          const bool bank = abs(m.t.z + 609.f) < 17 && abs(m.t.x + 21.f) < 13;
          if ((crest || bank) && (b.flag == 6 || m.y.len() > 3.5f))
            continue;
        }
        // Match the fixed west-bank flight corridor in model.ts. Per-frame
        // frustum clearance alone lets a crown enter at the lower edge.
        if (outside && f->t >= 148 &&
            (b.flag == 6 || (b.flag == 2 && m.y.len() > 3.5f)) &&
            abs(m.t.z + 4235.f) < 55.f && m.t.x > -59.f &&
            m.t.x < max(-39.f, -16.f + .35f * (m.t.z + 4200.f)))
          continue;
        // With the engine leading, the cab camera after the tunnel rides 33.8 m
        // further up the line, past three lineside crowns at arm's length.
        // Keep them out of that whole cab shot, like the tracking corridors
        // above, so none fills the frame and none pops mid-shot.
        if (f->camera == 0 && f->t >= 60 && f->t < 70 && b.flag == 2 &&
            r > 2 && m.t.x > 35.f && m.t.x < 56.f && m.t.z > -953.f &&
            m.t.z < -944.f)
          continue;
        if (outside && b.dyn < 0 && b.sector > -9000 && g.v.size() < 4000) {
          // Keep the lens clear of the nearest row when tracking the pickers.
          if (f->t >= 97 && f->t < 107 && z < 2.4f && g.v.size() == 60)
            continue;
          if (z < 5.2f && (b.flag == 2 || b.flag == 6 || g.v.size() > 450))
            continue;
          if (z < 7 && g.v.size() <= 80 && m.y.len() > 3.1f && m.x.len() < 1.7f)
            continue;
        }
        if ((f->camera == 2 || f->camera == 3) &&
            ((b.flag == 2 && r > 2) || b.flag == 6) && z < 43 &&
            sqrtf(p.x * p.x + p.y * p.y) < 8 + z * .18f)
          continue;
        if (b.flag == 4 && z < 4 && r > 40)
          continue;
        if (b.flag == 4 && r < 20)
          alpha *= .82f;
        if (b.flag == 8 && m.y.len() > 50)
          alpha *= .24f;
        if (b.flag == 4 && r > 35) {
          alpha *= .57f;
          if (alpha < .012f)
            continue;
        }
        // Foliage cards seen edge-on are a sliver of their brightest texels:
        // the streaks along the tea rows, and vertical smears on crossed tree
        // crowns. Erode them through the alpha test as they turn edge-on.
        // Small hedge and grass cards fade early; crossed crowns keep their
        // second card facing the lens, so they fade only near grazing.
        float cut = 96;
        if (b.flag == 2 && g.v.size() == 4) {
          const bool small = m.y.len() < 2.5f;
          const float facing = fabsf(m.z.norm().dot((eye - m.t).norm()));
          const float fade = small ? sm((facing - .06f) / .3f)
                                   : sm((facing - .03f) / .14f);
          if (fade <= 0)
            continue;
          cut = 96 + 159 * (1 - fade);
        }
        int l = b.flag == 4 || alpha < .995 ? 2 : b.flag == 2 ? 1 : 0;
        lists[l].push_back({m, z, alpha, &b, inst.color, cut});
      }
    }
    for (int i = 0; i < 3; i++) {
      if (i == 2)
        sky();
      auto &list = lists[i];
      sort(list.begin(), list.end(), [i](auto &a, auto &b) {
        return i == 2 ? a.depth > b.depth : a.depth < b.depth;
      });
      for (auto &cmd : list) {
        const auto &b = *cmd.batch;
        const auto &g = geo[b.gid];
        tag = 0;
        const bool post = b.dyn == 0 && f->camera == 0 && cmd.m.y.len() > 1 &&
                          cmd.m.x.len() < .35f;
        // Station paving and the tunnel bore are the floor and enclosing
        // landscape, not objects between the camera and the scene.
        const bool platform =
            b.flag == 10 && cmd.m.z.len() > 50 && cmd.m.y.len() < 1;
        if (i < 2 && (b.dyn < 0 || post) && !platform && b.flag != 11 &&
            b.flag != 12 && g.v.size() < 10000 && cmd.depth < 48.f) {
          audit.push_back(&cmd);
          tag = audit.size();
        }
        cut = cmd.cut;
        draw(cmd);
      }
      if (i == 1)
        measure();
    }
  }
  void sky() {
    int biome = f->s < 396    ? 0
                : f->s < 1510 ? 1
                : f->s < 2300 ? 2
                : f->s < 2800 ? 3
                : f->s < 3780 ? 2
                              : 4;
    auto &sky = textures[biome * 2].lod[0],
         &ridge = textures[biome * 2 + 1].lod[0];
    float turn = 2.35f - atan2f(f->sun.x, -f->sun.z);
    // Spherical sky and near mountains, evaluated on a 16 sample grid.
    constexpr int step = 16;
    static_assert(RW % step == 0 && RH % step == 0);
    for (int y = 0; y < RH; y += step)
      for (int x = 0; x < RW; x += step) {
        V p = view.rev({x - RW * .5f, RH * .5f - y, -focal});
        float az = atan2f(p.x, -p.z), el = asinf(p.y / p.len());
        auto ray = [&](float u, float v) { return view.rev({u, v, 0}); };
        float iz = 1.f / (p.z * p.z + p.x * p.x), den = sqrtf(iz) / p.dot(p);
        auto du = [&](V a) { return (p.x * a.z - p.z * a.x) * iz; };
        auto dv = [&](V a) {
          return ((a.y * p.dot(p) - a.dot(p) * p.y) * den);
        };
        float ux = du(ray(1, 0)), uy = du(ray(0, -1)), vx = dv(ray(1, 0)),
              vy = dv(ray(0, -1));
        for (int j = 0; j < step; j++)
          for (int i = 0; i < step; i++) {
            int k = (y + j) * RW + x + i;
            if (depth[k] > 0 && (f->s < 4160 || depth[k] > 1.f / 180.f))
              continue;
            float a = az + ux * i + uy * j,
                  h = (el + vx * i + vy * j) / 2.73f + .491f;
            float u = (a + turn) * .159155f + .5f;
            u -= floorf(u);
            h = clamp(h, .002f, .998f);
            rgba c = sky.sample(.94f * u, h);
            if (u < .0638298f)
              c = mix4(sky.sample(.94f + .94f * u, h), c,
                       sm(u / .0638298f));
            float t = a * .31831f + .32f + f->s * .00081f + eye.x * .0012f,
                  ry = (h - .505f) * 4.28f + .725f;
            if (ry > 0 && ry < 1) {
              rgba d = ridge.sample(abs(2 * (t - floorf(t)) - 1), ry);
              c = mix4(c, d * rgba{1.06, .97, .82, 1},
                       d[3] / 255.f * sm(ry / .28f) * sm((1 - ry) / .15f) *
                           .91f);
            }
            // Feather the polar caps and the downward horizon of high aerials.
            c = mix4(c, rgba{171, 190, 201, 0}, sm((h - .865f) / .135f));
            c = mix4(c, fogColor, sm((.148f - h) / .147f));
            if (f->s > 4160)
              c = mix4(c, fogColor, sm((.56f - h) / .09f));
            c = mix4(c, rgba{217, 216, 205, 0},
                     sat(1 - abs(h - .5f) * 7) * .24f);
            // Dissolve distant geometry into the same atmospheric ray.
            if (depth[k] > 0)
              c = mix4(unpack(rgb[k]), c, sm((1.f / depth[k] - 180.f) / 70.f));
            rgb[k] = pack(c);
          }
      }
  }
  void grade() {
    // Resolve the 2 x 2 samples with a box filter, then grade. Nearby depth
    // discontinuities occlude bounce; the occlusion term is averaged over the
    // same samples so it never draws stair-stepped dark lines. A low-strength
    // warm shoulder and cool vignette bring direct sun and the blue hour into
    // the same palette. Every step after the resolve is linear in colour, so
    // filtering before grading matches grading each sample.
    constexpr int reach = 5 * SS;
    for (int y = 0; y < H; y++) {
      float v = (y - H * .5f) / H;
      for (int x = 0; x < W; x++) {
        float u = (x - W * .5f) / W, vgn = 1.054f - .53f * (u * u + v * v);
        const bool inner = x > 7 && y > 7 && x < W - 8 && y < H - 8;
        rgba c{0, 0, 0, 0};
        float occ = 0;
        for (int j = 0; j < SS; j++)
          for (int i = 0; i < SS; i++) {
            const int k = (y * SS + j) * RW + x * SS + i;
            c += unpack(rgb[k]);
            const float z = depth[k];
            if (z > .009f && inner) {
              const float bias = z * (1.012f + z * .009f);
              occ += (depth[k - reach] > bias) + (depth[k + reach] > bias) +
                     (depth[k - reach * RW] > bias) +
                     (depth[k + reach * RW] > bias);
            }
          }
        c *= 1.f / (SS * SS);
        vgn -= .048f * occ / (SS * SS);
        float l = c[0] * .24f + c[1] * .65f + c[2] * .11f;
        c = mix4(c, rgba{1, 1, 1, 1} * l, .087f);
        c = c * rgba{1.033f, 1.009f, .951f, 1} * vgn +
            rgba{.25f, 2.55f, 6.9f, 0};
        out[y * W + x] = pack(c);
      }
    }
  }
  void render(char *data) {
    f = (Frame *)data;
    anim = (Anim *)(data + sizeof(Frame));
    view = f->view;
    eye = view.rev(view.t) * -1;
    focal = RH * .5f / tanf(f->fov * .00872664626f);
    fogColor =
        rgba{sqrtf(f->fog.x), sqrtf(f->fog.y), sqrtf(f->fog.z), 1} * 273.f;
    if (f->t >= 148)
      fogColor = rgba{230, 198, 164, 0};
    fill(depth.begin(), depth.end(), 0.f);
    submit();
    grade();
  }
};
void dissolve(vector<u32> &image, int k) {
  static vector<u32> previous;
  for (int cut : {8, 15, 24, 30, 39, 60, 70, 76, 97, 107, 116, 128, 138, 148}) {
    int frame = k - cut * 60;
    if (frame == -1) {
      previous = image;
      break;
    }
    if (frame < 0 || frame >= 72 || previous.empty())
      continue;
    const float u = frame / 72.f;
    const float veil = sin(u * 3.14159265f);
    for (int y = 0; y < H; y++) {
      const float f1 =
          .36f * sin(y * .019f + u * 3) + .22f * sin(y * .036f - u * 4);
      for (int x = 0; x < W; x++) {
        int i = y * W + x;
        float a = .5f + f1 + .3f * sin(x * .006f + y * .004f + u * 4.3f) +
                  .13f * sin(x * .016f - y * .013f - u * 4);
        float fog = .32f * veil * (.75f + .43f * a);
        float blend = sm(u + veil * (a - .5f) * .28f);
        rgba c = mix4(unpack(previous[i]), unpack(image[i]), blend);
        image[i] = pack(mix4(c, rgba{240, 233, 215, 255}, fog));
      }
    }
    break;
  }
}
int main(int argc, char **argv) {
  init();
  int start = atoi(argv[1]), end = atoi(argv[2]);
  int workers = argc > 3 ? atoi(argv[3]) : 4;
  double begin = omp_get_wtime();
  ofstream report("work/coverage.csv");
  report << "frame,percent,material,x,y,z,depth\n";
#pragma omp parallel num_threads(workers)
  {
    Camera cam;
    vector<char> input(stride);
#pragma omp for schedule(dynamic, 1) ordered
    for (int k = start; k < end; k += (argc > 4 ? atoi(argv[4]) : 1)) {
      ifstream f("work/film/frame" + to_string(k / 60 * 60), ios::binary);
      f.seekg(stride * (k % 60));
      f.read(input.data(), stride);
      assert(f);
      cam.render(input.data());
#pragma omp ordered
      {
        if (cam.worst >= 0) {
          auto &d = *cam.audit[cam.worst];
          report << k << "," << cam.coverage << "," << d.batch->flag << ","
                 << d.m.t.x << "," << d.m.t.y << "," << d.m.t.z << ","
                 << d.depth << "\n";
        } else
          report << k << ",0,0,0,0,0,0\n";
        dissolve(cam.out, k);
        fwrite(cam.out.data(), 4, N, stdout);
        if (k % 120 == 0 || k == end - 1)
          fprintf(stderr, "frame %d, %.2f fps\n", k,
                  (k - start + 1) / (omp_get_wtime() - begin));
      }
    }
  }
}
