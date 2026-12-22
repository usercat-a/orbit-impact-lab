//! Permanent dents on a polar mesh. Opposite impacts share a penetration budget.
use super::*;
pub(super) struct Shape {
    pub(super) line: [f64; N],
    width: [f64; N / 2],
    cut: [f64; N / 2],
}
impl Default for Shape {
    fn default() -> Self {
        Self {
            line: [1.; N],
            width: [2.; N / 2],
            cut: [0.; N / 2],
        }
    }
}
impl Body {
    pub(super) fn profile(&self, angle: f64) -> f64 {
        let Some(shape) = &self.shape else { return 1. };
        let u = angle.rem_euclid(TAU) * N as f64 / TAU;
        let j = u as usize % N;
        shape.line[j] * (1. - u.fract()) + shape.line[(j + 1) % N] * u.fract()
    }
    pub(super) fn dent(&mut self, b: &Body, angle: f64, energy: f64) {
        if self.damage >= 1. || energy <= 0. || !self.elastic() || self.star() || self.gas() {
            return;
        }
        let ice = matches!(self.kind, 16 | 19 | 21 | 23 | 24 | 30 | 42);
        let power = (0.085
            + 0.105 * (1. + energy / (self.m * M) * 1e4).log10()
            + 0.06 * (energy / 1e21).min(1.))
        .min(1.);
        let size = power * if b.chunk { 0.55 } else { 1. };
        let intensity = (0.08 + 0.92 * size) * (0.18 + 1.45 * (b.r / self.r).cbrt()).min(1.);
        let depth = if ice { 0.39 } else { 0.32 } * intensity.powf(1.55);
        let width = 0.065 + 0.43 * intensity;
        let phase = angle * 13. + size * 21.;
        let s = self.shape.get_or_insert_with(Default::default);
        for j in 0..N {
            let d = TAU * j as f64 / N as f64 - angle;
            let u = d.sin().atan2(d.cos()).abs() / width;
            let crater = -(-1.85 * u * u).exp();
            let ridge = 0.23 * (-13. * (u - 1.15).powi(2)).exp();
            let noise =
                ((21. * d + phase).sin() + 0.6 * (47. * d + phase).sin()) * (-0.45 * u * u).exp();
            let bulge = 0.16 * d.sin().powi(2) - 0.075 * d.cos().powi(2);
            let axis = j % (N / 2);
            s.cut[axis] += depth * (0.045 + 0.955 * (-1.2 * u * u).exp()) / s.width[axis];
            if s.cut[axis] > self.damage {
                self.damage = s.cut[axis];
                self.axis = axis
            }
            let change = depth * (crater + ridge + 0.058 * noise + intensity * bulge);
            let l = s.line[j];
            s.line[j] = if change < 0. {
                l * (change / l.max(0.17)).exp()
            } else {
                l + change * (1. - l / 1.23).max(0.) * 4.
            };
        }
        for j in 0..N / 2 {
            let k = j + N / 2;
            let scale = (s.width[j] * (1. - s.cut[j]).max(0.025) / (s.line[j] + s.line[k])).min(1.);
            s.line[j] *= scale;
            s.line[k] *= scale;
        }
        self.revision += 1;
    }
}
impl World {
    pub(super) fn split(&mut self, a: Body, speed: f64) {
        let theta = a.axis as f64 * TAU / N as f64 + PI / 2.;
        let axis = V::dir(theta);
        // Area-weighted centroids of the two half-planes.
        let halves = [0., PI].map(|offset| {
            let (mut area, mut first) = (0., 0.);
            for j in 0..N {
                let t = (j as f64 + 0.5) * PI / N as f64 + theta - PI / 2. + offset;
                let l = a.profile(t);
                area += l * l;
                first += l.powi(3) * (t - theta).cos().abs()
            }
            (
                area,
                (a.profile(theta + offset) * 0.76).min(2. * first / (3. * area)),
            )
        });
        let mut scales = [1.; 2];
        let mut pieces = [0usize, 1].map(|i| {
            let sign = if i == 0 { 1. } else { -1. };
            let share = halves[i].0 / (halves[0].0 + halves[1].0);
            let center = axis * (halves[i].1 * sign);
            let mut part = Body::new(a.kind, a.color, a.p, a.v, a.m * share, a.r * share.cbrt());
            let mut shape = Box::<Shape>::default();
            for j in 0..N {
                let dir = V::dir(TAU * j as f64 / N as f64);
                let (mut lo, mut hi) = (0., 2.6);
                for _ in 0..14 {
                    let s = (lo + hi) * 0.5;
                    let p = center + dir * s;
                    if sign * p.dot(axis) > 0. && p.length() < a.profile(p.angle()) {
                        lo = s
                    } else {
                        hi = s
                    }
                }
                shape.line[j] = (lo * a.r / part.r).max(0.001);
            }
            // Preserve the cut profile even for thin slivers. Apply the same
            // uniform scale to the inherited surface in the renderer.
            let area = shape.line.iter().map(|x| x*x).sum::<f64>() / N as f64;
            scales[i] = (area.clamp(0.15, 4.) / area).sqrt();
            for l in &mut shape.line {
                *l *= scales[i];
            }
            for j in 0..N / 2 {
                shape.width[j] = shape.line[j] + shape.line[j + N / 2]
            }
            self.pieces += 1;
            part.piece = self.pieces;
            part.shape = Some(shape);
            part.revision = 1;
            part
        });
        let sep = pieces[0].contact(&pieces[1], axis * (-1.)) + 0.12 * a.r;
        let v = 0.2_f64
            .max(1.16 * (2. * self.g * a.m / sep).sqrt())
            .max(0.27 * speed);
        for i in 0..2 {
            let f = pieces[1 - i].m / a.m * if i == 0 { 1. } else { -1. };
            pieces[i].p = a.p + axis * (sep * f);
            pieces[i].v = a.v + axis * (v * f);
        }
        for (i, q) in pieces.into_iter().enumerate() {
            let angle = theta + if i == 0 { 0. } else { PI };
            let share = q.m / a.m;
            let id = self.push(q);
            self.events.push([
                2.,
                a.id as f64,
                id as f64,
                angle,
                share,
                halves[i].1,
                a.r,
                self.elapsed,
                scales[i],
                0.,
                0.,
                0.,
            ])
        }
    }
}
