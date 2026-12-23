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
        if let Some(c) = &self.contact_state {
            let t = c.progress;
            let pressure = (PI * t).sin() * (0.16 + 0.22 * c.speed.min(3.) / 3.);
            s = s - V::dir(2. * c.initial.angle()) * pressure;
        }
        let mag = s.length();
        let amount = if mag < 0.0002 { 0. } else { mag.min(0.61) };
        self.diag = amount.cosh();
        self.shear = s * (amount.sinh() / mag.max(1e-100));
        self.stretch = amount.exp()
    }
}
impl World {
    // Lock a contacting pair to its barycentre. The two masses remain
    // independent gravity sources until compression finishes.
    fn begin_contact(&mut self, i: usize, j: usize) {
        let (left, right) = self.bodies.split_at_mut(j);
        let (a, b) = (&mut left[i], &mut right[0]);
        let d = b.p - a.p;
        let speed = (a.v - b.v).length();
        let v = (a.v * a.m + b.v * b.m) * (1. / (a.m + b.m));
        a.v = v;
        b.v = v;
        a.contact_state = Some(Contact {
            partner: b.id,
            ejected: 0,
            progress: 0.,
            initial: d,
            speed,
        });
        b.contact_state = Some(Contact {
            partner: a.id,
            ejected: 0,
            progress: 0.,
            initial: d * -1.,
            speed,
        });
        self.events.push([
            4.,
            a.id as f64,
            b.id as f64,
            d.angle(),
            0.,
            speed * km_s(),
            0.,
            self.elapsed,
            0.,
            0.,
            0.,
            0.,
        ]);
    }
    // Emit mirrored pairs so that ejecta do not shift the centre of mass
    // or add net momentum. Reuse the final impact's debris budget.
    fn eject(&mut self, i: usize, j: usize, wave: usize) {
        let room = MAX_CHUNKS.saturating_sub(self.bodies.iter().filter(|q| q.chunk).count());
        let (left, right) = self.bodies.split_at_mut(j);
        let (mut a, mut b) = (&mut left[i], &mut right[0]);
        if a.m < b.m {
            std::mem::swap(&mut a, &mut b);
        }
        let state = a.contact_state.as_ref().unwrap();
        let angle = state.initial.angle();
        let speed = state.speed;
        let energy = 0.5 * M * b.m * (a.m / (a.m + b.m)) * (speed * km_s() * 1000.).powi(2);
        let level = ((1. + energy / 1e7).log10() / 27.).min(1.);
        if wave == 0 {
            a.dent(b, a.ray(angle).angle(), energy);
            b.dent(a, b.ray(angle + PI).angle(), energy);
        }
        let pairs = if a.piece != 0 || b.piece != 0 || speed == 0. {
            0
        } else {
            ((1. + 3. * level * level).round() as usize).min(room / 2)
        };
        self.events.push([
            5.,
            a.id as f64,
            b.id as f64,
            angle,
            energy,
            speed * km_s(),
            (pairs * 2) as f64,
            self.elapsed,
            wave as f64,
            0.,
            0.,
            0.,
        ]);
        if pairs == 0 {
            return;
        }
        a.contact_state.as_mut().unwrap().ejected += pairs * 2;
        b.contact_state.as_mut().unwrap().ejected += pairs * 2;
        let fraction = 0.004 + 0.013 * level;
        let mass = b.m * fraction / (2 * pairs) as f64;
        let radius = b.r * (fraction / (2 * pairs) as f64).cbrt();
        let origin = b.p;
        let velocity = b.v;
        let color = b.color;
        let spacing = radius * 2.5;
        let base = (b.r * b.stretch).max(a.solid_radius(angle + PI / 2.) * 1.3)
            + spacing * (1. + wave as f64);
        b.m -= mass * (2 * pairs) as f64;
        b.r *= (1. - fraction).cbrt();
        for k in 0..pairs {
            let tilt = (k as f64 - (pairs - 1) as f64 / 2.) * 0.34 + (wave as f64 - 1.) * 0.07;
            let axis = V::dir(angle + PI / 2. + tilt);
            for sign in [-1., 1.] {
                let dir = axis * sign;
                let mut q = Body::new(
                    5,
                    color,
                    origin + dir * base,
                    velocity + dir * (speed * (1.25 + 0.13 * k as f64)),
                    mass,
                    radius,
                );
                q.chunk = true;
                self.push(q);
            }
        }
    }

