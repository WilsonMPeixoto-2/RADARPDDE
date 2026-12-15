import { createHash } from 'node:crypto';
import { constants } from 'node:fs';
import { open, stat } from 'node:fs/promises';

const CHUNK_BYTES = 256 * 1024;
const STABILITY_FIELDS = ['dev', 'ino', 'size', 'mtimeNs', 'ctimeNs'];

function sameFileVersion(left, right) {
    return right.isFile() && STABILITY_FIELDS.every(field => left[field] === right[field]);
}

/** Read and hash the opened regular file, in bounded memory. No writes. */
export async function hashLocalFile(filePath) {
    const file = await open(filePath, constants.O_RDONLY | (constants.O_NONBLOCK ?? 0));
    try {
        const before = await file.stat({ bigint: true });
        if (!before.isFile()) throw new Error('regular-file-required');
        const size = Number(before.size);
        if (!Number.isSafeInteger(size) || size < 0) throw new Error('unsupported-file-size');
        const buffer = Buffer.allocUnsafe(Math.min(CHUNK_BYTES, size));
        const hash = createHash('sha256');
        let position = 0;
        while (position < size) {
            const { bytesRead } = await file.read(buffer, 0, Math.min(buffer.length, size - position), position);
            if (!bytesRead) throw new Error('file-changed-during-read');
            hash.update(buffer.subarray(0, bytesRead));
            position += bytesRead;
        }
        const after = await file.stat({ bigint: true });
        const current = await stat(filePath, { bigint: true });
        if (!sameFileVersion(before, after) || !sameFileVersion(before, current)) {
            throw new Error('file-changed-during-read');
        }
        return { bytes: position, sha256: hash.digest('hex') };
    } finally {
        await file.close();
    }
}
