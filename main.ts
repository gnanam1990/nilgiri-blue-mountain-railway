import { composeShot } from "./cinema";
import { Grade } from "./grade";
import { gauges } from "./cockpit";
import { company, boards, faceCamera } from "./model";
import { prepareTour, shafts, ranges, skyline } from "./effects";
import * as T from "three";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import {
  EffectComposer,
  EffectPass,
  RenderPass,
  NormalPass,
  SSAOEffect,
  DepthOfFieldEffect,
  BloomEffect,
  ToneMappingEffect,
  ToneMappingMode,
} from "postprocessing";
import { chai, terrainAssets, world, view, cards, stops, sprayNear } from "./world";
import { load } from "./art";
import { droneShot, droneState } from "./drone.ts";
import { sight, cutaway, grow, wind, scene, lamps, clearing, foliage } from "./model";
import { Governor, pixelScale } from "./governor";
import { collectClearable, clearSight, restoreSight } from "./clearance";
import { train, cars, lamp, engineLamp, roll } from "./train";
import {
  trailing,
  names,
  alt,
  km,
  tamil,
  facts,
  point,
  near,
  tunnels,
  bridges,
  land,
  mix,
  sat,
  PI,
  cos,
  sin,
  abs,
  min,
  max,
  smooth,
} from "./route";
import { announcements, shots } from "./score";
import {
  playTour,
  silenceTour,
  start,
  ambience,
  whistle,
  announce,
} from "./audio";
const $ = (id: string) => document.getElementById(id) as any,
  params = new URLSearchParams(location.search),
  capture = params.has("capture"),
  thumb = params.get("thumb") === "1",
  square = thumb && params.get("square") === "1",
  record = params.get("record") === "1";
const canvas = $("world"),
  context = canvas.getContext("webgl2", {
    antialias: false,
    preserveDrawingBuffer: true,
  });
