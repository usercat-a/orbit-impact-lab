use super::*;
impl Body {
    // The trace-free gravity gradient is accumulated in double-angle coordinates.
    fn relax(&mut self, h: f64, gain: f64) {
        if !self.elastic() {
            return;
        }
        let (limit, strength): (f64, f64) = if self.gas() {
            (0.52, 5.8)
        } else if self.star() {
            (0.46, 4.8)
        } else {
            (0.115, 0.56)
        };
        let field = self.gradient.length();
        let scale = self.r.powi(3) / self.m;
        let target = limit * (field * scale * strength * gain / limit).tanh();
        let blend = -(-h / (0.095 * scale.sqrt()).clamp(0.001, 0.55)).exp_m1();
        self.strain =
            self.strain * (1. - blend) + self.gradient * (target * blend / field.max(1e-100));
        let mut s = self.strain;
        if let Some(w) = &mut self.wave {
            w.phase += h / w.duration;
            if w.phase >= 1. {
                self.wave = None
            } else {
                s = s + w.axis * (-(4. * PI * w.phase).cos() * (-4. * w.phase).exp());
            }
        }
        let mag = s.length();
        let amount = if mag < 0.0002 { 0. } else { mag.min(0.61) };
        self.diag = amount.cosh();
        self.shear = s * (amount.sinh() / mag.max(1e-100));
        self.stretch = amount.exp()
    }
}
impl World {
    // Stop after a bounded amount of pair work so large debris fields do not stall the UI.
    pub(super) fn step(&mut self, seconds: f64, fire: bool) {
        self.events.clear();
        self.devices(fire);
        let mut remaining = seconds / time_unit();
        let mut work = 0;
        for _ in 0..800 {
            if remaining <= 0. || work >= 160000 {
                break;
            }
            let mut h = remaining.min(0.02);
            for a in &mut self.bodies {
                a.acc = V::default();
                a.gradient = V::default()
            }
            let mut hit = None;
            'pairs: for j in 1..self.bodies.len() {
                let (left, right) = self.bodies.split_at_mut(j);
                let b = &mut right[0];
                for (i, a) in left.iter_mut().enumerate() {
                    work += 1;
                    let d = b.p - a.p;
                    let r = d.length();
                    let gap = r - a.contact(b, d);
                    if gap <= 0. {
                        hit = Some((i, j));
                        break 'pairs;
                    }
                    let f = self.g * a.interaction(b, self.elapsed, self.boost) / r.powi(3);
                    a.acc = a.acc + d * (b.m * f);
                    b.acc = b.acc - d * (a.m * f);
                    if a.elastic() || b.elastic() {
                        let u = d * (1. / r);
                        let grad = V(u.0 * u.0 - u.1 * u.1, 2. * u.0 * u.1) * f;
                        a.gradient = a.gradient + grad * b.m;
                        b.gradient = b.gradient + grad * a.m;
                    }
                    h = h
                        .min(0.04 / (f.abs() * (a.m + b.m)).sqrt())
                        .min((0.65 * gap + 0.4 * (a.r + b.r)) / (a.v - b.v).length());
                }
            }
            if let Some((i, j)) = hit {
                self.collide(i, j);
                continue;
            }
            for a in &mut self.bodies {
                a.relax(h, self.gain);
                a.v = a.v + a.acc * h;
                a.p = a.p + a.v * h
            }
            remaining -= h;
            self.elapsed += h * time_unit()
        }
    }
    // Preview uses velocity Verlet and freezes the other bodies in place.
    pub(super) fn predict(&mut self, a: &Body) {
        self.track.clear();
        let (mut p, mut v, mut time) = (a.p, a.v, self.elapsed);
        for _ in 0..225 {
            let mut h = 0.09_f64;
            let mut acc = V::default();
            for b in &self.bodies {
                if b.id == a.id {
                    continue;
                }
                let d = b.p - p;
                let r = d.length();
                if r <= a.contact(b, d) {
                    return;
                }
                let f = self.g * b.m * a.interaction(b, time, self.boost) / r.powi(3);
                acc = acc + d * f;
                h = h.min(0.028 / f.abs().sqrt()).min(0.08 * r / v.length())
            }
            time += h * time_unit();
            v = v + acc * (0.5 * h);
            p = p + v * h;
            for b in &self.bodies {
                if b.id == a.id {
                    continue;
                }
                let d = b.p - p;
                let r = d.length().max(a.contact(b, d));
                v = v + d
                    * (self.g * b.m * a.interaction(b, time, self.boost) * 0.5 * h / r.powi(3));
            }
            self.track.extend([p.0, p.1])
        }
    }
}
