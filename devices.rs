//! Fictional devices use simulation time. Emitted material comes from the emitter.
use super::*;
impl World {
    pub(super) fn devices(&mut self, fire: bool) {
        let t = self.elapsed;
        self.bodies.retain(|a| !a.projectile || t < a.until);
        let ids: Vec<_> = self
            .bodies
            .iter()
            .filter(|a| matches!(a.kind, 46..=50))
            .map(|a| a.id)
            .collect();
        for id in ids {
            let Some(i) = self.bodies.iter().position(|a| a.id == id) else {
                continue;
            };
            let mut a = self.bodies.swap_remove(i);
            if matches!(a.kind, 48 | 49) {
                self.bodies.retain(|b| {
                    let collect = if a.kind == 48 { b.projectile } else { b.chunk };
                    if collect && (a.p - b.p).length() <= a.r + 0.52 {
                        a.v = (a.v * a.m + b.v * b.m) * (1. / (a.m + b.m));
                        a.m += b.m;
                        self.events
                            .push([3., id as f64, b.p.0, b.p.1, 0., 0., 0., t, 0., 0., 0., 0.]);
                        return false;
                    }
                    true
                })
            } else if t >= a.next {
                self.emit(&mut a, fire)
            }
            self.bodies.push(a);
        }
    }
    fn emit(&mut self, a: &mut Body, fire: bool) {
        let seed = a.kind == 50;
        let fan = a.kind == 47;
        let mut angle = self.elapsed * 0.007;
        let mut distance = f64::INFINITY;
        let count = self.bodies.iter().filter(|b| b.projectile).count();
        if seed {
            if self.bodies.iter().filter(|b| b.chunk).count() >= MAX_CHUNKS {
                return;
            }
        } else {
            if !fire || count >= 48 {
                return;
            }
            for b in &self.bodies {
                if b.craft() || b.chunk || b.projectile {
                    continue;
                }
                let d = b.p - a.p;
                let r = d.length();
                if r >= distance || r <= a.contact(b, d) {
                    continue;
                }
                distance = r;
                angle = (d + (b.v - a.v) * (r / 5.)).angle();
            }
            if !distance.is_finite() {
                return;
            }
        }
        let n = if fan { 3.min(48 - count) } else { 1 };
        let mass = a.m * if seed { 0.006 } else { 0.00004 };
        if mass < 1e-60 {
            return;
        }
        let radius = a.r * if seed { 0.14 } else { 0.026 };
        let v = a.v;
        for k in 0..n {
            let dir = V::dir(angle + (k as f64 - (n - 1) as f64 * 0.5) * 0.115);
            let mut q = Body::new(
                5,
                a.color,
                a.p + dir * (a.r + radius * 2.),
                v + dir * if seed { 0.37 } else { 5. },
                mass,
                radius,
            );
            q.chunk = seed;
            q.projectile = !seed;
            if !seed {
                q.until = self.elapsed + 2400_f64.max(distance * time_unit() * 0.4)
            }
            a.m -= mass;
            a.v = a.v + (a.v - q.v) * (mass / a.m);
            self.push(q);
        }
        a.next = self.elapsed
            + if seed {
                210.
            } else if fan {
                340.
            } else {
                165.
            };
    }
}
