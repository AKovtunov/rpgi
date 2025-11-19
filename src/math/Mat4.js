export class Mat4 {
    constructor() {
        this.data = new Float32Array(16);
        this.identity();
    }

    identity() {
        this.data.fill(0);
        this.data[0] = 1;
        this.data[5] = 1;
        this.data[10] = 1;
        this.data[15] = 1;
        return this;
    }

    multiply(other) {
        const a = this.data;
        const b = other.data;
        const out = new Float32Array(16);

        for (let r = 0; r < 4; ++r) {
            for (let c = 0; c < 4; ++c) {
                let sum = 0;
                for (let k = 0; k < 4; ++k) {
                    sum += a[k * 4 + r] * b[c * 4 + k];
                }
                out[c * 4 + r] = sum;
            }
        }
        this.data = out;
        return this;
    }

    static perspective(fov, aspect, near, far) {
        const out = new Mat4();
        const f = 1.0 / Math.tan(fov / 2);
        const nf = 1 / (near - far);

        out.data[0] = f / aspect;
        out.data[5] = f;
        out.data[10] = far * nf;
        out.data[11] = -1;
        out.data[14] = far * near * nf;
        out.data[15] = 0;
        return out;
    }

    static lookAt(eye, center, up) {
        const out = new Mat4();

        const z0 = eye[0] - center[0];
        const z1 = eye[1] - center[1];
        const z2 = eye[2] - center[2];
        let len = 1 / Math.sqrt(z0 * z0 + z1 * z1 + z2 * z2);
        const zx = z0 * len, zy = z1 * len, zz = z2 * len;

        const x0 = up[1] * zz - up[2] * zy;
        const x1 = up[2] * zx - up[0] * zz;
        const x2 = up[0] * zy - up[1] * zx;
        len = Math.sqrt(x0 * x0 + x1 * x1 + x2 * x2);
        if (!len) {
            out.identity();
            return out;
        }
        len = 1 / len;
        const xx = x0 * len, xy = x1 * len, xz = x2 * len;

        const y0 = zy * xz - zz * xy;
        const y1 = zz * xx - zx * xz;
        const y2 = zx * xy - zy * xx;
        len = Math.sqrt(y0 * y0 + y1 * y1 + y2 * y2);
        if (!len) {
            out.identity();
            return out;
        }
        len = 1 / len;
        const yx = y0 * len, yy = y1 * len, yz = y2 * len;

        out.data[0] = xx;
        out.data[1] = yx;
        out.data[2] = zx;
        out.data[3] = 0;

        out.data[4] = xy;
        out.data[5] = yy;
        out.data[6] = zy;
        out.data[7] = 0;

        out.data[8] = xz;
        out.data[9] = yz;
        out.data[10] = zz;
        out.data[11] = 0;

        out.data[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2]);
        out.data[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
        out.data[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2]);
        out.data[15] = 1;

        return out;
    }

    translate(v) {
        const x = v[0], y = v[1], z = v[2];
        const a = this.data;
        a[12] = a[0] * x + a[4] * y + a[8] * z + a[12];
        a[13] = a[1] * x + a[5] * y + a[9] * z + a[13];
        a[14] = a[2] * x + a[6] * y + a[10] * z + a[14];
        a[15] = a[3] * x + a[7] * y + a[11] * z + a[15];
        return this;
    }

    scale(v) {
        const x = v[0], y = v[1], z = v[2];
        const a = this.data;
        a[0] *= x; a[4] *= y; a[8] *= z;
        a[1] *= x; a[5] *= y; a[9] *= z;
        a[2] *= x; a[6] *= y; a[10] *= z;
        a[3] *= x; a[7] *= y; a[11] *= z;
        return this;
    }

    rotateY(rad) {
        const s = Math.sin(rad);
        const c = Math.cos(rad);
        const a = this.data;

        const a00 = a[0], a01 = a[1], a02 = a[2], a03 = a[3];
        const a20 = a[8], a21 = a[9], a22 = a[10], a23 = a[11];

        a[0] = a00 * c - a20 * s;
        a[1] = a01 * c - a21 * s;
        a[2] = a02 * c - a22 * s;
        a[3] = a03 * c - a23 * s;

        a[8] = a00 * s + a20 * c;
        a[9] = a01 * s + a21 * c;
        a[10] = a02 * s + a22 * c;
        a[11] = a03 * s + a23 * c;
        return this;
    }
}
