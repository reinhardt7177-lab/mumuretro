use super::{noise, N};

extern "C" {
    fn escarpment(out: *mut f32, layer: u32, columns: u32, rows: u32);
}
static mut RIDGE: [f32; 321 * 73 * 3] = [0.; 321 * 73 * 3];
static mut PIGMENT: [u8; N * N * 4] = [0; N * N * 4];

#[no_mangle]
pub extern "C" fn relief(x: f32, y: f32) -> f32 {
    noise(x / 128., y / 128., 128)
}

#[no_mangle]
pub extern "C" fn ridge(layer: u32, columns: u32, rows: u32) -> *mut f32 {
    if layer > 2 || !(1..=320).contains(&columns) || !(1..=72).contains(&rows) {
        return std::ptr::null_mut();
    }
    let ptr = (&raw mut RIDGE).cast::<f32>();
    // Bounds above include the final row and column.
    unsafe { escarpment(ptr, layer, columns, rows) }
    ptr
}

// Tileable cloud density, eroded fissures, brush strokes and whitewater.
#[no_mangle]
pub extern "C" fn pigment() -> *mut u8 {
    let ptr = (&raw mut PIGMENT).cast::<u8>();
    for y in 0..N {
        for x in 0..N {
            let (u, v) = (x as f32 / N as f32, y as f32 / N as f32);
            let a = noise(u, v, 4);
            let b = noise(u + a * 0.11, v, 8);
            let c = noise(u, v + b * 0.05, 19);
            let d = noise(u, v, 49);
            let cloud = a * 0.51 + b * 0.27 + c * 0.15 + d * 0.07;
            let stone = noise(u + 0.045 * b, v + 0.021 * c, 12);
            let split = (1. - (stone - 0.5).abs() * 2.).powi(7);
            let paint = noise(u + b * 0.073, v * 4. + c * 0.1, 23);
            let spray = noise(u * 4. + a * 0.18, v + 0.042 * c, 18);
            let channels = [cloud, split, paint * 0.7 + d * 0.3, spray];
            for (i, chan) in channels.iter().enumerate() {
                unsafe { *ptr.add((y * N + x) * 4 + i) = (chan * 255.) as u8 }
            }
        }
    }
    ptr
}