    // An incoming third body rebounds while the original pair keeps compressing.
    fn rebound(&mut self, i: usize, j: usize) {
        let (left, right) = self.bodies.split_at_mut(j);
        let (a, b) = (&mut left[i], &mut right[0]);
        let d = b.p - a.p;
        let gap = a.contact(b, d) - d.length();
        if gap < 0. {
            return;
        }
        let dir = V::dir(d.angle());
        let speed = (a.v - b.v).dot(dir);
        let f = b.m / (a.m + b.m);
        let shift = dir * (gap + 0.002 * (a.r + b.r));
        a.p = a.p - shift * f;
        b.p = b.p + shift * (1. - f);
        if speed <= 0. {
            return;
        }
        let impulse = dir * (1.45 * speed);
        a.v = a.v - impulse * f;
        b.v = b.v + impulse * (1. - f);
        let energy = 0.5 * M * a.m * f * (speed * km_s() * 1000.).powi(2);
        if !a.chunk && !b.chunk {
            a.dent(b, a.ray(d.angle()).angle(), energy);
            b.dent(a, b.ray(d.angle() + PI).angle(), energy);
        }
        self.events.push([
            6.,
            a.id as f64,
            b.id as f64,
            d.angle(),
            energy,
            speed * km_s(),
            0.,
            self.elapsed,
            0.,
            0.,
            0.,
            0.,
        ]);
    }
    fn compress(&mut self, dt: f64) {
        for j in 1..self.bodies.len() {
            let (left, right) = self.bodies.split_at_mut(j);
            let b = &mut right[0];
            let Some(sb) = &mut b.contact_state else {
                continue;
            };
            let Some(a) = left.iter_mut().find(|q| q.id == sb.partner) else {
                continue;
            };
            let sa = a.contact_state.as_mut().unwrap();
            let previous = sa.progress;
            let id = a.id;
            let t = (sa.progress + dt / self.phase_seconds.max(2.4)).min(1.);
            sa.progress = t;
            sb.progress = t;
            let delta = sa.initial * (1. - t * t * (3. - 2. * t));
            let inv = 1. / (a.m + b.m);
            let center = (a.p * a.m + b.p * b.m) * inv;
            let v = (a.v * a.m + b.v * b.m) * inv;
            a.p = center - delta * (b.m * inv);
            b.p = center + delta * (a.m * inv);
            a.v = v;
            b.v = v;
            for (wave, at) in [0.21, 0.42, 0.63].into_iter().enumerate() {
                if previous < at && t >= at {
                    let i = self.bodies.iter().position(|q| q.id == id).unwrap();
                    self.eject(i, j, wave);
                }
            }
        }
    }
    // Stop after a bounded amount of pair work so large debris fields do not stall the UI.
    pub(super) fn step(&mut self, seconds: f64, fire: bool) {
        self.events.clear();
        self.devices(fire);
        let mut remaining = seconds / time_unit();
        let mut work = 0;
        for _ in 0..800 {
            if remaining <= 0. || work >= 65000 {
                break;
            }
            let mut h = remaining.min(0.02);
            for a in &mut self.bodies {
                a.acc = V::default();
                a.gradient = V::default()
            }
            let mut hit = None;
            let mut rebounds = Vec::new();
            'pairs: for j in 1..self.bodies.len() {
                let (left, right) = self.bodies.split_at_mut(j);
                let b = &mut right[0];
                for (i, a) in left.iter_mut().enumerate() {
                    work += 1;
                    let d = b.p - a.p;
                    let r = d.length();
                    if a.contact_state.as_ref().is_some_and(|s| s.partner == b.id) {
                        continue;
                    }
                    let contact = a.contact(b, d);
                    let gap = r - contact;
                    let busy = a.contact_state.is_some() || b.contact_state.is_some();
                    if gap <= 0. && !busy {
                        hit = Some((i, j));
                        break 'pairs;
                    }
                    if busy && gap <= 0. {
                        rebounds.push((i, j));
                    }
                    let r = if busy { r.max(contact) } else { r };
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
                        .min((0.65 * gap.max(0.) + 0.4 * contact) / (a.v - b.v).length());
                }
            }
            if let Some((i, j)) = hit {
                let a = &self.bodies[i];
                let b = &self.bodies[j];
                if a.elastic() && b.elastic() {
                    self.begin_contact(i, j);
                } else {
                    self.collide(i, j);
                }
                continue;
            }
            for (i, j) in rebounds {
                self.rebound(i, j);
            }
            for a in &self.bodies {
                if let Some(s) = &a.contact_state {
                    h = h.min((1. - s.progress) * self.phase_seconds.max(2.4) / time_unit());
                }
            }
            for a in &mut self.bodies {
                a.relax(h, self.gain);
                a.v = a.v + a.acc * h;
                a.p = a.p + a.v * h
            }
            self.compress(h * time_unit());
            while let Some(i) = self.bodies.iter().position(|a| {
                a.contact_state
                    .as_ref()
                    .is_some_and(|s| s.progress >= 1. - 1e-10)
            }) {
                let partner = self.bodies[i].contact_state.as_ref().unwrap().partner;
                let j = self.bodies.iter().position(|b| b.id == partner).unwrap();
                self.collide(i, j);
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