if (!context) {
  $("loading").innerHTML =
    "WebGL 2 is required. Enable hardware acceleration in your browser.";
} else {
  let renderer = new T.WebGLRenderer({ canvas, context, antialias: false }),
    cam = new T.PerspectiveCamera(62, 1, 0.055, 1700);
  renderer.shadowMap.type = T.PCFShadowMap;
  const sun = new T.DirectionalLight(0xffd397, 3),
    sky = new T.HemisphereLight(0xe1f2ff, 0xbeb286, 1.35);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -57,
    right: 57,
    bottom: -57,
    top: 57,
    near: 1,
    far: 310,
  });
  sun.shadow.normalBias = 0.037;
  sun.shadow.bias = -0.0002;
  scene.add(sun, sun.target, sky);
  const bounce = new T.DirectionalLight(0xffd5a1, 1.14);
  scene.add(bounce, bounce.target);
  let fog = (scene.fog = new T.FogExp2(0xd9dccc, 0.005));
  let mode = "home",
    s = 0,
    v = 0,
    rate = 1,
    t = 0,
    station = 0,
    hold = 5,
    automatic = true,
    walking = false,
    photo = false,
    paused = false,
    camera = 0,
    look = 0,
    pitch = 0,
    tour = 0,
    manual = 0,
    frame = 0,
    until = 0;
  let env: T.Texture;
  // Phones and tablets render without the post-processing chain by default.
  const handheld =
    /iPhone|iPad|iPod|Android|Mobile/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1) ||
    matchMedia("(pointer: coarse)").matches;
  const tiers = ["Low", "Medium", "High", "Ultra"];
  let tier = "Low",
    low = true,
    medium = false,
    ultra = false,
    composer: EffectComposer,
    dofPass: EffectPass,
    autoTier =
      /swiftshader|llvmpipe/i.test(
        context.getParameter(
          context.getExtension("WEBGL_debug_renderer_info")
            ?.UNMASKED_RENDERER_WEBGL || context.RENDERER,
        ),
      ) || navigator.hardwareConcurrency < 6
        ? "Low"
        : handheld
          ? "Medium"
          : "High";
  const governor = new Governor(0.6, 1);
  const local = new T.Vector3(),
    dir = new T.Vector3(),
    mix2 = (a: number, b: number, f: number) => a + (b - a) * f,
    keys = {},
    views = ["Cab", "Window", "Chase", "Drone"];
  function resize() {
    let w = square ? 1080 : thumb ? 1280 : innerWidth,
      h = square ? 1080 : thumb ? 720 : innerHeight;
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    let scale =
      thumb || record
        ? 1
        : pixelScale(tier, w, h, devicePixelRatio) * governor.scale;
    renderer.setSize(Math.round(w * scale), Math.round(h * scale), false);
    composer?.setSize(Math.round(w * scale), Math.round(h * scale));
  }
  let grade: Grade, dof: DepthOfFieldEffect;
  function quality() {
    let q = record
      ? "Ultra"
      : thumb
        ? "High"
        : $("quality").value === "Auto"
          ? autoTier
          : $("quality").value;
    tier = q;
    low = q === "Low";
    medium = q === "Medium";
    ultra = q === "Ultra";
    $("quality").options[0].text = "Auto · " + autoTier;
    $("quality").options[0].value = "Auto";
    scene.environment = low ? null : env;
    renderer.shadowMap.enabled = !low;
    sun.shadow.mapSize.setScalar(ultra ? 4096 : medium ? 1024 : 2048);
    sun.shadow.map?.dispose();
    sun.shadow.map = null;
    // Below High, only trunks, buildings and the train cast shadows.
    scene.traverse((o: any) => {
      if (o.isInstancedMesh && foliage.includes(o.material))
        o.castShadow = !low && !medium && o.material !== foliage[5];
    });
    composer?.dispose();
    composer = null;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    governor.reset();
    if (!low && !medium) {
      renderer.toneMapping = T.NoToneMapping;
      composer = new EffectComposer(renderer, {
        frameBufferType: T.HalfFloatType,
        multisampling: 4,
      });
      let normal = new NormalPass(scene, cam);
      composer.addPass(new RenderPass(scene, cam));
      composer.addPass(normal);
      let ao = new SSAOEffect(cam, normal.texture, {
        samples: ultra ? 16 : 6,
        radius: 0.025,
        intensity: 0.24,
        resolutionScale: 0.5,
      });
      composer.addPass(new EffectPass(cam, ao));
      dof = new DepthOfFieldEffect(cam, {
        focusDistance: 12,
        focusRange: 24,
        bokehScale: 0.98,
        height: 360,
      });
      dofPass = new EffectPass(cam, dof);
      composer.addPass(dofPass);
      composer.addPass(
        new EffectPass(
          cam,
          new BloomEffect({
            intensity: 0.34,
            luminanceThreshold: 1.28,
            mipmapBlur: true,
          }),
          new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC }),
          (grade = new Grade()),
        ),
      );
    }
    resize();
  }
  onresize = resize;
  $("quality").onchange = quality;
  let fxSeed = 41;
  const fxRand = () => (fxSeed = (fxSeed * 16807) % 2147483647) / 2147483647;
  const rainCount = 2200,
    rainGeo = new T.BufferGeometry(),
    verts = new Float32Array(rainCount * 6);
  for (let i = 0; i < verts.length; i += 6) {
    let x = fxRand() * 48 - 24,
      y = fxRand() * 34,
      z = fxRand() * 48 - 24;
    verts.set([x, y, z, x + 0.04, y - 0.66, z], i);
  }
  rainGeo.setAttribute("position", new T.BufferAttribute(verts, 3));
  let rainMesh = new T.LineSegments(
    rainGeo,
    new T.LineBasicMaterial({
      transparent: true,
      opacity: 0.37,
      color: 0xe2f0ff,
    }),
  );
  scene.add(rainMesh);
  for (let i = 0; i < 190; i++)
    $("drops").innerHTML +=
      '<i style="left:' +
      fxRand() * 100 +
      "%;top:" +
      fxRand() * 100 +
      "%;width:" +
      (0.8 + fxRand() * 6) +
      "px;height:" +
      (3 + fxRand() * 7) +
      "px;animation-delay:-" +
      fxRand() * 8 +
      's"></i>';
  let sparks = new T.Points(
    new T.BufferGeometry().setFromPoints(
      Array.from(
        { length: 54 },
        () => new T.Vector3(fxRand() * 0.22, 0.2 * fxRand(), fxRand() * 2),
      ),
    ),
    new T.PointsMaterial({ size: 0.034, color: 0xff8521 }),
  );
  scene.add(sparks);
  function weather() {
    let h = thumb
        ? 17.1
        : mode === "tour"
          ? (tour >= 76 && tour < 128) || tour >= 148
            ? 17.5
            : 7.1
          : +$("hour").value,
      rain = $("rain").checked,
      day = smooth((min(h, 24 - h) - 4.9) / 1.55),
      warm = sat(1 - abs(h - 12) / 6),
      // The tunnel darkens the scene for views that ride with the train. In
      // the ride the chase and drone cameras stay outside, above the hill.
      inside =
        mode === "ride" && camera >= 2 && !walking
          ? 0
          : smooth((26 - near(s, tunnels)) / 5);
    let light = day * (rain ? 0.39 : 1);
    const gold = 1 - smooth((warm - 0.16) / 0.54);
    const az = 1.18 + smooth((h - 7) / 10) * 4.21,
      el = 0.231 + warm * warm * 0.85;
    const lightDir = new T.Vector3(
      sin(az) * cos(el),
      sin(el),
      -cos(az) * cos(el),
    );
    ranges(s, cam, day, gold, rain, lightDir, h, t);
    chai(t);
    gauges(v, t, camera === 0 && !walking);
    shafts(s, t, light * (1 - inside));
    sky.intensity = (0.19 + day * (low ? 2.02 : 1.34)) * (1 - inside * 0.71);
    sun.intensity = light * (4.06 + warm * 0.2) * (1 - inside);
    bounce.intensity = day * (1 - inside) * (low ? 1.58 : 1.21);
    bounce.position.copy(sun.target.position).add(new T.Vector3(61, 53, 41));
    bounce.target.position.copy(sun.target.position);
    sun.color.set(0xffbf73).lerp(new T.Color(0xfff5df), warm);
    sun.target.position.copy(point(s - 14));
    sun.position.copy(sun.target.position).addScaledVector(lightDir, 132);
    scene.backgroundIntensity = 0.025 + light * 0.71;
    scene.environmentIntensity = 0.04 + light * 0.49 * (1 - inside);
    fog.color
      .set(0x141f37)
      .lerp(new T.Color(rain ? 0x9aabae : h > 16 ? 0xb4ad9c : 0xaec0c8), day)
      .multiplyScalar(1 - inside * 0.99);
    fog.density =
      (thumb ? 0.0001 : 0.0028) +
      smooth((s - 750) / 550) *
        (1 - smooth((s - 1780) / 400)) *
        (0.002 + 0.021 * smooth((sin(s / 49 + t * 0.08) - 0.53) / 0.47)) +
      (rain ? 0.006 : 0) +
      0.002 * (1 - warm) +
      0.002 * sat(s / 4300) +
      inside * 0.06 +
      max(0, 6 - cam.position.y + point(s).y) * 0.00014;
    // Ride chase and drone: keep the train at most half lost in the mist.
    if (mode === "ride" && camera >= 2 && !walking)
      fog.density = min(
        fog.density,
        0.83 / max(20, cam.position.distanceTo(sight.value)),
      );
    lamps.emissiveIntensity = 2 + 4 * (1 - day);
    engineLamp.intensity = 0.36 + 1.12 * max(inside, 1 - day);
    lamp.intensity = 3 + 570 * max(inside, 1 - day);
    rainMesh.visible = rain && !inside;
    rainMesh.position.copy(cam.position);
    rainMesh.position.y -= 12 + ((t * 22) % 8);
    $("drops").hidden = !(rain && camera === 1 && !walking);
    sparks.visible = inside > 0.1 && v > 1;
    sparks.position.copy(
      cars[4].localToWorld(new T.Vector3(0.53, 0.15, 1.75 - ((t * 8) % 1))),
    );
    wind.value = t * 1.54;
  }
  // The point the ride camera must see; null when nothing is cleared.
  let clearTo: T.Vector3 | null = null;
  // Ride chase/drone lift above intervening ground, eased so it never jumps.
  let groundLift = 0,
    liftClock = 0;
  const drone = droneState();
  let droneClock = 0;
  function place() {
    let seek = point(s),
      o = cars[0],
      a = cam.position;
    const ride = mode === "ride";
    cam.up.set(0, 1, 0);
    cutaway.value = 0;
    clearTo = null;
    cam.fov = camera === 3 ? 43 : camera === 1 ? 68 : 64;
    if (walking) {
      a.copy(stops[station].localToWorld(local.clone()));
      cam.rotation.set(pitch, look + stops[station].rotation.y, 0, "YXZ");
    } else if (camera < 2) {
      // The tour rides above the cab and looks over the boiler. In the ride the
      // driver looks past the side of the boiler so it never fills the view.
      o = camera ? cars[1] : cars[4];
      a.copy(
        o.localToWorld(
          camera
            ? new T.Vector3(0.912, 2.339, 0.55)
            : ride
              ? new T.Vector3(1.55, 3.05, -1.2)
              : new T.Vector3(0, 3.36, -1.05),
        ),
      );
      cam.quaternion.copy(o.quaternion);
      if (!camera) cam.rotateY(PI);
      cam.rotateY(look - (camera ? 1.39 : ride ? 0.035 : 0));
      cam.rotateX(pitch - (camera ? 0.025 : ride ? 0.01 : 0.139));
      a.y += sin(s * 3.2) * 0.009;
      if (ride)
        clearTo = dir
          .set(0, 0, -1)
          .applyQuaternion(cam.quaternion)
          .multiplyScalar(camera ? 10 : 16)
          .add(a);
    } else if (ride && camera === 3 && !thumb) {
      // The ride drone films the train where it is out in the open and rises
      // over any hill in between, so it never sits inside a slope.
      const now = performance.now(),
        dt = droneClock ? (now - droneClock) / 1000 : 0;
      droneClock = now;
      const shot = droneShot(drone, s, t, dt, look, pitch, bridges);
      a.set(shot.cam.x, shot.cam.y, shot.cam.z);
      seek.set(shot.seek.x, shot.seek.y, shot.seek.z);
      clearTo = dir.copy(a).sub(seek).setLength(1.2).add(seek);
      cam.lookAt(seek);
      sight.value.copy(seek);
      cutaway.value = 1;
    } else {
      let drone = camera === 3;
      // The thumbnail frames the leading X-class, the chase the last coach.
      seek = point(trailing(s, thumb ? 6 : drone ? 20 : 32));
      seek.y += thumb ? 2.52 : 1.5;
      let angle = look + (drone ? 0.88 + sin(t * 0.122) * 0.55 : 0.29),
        dist = drone ? 43 : 16;
      if (thumb) {
        angle = 0.734;
        dist = square ? 39.6 : 34.8;
        if (square) {
          cam.fov = 52;
          seek.x -= 2.85;
          seek.y -= 0.62;
        }
      }
      a.copy(seek).add(
        new T.Vector3(
          sin(angle) * dist,
          drone
            ? thumb
              ? 1.52
              : 6 +
                sin(t * 0.31) * 3 +
                8 *
                  smooth(
                    (near(
                      s,
                      [270, 680, 1020, 1400, 1780, 2220, 2740, 3420, 3880],
                    ) -
                      40) /
                      38,
                  )
            : 4,
          cos(angle) * dist,
        ),
      );
      a.y = max(a.y, land(-a.z, a.x) + 3);
      a.y += pitch * dist;
      if (ride) {
        // Lift the camera until the ground between it and the train is clear.
        let lift = 0;
        for (let k = 1; k <= 8; k++) {
          const f = k / 9,
            x = mix2(seek.x, a.x, f),
            z = mix2(seek.z, a.z, f),
            need = land(-z, x) + 1.4 - mix2(seek.y, a.y, f);
          if (need > 0) lift = max(lift, need / f);
        }
        const now = performance.now(),
          step = min(0.1, (now - liftClock) / 1000),
          target = min(lift, 40);
        liftClock = now;
        groundLift +=
          (target - groundLift) * min(1, step * (target > groundLift ? 5 : 1.2));
        a.y += groundLift;
        // Stay above hedges and bushes under the camera, whatever the pitch.
        a.y = max(a.y, land(-a.z, a.x) + 3.2);
        clearTo = dir.copy(a).sub(seek).setLength(1.2).add(seek);
      }
      cam.lookAt(seek);
      sight.value.copy(seek);
      cutaway.value = thumb ? 0 : 1;
    }
    if (mode === "tour" && camera >= 2) composeShot(tour, s, cam);
    if (mode === "tour" && camera >= 2) cutaway.value = 2;
    if (mode === "tour" && camera === 0) cam.fov = 58;
    if (ride && cam.aspect < 1) {
      // Portrait screens keep a usable horizontal field of view.
      const wide = camera >= 2 && !walking ? 50 : 58,
        need = (2 * Math.atan(Math.tan((wide * PI) / 360) / cam.aspect) * 180) / PI;
      cam.fov = min(max(cam.fov, need), 80);
    }
    if (mode === "tour" && tour < 8) {
      a.copy(
        stops[0].localToWorld(
          new T.Vector3(2.1 + tour * 0.042, 2.11, 3.25 - tour * 0.23),
        ),
      );
      cam.lookAt(stops[0].localToWorld(new T.Vector3(3.7, 1.96, -4.8)));
      cam.fov = 52;
    }
    cam.updateProjectionMatrix();
  }
  function render() {
    roll(s, t, v);
    view(s, t, low || medium);
    if (mode === "tour") for (const card of cards) card.visible = false;
    place();
    sprayNear(cam.position, mode === "ride");
    weather();
    faceCamera(cam, t);
    clearSight(clearing, cam.position, clearTo);
    if (!composer) renderer.render(scene, cam);
    else {
      dofPass.enabled = mode === "tour";
      if (dofPass.enabled) {
        // This version of postprocessing uses metres throughout. The cab needs
        // a deep field to keep its gauges and the line ahead legible together.
        const focus =
          tour < 8
            ? 6.1
            : camera === 0
              ? 8.5
              : cam.position.distanceTo(sight.value);
        dof.cocMaterial.focusDistance = focus;
        dof.cocMaterial.focusRange =
          camera === 0 ? 40 : Math.max(5.4, focus * 1.85);
      }
      grade.tick(t, mode === "tour");
      composer.render(1 / 60);
    }
    restoreSight();
  }
  let collected: number[] = JSON.parse(localStorage.getItem("nilgiri") || "[]");
  function message(str, duration = 4) {
    $("caption").textContent = str;
    until = t + duration;
  }
  function arrival() {
    let i = station;
    message(
      (i === 11 ? "Ooty · " : "") +
        names[i] +
        " rail nilaiyam  ·  " +
        alt[i].toLocaleString("en") +
        " m",
      4,
    );
    if (!capture && $("speech").checked && $("audio").checked) announce(i);
  }
  function setCam(i) {
    camera = i;
    look = pitch = 0;
    $("camera").textContent = views[i];
  }
  function hud() {
    $("hud").hidden = mode !== "ride" || photo;
    $("walk").hidden = hold <= 0;
    $("walk").textContent = walking
      ? "Board train"
      : station === 11
        ? "Explore Ooty"
        : "Step off";
    $("camera").hidden = walking;
    $("joy").hidden = !walking;
    for (let id of ["power", "brake", "auto"]) $(id).hidden = walking;
    $("auto").textContent = automatic ? "Auto · On" : "Manual";
    $("stats").innerHTML =
      Math.round(mix(alt, s)).toLocaleString("en") +
      " m &nbsp; · &nbsp; " +
      (v * 1.56).toFixed(0) +
      " km/h &nbsp; · &nbsp; " +
      mix(km, s).toFixed(1) +
      " km";
    $("track").firstChild.style.width = s / 44 + "%";
    document
      .querySelectorAll("#track button")
      .forEach((o, i) => o.classList.toggle("done", i <= station));
    $("location").innerHTML =
      "<span>" +
      names[station] +
      "</span><span>" +
      (station === 11
        ? "Ooty · Journey complete"
        : hold > 0
          ? walking
            ? "On the platform"
            : automatic
              ? "Departing in " + Math.ceil(hold) + " s"
              : "At station"
          : s > 400 && s < 2400
            ? "Rack railway"
            : "") +
      "</span><span>" +
      (names[station + 1] || "2,203 m") +
      "</span>";
  }
  function board() {
    if (hold <= 0) return;
    if (paused) $("pause").click();
    walking = !walking;
    local.set(2.1, 2.15, 3.3);
    look = walking ? (cam.aspect < 0.75 ? -0.38 : -0.32) : 0;
    pitch = walking ? -0.012 : 0;
    hold = walking ? 6 : 2;
    message(
      walking
        ? "Walk to the glowing postcard by the tea stall"
        : "Back on board",
    );
    hud();
  }
  function jump(i) {
    s = i * 400;
    station = i;
    hold = 7;
    walking = false;
    v = 0;
    manual = 0;
    look = pitch = 0;
    arrival();
    hud();
    if (paused) render();
  }
  names.forEach((n, i) => {
    let o = document.createElement("button");
    o.title = "Go to " + n;
    o.ariaLabel = o.title;
    o.style.left = (i / 11) * 100 + "%";
    o.onclick = () => jump(i);
    $("track").appendChild(o);
  });
  window.addEventListener("blur", () =>
    Object.keys(keys).forEach((k) => (keys[k] = false)),
  );
  let jx = 0,
    jy = 0;
  function drive(dt) {
    if (walking) {
      let f = (+!!keys["w"] - +!!keys["s"] - jy) * dt * 3.7,
        g = (+!!keys["d"] - +!!keys["a"] + jx) * dt * 3.7;
      local.x = max(1.81, min(4.49, local.x + cos(look) * g - sin(look) * f));
      local.z = max(-11, min(40, local.z - cos(look) * f - sin(look) * g));
      if (
        local.distanceTo(cards[station].position) < 1.66 &&
        !collected.includes(station)
      ) {
        collected.push(station);
        localStorage.setItem("nilgiri", JSON.stringify(collected));
        cards[station].visible = false;
        message("Postcard " + collected.length + "/12 · " + facts[station], 7);
      }
      return;
    }
    if (station === 11) return;
    if (keys["w"] || keys["s"]) {
      if (automatic)
        manual = sat(v / (station >= 1 && station < 6 ? 9.46 : 13.8));
      automatic = false;
      manual = sat(manual + (keys["w"] ? dt : -dt) * 0.64);
    }
    if (hold > 0) {
      if (automatic) hold -= dt;
      else if (manual) hold = 0;
      return;
    }
    let remain = (station + 1) * 400 - s,
      target =
        (station >= 1 && station < 6 ? 9.46 : 13.8) * (automatic ? 1 : manual);
    v += max(-6 * dt, min(3.6 * dt, min(target, Math.sqrt(remain * 10)) - v));
    s += v * dt;
    if (remain < 0.15 || s >= (station + 1) * 400) {
      station++;
      s = station * 400;
      v = manual = 0;
      hold = 5;
      arrival();
    }
  }
  const dissolve = document.createElement("canvas");
  dissolve.id = "dissolve";
  canvas.after(dissolve);
  const veil = document.createElement("div");
  veil.id = "veil";
  dissolve.after(veil);
  let lastShot = -1;
  function touring(dt) {
    tour += dt;
    if (tour > 170 + 1e-8) {
      home();
      return;
    }
    const cue = announcements.find((c) => tour >= c.at && tour < c.end);
    $("caption").textContent = cue?.line || "";
    until = cue?.end || 0;
    if (
      cue &&
      tour - dt < cue.at &&
      !capture &&
      $("speech").checked &&
      $("audio").checked
    )
      announce(cue.station, cue.line);
    let i = shots.findLastIndex((r) => tour >= r[0]),
      [at, from, to, c] = shots[i],
      length = (shots[i + 1]?.[0] || 170) - at;
    if (lastShot !== i) {
      if (lastShot >= 0) {
        dissolve.width = canvas.width;
        dissolve.height = canvas.height;
        dissolve.getContext("2d").drawImage(canvas, 0, 0);
      }
      lastShot = i;
    }
    const opacity =
      i > 0 && i < shots.length - 1 ? 1 - smooth((tour - at) / 1.25) : 0;
    dissolve.style.opacity = String(opacity);
    const fogMix = Math.sin(opacity * Math.PI);
    veil.style.opacity = String(0.35 * fogMix);
    veil.style.backgroundPosition = 55 - opacity * 29 + "% 50%";
    dissolve.style.filter =
      "blur(" + fogMix * 10 + "px) brightness(" + (1 + fogMix * 0.25) + ")";
    canvas.style.filter =
      fogMix > 0.001
        ? "blur(" + fogMix * 6 + "px) brightness(" + (1 + fogMix * 0.19) + ")"
        : "";
    s = from + ((to - from) * (tour - at)) / length;
    v = (to - from) / length;
    setCam(c);
    $("card").hidden = tour >= 4 && tour < 166;
    $("card").textContent =
      tour < 4
        ? "Nilgiri: The Blue Mountain Railway"
        : "Built with GPT-6.3 Astra";
  }
  let animationId = 0,
    prev = 0,
    elapsed = 0;
  function loop(now) {
    if (mode === "home") return;
    let dt = record
      ? 1 / 60
      : max(0.0001, min(3, (now - prev) / 1000 || 0.016));
    prev = now;
    if (!paused && !$("panel").open) {
      t += dt;
      if (mode === "tour") touring(dt);
      else {
        let span = dt * +$("rate").value;
        while (span > 0) {
          drive(min(0.04, span));
          span -= 0.04;
        }
      }
      if (mode === "home") return;
      if (t > until || photo) $("caption").textContent = "";
      if (mode === "ride" && (frame % 4 === 0 || dt > 0.06)) hud();
      render();
      if (mode === "tour") playTour(t, $("audio").checked);
      else ambience(v, s, $("rain").checked, $("audio").checked);
      frame++;
      // Lower the resolution while frames run slow, then the tier on Auto.
      const step = record ? null : governor.sample(dt);
      if (step === "resize") resize();
      else if (step === "tier" && $("quality").value === "Auto" && !low) {
        autoTier = tiers[tiers.indexOf(tier) - 1];
        quality();
      }
    }
    animationId = requestAnimationFrame(loop);
  }
  function begin(kind) {
    mode = kind;
    document.body.classList.toggle("cinema", kind === "tour");
    paused = photo = walking = false;
    $("pause").textContent = "❚❚";
    $("home").hidden = true;
    $("back").hidden = kind === "tour";
    setCam(0);
    automatic = true;
    t = 0;
    tour = 0;
    prev = performance.now();
    if (!capture) start();
    if (kind === "ride") {
      jump(0);
      hold = 6;
    } else $("caption").textContent = "";
    hud();
    animationId = requestAnimationFrame(loop);
  }
  function home() {
    cancelAnimationFrame(animationId);
    silenceTour();
    cards.forEach((c, i) => (c.visible = !collected.includes(i)));
    document.body.classList.remove("cinema");
    mode = "home";
    veil.style.opacity = "0";
    dissolve.style.opacity = "0";
    canvas.style.filter = "";
    lastShot = -1;
    $("panel").close();
    $("home").hidden = false;
    for (let id of ["hud", "back", "drops", "card"]) $(id).hidden = true;
    $("caption").textContent = "";
    ambience(0, 0, false, false);
    window.speechSynthesis?.cancel();
  }
  function panel(album = false) {
    ambience(0, 0, false, false);
    $("options").hidden = album;
    $("collection").hidden = !album;
    if (album)
      $("collection").innerHTML =
        "<h2>Postcards · " +
        collected.length +
        "/12</h2>" +
        names
          .map(
            (n, i) =>
              "<p><b>" +
              n +
              "</b><br>" +
              (collected.includes(i) ? facts[i] : "Uncollected") +
              "</p>",
          )
          .join("");
    $("panel").showModal();
  }
  document
    .querySelectorAll(".settings")
    .forEach((o: HTMLElement) => (o.onclick = () => panel()));
  $("close").onclick = () => $("panel").close();
  $("album").onclick = () => panel(true);
  $("back").onclick = home;
  $("hour").oninput = () => {
    let m = Math.round($("hour").value * 60);
    $("time").textContent =
      String(Math.floor(m / 60)).padStart(2, "0") +
      ":" +
      String(m % 60).padStart(2, "0");
  };
  $("hour").oninput();
  $("sound").onclick = () => {
    $("audio").checked = !$("audio").checked;
    $("audio").onchange();
  };
  $("audio").onchange = () => {
    $("sound").classList.toggle("off", !$("audio").checked);
    if (!$("audio").checked) window.speechSynthesis?.cancel();
  };
  $("ride").onclick = () => begin("ride");
  $("tour").onclick = () => begin("tour");
  $("camera").onclick = () => {
    if (!walking) {
      setCam((camera + 1) % 4);
      if (paused) render();
    }
  };
  $("walk").onclick = board;
  $("whistle").onclick = () => {
    if ($("audio").checked) whistle();
  };
  $("auto").onclick = () => {
    automatic = !automatic;
    manual = automatic ? 0 : sat(v / 13.8);
  };
  for (let id of ["power", "brake"])
    $(id).onclick = () => {
      if (automatic) manual = v / (station >= 1 && station < 6 ? 9.46 : 13.8);
      automatic = false;
      manual = sat(manual + (id === "power" ? 0.25 : -0.25));
    };
  $("photo").onclick = () => {
    photo = !photo;
    hud();
    $("caption").textContent = "";
  };
  $("pause").onclick = () => {
    paused = !paused;
    $("pause").textContent = paused ? "▷" : "❚❚";
    if (paused) ambience(0, 0, false, false);
    prev = performance.now();
  };
  onkeydown = (e) => {
    if ($("panel").open || mode === "home") return;
    let k = e.key.toLowerCase();
    if (mode === "tour") {
      if (k === "escape") home();
      return;
    }
    keys[k] = true;
    if (e.repeat) return;
    let id = {
      c: "camera",
      p: "photo",
      h: "whistle",
      " ": "pause",
      e: "walk",
      a: walking ? "" : "auto",
      escape: photo ? "photo" : "",
    }[k];
    if (id) $(id).click();
    if (!walking && "1234".includes(k)) {
      setCam(+k - 1);
      if (paused) render();
    }
  };
  onkeyup = (e) => (keys[e.key.toLowerCase()] = false);
  let drag = false,
    moved = 0;
  canvas.onpointerdown = (e) => {
    drag = true;
    moved = 0;
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (drag && mode === "ride") {
      look -= e.movementX * 0.005;
      pitch = max(-0.9, min(0.9, pitch - e.movementY * 0.004));
      moved += abs(e.movementX) + abs(e.movementY);
    }
  };
  canvas.onpointerup = () => {
    drag = false;
    if (moved < 6 && photo) $("photo").click();
    else if (mode === "tour" && !record && moved < 6) home();
  };
  $("joy").onpointerdown = (e) => {
    $("joy").setPointerCapture(e.pointerId);
  };
  $("joy").onpointermove = (e) => {
    if ($("joy").hasPointerCapture(e.pointerId)) {
      let a = $("joy").getBoundingClientRect();
      jx = max(-1, min(1, (e.clientX - a.x - 50) / 33));
      jy = max(-1, min(1, (e.clientY - a.y - 50) / 33));
      $("joy").firstChild.style.transform =
        "translate(" + jx * 30 + "px," + jy * 30 + "px)";
    }
  };
  $("joy").onlostpointercapture = () => {
    jx = jy = 0;
    $("joy").firstChild.style.transform = "";
  };
  async function init() {
    let bar = document.querySelector("progress");
    await Promise.all([
      load(renderer),
      company(),
      new HDRLoader().loadAsync("./sky.hdr").then((m) => {
        m.mapping = T.EquirectangularReflectionMapping;
        env = m;
      }),
    ]);
    if (record) await Promise.all([prepareTour(), terrainAssets(2400)]);
    bar.value = 26;
    await grow();
    train();
    await Promise.all([
      skyline(thumb ? 2248 : 0),
      terrainAssets(thumb ? 2248 : 0),
    ]);
    await world((f) => (bar.value = 40 + 55 * f));
    collected.forEach((i) => (cards[i].visible = false));
    collectClearable(scene, [...cars, ...cards], foliage);
    quality();
    bar.value = 100;
    if (thumb) {
      $("home").hidden = true;
      s = 2248;
      t = 4;
      v = 10;
      camera = 3;
      render();
      document.body.dataset.ready = "true";
      return;
    }
    $("actions").hidden = false;
    $("loading").hidden = true;
    if (params.has("boards"))
      (window as any).boards = [...boards].map(([station, c]) => [
        station,
        c.toDataURL(),
      ]);
    if (record && capture) {
      mode = "tour";
      document.body.classList.add("cinema");
      $("home").hidden = true;
      const frameCanvas = document.createElement("canvas");
      (window as any).captureFrame = (index: number, draw = true) => {
        t = tour = index / 60;
        touring(0);
        if (draw) {
          render();
          if (params.get("capture") === "webgl") {
            const target = frameCanvas;
            target.width = canvas.width;
            target.height = canvas.height;
            const ctx = target.getContext("2d");
            ctx.filter = canvas.style.filter || "none";
            ctx.drawImage(canvas, 0, 0);
            if (+dissolve.style.opacity > 0) {
              ctx.globalAlpha = +dissolve.style.opacity;
              ctx.filter = dissolve.style.filter;
              ctx.drawImage(dissolve, 0, 0);
              ctx.filter = "none";
              ctx.globalAlpha = +veil.style.opacity;
              ctx.fillStyle = "#efe6cf";
              ctx.fillRect(0, 0, target.width, target.height);
            }
            return target.toDataURL("image/jpeg", 0.975);
          }
          return canvas.toDataURL("image/jpeg", 0.97);
        }
        roll(s, t, v);
        place();
        weather();
        faceCamera(cam, t);
        cam.updateMatrixWorld();
        return { s, v, t, camera };
      };
      if (params.get("capture") === "native") {
        const { exportFilm } = await import("./capture/export");
        await exportFilm(renderer, cam, sun, fog, (window as any).captureFrame);
        document.body.dataset.complete = "yes";
      }
    } else if (record) begin("tour");
  }
  init();
}
