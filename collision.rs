use super::*;
impl World {
    pub(super) fn collide(&mut self, i: usize, j: usize) {
        let mut b = self.bodies.swap_remove(j);
        let mut a = self.bodies.swap_remove(i);
        if b.m > a.m {
            std::mem::swap(&mut a, &mut b)
        }
        if b.hole() && !a.hole() {
            std::mem::swap(&mut a, &mut b)
        }
        // Keep the original impact energy even after the pair moves together.
        let state = a.contact_state.take();
        b.contact_state = None;
        let staged = state.is_some();
        let emitted = state.as_ref().map_or(0, |s| s.ejected);
        let speed = state
            .as_ref()
            .map_or_else(|| (a.v - b.v).length(), |s| s.speed);
        let angle = state.map_or_else(|| (b.p - a.p).angle(), |s| s.initial.angle());
        let total = a.m + b.m;
        let energy = 0.5 * M * b.m * (a.m / total) * (speed * km_s() * 1000.).powi(2);
        let level = ((1. + energy / 1e7).log10() / 27.).min(1.);
        let local = a.ray(angle).angle();
        let secondary = a.chunk || b.chunk;
        let requested = if a.hole() || secondary || a.piece != 0 || b.piece != 0 || energy <= 0. {
            0
        } else if a.projectile || b.projectile {
            (2. + 6. * level).ceil() as usize
        } else {
            (4. + 92. * level * level).ceil() as usize
                * if a.kind == 42 || b.kind == 42 { 2 } else { 1 }
        };
        let n = requested
            .min(32)
            .saturating_sub(emitted)
            .min(MAX_CHUNKS.saturating_sub(self.bodies.iter().filter(|q| q.chunk).count()));
        self.events.push([
            1.,
            a.id as f64,
            b.id as f64,
            local,
            energy,
            speed * km_s(),
            (n + emitted) as f64,
            self.elapsed,
            a.kind as f64,
            b.kind as f64,
            secondary as u8 as f64,
            angle,
        ]);
        a.p = (a.p * a.m + b.p * b.m) * (1. / total);
        a.v = (a.v * a.m + b.v * b.m) * (1. / total);
        if a.hole() {
            a.r *= if a.kind == 40 {
                (total / a.m).cbrt()
            } else {
                total / a.m
            };
            a.m = total;
            self.bodies.push(a);
            return;
        }
        if a.gas() || a.star() {
            let amp = (0.95 * (b.m / total).sqrt() * speed / (a.m / a.r).sqrt()).min(0.33);
            if amp > 0.004 {
                a.wave = Some(Wave {
                    phase: 0.,
                    axis: V::dir(2. * angle) * amp,
                    duration: (1.8 * (a.r.powi(3) / a.m).sqrt()).clamp(0.001, 9.),
                })
            }
        }
        if !staged {
            a.dent(&b, local, energy);
        }
        if a.projectile && self.bodies.iter().filter(|q| q.chunk).count() < MAX_CHUNKS {
            a.projectile = false;
            a.chunk = true
        }
        let fraction = if n == 0 { 0. } else { 0.018 + 0.069 * level };
        let dm = b.m * fraction;
        a.m = total - dm;
        a.r = (a.r.powi(3) + (1. - fraction) * b.r.powi(3)).cbrt();
        if n > 0 {
            let radius = b.r * (fraction / n as f64).cbrt();
            let spread = 1.25 + 1.6 * level;
            let cols = ((n as f64).sqrt() * 2.)
                .ceil()
                .min((spread * (a.r + radius) / (2.5 * radius)).floor().max(1.))
                as usize;
            let rows = n.div_ceil(cols);
            let (mut offset, mut impulse) = (V::default(), V::default());
            for k in 0..n {
                let row = k / cols;
                let count = cols.min(n - row * cols);
                let theta = angle
                    + (((k % cols) as f64 + 0.5 + 0.18 * (self.random() - 0.5)) / count as f64
                        - 0.5)
                        * spread;
                let d = a.radius(theta)
                    + radius * (1.45 + row as f64 * 2.65)
                    + a.r * 0.008 * row as f64;
                let v = speed
                    * (0.78
                        + (0.6 + 0.78 * level) * (row as f64 + 0.12 + 0.72 * self.random())
                            / rows as f64);
                let dir = V::dir(theta);
                let mut q = Body::new(
                    5,
                    b.color,
                    a.p + dir * d,
                    a.v + dir * v,
                    dm / n as f64,
                    radius,
                );
                q.chunk = true;
                offset = offset + dir * (d * q.m);
                impulse = impulse + dir * (v * q.m);
                self.push(q);
            }
            a.p = a.p - offset * (1. / a.m);
            a.v = a.v - impulse * (1. / a.m)
        }
        // At capacity keep the damaged remnant and all its mass. Never evict older pieces.
        if a.damage >= 1. && self.bodies.iter().filter(|q| q.piece != 0).count() + 2 <= MAX_PIECES {
            self.split(a, speed)
        } else {
            self.bodies.push(a)
        }
    }
}
