//! Two-dimensional gravity sandbox. Internal units are Earth radii, Earth
//! masses and sqrt(R_earth^3 / GM_earth). Public time is in seconds.
use std::f64::consts::{PI, TAU};
use std::ops::{Add, Mul, Sub};
mod bridge;
mod collision;
mod devices;
mod dynamics;
mod fracture;

const M: f64 = 5.972e24;
const MAX_CHUNKS: usize = 64;
const MAX_PIECES: usize = 24;
const N: usize = 256;
fn time_unit() -> f64 {
    (6371_f64.powi(3) / 398600.).sqrt()
}
fn km_s() -> f64 {
    6371. / time_unit()
}

#[derive(Clone, Copy, Default, Debug)]
struct V(f64, f64);
impl Add for V {
    type Output = Self;
    fn add(self, b: Self) -> Self {
        V(self.0 + b.0, self.1 + b.1)
    }
}
impl Sub for V {
    type Output = Self;
    fn sub(self, b: Self) -> Self {
        V(self.0 - b.0, self.1 - b.1)
    }
}
impl Mul<f64> for V {
    type Output = Self;
    fn mul(self, b: f64) -> Self {
        V(self.0 * b, self.1 * b)
    }
}
impl V {
    fn length(self) -> f64 {
        (self.0 * self.0 + self.1 * self.1).sqrt()
    }
    fn angle(self) -> f64 {
        self.1.atan2(self.0)
    }
    fn dir(t: f64) -> Self {
        V(t.cos(), t.sin())
    }
    fn dot(self, b: Self) -> f64 {
        self.0 * b.0 + self.1 * b.1
    }
}
#[derive(Default)]
struct Wave {
    phase: f64,
    axis: V,
    duration: f64,
}
#[derive(Default)]
struct Contact {
    ejected: usize,
    partner: u32,
    progress: f64,
    initial: V,
    speed: f64,
}
#[derive(Default)]
struct Body {
    contact_state: Option<Contact>,
    id: u32,
    kind: u32,
    color: u32,
    p: V,
    v: V,
    m: f64,
    r: f64,
    chunk: bool,
    projectile: bool,
    piece: u32,
    next: f64,
    until: f64,
    acc: V,
    gradient: V,
    strain: V,
    stretch: f64,
    diag: f64,
    shear: V,
    wave: Option<Wave>,
    damage: f64,
    axis: usize,
    shape: Option<Box<fracture::Shape>>,
    revision: u32,
}
impl Body {
    fn new(kind: u32, color: u32, p: V, v: V, m: f64, r: f64) -> Self {
        Self {
            kind,
            color,
            p,
            v,
            m,
            r,
            stretch: 1.,
            diag: 1.,
            ..Default::default()
        }
    }
    fn craft(&self) -> bool {
        matches!(self.kind,6..=9|46..)
    }
    fn hole(&self) -> bool {
        matches!(self.kind, 37 | 38 | 40)
    }
    fn star(&self) -> bool {
        matches!(self.kind,4|25..=27|34..=36|39)
    }
    fn gas(&self) -> bool {
        matches!(self.kind, 3 | 12..=14 | 33)
    }
    fn elastic(&self) -> bool {
        !self.chunk
            && !self.projectile
            && !self.craft()
            && !self.hole()
            && !matches!(self.kind, 41 | 45)
    }
    fn ray(&self, t: f64) -> V {
        let V(x, y) = V::dir(t);
        V(
            (self.diag - self.shear.0) * x - self.shear.1 * y,
            (self.diag + self.shear.0) * y - self.shear.1 * x,
        )
    }
    fn radius(&self, t: f64) -> f64 {
        if self.stretch == 1. {
            return self.r * self.profile(t);
        }
        let u = self.ray(t);
        self.r * self.profile(u.angle()) / u.length()
    }
    fn solid_radius(&self, angle: f64) -> f64 {
        if self.gas() {
            self.r * 0.25
        } else {
            self.radius(angle)
        }
    }
    fn contact(&self, b: &Self, d: V) -> f64 {
        if !self.gas()
            && !b.gas()
            && self.shape.is_none()
            && b.shape.is_none()
            && self.stretch == 1.
            && b.stretch == 1.
        {
            return self.r + b.r;
        }
        let t = d.angle();
        self.solid_radius(t) + b.solid_radius(t + PI)
    }
    fn interaction(&self, b: &Self, time: f64, boost: f64) -> f64 {
        let has = |i| self.kind == i || b.kind == i;
        if has(45) {
            return 0.;
        }
        let mut k = if self.chunk || b.chunk { boost } else { 1. };
        if has(41) {
            k = -k
        }
        if (self.kind == 43 && b.chunk) || (b.kind == 43 && self.chunk) {
            k *= 6.
        }
        if has(51) {
            k *= 20.
        }
        if has(44) {
            k *= 1.6 + 1.4 * (time * TAU / 600.).sin()
        }
        k
    }
}
#[derive(Default)]
struct World {
    bodies: Vec<Body>,
    elapsed: f64,
    phase_seconds: f64,
    serial: u32,
    pieces: u32,
    g: f64,
    boost: f64,
    gain: f64,
    events: Vec<[f64; 12]>,
    snapshot: Vec<[f64; 20]>,
    track: Vec<f64>,
    rng: u32,
}
impl World {
    fn push(&mut self, mut body: Body) -> u32 {
        self.serial += 1;
        body.id = self.serial;
        self.bodies.push(body);
        self.serial
    }
    fn random(&mut self) -> f64 {
        self.rng = self.rng.wrapping_mul(1664525).wrapping_add(1013904223);
        self.rng as f64 / 4294967296.
    }
}
