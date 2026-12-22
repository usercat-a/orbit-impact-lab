//! Single-threaded WebAssembly API. Views are borrowed until the next mutation.
use super::*;
use std::cell::RefCell;
thread_local! {static WORLD:RefCell<World>=RefCell::new(World::default());}
fn world<R>(f: impl FnOnce(&mut World) -> R) -> R {
    WORLD.with(|w| f(&mut w.borrow_mut()))
}
#[no_mangle]
pub extern "C" fn reset_world() {
    world(|w| *w = World::default())
}
#[no_mangle]
pub extern "C" fn spawn(
    i: u32,
    color: u32,
    x: f64,
    y: f64,
    vx: f64,
    vy: f64,
    m: f64,
    r: f64,
) -> u32 {
    if i >= 52 || ![x, y, vx, vy, m, r].iter().all(|v| v.is_finite()) || m <= 0. || r <= 0. {
        return 0;
    }
    world(|w| w.push(Body::new(i, color, V(x, y), V(vx, vy), m, r)))
}
#[no_mangle]
pub extern "C" fn remove_body(id: u32) {
    world(|w| {
        w.bodies.retain(|q| q.id != id);
        for q in &mut w.bodies {
            if q.contact_state.as_ref().is_some_and(|s| s.partner == id) {
                q.contact_state = None;
            }
        }
    })
}
#[no_mangle]
pub extern "C" fn configure(g: f64, b: f64, k: f64) {
    world(|w| {
        w.g = g.clamp(0., 100.);
        w.boost = b.clamp(1., 10.);
        w.gain = k.clamp(0., 5.)
    })
}
#[no_mangle]
pub extern "C" fn set_phase_seconds(seconds: f64) {
    world(|w| w.phase_seconds = seconds.clamp(2.4, 48000.))
}
#[no_mangle]
pub extern "C" fn progress(index: usize) -> f64 {
    world(|w| {
        w.bodies[index]
            .contact_state
            .as_ref()
            .map_or(-1., |s| s.progress)
    })
}
#[no_mangle]
pub extern "C" fn advance(dt: f64, fire: u32) -> f64 {
    world(|w| {
        w.step(dt, fire != 0);
        w.elapsed
    })
}
#[no_mangle]
pub extern "C" fn snapshot() -> usize {
    world(|w| {
        w.snapshot.clear();
        for a in &w.bodies {
            let shape = a.shape.as_ref().map_or(0, |s| s.line.as_ptr() as usize);
            w.snapshot.push([
                a.id as f64,
                a.kind as f64,
                a.color as f64,
                a.p.0,
                a.p.1,
                a.v.0,
                a.v.1,
                a.m,
                a.r,
                a.chunk as u8 as f64,
                a.projectile as u8 as f64,
                a.piece as f64,
                a.damage,
                a.diag + a.shear.0,
                a.shear.1,
                a.diag - a.shear.0,
                a.stretch,
                shape as f64,
                a.revision as f64,
                a.next,
            ])
        }
        w.snapshot.len()
    })
}
#[no_mangle]
pub extern "C" fn rows() -> *const [f64; 20] {
    world(|w| w.snapshot.as_ptr())
}
#[no_mangle]
pub extern "C" fn event_count() -> usize {
    world(|w| w.events.len())
}
#[no_mangle]
pub extern "C" fn events() -> *const [f64; 12] {
    world(|w| w.events.as_ptr())
}
#[no_mangle]
pub extern "C" fn forecast(
    id: u32,
    i: u32,
    x: f64,
    y: f64,
    vx: f64,
    vy: f64,
    r: f64,
    chunk: u32,
) -> usize {
    world(|w| {
        let mut a = Body::new(i, 0, V(x, y), V(vx, vy), 1., r);
        a.id = id;
        a.chunk = chunk != 0;
        w.predict(&a);
        w.track.len()
    })
}
#[no_mangle]
pub extern "C" fn points() -> *const f64 {
    world(|w| w.track.as_ptr())
}
